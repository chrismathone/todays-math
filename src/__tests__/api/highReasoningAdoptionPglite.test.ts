// @vitest-environment node
/**
 * 고등 원작이 실제 길을 지나는지 메모리 PostgreSQL(PGlite)에서 본다. 운영 DB 는 쓰지 않는다.
 * 엔진 생성 → 적재 준비 → 검수 대기 → 승인 → 출제 자격(Prisma 조건 · 교재 SQL · 문제은행 컴파일러).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { PrismaClient, type Prisma } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { bindPrismaPglite } from "../helpers/prismaPglite";
import { type Db, openTextbookDb } from "../helpers/textbookPglite";
import { insertTeacher } from "../helpers/textbookServerWorld";

const local = vi.hoisted(() => ({ transaction: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: { $transaction: local.transaction } }));
vi.mock("@/lib/errorLog/record", () => ({ recordErrorLog: vi.fn() }));

import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";
import {
  highReasoningAdoptionRequestSchema,
  type HighReasoningAdoptionRequest,
} from "@/contracts/reasoningAdoption.contract";
import { reasoningChecksFor } from "@/lib/examStudy/adoptReasoningCore";
import { storeReasoningAdoption } from "@/lib/examStudy/adoptReasoningStore";
import { HIGH_REASONING_STUDY_FAMILIES } from "@/lib/examStudy/families/reasoning/high";
import { highLesson } from "@/lib/examStudy/families/reasoning/high/curriculum";
import { highReasoningTargets } from "@/lib/examStudy/families/reasoning/high/targets";
import { sha256 } from "@/lib/examStudy/identity";
import { generate } from "@/lib/examStudy/serve";
import { ACTUAL_FORMAT_VERSION } from "@/lib/problem/actualFormat";
import {
  ENGINE_PROBLEM_SQL,
  engineProblemWhere,
  engineProvenanceWith,
  type HighEngineEntry,
} from "@/lib/problem/engineProvenance";
import { NON_LECTURE_ROW_SQL } from "@/lib/problem/lectureCheck";
import { questionPredicateSql } from "@/lib/problem/questionCountSql";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { problemIneligibleCode } from "@/lib/problemEligibility";
import { TEXTBOOK_BANK_ROW_SQL } from "@/lib/textbook/server/bankSource";

const { isReasoningRecipe, prepareReasoningAdoption } = reasoningChecksFor(
  HIGH_REASONING_STUDY_FAMILIES,
);
const families = HIGH_REASONING_STUDY_FAMILIES;
const IDS = families.map((f) => f.id);
let pg: Db;
let teacherId: string;

type Row = {
  id: string;
  external_id: string;
  family_key: string;
  unit_id: string;
  difficulty: HighEngineEntry["difficulty"];
  problem_code: string;
  review_status: string;
  section: string;
} & Record<string, unknown>;
const bank = async () =>
  (
    await pg.query<Row>(
      `SELECT p.*, u.section, u.grade FROM problem p JOIN unit u ON u.id = p.unit_id ORDER BY p.external_id`,
    )
  ).rows;

beforeAll(async () => {
  pg = await openTextbookDb();
  await pg.exec(
    readFileSync(
      "supabase/migrations/20261018063016_question_group_identity.sql",
      "utf8",
    ),
  );
  teacherId = (await insertTeacher(pg)).id;
  await pg.query(
    `INSERT INTO unit (id, grade, chapter, section, order_index, problem_code_prefix)
    SELECT gen_random_uuid(), grade, chapter, section, "orderIndex", prefix
    FROM jsonb_to_recordset($1::jsonb) AS u(grade text, chapter text, section text, "orderIndex" int, prefix text)`,
    [
      JSON.stringify(
        buildUnitCodePrefixes(CURRICULUM_UNITS).filter(
          (u) => u.grade === "공통수학1",
        ),
      ),
    ],
  );
  local.transaction.mockImplementation(
    (run: (tx: unknown) => Promise<unknown>) =>
      pg.transaction((tx) =>
        run({
          $queryRaw: (sql: Prisma.Sql) =>
            bindPrismaPglite(tx).query(sql.text, sql.values),
          $executeRaw: async (sql: Prisma.Sql) => {
            await bindPrismaPglite(tx).query(sql.text, sql.values);
          },
        }),
      ),
  );
}, 120_000);
afterAll(async () => {
  await pg?.close();
});

async function preview(seed: number, familyIds = IDS) {
  const current = await generate(
    new Request("http://localhost/pilot"),
    {
      course: "공통수학1",
      familyIds,
      seed,
      count: familyIds.length,
      format: "서술형",
      maxPerFamily: 1,
    },
    families,
  );
  const input: HighReasoningAdoptionRequest =
    highReasoningAdoptionRequestSchema.parse({
      recipe: current.recipe,
      expectedDigest: current.digest,
      itemIds: current.questions.map((q) => q.id),
    });
  return { current, input };
}

/** 실제 Prisma 엔진이 만든 문장을 PGlite 에서 읽기만 한다. */
function prismaReader() {
  const info = { provider: "postgres", adapterName: "high-pglite" } as const;
  const unsupported = async (): Promise<never> => {
    throw new Error("읽기만 허용합니다.");
  };
  const adapter: NonNullable<Prisma.PrismaClientOptions["adapter"]> = {
    ...info,
    async connect() {
      return {
        ...info,
        async queryRaw({ sql, args }) {
          const { fields, rows } = await pg.query<Record<string, unknown>>(
            sql,
            args,
          );
          return {
            columnNames: fields.map((f) => f.name),
            columnTypes: fields.map(({ dataTypeID }) => {
              if (dataTypeID !== 2950) throw new Error("예상하지 않은 열");
              return 15 as const;
            }),
            rows: rows.map((row) => fields.map((f) => row[f.name])),
          };
        },
        executeRaw: unsupported,
        executeScript: unsupported,
        startTransaction: unsupported,
        async dispose() {},
      };
    },
  };
  return new PrismaClient({ adapter });
}

it("다른 학년 요청이나 운영 등록부로는 고등 유형을 만들지 못한다", async () => {
  const { current, input } = await preview(3);
  expect(isReasoningRecipe(input.recipe)).toBe(true);
  await expect(
    generate(new Request("http://localhost/pilot"), {
      course: "공통수학1",
      familyIds: [IDS[0]],
      seed: 1,
      count: 1,
      format: "서술형",
      maxPerFamily: 1,
    }),
  ).rejects.toThrow();
  expect(() =>
    prepareReasoningAdoption(
      { ...input, expectedDigest: "0".repeat(64) },
      current,
    ),
  ).toThrow("생성 결과가 달라졌습니다.");
  const changed = structuredClone(current);
  changed.questions[0].answer = changed.questions[1].answer;
  expect(() => prepareReasoningAdoption(input, changed)).toThrow(
    "문항 검산에 실패했습니다.",
  );
});

describe("생성에서 출제 자격까지", () => {
  it("여덟 유형의 모든 조건이 검수 대기로 한 번만 들어가고 승인 뒤에도 등록된 행만 엔진 문항이다", async () => {
    const size = Math.max(
      ...families.map((f) =>
        f.paramDomain.kind === "finite" ? f.paramDomain.size : 0,
      ),
    );
    const manifest: unknown[] = [];
    let created = 0;
    for (let seed = 0; seed < size; seed++) {
      const { current, input } = await preview(seed);
      expect(current).toMatchObject({ status: "complete", deliveredCount: 8 });
      const rows = prepareReasoningAdoption(input, current);
      const result = await storeReasoningAdoption(teacherId, rows);
      expect(result.created + result.existing).toBe(8);
      created += result.created;
      manifest.push({
        request: input,
        expected: rows.map((row) => ({
          familyKey: row.familyKey,
          stockId: row.externalId,
          lessonKey: Object.values(row.unit).join("::"),
          difficulty: row.difficulty,
          preparedRowDigest: sha256(row),
        })),
      });
    }
    const total = families.reduce(
      (n, f) => n + (f.paramDomain.kind === "finite" ? f.paramDomain.size : 0),
      0,
    );
    const pending = await bank();
    expect([created, pending.length]).toEqual([total, total]);

    const { current, input } = await preview(0);
    const again = prepareReasoningAdoption(input, current);
    expect(await storeReasoningAdoption(teacherId, again)).toEqual({
      created: 0,
      existing: 8,
    });
    for (const [index, item] of current.questions.entries()) {
      const row = pending.find(
        (r) => r.external_id === again[index].externalId,
      )!;
      const target = highReasoningTargets[item.familyId];
      expect(row).toMatchObject({
        source: "manual",
        pool: "shared",
        review_status: "pending",
        question_type: "서술형",
        actual_format: "descriptive",
        actual_format_version: ACTUAL_FORMAT_VERSION,
        grade: "공통수학1",
        section: highLesson(target.lesson).section,
        difficulty: item.difficulty,
        content: item.content,
        answer: item.answer,
        solution: serializeNativeSolution(item.solution, item.rubric!),
      });
      expect(row.problem_code.startsWith(target.lesson)).toBe(true);
      const { rows } = await pg.query<{
        provenance: string;
        ability_domain: string;
        content_domain: string | null;
        details: {
          achievementStandards: string[];
          conceptLinks: { id: string; role: string }[];
          rubric: unknown;
        };
      }>("SELECT * FROM problem_metadata WHERE problem_id = $1::uuid", [
        row.id,
      ]);
      expect(rows[0]).toMatchObject({
        provenance: "engine",
        ability_domain: "reasoning",
        content_domain: null,
      });
      expect(rows[0].details.achievementStandards).toEqual(target.standards);
      expect(rows[0].details.rubric).toEqual(item.rubric);
      expect(
        rows[0].details.conceptLinks
          .filter((c) => c.role === "target")
          .map((c) => c.id),
      ).toEqual(target.concepts);
      expect(
        rows[0].details.conceptLinks.some((c) => c.role === "prerequisite"),
      ).toBe(true);
    }

    const entries: HighEngineEntry[] = pending.map((row) => ({
      externalId: row.external_id,
      familyKey: row.family_key,
      unitId: row.unit_id,
      difficulty: row.difficulty,
      questionType: "서술형",
    }));
    // 절반만 등록한 것으로 두어, 같은 유형이라도 등록하지 않은 행은 자격이 없음을 본다.
    const listed = entries.filter((_, i) => i % 2 === 0);
    const pilot = engineProvenanceWith(listed);
    const client = prismaReader();
    const ids = async (sql: string, values: unknown[] = []) =>
      (
        await pg.query<{ id: string }>(
          `SELECT p.id FROM problem p WHERE ${sql} ORDER BY p.id`,
          values,
        )
      ).rows.map((r) => r.id);
    const byPrisma = async (where: Prisma.ProblemWhereInput) =>
      (
        await client.problem.findMany({
          where,
          orderBy: { id: "asc" },
          select: { id: true },
        })
      ).map((r) => r.id);
    const agree = async (expected: string[]) => {
      const compiled = questionPredicateSql(pilot.where);
      const textbook = `(${NON_LECTURE_ROW_SQL} AND ${pilot.sql})`;
      expect(await ids(pilot.sql)).toEqual(expected);
      expect(await ids(textbook)).toEqual(expected);
      expect(await ids(compiled.text, compiled.values)).toEqual(expected);
      expect(await byPrisma(pilot.where)).toEqual(expected);
      const production = questionPredicateSql(engineProblemWhere);
      expect(await ids(ENGINE_PROBLEM_SQL)).toEqual([]);
      expect(await ids(TEXTBOOK_BANK_ROW_SQL)).toEqual([]);
      expect(await ids(production.text, production.values)).toEqual([]);
      expect(await byPrisma(engineProblemWhere)).toEqual([]);
    };
    const keys = new Set(listed.map((e) => e.externalId));
    const expected = pending
      .filter((r) => keys.has(r.external_id))
      .map((r) => r.id)
      .sort();
    try {
      await agree(expected);
      const asProblem = (row: Row) =>
        Object.fromEntries(
          Object.entries(row).map(([k, v]) => [
            k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase()),
            v,
          ]),
        ) as Parameters<typeof problemIneligibleCode>[0];
      expect(pending.map((r) => problemIneligibleCode(asProblem(r)))).toEqual(
        pending.map(() => "notApproved"),
      );
      await pg.exec("UPDATE problem SET review_status = 'approved'");
      const approved = await bank();
      expect(approved.map((r) => problemIneligibleCode(asProblem(r)))).toEqual(
        approved.map(() => null),
      );
      await agree(expected);
      // 등록 뒤 차시, 난이도, 유형 키, 엔진 근거 가운데 하나라도 달라지면 자격을 잃는다.
      const [first, second, third, fourth] = expected;
      const other = pending.find((r) => r.section !== pending[0].section)!;
      const row = (id: string) => pending.find((r) => r.id === id)!;
      await pg.query(
        `UPDATE problem SET difficulty = $2::difficulty WHERE id = $1::uuid`,
        [first, row(first).difficulty === "심화상" ? "심화중" : "심화상"],
      );
      await pg.query(
        `UPDATE problem SET family_key = 'reasoning:reasoning-h1-other' WHERE id = $1::uuid`,
        [second],
      );
      await pg.query(
        `DELETE FROM problem_metadata WHERE problem_id = $1::uuid`,
        [third],
      );
      await pg.query(
        `UPDATE problem SET unit_id = $2::uuid WHERE id = $1::uuid`,
        [
          fourth,
          row(fourth).unit_id === other.unit_id
            ? pending.find((r) => r.unit_id !== other.unit_id)!.unit_id
            : other.unit_id,
        ],
      );
      await agree(expected.slice(4));
    } finally {
      await client.$disconnect();
    }
    const out = process.env.HIGH_PILOT_MANIFEST;
    if (out)
      writeFileSync(
        out,
        JSON.stringify(
          {
            store: "in-memory PGlite",
            course: "공통수학1",
            families: families.map((f) => ({ id: f.id, version: f.version })),
            pending: total,
            requests: manifest,
          },
          null,
          2,
        ) + "\n",
      );
  }, 180_000);
});
