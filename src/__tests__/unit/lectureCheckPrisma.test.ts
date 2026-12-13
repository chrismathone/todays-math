// @vitest-environment node
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PrismaClient, type Prisma, type Problem } from "@prisma/client";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { requireAccessibleProblem } from "@/lib/ownership";
import { scopeProblemWhere } from "@/lib/problemVisibility";
import {
  generalBankWhere,
  problemEligibleWhere,
} from "@/lib/problemEligibility";
import {
  NON_LECTURE_PROBLEM_SQL,
  NON_LECTURE_ROW_SQL,
} from "@/lib/problem/lectureCheck";
import { requireTransformOrigin } from "@/lib/problem/transformOrigin";
import { questionPredicateSql } from "@/lib/problem/questionCountSql";

const findProblem = vi.hoisted(() =>
  vi.fn<
    (args: Prisma.ProblemFindUniqueArgs) => Promise<Partial<Problem> | null>
  >(),
);
vi.mock("@/lib/db", () => ({
  db: { problem: { findUnique: findProblem }, $queryRaw: vi.fn() },
}));

const pg = new PGlite();
const statements: string[] = [];
// Prisma 6의 실제 PostgreSQL 엔진이 만든 문장과 인자를 바꾸지 않고 PGlite에 건넨다.
// 이 시험에서 읽는 열은 UUID와 글자뿐이다. 외부 연결이나 쓰기 경로가 없다.
const info = {
  provider: "postgres",
  adapterName: "lecture-check-pglite",
} as const;
const unsupported = async (): Promise<never> => {
  throw new Error("읽기만 허용합니다.");
};
const adapter: NonNullable<Prisma.PrismaClientOptions["adapter"]> = {
  ...info,
  async connect() {
    return {
      ...info,
      async queryRaw({ sql, args }) {
        statements.push(sql);
        const { fields, rows } = await pg.query<Record<string, unknown>>(
          sql,
          args,
        );
        return {
          columnNames: fields.map((f) => f.name),
          columnTypes: fields.map(({ dataTypeID }) => {
            // PostgreSQL OID → Prisma ColumnTypeEnum
            if (dataTypeID === 2950) return 15; // uuid
            if (dataTypeID === 25) return 7; // text
            throw new Error("예상하지 않은 결과 열입니다.");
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
const client = new PrismaClient({ adapter });
const uuid = (i: number) =>
  "00000000-0000-4000-8000-" + String(i).padStart(12, "0");
const key = (id: string, version = "a") =>
  `lecture:${id}:1:${version.repeat(24)}`;

beforeAll(async () => {
  await pg.exec(`CREATE TYPE problem_pool AS ENUM ('private', 'shared');
    CREATE TYPE review_status AS ENUM ('approved', 'pending', 'rejected');
    CREATE TABLE problem (
      id uuid PRIMARY KEY, problem_code text, unit_id uuid, created_at timestamp,
      pool problem_pool, review_status review_status, answer text, direct_use_allowed boolean,
      external_id text, family_key text, origin_problem_id uuid
    )`);
  const data: [
    number,
    string | null,
    string | null,
    number?,
    boolean?,
    boolean?,
  ][] = [
    [1, null, null],
    [2, "ext:1", "fam"],
    [3, key("x"), key("x") + "a".repeat(40), undefined, true, true],
    [4, key("y"), null],
    [5, null, key("x") + "a".repeat(40)],
    [6, null, "other", 3],
    [7, null, null, 1],
    [8, null, null, 4],
    [9, "textbook:abc", "fam2"],
    [10, null, null, undefined, false, true],
    [11, null, null, 12],
    [12, null, key("z")],
    [13, "Lecture:upper", null],
    [14, "lectureX:1", null],
    [15, null, null, 6],
  ];
  for (const [i, external, family, parent, hidden, locked] of data)
    await pg.query(
      `INSERT INTO problem VALUES ($1, $2, $3, to_timestamp($4), $5, 'approved', '1', $6, $7, $8, $9)`,
      [
        uuid(i),
        String(i).padStart(2, "0"),
        uuid(100),
        i,
        hidden ? "private" : "shared",
        !locked,
        external,
        family,
        parent ? uuid(parent) : null,
      ],
    );
}, 60_000);
afterAll(async () => {
  await client.$disconnect();
  await pg.close();
});

async function prismaCodes(where: Prisma.ProblemWhereInput) {
  const rows = await client.problem.findMany({
    where,
    orderBy: { problemCode: "asc" },
    select: { problemCode: true },
  });
  return rows.map((r) => Number(r.problemCode));
}
async function sqlCodes(predicate: string, values: unknown[] = []) {
  const result = await pg.query<{ code: string }>(
    "SELECT problem_code AS code FROM problem p WHERE p.pool='shared' AND " +
      predicate +
      " ORDER BY problem_code",
    values,
  );
  return result.rows.map((r) => Number(r.code));
}
it("실제 Prisma와 교재 SQL은 직접 부모의 외부 키 또는 문항류 하나만 강의여도 막는다", async () => {
  const expected = [1, 2, 7, 9, 10, 13, 14, 15];
  expect(await prismaCodes(generalBankWhere("selected"))).toEqual(expected);
  expect(statements.at(-1)).toContain("origin_problem_id");
  expect(await sqlCodes(NON_LECTURE_PROBLEM_SQL)).toEqual(expected);
  expect(await prismaCodes(problemEligibleWhere("selected"))).toEqual(
    expected.filter((i) => i !== 10),
  );
});

it("대량 목록과 개수는 자기 표지 두 개만 검사하며 부모 표를 읽지 않는다", async () => {
  const expected = [1, 2, 6, 7, 8, 9, 10, 11, 13, 14, 15];
  for (const [where, codes] of [
    [generalBankWhere(), expected],
    [problemEligibleWhere(), expected.filter((i) => i !== 10)],
  ] as const) {
    expect(await prismaCodes(where)).toEqual(codes);
    expect(statements.at(-1)).not.toMatch(/JOIN|origin_problem_id/i);
    const predicate = questionPredicateSql(where);
    expect(predicate.text).not.toMatch(/origin_problem_id/);
    expect(await sqlCodes(predicate.text, predicate.values)).toEqual(codes);
  }
  expect(NON_LECTURE_ROW_SQL).not.toContain("origin_problem_id");
  expect(await sqlCodes(NON_LECTURE_ROW_SQL)).toEqual(expected);
});

it("공용 풀 경계가 원본을 숨겨도 수정은 전용 문구로 거절하고 조회와 없는 ID는 404로 둔다", async () => {
  const id = uuid(3);
  const visible = await client.problem.findUnique({
    where: scopeProblemWhere("findUnique", {
      id,
    }) as Prisma.ProblemWhereUniqueInput,
    select: { id: true },
  });
  expect(visible).toBeNull();
  findProblem.mockResolvedValue(null);
  const read = vi
    .spyOn(db, "$queryRaw")
    .mockImplementation(
      (async (query: Prisma.Sql) =>
        (await pg.query(query.text, query.values)).rows) as typeof db.$queryRaw,
    );
  try {
    const hidden = await requireAccessibleProblem(id, "교사");
    expect(!hidden.ok && hidden.response.status).toBe(404);
    expect(read).not.toHaveBeenCalled();
    const locked = await requireAccessibleProblem(id, "교사", "edit");
    expect(!locked.ok && locked.response.status).toBe(403);
    expect(!locked.ok && (await locked.response.json()).error.message).toBe(
      "강의 확인 문제는 여기서 고칠 수 없습니다.",
    );
    const missing = await requireAccessibleProblem(uuid(101), "교사", "edit");
    expect(!missing.ok && missing.response.status).toBe(404);
  } finally {
    findProblem.mockReset();
    read.mockRestore();
  }
});

it("운영 점검 한 문장으로 부모·풀린 행·여러 판·비공개 대표 문항류를 따로 센다", async () => {
  const query = readFileSync("scripts/import/lectureChecks/audit.sql", "utf8");
  const result = await pg.exec(query);
  expect(result).toHaveLength(1);
  expect(result[0].rows).toEqual([
    {
      lecture_rows: 4,
      lecture_children: 3,
      unlocked_lecture_rows: 3,
      multi_edition_lectures: 0,
      private_main_shared_variant_families: 1,
    },
  ]);
  await pg.transaction(async (tx) => {
    await tx.query(
      `INSERT INTO problem (id, problem_code, unit_id, created_at, pool, direct_use_allowed, external_id)
      VALUES ($1,'16',$2,now(),'private',true,$3), ($4,'17',$2,now(),'shared',false,$5),
             ($6,'18',$2,now(),'private',false,$7)`,
      [
        uuid(16),
        uuid(100),
        key("x", "b"),
        uuid(17),
        key("x", "c"),
        uuid(18),
        key("y", "b"),
      ],
    );
    expect((await tx.query(query)).rows).toEqual([
      {
        lecture_rows: 7,
        lecture_children: 3,
        unlocked_lecture_rows: 5,
        multi_edition_lectures: 2,
        private_main_shared_variant_families: 1,
      },
    ]);
    await tx.rollback();
  });
});

it("대표 판정 SQL이 공용 풀 밖의 일반 001도 구분해 본문 조회 전에 403으로 거절한다", async () => {
  await pg.transaction(async (tx) => {
    // 기존 02보다 먼저 만들어진 일반 01을 같은 단원·문항류에 둔다.
    await tx.query(
      `INSERT INTO problem (id, unit_id, family_key, created_at, pool)
       VALUES ($1, $2, 'fam', to_timestamp(0), 'private')`,
      [uuid(16), uuid(100)],
    );
    findProblem.mockImplementation(async ({ where }) => {
      const visible = scopeProblemWhere("findUnique", where);
      const result = await tx.query<
        Pick<Problem, "id" | "unitId" | "familyKey" | "createdAt" | "pool">
      >(
        `SELECT id, unit_id AS "unitId", family_key AS "familyKey", created_at AS "createdAt", pool
         FROM problem WHERE id = $1 AND pool = $2`,
        [visible.id, visible.pool],
      );
      return result.rows[0] ?? null;
    });
    const read = vi
      .spyOn(db, "$queryRaw")
      .mockImplementation(
        (async (query: Prisma.Sql) =>
          (await tx.query(query.text, query.values))
            .rows) as typeof db.$queryRaw,
      );
    try {
      const origin = await requireTransformOrigin(uuid(2), "교사");
      expect(!origin.ok && origin.response.status).toBe(403);
      expect(!origin.ok && (await origin.response.json()).error.message).toBe(
        "이 문항류의 대표 문항이 비공개라 변형할 수 없습니다.",
      );
      expect(findProblem).toHaveBeenCalledExactlyOnceWith({
        where: { id: uuid(2) },
      });
    } finally {
      read.mockRestore();
      findProblem.mockReset();
      await tx.rollback();
    }
  });
});
