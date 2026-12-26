// @vitest-environment node
/**
 * 시험지 만들기 «출제 범위 불러오기» — 미리 센 단원별 수(2026-12-22 · 계획 문서
 * docs/planning/tracks/reports/bank-scope-counts-precompute-20261222.md).
 *
 * DB 는 PGlite(저장소의 마이그레이션 사슬 전부 + 운영의 문항 묶음 열쇠 마이그레이션) 위의 **실제 Prisma 엔진**이다
 * (20번 교훈 2026-11-25 «PGlite 초록 뒤 운영에서 500» — 손으로 쓴 SQL 이 운영과 같은 인자 형으로 간다).
 *
 * 견주는 것은 늘 «같은 DB 의 옛 길 응답»(`BANK_SCOPE_COUNTS=off`)이다 — 기대값을 손으로 적지 않는다.
 * 쓰기마다(적재 · 잠금 · 검수 상태 · 지움 · 비공개 · 단원 옮김 · 문항류 · 메타데이터) 새로 고치기 **전**(표지가
 * 남아 산 셈으로)과 **뒤**(저장 집계로)를 둘 다 견준다.
 *
 * 🔴 PGlite 는 연결이 하나다 — 새로 고치기 둘이 겹치는 잠금 경합은 여기서 못 잰다(계획 문서 §4.4).
 */
import { readFileSync } from "node:fs";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => {
  // 운영처럼 승인 표로 판정한다. 정확 목록 전체를 수백 번 파싱하면 PGlite의 첫 비교부터 시간 제한을 넘긴다.
  vi.stubEnv("ENGINE_APPROVAL_TABLE", "on");
  return {
    client: null as unknown,
    after: [] as (() => Promise<unknown>)[],
  };
});
vi.mock("@/lib/db", () => ({
  get db() {
    return state.client;
  },
}));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (run: () => Promise<unknown>) => {
    state.after.push(run);
  },
}));

import {
  bankScopePredicateVersion,
  bankScopeVersion,
  BANK_SCOPE_COUNT_SCOPES,
  matchBankScope,
  refreshBankScopeCounts,
} from "@/lib/bankScopeCounts";
import { loadQuestionScopeCounts } from "@/lib/bankSourceQuestions";
import { ACTUAL_FORMAT_VERSION } from "@/lib/problem/actualFormat";
import { ENGINE_FAMILY_PREFIXES } from "@/lib/problem/provenance";
import { loadUnifiedBankCurriculum } from "@/lib/unifiedPreview";
import { pglitePrisma } from "../helpers/pglitePrisma";
import { type Db, openTextbookDb, uuid } from "../helpers/textbookPglite";

const ENGINE = `${ENGINE_FAMILY_PREFIXES[0]}`;
const MIGRATION = "20261222120000_bank_scope_counts";
const context = { recentProblemIds: async () => [] as string[] };

let prefix = 7000;
async function addUnit(pg: Db, grade: string, chapter: string) {
  const id = uuid();
  await pg.query(
    `INSERT INTO "unit" ("id", "grade", "chapter", "section", "order_index", "problem_code_prefix")
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [id, grade, chapter, `소단원-${id.slice(0, 6)}`, prefix, `J2${prefix++}`],
  );
  return id;
}

interface Row {
  unit: string;
  family?: string | null;
  group?: string | null;
  format?: string | null;
  review?: string;
  locked?: boolean;
  source?: string;
  pool?: string;
}
const rowValues = (row: Row, n: number) => [
  uuid(),
  row.unit,
  row.source ?? "manual",
  `문항 본문 ${n}`,
  row.family === undefined ? `${ENGINE}fam-${n % 5}` : row.family,
  row.group ?? null,
  row.format === undefined ? "short_answer" : row.format,
  row.format === null ? null : ACTUAL_FORMAT_VERSION,
  row.format === null ? null : "a".repeat(64),
  row.review ?? "approved",
  !row.locked,
  row.pool ?? "shared",
];
let counter = 0;
/** 한 문장으로 여러 행을 넣는다(은행 적재가 그렇게 쓴다). */
async function insertRows(pg: Db, rows: Row[]) {
  const values: unknown[] = [];
  const tuples = rows.map((row) => {
    const base = values.length;
    values.push(...rowValues(row, counter++));
    const p = (i: number) => `$${base + i}`;
    return `(${p(1)}::uuid, ${p(2)}::uuid, ${p(3)}::problem_source, '기본', '단답형', ${p(4)}, '3', now(),
      ${p(5)}, ${p(6)}, ${p(7)}, ${p(8)}, ${p(9)}, ${p(10)}::review_status, ${p(11)}::boolean, ${p(12)}::problem_pool)`;
  });
  await pg.query(
    `INSERT INTO "problem" ("id", "unit_id", "source", "difficulty", "problem_type", "content", "answer", "updated_at",
       "family_key", "question_group_key", "actual_format", "actual_format_version", "actual_format_digest",
       "review_status", "direct_use_allowed", "pool")
     VALUES ${tuples.join(",\n")}`,
    values,
  );
}

let pg: Db;
let prisma: { client: PrismaClient; statements: string[] };
const units: Record<string, string> = {};

async function curriculum(query: string) {
  return loadUnifiedBankCurriculum(
    new URLSearchParams(
      `identity=question&view=curriculum&engineOnly=1&sourceGroup=engine&availability=1${query}`,
    ),
    context,
  );
}
async function scopeCounts(ids: string[], families: boolean, extra = "") {
  const response = await loadQuestionScopeCounts(
    new URLSearchParams(
      `identity=question&view=scope-counts&engineOnly=1&sourceGroup=engine&unitIds=${ids.join(",")}${families ? "&families=1" : ""}${extra}`,
    ),
    context,
  );
  const sorted = (record: Record<string, number>) =>
    Object.fromEntries(
      Object.entries(record).sort(([a], [b]) => a.localeCompare(b)),
    );
  return {
    unitCounts: sorted(response.unitCounts),
    unitFamilies: sorted(response.unitFamilies),
  };
}
/** 화면이 범위 탐색에서 부르는 응답 전부 — 학년 목록 · 학년마다 대단원 · 단원 묶음마다(문항류 켬/끔) */
async function responses() {
  const all = Object.values(units);
  const out: Record<string, unknown> = {
    grades: (await curriculum("")).gradeCounts,
    중1: (await curriculum("&grade=중1")).chapterCounts,
    중2: (await curriculum("&grade=중2")).chapterCounts,
    없는학년: (await curriculum("&grade=고3")).chapterCounts,
  };
  for (const [name, ids] of Object.entries({
    a: [units.a1!, units.a2!],
    b: [units.b1!],
    c: [units.c1!],
    all,
    upper: all.map((id) => id.toUpperCase()),
    empty: [units.empty!],
  }))
    for (const families of [false, true])
      out[`${name}:${families}`] = await scopeCounts(ids, families);
  return out;
}
async function legacy() {
  process.env.BANK_SCOPE_COUNTS = "off";
  try {
    return await responses();
  } finally {
    delete process.env.BANK_SCOPE_COUNTS;
  }
}
/** 새 길의 응답과 그 사이에 엔진이 보낸 SQL */
async function current() {
  const from = prisma.statements.length;
  const value = await responses();
  return { value, sql: prisma.statements.slice(from) };
}
const counted = (sql: string[]) => sql.some((s) => s.includes("candidates"));
const dirtyUnits = async () =>
  (
    await pg.query<{ unit_id: string }>(
      `SELECT DISTINCT unit_id::text FROM bank_scope_dirty_unit`,
    )
  ).rows
    .map((r) => r.unit_id)
    .sort();

/** 응답 뒤에 예약된 새로 고치기를 돌린다(프로세스 안 «예약됨» 표시도 풀린다). 몇 개였나를 돌려준다. */
async function drainAfter() {
  const runs = state.after.splice(0);
  for (const run of runs) await run();
  return runs.length;
}

async function expectSameAsLegacy() {
  const old = await legacy();
  const now = await current();
  expect(now.value).toEqual(old);
  return now;
}

beforeAll(async () => {
  pg = await openTextbookDb();
  await pg.exec(
    readFileSync(
      "supabase/migrations/20261018063016_question_group_identity.sql",
      "utf8",
    ),
  );
  prisma = pglitePrisma(pg, "bank-scope-counts");
  state.client = prisma.client;
  units.a1 = await addUnit(pg, "중1", "수와 연산");
  units.a2 = await addUnit(pg, "중1", "수와 연산");
  units.b1 = await addUnit(pg, "중1", "문자와 식");
  units.c1 = await addUnit(pg, "중2", "유리수");
  units.empty = await addUnit(pg, "중2", "빈 단원");
  await insertRows(pg, [
    ...Array.from({ length: 12 }, () => ({ unit: units.a1! })),
    // 한 문항의 두 표현: 하나는 잠김 — 문항은 1, 출제 가능도 1
    { unit: units.a1!, group: "q-a1-1", family: `${ENGINE}g-1` },
    { unit: units.a1!, group: "q-a1-1", family: `${ENGINE}g-1`, locked: true },
    // 형식 미상은 출제 가능이 아니다 · 문항류 키가 빈 행은 혼자 갈래
    { unit: units.a2!, format: "unknown" },
    { unit: units.a2!, family: "  " },
    { unit: units.a2!, family: `${ENGINE}fam-x` },
    // 형식 미계산 — 분류기가 정한다(읽는 거래가 채워 쓰면 표지가 남는다)
    { unit: units.b1!, format: null },
    { unit: units.b1! },
    { unit: units.b1!, review: "pending" },
    // 범위 밖: 엔진 아님 · 교과서 · 비공개
    { unit: units.b1!, family: "legacy:x" },
    { unit: units.c1!, source: "school_textbook", family: null },
    { unit: units.c1!, pool: "private" },
    ...Array.from({ length: 5 }, () => ({ unit: units.c1! })),
  ]);
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await prisma?.client.$disconnect();
  await pg?.close();
});

describe("마이그레이션", () => {
  it("표 넷은 RLS 를 켜고 anon · authenticated 에게 아무 권한도 없다 · 트리거 여덟은 문장 단위", async () => {
    const { rows } = await pg.query<{
      relname: string;
      rls: boolean;
      anon: boolean;
      authed: boolean;
    }>(`SELECT c.relname, c.relrowsecurity AS rls,
          has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE') AS anon,
          has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE') AS authed
        FROM pg_class c WHERE c.relkind = 'r' AND c.relname LIKE 'bank_scope_%' ORDER BY 1`);
    expect(rows).toEqual(
      [
        "bank_scope_count_state",
        "bank_scope_dirty_unit",
        "bank_scope_family_count",
        "bank_scope_unit_count",
      ].map((relname) => ({ relname, rls: true, anon: false, authed: false })),
    );
    const triggers = await pg.query<{ tgname: string; statement: boolean }>(
      `SELECT tgname, (tgtype & 1) = 0 AS statement FROM pg_trigger
       WHERE tgname LIKE 'bank_scope_%' AND NOT tgisinternal ORDER BY 1`,
    );
    expect(triggers.rows).toHaveLength(8);
    expect(triggers.rows.every((t) => t.statement)).toBe(true);
    const functions = await pg.query<{ definer: boolean; config: string[] }>(
      `SELECT prosecdef AS definer, proconfig AS config FROM pg_proc
       WHERE proname IN ('note_bank_scope_problem_units', 'note_bank_scope_metadata_units')`,
    );
    expect(functions.rows).toEqual([
      { definer: true, config: ["search_path=pg_catalog"] },
      { definer: true, config: ["search_path=pg_catalog"] },
    ]);
  });
});

describe("범위 맞추기", () => {
  const match = (query: string, ignore: ("grade" | "unitIds")[] = []) =>
    matchBankScope(new URLSearchParams(query), ignore)?.key ?? null;
  it("엔진 두 조건과 정확히 같을 때만 — 문항 보기 · 부르는 쪽이 좁히는 열쇠만 더 허용", () => {
    expect(match("engineOnly=1&sourceGroup=engine")).toBe("engine");
    expect(match("sourceGroup=engine&engineOnly=1&identity=question")).toBe(
      "engine",
    );
    expect(match("engineOnly=1&sourceGroup=engine&grade=중1", ["grade"])).toBe(
      "engine",
    );
    expect(match("engineOnly=1&sourceGroup=engine&grade=중1")).toBeNull();
    expect(match("engineOnly=1&sourceGroup=engine&recent=1")).toBeNull();
    expect(match("engineOnly=1&sourceGroup=engine&difficulty=")).toBeNull();
    expect(match("engineOnly=1&sourceGroup=engine&difficulty=기본")).toBeNull();
    expect(match("engineOnly=1")).toBeNull();
    expect(match("sourceGroup=engine")).toBeNull();
    expect(match("engineOnly=1&sourceGroup=transformed")).toBeNull();
    expect(match("engineOnly=1&sourceGroup=engine&identity=row")).toBeNull();
    expect(
      match("engineOnly=1&sourceGroup=engine&sourceGroup=engine"),
    ).toBeNull();
    expect(
      match("engineOnly=1&sourceGroup=engine&unitIds=a&unitIds=b", ["unitIds"]),
    ).toBeNull();
  });

  it("셈의 정의 판 — 같은 코드면 같고, 조건이 바뀌면 다르고, 문항 표 밖을 보는 조건은 거절한다", async () => {
    const engine = BANK_SCOPE_COUNT_SCOPES[0]!;
    const version = await bankScopeVersion(engine);
    expect(version).toMatch(/^v1:[a-f0-9]{64}$/);
    expect(bankScopePredicateVersion({ source: "manual" })).not.toBe(version);
    expect(bankScopePredicateVersion({ source: "manual" })).toBe(
      bankScopePredicateVersion({ source: "manual" }),
    );
    expect(() => bankScopePredicateVersion({ unit: { grade: "중1" } })).toThrow(
      "BANK_SCOPE_PREDICATE_CROSSES_TABLES",
    );
    expect(() =>
      bankScopePredicateVersion({ sourceMaterial: { kind: "x" } }),
    ).toThrow("BANK_SCOPE_PREDICATE_CROSSES_TABLES");
    // provenance 하나만 보는 메타데이터는 트리거가 표지를 남긴다 — 허용
    expect(
      bankScopePredicateVersion({ metadata: { provenance: "engine" } }),
    ).toMatch(/^v1:/);
  });
});

describe("미리 센 수", () => {
  it("처음 세기 전에는 옛 길 그대로 · 응답 뒤 새로 고치기를 예약한다(한 번만)", async () => {
    const now = await expectSameAsLegacy();
    expect(counted(now.sql)).toBe(true);
    expect(state.after.length).toBe(1);
  });

  it("처음 세면 저장 집계로 같은 수를 내고 문항 표를 읽지 않는다", async () => {
    expect(await drainAfter()).toBe(1);
    expect(
      (await pg.query(`SELECT count(*)::int AS n FROM bank_scope_count_state`))
        .rows,
    ).toEqual([{ n: 1 }]);
    // 읽는 거래가 형식을 채워 썼으면 그 단원이 표지로 남는다 — 한 번 더 세면 깨끗하다
    await refreshBankScopeCounts();
    expect(await dirtyUnits()).toEqual([]);
    const now = await expectSameAsLegacy();
    expect(counted(now.sql)).toBe(false);
    expect(await drainAfter()).toBe(0);
    expect(await refreshBankScopeCounts()).toEqual({ status: "clean" });
  });

  const writes: {
    name: string;
    sql: () => Promise<unknown>;
    dirty: () => string[];
  }[] = [
    {
      name: "한 문장 300행 적재 — 표지는 단원마다 한 줄",
      sql: () =>
        insertRows(pg, [
          ...Array.from({ length: 200 }, () => ({ unit: units.a1! })),
          ...Array.from({ length: 100 }, () => ({ unit: units.b1! })),
        ]),
      dirty: () => [units.a1!, units.b1!],
    },
    {
      name: "잠금(direct_use_allowed)",
      sql: () =>
        pg.query(
          `UPDATE problem SET direct_use_allowed = false WHERE unit_id = $1 AND family_key = $2`,
          [units.a1, `${ENGINE}fam-1`],
        ),
      dirty: () => [units.a1!],
    },
    {
      name: "검수 상태",
      sql: () =>
        pg.query(
          `UPDATE problem SET review_status = 'pending' WHERE id IN (SELECT id FROM problem WHERE unit_id = $1 AND pool = 'shared' AND source = 'manual' AND family_key LIKE $2 ORDER BY id LIMIT 2)`,
          [units.c1, `${ENGINE}%`],
        ),
      dirty: () => [units.c1!],
    },
    {
      name: "지움",
      sql: () =>
        pg.query(
          `DELETE FROM problem WHERE id IN (SELECT id FROM problem WHERE unit_id = $1 AND question_group_key IS NULL ORDER BY id LIMIT 3)`,
          [units.a1],
        ),
      dirty: () => [units.a1!],
    },
    {
      name: "공용 → 비공개",
      sql: () =>
        pg.query(
          `UPDATE problem SET pool = 'private' WHERE id IN (SELECT id FROM problem WHERE unit_id = $1 AND pool = 'shared' ORDER BY id LIMIT 4)`,
          [units.b1],
        ),
      dirty: () => [units.b1!],
    },
    {
      name: "단원 옮김 — 옛 단원과 새 단원 둘 다",
      sql: () =>
        pg.query(
          `UPDATE problem SET unit_id = $2 WHERE id IN (SELECT id FROM problem WHERE unit_id = $1 AND pool = 'shared' ORDER BY id LIMIT 5)`,
          [units.a1, units.c1],
        ),
      dirty: () => [units.a1!, units.c1!],
    },
    {
      name: "문항류 키 바꿈",
      sql: () =>
        pg.query(
          `UPDATE problem SET family_key = $2 WHERE unit_id = $1 AND family_key = $3`,
          [units.a1, `${ENGINE}fam-merged`, `${ENGINE}fam-2`],
        ),
      dirty: () => [units.a1!],
    },
    {
      name: "비공개 문항만 쓰면 표지가 없다",
      sql: () => insertRows(pg, [{ unit: units.c1!, pool: "private" }]),
      dirty: () => [],
    },
    {
      name: "메타데이터 provenance — 넣기",
      sql: () =>
        pg.query(
          `INSERT INTO problem_metadata (problem_id, provenance, details)
           SELECT id, 'engine', '{}'::jsonb FROM problem WHERE unit_id = $1 AND pool = 'shared' ORDER BY id LIMIT 2`,
          [units.c1],
        ),
      dirty: () => [units.c1!],
    },
    {
      name: "메타데이터의 다른 칸만 바꾸면 표지가 없다",
      sql: () =>
        pg.query(
          `UPDATE problem_metadata SET type_key = 'k' WHERE problem_id IN (SELECT id FROM problem WHERE unit_id = $1)`,
          [units.c1],
        ),
      dirty: () => [],
    },
    {
      name: "메타데이터 provenance 바꿈",
      sql: () =>
        pg.query(
          `UPDATE problem_metadata SET provenance = 'reviewed' WHERE problem_id IN (SELECT id FROM problem WHERE unit_id = $1)`,
          [units.c1],
        ),
      dirty: () => [units.c1!],
    },
    {
      name: "본문 고침(형식 무효 · 묶음 열쇠 해제 · 메타데이터 지움이 같이 돈다)",
      sql: () =>
        pg.query(
          `UPDATE problem SET content = content || ' 고침' WHERE unit_id = $1 AND question_group_key IS NOT NULL`,
          [units.a1],
        ),
      dirty: () => [units.a1!],
    },
  ];

  it.each(writes)(
    "$name — 표지가 남는 동안은 산 셈으로, 새로 고친 뒤는 저장 집계로 같은 수",
    async ({ sql, dirty }) => {
      expect(await dirtyUnits()).toEqual([]);
      await sql();
      expect(await dirtyUnits()).toEqual([...dirty()].sort());
      const live = await expectSameAsLegacy();
      expect(counted(live.sql)).toBe(dirty().length > 0);
      expect(state.after.length).toBe(dirty().length ? 1 : 0);
      const result = await refreshBankScopeCounts();
      if (dirty().length)
        expect(result).toMatchObject({
          status: "refreshed",
          scopes: [{ key: "engine", mode: "units", units: dirty().length }],
        });
      else expect(result).toEqual({ status: "clean" });
      // 예약된 것도 돈다 — 할 일이 남았으면(새로 고치는 거래가 형식을 채워 썼으면) 그것을 한다
      await drainAfter();
      expect(await dirtyUnits()).toEqual([]);
      const stored = await expectSameAsLegacy();
      expect(counted(stored.sql)).toBe(false);
      expect(await drainAfter()).toBe(0);
    },
  );

  it("셈의 정의(코드)가 바뀌면 저장 집계를 안 쓰고 옛 길 · 새로 고치기가 전부 다시 짓는다", async () => {
    await pg.query(
      `UPDATE bank_scope_count_state SET predicate_version = 'v1:old'`,
    );
    const now = await expectSameAsLegacy();
    expect(counted(now.sql)).toBe(true);
    expect(state.after.length).toBe(1);
    expect(await refreshBankScopeCounts()).toMatchObject({
      status: "refreshed",
      scopes: [{ key: "engine", mode: "full" }],
    });
    await drainAfter();
    const stored = await expectSameAsLegacy();
    expect(counted(stored.sql)).toBe(false);
  });

  it("BANK_SCOPE_COUNTS=off 면 저장소를 묻지도 고치지도 않는다", async () => {
    process.env.BANK_SCOPE_COUNTS = "off";
    try {
      const from = prisma.statements.length;
      await curriculum("");
      expect(
        prisma.statements
          .slice(from)
          .some((s) => s.includes("bank_scope_count_state")),
      ).toBe(false);
      expect(await refreshBankScopeCounts()).toEqual({ status: "off" });
    } finally {
      delete process.env.BANK_SCOPE_COUNTS;
    }
  });

  it("최근 출제 빼기 · 다른 조건은 미리 센 수를 안 쓰고 옛 셈 그대로", async () => {
    const recent = {
      recentProblemIds: async () =>
        (
          await pg.query<{ id: string }>(
            `SELECT id::text FROM problem WHERE unit_id = $1 AND pool = 'shared' ORDER BY id LIMIT 3`,
            [units.a1],
          )
        ).rows.map((r) => r.id),
    };
    for (const query of [
      "&recent=1&families=1",
      "&difficulty=기본&families=1",
    ]) {
      const params = new URLSearchParams(
        `identity=question&view=scope-counts&engineOnly=1&sourceGroup=engine&unitIds=${units.a1},${units.a2}${query}`,
      );
      process.env.BANK_SCOPE_COUNTS = "off";
      const old = await loadQuestionScopeCounts(params, recent);
      delete process.env.BANK_SCOPE_COUNTS;
      const from = prisma.statements.length;
      expect(await loadQuestionScopeCounts(params, recent)).toEqual(old);
      expect(counted(prisma.statements.slice(from))).toBe(true);
      // 캐시를 안 쓰는 요청은 은행 전체 지문을 읽지 않는다
      expect(
        prisma.statements.slice(from).some((s) => s.includes("xmin")),
      ).toBe(false);
    }
  });

  it("문항 메타데이터를 통째로 비우면 저장 집계를 버린다 — 다음 새로 고치기가 전부 다시 센다", async () => {
    await pg.exec(`TRUNCATE problem_metadata`);
    expect(
      (await pg.query(`SELECT count(*)::int AS n FROM bank_scope_unit_count`))
        .rows,
    ).toEqual([{ n: 0 }]);
    const now = await expectSameAsLegacy();
    expect(counted(now.sql)).toBe(true);
    expect(await refreshBankScopeCounts()).toMatchObject({
      status: "refreshed",
      scopes: [{ key: "engine", mode: "full" }],
    });
    await drainAfter();
    const stored = await expectSameAsLegacy();
    expect(counted(stored.sql)).toBe(false);
  });
});

describe("마이그레이션 전 DB", () => {
  it("표가 없으면 옛 길 그대로 — 500 이 나지 않고 새로 고치기는 «missing»", async () => {
    const before = await openTextbookDb({
      until: MIGRATION.replace("120000", "000000"),
    });
    // 범위 집계 표만 없는 DB에서도 위와 같은 엔진 판정 조건으로 견준다.
    await before.exec(
      readFileSync(
        "prisma/migrations/20261223120000_problem_engine_approval/migration.sql",
        "utf8",
      ),
    );
    await before.exec(
      readFileSync(
        "supabase/migrations/20261018063016_question_group_identity.sql",
        "utf8",
      ),
    );
    const other = pglitePrisma(before, "bank-scope-counts-before");
    const saved = state.client;
    state.client = other.client;
    try {
      const unit = await addUnit(before, "중1", "수와 연산");
      await insertRows(before, [{ unit }, { unit }, { unit, locked: true }]);
      const response = await curriculum("");
      expect(response.gradeCounts).toEqual({ 중1: 2 });
      const counts = await loadQuestionScopeCounts(
        new URLSearchParams(
          `identity=question&view=scope-counts&engineOnly=1&sourceGroup=engine&unitIds=${unit}&families=1`,
        ),
        context,
      );
      expect(counts.unitCounts).toEqual({ [unit]: 2 });
      expect(await refreshBankScopeCounts()).toEqual({ status: "missing" });
    } finally {
      state.client = saved;
      await other.client.$disconnect();
      await before.close();
    }
  });
});
