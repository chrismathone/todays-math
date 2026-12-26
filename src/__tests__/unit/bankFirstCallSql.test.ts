// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import {
  questionCountsSql,
  questionPageSql,
  questionPredicateSql,
  type CountBucket,
  type CountDimension,
} from "@/lib/problem/questionCountSql";
import {
  ACTUAL_FORMAT_VERSION,
  verifyFormatScope,
} from "@/lib/problem/actualFormat";
import { questionBucketsFromRows } from "@/lib/problem/questionCountBuckets";
import { MISSING_ANSWER } from "@/lib/missingAnswer";
import { DIFFICULTY_LADDER } from "@/contracts/difficulty";
import type { QuestionFormat } from "@/contracts/questionFormats.contract";
import { engineProblemWhere } from "@/lib/problem/engineProvenance";
import { problemEligibleWhere } from "@/lib/problemEligibility";
import stockManifest from "@/lib/examStudy/choiceStock/review-manifest-middle-20261215.json";

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const units = [
  { id: uuid(1), grade: "중2", order_index: 2 },
  { id: uuid(2), grade: "중1", order_index: 1 },
];
const materials = [
  { id: uuid(10), book_id: uuid(20), kind: "수업 자료" },
  { id: uuid(11), book_id: uuid(20), kind: "형성 평가" },
];
const rows = Array.from({ length: 90 }, (_, i) => ({
  id: uuid(100 + i),
  unit_id: units[i % 2].id,
  question_group_key: i % 11 === 0 ? null : `q:${Math.floor(i / 3)}`,
  family_key: i % 5 === 0 ? null : `mid:family-${i % 7}`,
  difficulty: DIFFICULTY_LADDER[i % DIFFICULTY_LADDER.length],
  source: ["manual", "school_textbook", "past_exam", "transformed"][i % 4],
  source_material_id: materials[i % 2].id,
  review_status: i % 13 === 0 ? "pending" : "approved",
  direct_use_allowed: i % 7 !== 0,
  answer: i % 17 === 0 ? MISSING_ANSWER : "fixture",
  pool: i % 19 === 0 ? "private" : "shared",
  problem_code: `FIX-${String(90 - i).padStart(4, "0")}`,
  question_number: i % 9,
  actual_format: ["short_answer", "multiple_choice", "descriptive", "unknown"][
    i % 4
  ],
  actual_format_version: ACTUAL_FORMAT_VERSION,
}));
let pg: PGlite;
const client = {};
const formats = new Map<string, string>();
const available = (row: (typeof rows)[number]) =>
  row.pool === "shared" &&
  row.review_status === "approved" &&
  row.direct_use_allowed &&
  row.answer !== MISSING_ANSWER &&
  row.actual_format !== "unknown";
const raw = async (sql: Prisma.Sql) =>
  (await pg.query<CountBucket>(sql.text, sql.values)).rows;
const publicBuckets = (buckets: CountBucket[]) =>
  buckets.map((bucket) =>
    Object.defineProperty({ ...bucket }, "firstAvailable", {
      enumerable: false,
    }),
  );

beforeAll(async () => {
  pg = new PGlite();
  await pg.exec(`CREATE TYPE problem_pool AS ENUM ('shared','private');
    CREATE TYPE problem_source AS ENUM ('manual','school_textbook','past_exam','transformed','ai_generated');
    CREATE TYPE review_status AS ENUM ('pending','approved','rejected');
    CREATE TYPE difficulty AS ENUM (${DIFFICULTY_LADDER.map((tier) => `'${tier}'`).join(",")});
    CREATE TABLE unit (id uuid PRIMARY KEY,grade text,order_index integer);
    CREATE TABLE source_material (id uuid PRIMARY KEY,book_id uuid,kind text);
    CREATE TABLE problem (id uuid PRIMARY KEY,unit_id uuid,question_group_key text,family_key text,external_id text,
      difficulty difficulty,source problem_source,source_material_id uuid,review_status review_status,
      direct_use_allowed boolean,answer text,pool problem_pool,problem_code text,question_number integer,
      actual_format text,actual_format_version text,origin_problem_id uuid,source_file text,exam_id text,
      question_type text);
    CREATE TABLE problem_metadata (problem_id uuid PRIMARY KEY,provenance text);`);
  for (const [table, values] of [
    ["unit", units],
    ["source_material", materials],
    ["problem", rows],
  ] as const)
    await pg.query(
      `INSERT INTO ${table} SELECT * FROM jsonb_populate_recordset(NULL::${table},$1::jsonb)`,
      [JSON.stringify(values)],
    );
  await pg.exec("ANALYZE");
  verifyFormatScope(formats, client, { pool: "shared" });
}, 120000);
afterAll(async () => {
  await pg?.close();
});

it("keeps scoped unit/family counts and first-available order equal to an independent row union", async () => {
  const scopes = [undefined, units[0].id, units[1].id];
  const axes: CountDimension[][] = [
    ["source"],
    ["book", "kind"],
    ["material"],
    ["unit", "family"],
    ["source", "book", "kind", "material"],
    ["unit", "family", "difficulty", "source", "book", "kind", "grade"],
  ];
  for (const unit of scopes)
    for (const dimensions of axes)
      for (const format of [
        undefined,
        "short_answer",
        "multiple_choice",
      ] as const)
        for (const includeFormats of [false, true]) {
          const visible = rows.filter(
            (row) => row.pool === "shared" && (!unit || row.unit_id === unit),
          );
          const expected = questionBucketsFromRows(
            visible.map((row) => ({
              questionId: row.question_group_key ?? `row:${row.id}`,
              actualFormat:
                row.actual_format === "unknown"
                  ? null
                  : (row.actual_format as QuestionFormat),
              available: available(row),
              unitId: row.unit_id,
              familyKey: row.family_key,
              source: row.source,
              sourceMaterialId: row.source_material_id,
              difficulty: row.difficulty,
              weight: 1,
              rowCount: 1,
            })),
            dimensions,
            format,
            {
              units,
              materials: materials.map((material) => ({
                id: material.id,
                bookId: material.book_id,
                kind: material.kind,
              })),
            },
          ).filter((bucket) => includeFormats || bucket.axis !== "format");
          const actual = await raw(
            questionCountsSql(
              unit ? { unitId: unit } : {},
              dimensions,
              format,
              formats,
              client,
              includeFormats,
            )!,
          );
          expect(Buffer.from(JSON.stringify(publicBuckets(actual)))).toEqual(
            Buffer.from(JSON.stringify(expected)),
          );
          expect(
            actual.map((bucket) => bucket.firstAvailable ?? Infinity),
          ).toEqual(expected.map((bucket) => bucket.firstAvailable));
        }
});

it("groups before pagination while a later usable sibling retains the first sibling's group order", async () => {
  const order: Prisma.ProblemOrderByWithRelationInput[] = [
    { unit: { orderIndex: "asc" } },
    { problemCode: "asc" },
    { id: "asc" },
  ];
  const sorted = rows
    .filter((row) => row.pool === "shared")
    .sort(
      (a, b) =>
        units.find((unit) => unit.id === a.unit_id)!.order_index -
          units.find((unit) => unit.id === b.unit_id)!.order_index ||
        a.problem_code.localeCompare(b.problem_code) ||
        a.id.localeCompare(b.id),
    );
  const groups = new Map<string, typeof sorted>();
  for (const row of sorted) {
    const key = row.question_group_key ?? `row:${row.id}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  for (const availableOnly of [true, false])
    for (const format of [
      undefined,
      "short_answer",
      "multiple_choice",
    ] as const) {
      const expected = [...groups.values()].flatMap((members) => {
        const row = members.find(
          (row) =>
            (!availableOnly || available(row)) &&
            (!format || row.actual_format === format),
        );
        return row ? [{ id: row.id }] : [];
      });
      for (const skip of [0, 5, 500]) {
        const sql = questionPageSql(
          {},
          order,
          availableOnly,
          format,
          skip,
          5,
          formats,
          client,
        )!;
        expect((await pg.query(sql.text, sql.values)).rows).toEqual(
          expected.slice(skip, skip + 5),
        );
      }
    }
});

it("uses transaction-local memory in a verified READ ONLY snapshot without changing bytes or later settings", async () => {
  const sql = questionCountsSql(
    {},
    ["unit", "family"],
    undefined,
    formats,
    client,
    false,
  )!;
  const before = JSON.stringify(await raw(sql));
  const setting = (await pg.query<{ work_mem: string }>("SHOW work_mem"))
    .rows[0].work_mem;
  await pg.exec("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try {
    expect(
      (
        await pg.query<{ transaction_read_only: string }>(
          "SHOW transaction_read_only",
        )
      ).rows[0].transaction_read_only,
    ).toBe("on");
    await pg.exec("SET LOCAL work_mem='16MB'");
    expect(JSON.stringify(await raw(sql))).toBe(before);
  } finally {
    await pg.exec("ROLLBACK");
  }
  expect(
    (await pg.query<{ work_mem: string }>("SHOW work_mem")).rows[0].work_mem,
  ).toBe(setting);
});

it("counts exact reviewed stock only while its approval and engine evidence are present", async () => {
  const rows = stockManifest.entries.slice(0, 3).map((entry, i) => ({
    id: uuid(1000 + i),
    unit_id: entry.unit.id,
    difficulty: entry.difficulty,
    family_key: entry.familyKey,
    external_id: i === 2 ? `mcq-stock-${"0".repeat(64)}` : entry.id,
    question_type: "객관식",
    actual_format: "multiple_choice",
    actual_format_version: ACTUAL_FORMAT_VERSION,
    source: "manual",
    pool: "shared",
    answer: "①",
    direct_use_allowed: true,
    review_status: i === 1 ? "pending" : "approved",
  }));
  const where = { AND: [problemEligibleWhere(), engineProblemWhere] };
  const predicate = questionPredicateSql(where);
  const ids = async () =>
    (
      await pg.query(
        `SELECT p.id FROM problem p WHERE ${predicate.text}`,
        predicate.values,
      )
    ).rows;
  const counts = async () =>
    (await raw(questionCountsSql(where, [], "multiple_choice", formats)!)).find(
      (bucket) => bucket.axis === "all",
    )?.available ?? 0;

  await pg.exec("BEGIN");
  try {
    await pg.query(
      "INSERT INTO problem SELECT * FROM jsonb_populate_recordset(NULL::problem,$1::jsonb)",
      [JSON.stringify(rows)],
    );
    await pg.exec(
      "INSERT INTO problem_metadata SELECT id, 'engine' FROM problem WHERE source_material_id IS NULL",
    );
    expect(await ids()).toEqual([{ id: rows[0].id }]);
    expect(await counts()).toBe(1);
    await pg.query("DELETE FROM problem_metadata WHERE problem_id=$1", [
      rows[0].id,
    ]);
    expect(await ids()).toEqual([]);
    expect(await counts()).toBe(0);
  } finally {
    await pg.exec("ROLLBACK");
  }
});

// 같은 글을 여섯 번째 부를 때부터 PostgreSQL 은 값을 모르는 계획을 쓴다. 그때 형식 모음(운영 6,717개)을
// 문항마다 다시 풀면 50배 넘게 느려진다(2026-12-26 리뷰) — 한 번만 풀어 두는지 계획으로 본다.
it("parses the known formats once even under a generic plan", async () => {
  const known = new Map(rows.map((row) => [row.id, row.actual_format]));
  const where = { pool: "shared" as const };
  const literal = (value: unknown): string =>
    Array.isArray(value)
      ? `ARRAY[${value.map(literal).join(",")}]::text[]`
      : typeof value === "string"
        ? `'${value.replaceAll("'", "''")}'`
        : String(value);
  // Prisma 는 글 값을 text 로 보낸다(`prismaPglite.ts`) — jsonb 로 풀리는 것은 서버 안에서다.
  const type = (value: unknown) =>
    Array.isArray(value)
      ? "text[]"
      : typeof value === "number"
        ? "bigint"
        : typeof value === "boolean"
          ? "boolean"
          : "text";
  const reads: Prisma.Sql[] = [
    questionCountsSql(where, ["unit", "family"], "short_answer", known)!,
    questionPageSql(
      where,
      [{ problemCode: "asc" }, { id: "asc" }],
      true,
      "short_answer",
      0,
      20,
      known,
    )!,
  ];
  await pg.exec("SET plan_cache_mode = force_generic_plan");
  try {
    for (const sql of reads) {
      await pg.exec(
        `PREPARE known_formats(${sql.values.map(type).join(",")}) AS ${sql.text}`,
      );
      const { rows: lines } = await pg.query<{ "QUERY PLAN": string }>(
        `EXPLAIN (VERBOSE, COSTS OFF) EXECUTE known_formats(${sql.values.map(literal).join(",")})`,
      );
      await pg.exec("DEALLOCATE known_formats");
      const lookups = lines
        .map((line) => line["QUERY PLAN"])
        .filter((line) => line.includes("->>"));
      expect(lookups.length).toBeGreaterThan(0);
      expect(lookups.filter((line) => /::jsonb\)? ->>/.test(line))).toEqual([]);
    }
  } finally {
    await pg.exec("RESET plan_cache_mode");
  }
  // 찾아 둔 형식이 칸에 적힌 것과 같으면 셈도 같다
  const count = async (map: ReadonlyMap<string, string>) =>
    raw(questionCountsSql(where, ["unit", "family"], "short_answer", map)!);
  expect(await count(known)).toEqual(await count(new Map()));
});
