import "server-only";

import type { Prisma } from "@prisma/client";
import {
  choiceStockLessonGrade,
  requiresExactNativeChoice,
} from "@/contracts/choiceStockAdoption.contract";
import type { Difficulty } from "@/contracts/difficulty";
import { liveChoiceStockManifests } from "@/lib/examStudy/choiceStock/liveManifests";
import { OPEN_MANIFESTS } from "./engineApprovalManifests";
import highEngineEntries from "./highEngineEntries.json";
import highItemEntries from "./highItemEntries.json";
import highItemEntriesCommon2 from "./highItemEntries.common2.json";
import {
  ENGINE_FAMILY_PREFIXES,
  engineProblemWhere as legacyEngineProblemWhere,
} from "./provenance";

/**
 * 검수된 공식 키 — `provenance.ts` 의 «엔진 표지» where 가 쥔 **바로 그 배열**을 꺼낸다(목록을 한 벌 더 적지 않는다).
 * `provenance.ts` 는 형식 판정 지문(`formatRuleVersion`)에 들어가는 파일이라 여기서 꺼내 쓰고 고치지 않는다.
 */
export const REVIEWED_FORMULA_FAMILY_KEYS: readonly string[] =
  legacyEngineProblemWhere.OR.flatMap(({ familyKey }) =>
    "in" in familyKey ? familyKey.in : [],
  );

const reviewedRecipes = liveChoiceStockManifests.flatMap(
  ({ entries }) => entries,
);
const authoredChoiceStock = reviewedRecipes.filter(
  ({ familyKey, origin, unit }) =>
    (origin === "separately-authored" || origin === "registered-replay") &&
    familyKey.startsWith(`mcq:${unit.grade}:`),
);
const stockOnlyAdaptationIds = reviewedRecipes
  .filter(({ origin }) => origin === "stock-only-adaptation")
  .map(({ id }) => id);
const CHOICE_STOCK_GRADES = choiceStockLessonGrade.options.filter(
  (grade) => !requiresExactNativeChoice(grade),
);
const exactNativeChoiceStock = authoredChoiceStock
  .filter(
    ({ origin, unit }) =>
      origin === "registered-replay" && requiresExactNativeChoice(unit.grade),
  )
  .map(({ id, familyKey, unit, difficulty }) => ({
    externalId: id,
    familyKey,
    unitId: unit.id,
    difficulty,
  }));
const authoredChoiceStockIds = (grade: string) =>
  authoredChoiceStock
    .filter(({ unit }) => unit.grade === grade)
    .map(({ id }) => id);

/**
 * 고등 원작의 출제 자격. `reasoning:reasoning-h1-` 같은 머리로 통째로 인정하지 않고, 검수를 마친
 * 행을 외부 키 · 유형 키 · 차시 · 난이도까지 하나씩 올린다. 초5 이상 객관식 재고와 같은 방식이다.
 */
export type HighEngineEntry = {
  externalId: string;
  familyKey: string;
  unitId: string;
  difficulty: Difficulty;
  questionType: "객관식" | "단답형" | "서술형";
};
/**
 * 운영에서 인정하는 고등 행 — 공통수학1 회복 명부의 849행뿐이다. 다른 고등 과목과 명부 밖의 옛 행은 없다.
 * 손으로 고치지 않는다: `scripts/qa/high-gap-audit/adoption/live-entries.ts --write` 가 명부에서 만든다.
 * 행의 실제 형식(`actual_format`)과 엔진 근거 메타데이터까지 맞아야 한다. 본문을 고치면 DB 트리거가 둘을 지워 자격을 잃는다.
 * 출처만 인정한다. 검수 대기 · 잠긴 행은 여기 있어도 출제 자격(`problemEligibleWhere`)에서 빠진다.
 *
 * 새 원작의 목록(`highItemEntries.json`)은 지금 비어 있다. 공개하기로 정한 뒤
 * `scripts/qa/high-items/adoption/entries.ts --write` 가 채택 명부에서 만든다.
 */
export const LIVE_HIGH_ENGINE_ENTRIES: readonly HighEngineEntry[] = [
  ...(highEngineEntries.groups as readonly HighEngineGroup[]),
  ...(highItemEntries.groups as readonly HighEngineGroup[]),
  // 공통수학2 부터는 과목마다 목록이 따로다(`entries.ts --edition common2`). 공개하기 전에는 비어 있다.
  ...(highItemEntriesCommon2.groups as readonly HighEngineGroup[]),
].flatMap(({ externalIds, ...rest }) =>
  externalIds.map((externalId) => ({ externalId, ...rest })),
);

type HighEngineGroup = Omit<HighEngineEntry, "externalId"> & {
  externalIds: readonly string[];
};
/**
 * 네 칸이 같은 행을 한 조건으로 묶는다. 행마다 다섯 칸을 견주는 것과 뜻이 같고, 인자 수가 행 수의
 * 다섯 배에서 «행 수 + 묶음 × 4»로 준다.
 */
function groupHigh(high: readonly HighEngineEntry[]): HighEngineGroup[] {
  const groups = new Map<
    string,
    Omit<HighEngineEntry, "externalId"> & { externalIds: string[] }
  >();
  for (const { externalId, ...rest } of high) {
    const { familyKey, unitId, difficulty, questionType } = rest;
    const key = JSON.stringify([familyKey, unitId, difficulty, questionType]);
    const group = groups.get(key);
    if (group) group.externalIds.push(externalId);
    else
      groups.set(key, {
        familyKey,
        unitId,
        difficulty,
        questionType,
        externalIds: [externalId],
      });
  }
  return [...groups.values()];
}

const HIGH_ACTUAL_FORMATS = {
  객관식: "multiple_choice",
  단답형: "short_answer",
  서술형: "descriptive",
} as const;

/** Adoption stores the replayed recipe's unique external ID and engine evidence.
 * Content edits invalidate that evidence. Approval and issue eligibility are
 * checked by the caller, independently of provenance. */
const whereWith = (high: Prisma.ProblemWhereInput | null) =>
  ({
    ...legacyEngineProblemWhere,
    OR: [
      {
        AND: [
          { OR: legacyEngineProblemWhere.OR },
          // Stock-only adaptations strip `legacy:` from their stored family key.
          // The resulting `mid:` key alone does not establish engine authorship.
          {
            OR: [
              { externalId: null },
              { NOT: { externalId: { in: stockOnlyAdaptationIds } } },
            ],
          },
        ],
      },
      {
        questionType: "객관식",
        originProblemId: null,
        sourceFile: null,
        examId: null,
        metadata: { provenance: "engine" },
        OR: [
          ...CHOICE_STOCK_GRADES.map((grade) => ({
            familyKey: { startsWith: `mcq:${grade}:` },
            externalId: { in: authoredChoiceStockIds(grade) },
          })),
          ...exactNativeChoiceStock,
        ],
      },
      ...(high
        ? [
            {
              originProblemId: null,
              sourceFile: null,
              examId: null,
              metadata: { provenance: "engine" },
              ...high,
            },
          ]
        : []),
    ],
  }) satisfies Prisma.ProblemWhereInput;
/** 옛 방식: 정확 목록이 질의에 그대로 실린다. */
const listedWhere = (
  high: readonly HighEngineEntry[],
): Prisma.ProblemWhereInput | null =>
  high.length
    ? {
        OR: groupHigh(high).map(({ externalIds, ...rest }) => ({
          ...rest,
          actualFormat: HIGH_ACTUAL_FORMATS[rest.questionType],
          externalId: { in: [...externalIds] },
        })),
      }
    : null;
/**
 * 새 방식: DB 의 승인 표. 외부 키 · 유형 키 · 차시 · 난이도 · 형식은 승인할 때 견주었고, 바뀌면 트리거가 승인을
 * 지우므로 다시 보지 않는다. 실제 형식은 글이 그대로여도 다시 계산될 수 있어 옛 방식처럼 여기서 본다.
 */
const approvedWhere = (
  manifests: readonly string[],
): Prisma.ProblemWhereInput | null =>
  manifests.length
    ? {
        engineApproval: { manifestSha: { in: [...manifests] } },
        OR: Object.entries(HIGH_ACTUAL_FORMATS).map(
          ([questionType, actualFormat]) => ({ questionType, actualFormat }),
        ),
      }
    : null;

/* ────────────────────────────────────────────────────────────────────────────
 * 같은 정의의 원시 SQL 판 — 교재 질의(`src/lib/textbook/server/bankSource.ts`)가 쓴다.
 *
 * 리드 결정 2026-12-17: «엔진» 정의는 두 벌로 두지 않는다. 원장님이 문제은행에서 보시는 «엔진» 라벨 · 학습지
 * «엔진만»과 교재가 고르는 범위가 같아야 한다. 그래서 위 Prisma 판과 **같은 목록**(엔진 표지 머리 ·
 * 검수된 공식 키 · 재고 매니페스트)에서 만들고, `engineProvenanceSql.test.ts` 가 실제 Prisma 엔진의 문장과
 * 같은 픽스처에서 같은 답을 내는지 본다. 한쪽에만 갈래를 더하면 그 시험이 운다.
 *
 * 값은 전부 코드의 상수(매니페스트 · 등록 목록)라 글자로 넣는다 — 사람 입력이 아니다. 작은따옴표는 겹쳐 쓴다.
 * 바깥 문항의 별칭은 `p` 로 고정한다.
 * ──────────────────────────────────────────────────────────────────────────── */

const literal = (value: string) => `'${value.replaceAll("'", "''")}'`;
const anyOf = (parts: readonly string[]) =>
  parts.length ? `(${parts.join(" OR ")})` : "FALSE";
const inList = (column: string, values: readonly string[]) =>
  values.length ? `${column} IN (${values.map(literal).join(", ")})` : "FALSE";

const ENGINE_FAMILY_SQL = anyOf([
  ...ENGINE_FAMILY_PREFIXES.map(
    (prefix) => `starts_with(p."family_key", ${literal(prefix)})`,
  ),
  inList(`p."family_key"`, REVIEWED_FORMULA_FAMILY_KEYS),
]);
const NOT_STOCK_ONLY_SQL = stockOnlyAdaptationIds.length
  ? `(p."external_id" IS NULL OR NOT ${inList(`p."external_id"`, stockOnlyAdaptationIds)})`
  : "TRUE";
const AUTHORED_CHOICE_STOCK_SQL = `(
    p."question_type" = '객관식'
    AND p."origin_problem_id" IS NULL
    AND p."source_file" IS NULL
    AND p."exam_id" IS NULL
    AND EXISTS (
      SELECT 1 FROM "problem_metadata" engine_meta
      WHERE engine_meta."problem_id" = p."id" AND engine_meta."provenance" = 'engine'
    )
    AND ${anyOf([
      ...CHOICE_STOCK_GRADES.map(
        (grade) =>
          `(starts_with(p."family_key", ${literal(`mcq:${grade}:`)}) AND ${inList(
            `p."external_id"`,
            authoredChoiceStockIds(grade),
          )})`,
      ),
      ...exactNativeChoiceStock.map(
        ({ externalId, familyKey, unitId, difficulty }) =>
          `(p."external_id" = ${literal(externalId)} AND p."family_key" = ${literal(familyKey)}
          AND p."unit_id" = ${literal(unitId)}::uuid AND p."difficulty" = ${literal(difficulty)})`,
      ),
    ])}
  )`;

const highSql = (high: string | null) =>
  high
    ? `
    OR (
      p."origin_problem_id" IS NULL
      AND p."source_file" IS NULL
      AND p."exam_id" IS NULL
      AND EXISTS (
        SELECT 1 FROM "problem_metadata" high_meta
        WHERE high_meta."problem_id" = p."id" AND high_meta."provenance" = 'engine'
      )
      AND ${high}
    )`
    : "";
const listedSql = (high: readonly HighEngineEntry[]) =>
  high.length
    ? anyOf(
        groupHigh(high).map(
          ({ externalIds, familyKey, unitId, difficulty, questionType }) =>
            `(p."family_key" = ${literal(familyKey)} AND p."unit_id" = ${literal(unitId)}::uuid
          AND p."question_type" = ${literal(questionType)} AND p."difficulty" = ${literal(difficulty)}
          AND p."actual_format" = ${literal(HIGH_ACTUAL_FORMATS[questionType])}
          AND ${inList(`p."external_id"`, externalIds)})`,
        ),
      )
    : null;
const approvedSql = (manifests: readonly string[]) =>
  manifests.length
    ? `EXISTS (
        SELECT 1 FROM "problem_engine_approval" approval
        WHERE approval."problem_id" = p."id" AND ${inList(`approval."manifest_sha"`, manifests)}
      )
      AND ${anyOf(
        Object.entries(HIGH_ACTUAL_FORMATS).map(
          ([questionType, actualFormat]) =>
            `(p."question_type" = ${literal(questionType)} AND p."actual_format" = ${literal(actualFormat)})`,
        ),
      )}`
    : null;
/**
 * `engineProblemWhere` 의 SQL 판 — 별칭 `p`. 참 · 거짓만 낸다: 갈래 키가 NULL 인 manual 행은 `starts_with` · `IN` 이
 * NULL 을 내므로 `COALESCE(…, FALSE)` 로 감싼다(`NOT (…)` 으로 «엔진 아님»을 셀 때 그 행이 양쪽에서 빠지지 않게).
 */
const sqlWith = (high: string | null) => `COALESCE((
  p."source" = 'manual'
  AND p."source_material_id" IS NULL
  AND (
    (${ENGINE_FAMILY_SQL} AND ${NOT_STOCK_ONLY_SQL})
    OR ${AUTHORED_CHOICE_STOCK_SQL}${highSql(high)}
  )
), FALSE)`;

/** 두 판을 늘 같은 고등 목록에서 만든다. 검수 시험은 시범 목록을 주어 같은 길을 확인한다. */
export const engineProvenanceWith = (high: readonly HighEngineEntry[]) => ({
  where: whereWith(listedWhere(high)),
  sql: sqlWith(listedSql(high)),
});
/** 같은 정의를 승인 표로 읽는다. 표에 있어도 지문이 `manifests` 에 없으면 엔진 문항이 아니다. */
export const engineProvenanceFromApprovals = (
  manifests: readonly string[] = OPEN_MANIFESTS.map((m) => m.sha256),
) => ({
  where: whereWith(approvedWhere(manifests)),
  sql: sqlWith(approvedSql(manifests)),
});
/**
 * 고등 문항의 자격을 어디서 읽는가. `ENGINE_APPROVAL_TABLE=on` 이면 승인 표, 아니면 지금까지의 정확 목록이다.
 * 🔴 표를 만들고 채운 뒤 두 방식의 차이가 0 임을 확인하고 켠다(prisma/drafts/engine-approval-20261223/README.md).
 *    표가 없는 DB 에서 켜면 은행과 교재 조회가 실패한다. 되돌릴 때는 이 값을 걷고 다시 배포한다.
 */
export const ENGINE_APPROVAL_TABLE = process.env.ENGINE_APPROVAL_TABLE === "on";
export const { where: engineProblemWhere, sql: ENGINE_PROBLEM_SQL } =
  ENGINE_APPROVAL_TABLE
    ? engineProvenanceFromApprovals()
    : engineProvenanceWith(LIVE_HIGH_ENGINE_ENTRIES);
