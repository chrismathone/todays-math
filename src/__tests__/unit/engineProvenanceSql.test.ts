// @vitest-environment node
/**
 * «엔진 문항» 정의는 하나다 — Prisma 판(`engineProblemWhere`)과 원시 SQL 판(`ENGINE_PROBLEM_SQL`)이 짝이다.
 *
 * 리드 결정 2026-12-17: 교재가 고르는 범위는 원장님이 문제은행에서 보시는 «엔진» 라벨(학습지 «엔진만»)과 같아야 한다.
 * 교재 질의는 원시 SQL 이라 SQL 판이 따로 있다 — 두 판은 같은 목록(엔진 표지 머리 · 검수된 공식 키 · 재고 매니페스트)에서
 * 만들고, 여기서 실제 Prisma 엔진이 만든 문장과 SQL 판 · 문제은행 수 세기 컴파일러(`questionPredicateSql`)를 같은 픽스처에
 * 대어 세 답이 같은지 본다. 한 판에만 갈래를 더하면 여기가 운다.
 */
import { PGlite } from "@electric-sql/pglite";
import { PrismaClient, type Prisma } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { liveChoiceStockManifests } from "@/lib/examStudy/choiceStock/liveManifests";
import {
  ENGINE_PROBLEM_SQL,
  LIVE_HIGH_ENGINE_ENTRIES,
  REVIEWED_FORMULA_FAMILY_KEYS,
  engineProblemWhere,
  engineProvenanceFromApprovals,
} from "@/lib/problem/engineProvenance";
import { OPEN_MANIFESTS } from "@/lib/problem/engineApprovalManifests";
import highEngineEntries from "@/lib/problem/highEngineEntries.json";
import highItemEntries from "@/lib/problem/highItemEntries.json";
import {
  ENGINE_FAMILY_PREFIXES,
  engineProblemWhere as legacyEngineProblemWhere,
} from "@/lib/problem/provenance";
import { questionPredicateSql } from "@/lib/problem/questionCountSql";
import { nativeFamilyKey } from "@/contracts/nativeDescriptive.contract";

const pg = new PGlite();
const info = {
  provider: "postgres",
  adapterName: "engine-provenance-pglite",
} as const;
const unsupported = async (): Promise<never> => {
  throw new Error("읽기만 허용합니다.");
};
// Prisma 6 의 실제 PostgreSQL 엔진이 만든 문장과 인자를 그대로 PGlite 에 건넨다(lectureCheckPrisma.test.ts 와 같은 꼴).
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

const entries = liveChoiceStockManifests.flatMap(({ entries }) => entries);
const authored = entries.find(
  ({ familyKey, origin, unit }) =>
    (origin === "separately-authored" || origin === "registered-replay") &&
    familyKey.startsWith(`mcq:${unit.grade}:`),
)!;
const otherGrade = authored.unit.grade === "중1" ? "중2" : "중1";
const stockOnly = entries.find(
  ({ origin }) => origin === "stock-only-adaptation",
)!;
const g3 = entries.find(
  ({ unit, difficulty }) => unit.grade === "초3" && difficulty === "응용",
)!;
const g5 = entries.find(({ unit }) => unit.grade === "초5")!;
const anotherG5 = entries.find(
  (entry) => entry.unit.grade === "초5" && entry.unit.id !== g5.unit.id,
)!;
const highMcq = LIVE_HIGH_ENGINE_ENTRIES.find(
  (e) => e.questionType === "객관식",
)!;
const highShort = LIVE_HIGH_ENGINE_ENTRIES.find(
  (e) => e.questionType === "단답형",
)!;
const highOther = LIVE_HIGH_ENGINE_ENTRIES.find(
  (e) =>
    e.unitId !== highMcq.unitId &&
    e.familyKey !== highMcq.familyKey &&
    e.questionType === "객관식",
)!;
const formula = REVIEWED_FORMULA_FAMILY_KEYS[0]!;

type Row = {
  name: string;
  engine: boolean;
  source?: string;
  family?: string | null;
  external?: string | null;
  material?: boolean;
  questionType?: string | null;
  origin?: boolean;
  sourceFile?: string | null;
  examId?: string | null;
  metadata?: string | null;
  unitId?: string;
  difficulty?: string;
  format?: string | null;
  /** 승인 표에 이 지문으로 적혀 있다. DB 의 트리거가 막는 어긋난 승인은 넣지 않는다. */
  approval?: string;
};
const OPEN = "a".repeat(64);
const CLOSED = "b".repeat(64);
const high = (e: typeof highMcq) => ({
  family: e.familyKey,
  external: e.externalId,
  unitId: e.unitId,
  difficulty: e.difficulty,
  questionType: e.questionType,
  metadata: "engine",
  format: e.questionType === "객관식" ? "multiple_choice" : "short_answer",
});
const mcq = {
  family: authored.familyKey,
  external: authored.id,
  questionType: "객관식",
  metadata: "engine",
};
const g5Mcq = {
  ...mcq,
  family: g5.familyKey,
  external: g5.id,
  unitId: g5.unit.id,
  difficulty: g5.difficulty,
};
const g3Mcq = {
  ...mcq,
  family: g3.familyKey,
  external: g3.id,
  unitId: g3.unit.id,
  difficulty: g3.difficulty,
};
/** 엔진 · 추론 · 검수 공식 · 재고 · 교과서 · 변형 · AI · 기출 · 자료 있는 manual · 그 밖의 경계 */
const ROWS: Row[] = [
  { name: "초등 엔진", engine: true, family: "elem:e30104|f01" },
  { name: "중등 엔진", engine: true, family: "mid:m10201|f01" },
  {
    name: "중등 엔진(외부 키 있음)",
    engine: true,
    family: "mid:m10201|f02",
    external: "engine-mid:m10201|s1|v0",
  },
  {
    name: "초등 추론 서술형",
    engine: true,
    family: "reasoning:reasoning-g4-fixture",
  },
  {
    name: "중등 추론 서술형",
    engine: true,
    family: "reasoning:reasoning-m2-fixture",
  },
  { name: "검수된 공식 키", engine: true, family: formula },
  { name: "공식 키 꼴이지만 등록 밖", engine: false, family: formula + "-x" },
  {
    name: "추론 표지 머리가 다르다(j)",
    engine: false,
    family: "reasoning:reasoning-j10201-other",
  },
  {
    name: "재고만 고친 변형(stock-only)",
    engine: false,
    family: stockOnly.familyKey,
    external: stockOnly.id,
  },
  { name: "따로 지은 객관식 재고", engine: true, ...mcq },
  { name: "초3 응용 객관식 — 등록된 행", engine: true, ...g3Mcq },
  {
    name: "초3 응용 객관식 — 다른 실제 차시",
    engine: false,
    ...g3Mcq,
    unitId: g5.unit.id,
  },
  {
    name: "초3 응용 객관식 — 다른 난이도",
    engine: false,
    ...g3Mcq,
    difficulty: "기본",
  },
  { name: "초5 객관식 — 등록된 행", engine: true, ...g5Mcq },
  {
    name: "초5 객관식 — 실제 차시가 다르다",
    engine: false,
    ...g5Mcq,
    unitId: anotherG5.unit.id,
  },
  {
    name: "초5 객관식 — 매니페스트에서 다른 유형의 외부 키를 사용했다",
    engine: false,
    ...g5Mcq,
    external: anotherG5.id,
  },
  {
    name: "초5 객관식 — 등록할 때와 다른 난이도",
    engine: false,
    ...g5Mcq,
    difficulty: "기본",
  },
  {
    name: "재고 — 엔진 근거(메타데이터)가 다르다",
    engine: false,
    ...mcq,
    metadata: "imported",
  },
  { name: "재고 — 메타데이터 없음", engine: false, ...mcq, metadata: null },
  {
    name: "재고 — 학년 머리가 다르다",
    engine: false,
    ...mcq,
    family: authored.familyKey.replace(
      `mcq:${authored.unit.grade}:`,
      `mcq:${otherGrade}:`,
    ),
  },
  {
    name: "재고 — 매니페스트 밖 외부 키",
    engine: false,
    ...mcq,
    external: `mcq-stock-${"0".repeat(64)}`,
  },
  { name: "재고 — 원본 파일이 있다", engine: false, ...mcq, sourceFile: "x" },
  { name: "재고 — 기출 시험에 딸렸다", engine: false, ...mcq, examId: "x" },
  { name: "재고 — 변형의 자식", engine: false, ...mcq, origin: true },
  { name: "재고 — 단답형", engine: false, ...mcq, questionType: "단답형" },
  {
    name: "교과서 이관",
    engine: false,
    source: "school_textbook",
    family: "mid:m10201|f01",
    external: "tb-0123456789abcdef-1",
  },
  {
    name: "변형",
    engine: false,
    source: "transformed",
    family: "mid:m10201|f01",
    external: "tb-retry-v1",
  },
  { name: "AI 생성", engine: false, source: "ai_generated", family: "mid:x" },
  { name: "기출", engine: false, source: "past_exam", family: "mid:x" },
  {
    name: "자료가 있는 manual",
    engine: false,
    family: "mid:m10201|f01",
    material: true,
  },
  { name: "표지 없는 manual", engine: false, family: null },
  {
    name: "native 서술형 — 옮기기 전 키(예외 표지를 두지 않는다)",
    engine: false,
    family: "native-desc:m3-factor-error-proof-r1",
    external: "engine-native-desc:m3-factor-error-proof-r1|s20261018|v0",
  },
  {
    // 2026-12-17: 30행은 메타데이터를 추론 갈래와 같게 옮긴다(`migrate-native-descriptive-to-reasoning.ts`)
    name: "native 서술형 — 옮긴 뒤 키(추론 갈래와 같은 꼴)",
    engine: true,
    family: nativeFamilyKey("m3-factor-error-proof-r1"),
    external: "engine-native-desc:m3-factor-error-proof-r1|s20261018|v1",
  },
  {
    name: "공통수학1 객관식 — 명부의 행",
    engine: true,
    ...high(highMcq),
    approval: OPEN,
  },
  {
    name: "공통수학1 단답형 — 명부의 행",
    engine: true,
    ...high(highShort),
    approval: OPEN,
  },
  {
    name: "공통수학1 — 명부 밖 외부 키(잠긴 옛 행)",
    engine: false,
    ...high(highMcq),
    external: highMcq.externalId + "x",
  },
  {
    name: "공통수학1 — 승인됐지만 명부의 지문이 배포되지 않았다",
    engine: false,
    ...high(highMcq),
    external: highMcq.externalId + "y",
    approval: CLOSED,
  },
  {
    name: "공통수학1 — 다른 묶음의 외부 키",
    engine: false,
    ...high(highMcq),
    external: highOther.externalId,
  },
  {
    name: "공통수학1 — 유형 키가 다르다",
    engine: false,
    ...high(highMcq),
    family: highOther.familyKey,
  },
  {
    name: "공통수학1 — 차시가 다르다",
    engine: false,
    ...high(highMcq),
    unitId: highOther.unitId,
  },
  {
    name: "공통수학1 — 난이도가 다르다",
    engine: false,
    ...high(highMcq),
    difficulty: highMcq.difficulty === "기본" ? "응용" : "기본",
  },
  {
    name: "공통수학1 — 적힌 형식이 다르다",
    engine: false,
    ...high(highMcq),
    questionType: "단답형",
  },
  {
    name: "공통수학1 — 실제 형식이 다르다",
    engine: false,
    ...high(highMcq),
    format: "short_answer",
    approval: OPEN,
  },
  {
    name: "공통수학1 — 실제 형식이 비었다(본문이 바뀐 행)",
    engine: false,
    ...high(highMcq),
    format: null,
    approval: OPEN,
  },
  {
    name: "공통수학1 — 메타데이터 없음",
    engine: false,
    ...high(highMcq),
    metadata: null,
    approval: OPEN,
  },
  {
    name: "공통수학1 — 엔진 근거가 아니다",
    engine: false,
    ...high(highMcq),
    metadata: "imported",
    approval: OPEN,
  },
  {
    name: "공통수학1 — 원본 파일이 있다",
    engine: false,
    ...high(highMcq),
    sourceFile: "x",
  },
  {
    name: "공통수학1 — 변형의 자식",
    engine: false,
    ...high(highMcq),
    origin: true,
  },
  {
    name: "강의 확인 문제",
    engine: false,
    family: "lecture:x",
    external: "lecture:x:1:" + "a".repeat(24),
  },
];
const uuid = (i: number) =>
  "00000000-0000-4000-8000-" + String(i).padStart(12, "0");
const expected = ROWS.flatMap((row, i) => (row.engine ? [uuid(i + 1)] : []));

beforeAll(async () => {
  await pg.exec(`CREATE TYPE problem_source AS ENUM ('manual','transformed','ai_generated','past_exam','school_textbook');
    CREATE TYPE difficulty AS ENUM ('기본','응용','심화하','심화중','심화상');
    CREATE TABLE problem (
      id uuid PRIMARY KEY, source problem_source NOT NULL, source_material_id uuid, family_key text,
      external_id text, question_type text, origin_problem_id uuid, source_file text, exam_id text,
      unit_id uuid NOT NULL, difficulty difficulty NOT NULL, actual_format text
    );
    CREATE TABLE problem_metadata (problem_id uuid PRIMARY KEY, provenance text NOT NULL);
    CREATE TABLE problem_engine_approval (problem_id uuid PRIMARY KEY, manifest_sha char(64) NOT NULL);`);
  for (const [i, row] of ROWS.entries()) {
    await pg.query(
      `INSERT INTO problem VALUES ($1, $2::problem_source, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        uuid(i + 1),
        row.source ?? "manual",
        row.material ? uuid(900) : null,
        row.family === undefined ? null : row.family,
        row.external ?? null,
        row.questionType ?? null,
        row.origin ? uuid(901) : null,
        row.sourceFile ?? null,
        row.examId ?? null,
        row.unitId ?? uuid(902),
        row.difficulty ?? "기본",
        row.format ?? null,
      ],
    );
    if (row.metadata)
      await pg.query(`INSERT INTO problem_metadata VALUES ($1, $2)`, [
        uuid(i + 1),
        row.metadata,
      ]);
    if (row.approval)
      await pg.query(`INSERT INTO problem_engine_approval VALUES ($1, $2)`, [
        uuid(i + 1),
        row.approval,
      ]);
  }
}, 60_000);
afterAll(async () => {
  await client.$disconnect();
  await pg.close();
});

async function prismaIds(where: Prisma.ProblemWhereInput) {
  const rows = await client.problem.findMany({
    where,
    orderBy: { id: "asc" },
    select: { id: true },
  });
  return rows.map((r) => r.id);
}
async function sqlIds(predicate: string, values: unknown[] = []) {
  const { rows } = await pg.query<{ id: string }>(
    `SELECT p.id FROM problem p WHERE ${predicate} ORDER BY p.id`,
    values,
  );
  return rows.map((r) => r.id);
}

describe("엔진 문항 — Prisma 판과 SQL 판은 같은 답을 낸다", () => {
  it.each([
    ["정확 목록", { where: engineProblemWhere, sql: ENGINE_PROBLEM_SQL }],
    ["승인 표", engineProvenanceFromApprovals([OPEN])],
  ])(
    "%s: 픽스처 전부에서 세 판(실제 Prisma · SQL 판 · 문제은행 수 세기 컴파일러)이 같다",
    async (_, { where, sql }) => {
      // 픽스처가 갈래마다 하나씩은 엔진 · 엔진 아님 양쪽을 덮는다(분모가 0 이 아니다)
      expect(expected.length).toBeGreaterThanOrEqual(7);
      expect(ROWS.length - expected.length).toBeGreaterThanOrEqual(15);
      const prisma = await prismaIds(where);
      const names = (ids: string[]) =>
        ids.map((id) => ROWS[Number(id.slice(-12)) - 1]!.name);
      expect(names(prisma)).toEqual(names(expected));
      expect(names(await sqlIds(sql))).toEqual(names(expected));
      const compiled = questionPredicateSql(where);
      expect(names(await sqlIds(compiled.text, compiled.values))).toEqual(
        names(expected),
      );
      // «엔진 아님»을 NOT(…) 으로 세도 나머지 전부다 — 판정이 NULL 이면(갈래 키 없는 manual) 어느 쪽에도 안 잡힌다
      const all = ROWS.map((_, i) => uuid(i + 1));
      expect(names(await sqlIds(`NOT ${sql}`))).toEqual(
        names(all.filter((id) => !expected.includes(id))),
      );
    },
  );

  it("승인 표는 ENGINE_APPROVAL_TABLE 이 정확히 on 일 때만 읽는다", async () => {
    // 기본은 정확 목록이다. 표가 없는 DB 에 이 코드가 먼저 서도 조회가 그대로다.
    for (const [value, reads] of [
      [undefined, false],
      ["true", false],
      ["on", true],
    ] as const) {
      vi.resetModules();
      vi.stubEnv("ENGINE_APPROVAL_TABLE", value);
      const live = await import("@/lib/problem/engineProvenance");
      expect(live.ENGINE_PROBLEM_SQL.includes("problem_engine_approval")).toBe(
        reads,
      );
      expect(
        JSON.stringify(live.engineProblemWhere).includes("engineApproval"),
      ).toBe(reads);
    }
    vi.unstubAllEnvs();
  });

  it("두 정확 목록의 명부 지문이 공개 지문에 들어 있다", () => {
    // 명부가 커지면 지문이 바뀐다. 목록만 갱신하고 공개 지문을 안 더하면 새 문항이 표에서 빠진다.
    const open = OPEN_MANIFESTS.map((m) => m.sha256);
    expect(open).toContain(highEngineEntries.source.sha256);
    expect(open).toContain(highItemEntries.source.sha256);
  });

  it("공식 키를 꺼내는 provenance where 의 OR 절은 엔진 표지 머리마다 startsWith 하나 + 공식 키 in 하나뿐이다", () => {
    // `REVIEWED_FORMULA_FAMILY_KEYS` 는 «"in" 이 있는 절»을 모아 꺼낸다 — 다른 꼴의 절이 생기면 소리 없이 빠지므로 여기서 운다
    const clauses = legacyEngineProblemWhere.OR as ReadonlyArray<{
      familyKey: Record<string, unknown>;
    }>;
    expect(clauses).toHaveLength(ENGINE_FAMILY_PREFIXES.length + 1);
    for (const clause of clauses) {
      expect(Object.keys(clause)).toEqual(["familyKey"]);
      expect(Object.keys(clause.familyKey)).toHaveLength(1);
    }
    expect(
      clauses.flatMap(({ familyKey }) =>
        "startsWith" in familyKey ? [familyKey.startsWith] : [],
      ),
    ).toEqual([...ENGINE_FAMILY_PREFIXES]);
    const listed = clauses.filter(({ familyKey }) => "in" in familyKey);
    expect(listed).toHaveLength(1);
    expect(listed[0]!.familyKey.in).toEqual(REVIEWED_FORMULA_FAMILY_KEYS);
  });

  it("SQL 판은 목록을 글자 그대로 옮긴다 — 엔진 표지 머리 · 공식 키 · 재고 키가 다 들어 있다", () => {
    for (const prefix of ENGINE_FAMILY_PREFIXES)
      expect(ENGINE_PROBLEM_SQL).toContain(`'${prefix}'`);
    // Prisma 판의 where 가 쥔 배열을 그대로 꺼냈는가 — 비면 공식 갈래가 소리 없이 빠진다
    expect(REVIEWED_FORMULA_FAMILY_KEYS.length).toBeGreaterThan(100);
    expect(
      REVIEWED_FORMULA_FAMILY_KEYS.every((key) => key.startsWith("reasoning:")),
    ).toBe(true);
    for (const key of REVIEWED_FORMULA_FAMILY_KEYS)
      expect(ENGINE_PROBLEM_SQL).toContain(`'${key}'`);
    expect(ENGINE_PROBLEM_SQL).toContain(`'${stockOnly.id}'`);
    expect(ENGINE_PROBLEM_SQL).toContain(`'${authored.id}'`);
    // 외부 키 «engine-» 머리로 가르지 않는다(리드 결정 — 정의는 하나)
    const listed = new Set(LIVE_HIGH_ENGINE_ENTRIES.map((e) => e.externalId));
    const literals = [...ENGINE_PROBLEM_SQL.matchAll(/'(engine-[^']*)'/g)];
    expect(literals).toHaveLength(849);
    expect(literals.filter(([, key]) => !listed.has(key!))).toEqual([]);
  });
});
