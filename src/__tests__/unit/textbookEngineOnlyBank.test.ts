// @vitest-environment node
/**
 * 교재에는 «우리 엔진» 문항만 — 원장님 2026-12-17
 * «교재에는 '우리 엔진'으로 생성한 문제만 들어가야 하고, 엔진 및 그 외 문제들은 문제은행에서 학습지 출제할 때 쓰는 것».
 *
 * 빠른 만들기가 은행을 읽는 자리 넷(단원의 문항 수 · 난이도별 가능 수 · 후보 · 유형 색인)과 담기 직전의 재확인이
 * 엔진이 아닌 문항(교과서 이관 · 변형 · AI · 기출 · 표지 없는 manual · 재고만 고친 변형 · 매니페스트 밖 재고)을
 * 고르지 않는다. 엔진의 정의는 문제은행 «엔진» 라벨과 같은 하나다(`engineProblemWhere`). 학습지 출제의 자격은 그대로다.
 * 서버 코드를 PGlite(실제 마이그레이션 사슬) 위에서 그대로 돌린다.
 */
import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  DEFAULT_QUICK_CREATE_COMPONENTS,
  type QuickCreateComponents,
  type QuickCreateScope,
} from "@/contracts/textbookQuickCreate.contract";
import { liveChoiceStockManifests } from "@/lib/examStudy/choiceStock/liveManifests";
import { engineProblemWhere } from "@/lib/problem/engineProvenance";
import { questionPredicateSql } from "@/lib/problem/questionCountSql";
import { problemEligibleWhere } from "@/lib/problemEligibility";
import type { TextbookActor } from "@/lib/textbook/access";
import {
  createQuickTextbook,
  listQuickCreateUnits,
  quickCreateSemester,
  scopedUnits,
} from "@/lib/textbook/server/quickCreate";
import { previewQuickCreateLesson } from "@/lib/textbook/server/quickCreate/preview";
import type { TextbookDb } from "@/lib/textbook/server/sql";

import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { type Db, openTextbookDb } from "../helpers/textbookPglite";
import {
  insertBankProblem,
  insertTeacher,
  pgliteTextbookDb,
} from "../helpers/textbookServerWorld";

let pg: Db;
let db: TextbookDb;
let actor: TextbookActor;
let unitId: string;
const engineIds: string[] = [];
const otherIds: string[] = [];

const scope: QuickCreateScope = {
  schoolLevel: "middle",
  grade: 1,
  semester: 1,
};
const stockOnly = liveChoiceStockManifests
  .flatMap(({ entries }) => entries)
  .find(({ origin }) => origin === "stock-only-adaptation")!;
const seed = CURRICULUM_UNITS.find(
  (unit) => unit.grade === "중1" && quickCreateSemester(unit) === 1,
)!;

/**
 * 엔진이 아닌 문항의 꼴 — 정의는 문제은행의 «엔진» 라벨과 같은 하나(`engineProblemWhere`, 리드 결정 12-17).
 * 엔진 표지가 붙어 있어도 출처가 다르면 엔진이 아니다 · 재고만 고친 변형 · 예외 표지(native-desc:)도 아니다.
 */
const nonEngine = () => [
  {
    source: "school_textbook" as const,
    familyKey: "mid:m10201|f01",
    externalId: `tb-0123456789abcdef-${randomUUID()}`,
  },
  {
    source: "transformed" as const,
    familyKey: null,
    externalId: `tb-retry-v1-${randomUUID()}`,
  },
  {
    source: "transformed" as const,
    familyKey: "elem:e30104|f01",
    externalId: `textbook-recovery-${randomUUID()}`,
  },
  {
    source: "manual" as const,
    familyKey: stockOnly.familyKey,
    externalId: stockOnly.id,
  },
  {
    source: "manual" as const,
    familyKey: "native-desc:m3-factor-error-proof-r1",
    externalId: `engine-native-desc:m3-factor-error-proof-r1|s${randomUUID()}|v0`,
  },
  {
    source: "manual" as const,
    familyKey: "mcq:중1:outside-manifest",
    externalId: `mcq-stock-${randomUUID()}`,
  },
  { source: "manual" as const, familyKey: null, externalId: null },
  { source: "ai_generated" as const, familyKey: "mid:x", externalId: null },
  {
    source: "past_exam" as const,
    familyKey: null,
    externalId: `exam-${randomUUID()}`,
  },
];

const onlyComponents = (
  ...keys: (keyof QuickCreateComponents)[]
): QuickCreateComponents =>
  Object.fromEntries(
    Object.keys(DEFAULT_QUICK_CREATE_COMPONENTS).map((key) => [
      key,
      keys.includes(key as keyof QuickCreateComponents),
    ]),
  ) as QuickCreateComponents;

const input = (components: QuickCreateComponents) => ({
  ...scope,
  requestId: randomUUID(),
  startUnitId: unitId,
  endUnitId: unitId,
  difficulty: "standard" as const,
  problemCountPerUnit: 8,
  includeConcepts: false,
  components,
});
const deps = { loadFigure: async () => null };

beforeAll(async () => {
  pg = await openTextbookDb();
  db = pgliteTextbookDb(pg);
  actor = await insertTeacher(pg);
  unitId = randomUUID();
  await pg.query(
    `INSERT INTO "unit" ("id","grade","chapter","section","order_index","problem_code_prefix") VALUES ($1,$2,$3,$4,$5,'J39001')`,
    [unitId, seed.grade, seed.chapter, seed.section, seed.orderIndex],
  );
  // 숫자만 바꾼 짝은 한 자리만 받으므로 서로 다른 두 문제로 둔다
  const engineRows = [
    {
      content: "$2 \\times 7$ 를 계산하시오.",
      answer: "14",
      solution: "$2 \\times 7 = 14$ 이다.",
      difficulty: "기본",
    },
    {
      content: "$x + 4 = 9$ 일 때, $x$ 의 값을 구하시오.",
      answer: "5",
      solution: "양변에서 $4$ 를 빼면 $x = 5$ 이다.",
      difficulty: "응용",
    },
  ];
  for (const row of engineRows)
    engineIds.push((await insertBankProblem(pg, unitId, row)).id);
  // 엔진이 아닌 문항은 서로 다른 본문 · 다른 유형으로 — 섞여 들어오면 수 · 후보 · 색인 어디서든 드러난다
  for (const [n, provenance] of nonEngine().entries()) {
    const row = await insertBankProblem(pg, unitId, {
      ...provenance,
      content: `$${n + 11} + ${n + 30}$ 을 계산하시오.`,
      answer: String(2 * n + 41),
      solution: `$${n + 11} + ${n + 30} = ${2 * n + 41}$ 이다.`,
    });
    await pg.query(
      `UPDATE "problem" SET "problem_type" = '비엔진유형' WHERE "id" = $1`,
      [row.id],
    );
    otherIds.push(row.id);
  }
}, 120_000);
afterAll(async () => {
  await pg.close();
});

describe("교재에는 엔진 문항만 — 빠른 만들기", () => {
  it("단원의 문항 수와 난이도별 가능 수는 엔진 문항만 센다", async () => {
    const [unit] = (await scopedUnits(db, scope)).filter(
      (row) => row.id === unitId,
    );
    expect(unit!.problemCount).toBe(engineIds.length);
    const catalog = await listQuickCreateUnits(db, scope);
    const listed = catalog.units.find((row) => row.id === unitId)!;
    expect(listed.problemCount).toBe(engineIds.length);
    expect(listed.availability).toEqual({
      basic: { total: 1, written: 0 },
      standard: { total: 2, written: 0 },
      challenge: { total: 1, written: 0 },
    });
  });

  it("후보 읽기 · 유형 색인 · 담긴 확정본에 엔진이 아닌 문항이 없다", async () => {
    const index = await previewQuickCreateLesson(
      db,
      actor,
      input(onlyComponents("typeIndex")),
      deps,
    );
    const labels = JSON.stringify(index.exchange.units);
    expect(labels).toContain("단답형");
    expect(labels).not.toContain("비엔진유형");

    const query = vi.spyOn(db, "query");
    try {
      await previewQuickCreateLesson(
        db,
        actor,
        input(onlyComponents("practice")),
        deps,
      );
      const candidateRead = query.mock.calls.findIndex(([sql]) =>
        sql.includes('SELECT "id" FROM "problem" p'),
      );
      expect(candidateRead).toBeGreaterThanOrEqual(0);
      const ids = (
        (await query.mock.results[candidateRead]!.value) as { id: string }[]
      ).map((row) => row.id);
      expect(new Set(ids)).toEqual(new Set(engineIds));
    } finally {
      query.mockRestore();
    }

    const made = await createQuickTextbook(
      db,
      actor,
      input(onlyComponents("practice")),
      deps,
    );
    expect(made.problemCount).toBe(engineIds.length);
    const { rows } = await pg.query<{ problem_id: string }>(
      `SELECT s."problem_id" FROM "textbook_item" i JOIN "textbook_problem_snapshot" s ON s."id" = i."snapshot_id"
        WHERE i."edition_id" = $1`,
      [made.book.draftEditionId],
    );
    expect(new Set(rows.map((row) => row.problem_id))).toEqual(
      new Set(engineIds),
    );
  });

  it("엔진 문항이 하나도 없는 단원은 문항 수 0 · 문제만 고른 요청은 기존 «출제 가능한 문항이 없습니다»로 멈춘다", async () => {
    await pg.query(
      `UPDATE "problem" SET "direct_use_allowed" = false WHERE "id" = ANY($1::uuid[])`,
      [engineIds],
    );
    try {
      const [unit] = (await scopedUnits(db, scope)).filter(
        (row) => row.id === unitId,
      );
      expect(unit!.problemCount).toBe(0);
      await expect(
        createQuickTextbook(db, actor, input(onlyComponents("practice")), deps),
      ).rejects.toThrow("출제 가능한 문항이 없습니다");
    } finally {
      await pg.query(
        `UPDATE "problem" SET "direct_use_allowed" = true WHERE "id" = ANY($1::uuid[])`,
        [engineIds],
      );
    }
  });
});

describe("학습지 · 시험지 출제(문제은행)는 그대로", () => {
  it("문제은행의 출제 자격은 엔진이 아닌 문항도 그대로 낸다", async () => {
    const predicate = questionPredicateSql(problemEligibleWhere());
    const { rows } = await pg.query<{ id: string }>(
      `SELECT p.id FROM problem p WHERE p.unit_id = $${predicate.values.length + 1} AND ${predicate.text}`,
      [...predicate.values, unitId],
    );
    expect(new Set(rows.map((row) => row.id))).toEqual(
      new Set([...engineIds, ...otherIds]),
    );
  });

  it("교재가 고르는 범위 = 문제은행 «엔진만»(학습지)의 출제 자격 — 정의가 하나다", async () => {
    const predicate = questionPredicateSql({
      AND: [problemEligibleWhere(), engineProblemWhere],
    });
    const { rows } = await pg.query<{ id: string }>(
      `SELECT p.id FROM problem p WHERE p.unit_id = $${predicate.values.length + 1} AND ${predicate.text}`,
      [...predicate.values, unitId],
    );
    expect(new Set(rows.map((row) => row.id))).toEqual(new Set(engineIds));
  });
});
