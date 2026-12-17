/**
 * 본래 서술형 30행(초4 15 · 중3 15)을 **엔진 추론 서술형 갈래와 같은 꼴**로 옮긴다 — 2026-12-17.
 *
 * 원장님 «다른 문항들과 모든 게 다 일치하도록 · 메타데이터 같은 거» · 리드 결정: «엔진» 정의에 예외 표지
 * (`native-desc:`)를 더하지 않는다. 대신 이 30행의 값을 추론 갈래(`reasoning:reasoning-<학년>-…`)와 맞춘다.
 *
 *   family_key       native-desc:<정의>                → reasoning:reasoning-<g4|m3>-<정의의 나머지>  (5행 묶음 그대로)
 *   problem_type     개념(초4) · 활용(중3)              → 서술형
 *   solution_source  none                               → original   ← 엔진이 쓴 풀이와 바이트가 같을 때만(아래 ⑵)
 *   problem_metadata existing_bank(유형 이름 · 생성 씨앗) → engine(추론 · 개념 연결 · 채점 기준 · 검산 기록)
 *   problem_family   (단원, 옛 키) 행                   → (단원, 새 키) — 문항 코드 `A13` 자리와 다음 아류 번호를 잇는다
 *
 * 그대로 두는 것: `external_id`(문항의 신분 — 갱신 · 적재 도구가 이것으로 맞댄다) · `problem_code`(불변 트리거)
 * · `user_id`(NULL — 엔진 적재 행이다, 채택한 교사가 없다) · 교재 사본 `textbook_problem_snapshot.family_key`(사본은 그때의 값).
 *
 * ## 거짓 값을 쓰지 않는다
 * ⑴ 행마다 정의 · 씨앗 · 변형을 바깥 열쇠에서 읽어 생성기를 다시 돌리고, 본문 · 답 · 풀이가 **바이트까지 같을 때만** 옮긴다.
 * ⑵ 그래서 «풀이는 엔진이 쓴 것»(`original` — 자작)이 참이다. AI 가 쓴 것이 아니다.
 * ⑶ 메타데이터의 `verification` 은 그 행의 문항을 독립 검산기(`legacyNativeVerifiers`)가 실제로 다시 풀어 맞았을 때만 적는다.
 *
 * ## 트리거가 같이 움직이는 것 (같은 거래 안에서 되살린다)
 * - `invalidate_problem_metadata` — family_key · problem_type 이 바뀌면 메타데이터 행을 지운다 → 새 메타데이터를 넣는다.
 * - `problem_zz_actual_format_invalidate` — 실제 형식 · 판 · 지문을 비운다 → 새 입력으로 다시 계산해 넣는다(형식은 그대로 서술형).
 * - `problem_question_group_invalidate` — 문항 묶음 키를 비운다(30행 모두 원래 NULL).
 * - `problem_code_freeze` — 코드를 안 건드리므로 울지 않는다.
 *
 * 쓰기:
 *   npx tsx --env-file=<env> scripts/db/migrate-native-descriptive-to-reasoning.ts                 # 드라이런(기본 · 읽기 전용 거래)
 *   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=<env> … --apply [--expect-rows 30] [--backup <파일>]   # 리드만
 *   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=<env> … --revert <백업 파일>
 *
 * --apply 는 바꾸기 전 값을 백업 파일에 먼저 쓰고(있으면 멈춘다 — 덮어쓰지 않는다), 한 거래(SERIALIZABLE) 안에서
 * 다시 읽어 계획과 같은지 보고(CAS), 바꾼 행 수를 단계마다 세고, 끝에 다시 읽어 전부 맞는지 본다. 하나라도 어긋나면 되돌린다.
 */
import {
  closeSync,
  fsyncSync,
  openSync,
  readFileSync,
  writeSync,
} from "node:fs";
import { createHash } from "node:crypto";

import { Prisma, PrismaClient } from "@prisma/client";

import type { ProblemMetadata } from "@/contracts/problemMetadata.contract";
import {
  NATIVE_PROBLEM_TYPE,
  legacyNativeFamilyKey,
  nativeFamilyKey,
  parseNativeExternalId,
} from "@/contracts/nativeDescriptive.contract";
import { legacyNativeVerifiers } from "@/lib/engine/descriptiveVerification/legacy";
import {
  generateNativeDescriptive,
  nativeDescriptiveDefinitions,
} from "@/lib/engine/nativeDescriptive20261018";
import { verifyNativePrinted } from "@/lib/engine/nativeDescriptiveGates";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import {
  ACTUAL_FORMAT_VERSION,
  actualFormatDigest,
} from "@/lib/problem/actualFormat";
import { curriculumContentDomain } from "@/lib/problem/metadata/curriculum";
import { classifyFormat } from "@/lib/problem/provenance";
import { isDirectScript } from "../import/isDirectScript";
import { readOnly, safeCode, type SqlClient } from "./problem-actual-format";

export const DEFAULT_BACKUP =
  "scripts/import/ledgers/native-descriptive-to-reasoning.json";
const REASONING_PREFIX = "reasoning:";
const SOLUTION_SOURCE_AFTER = "original";

type StoredMetadata = {
  schemaVersion: number;
  contentDomain: string | null;
  abilityDomain: string | null;
  typeKey: string | null;
  provenance: string;
  details: Record<string, unknown>;
  updatedAt: string;
};
export type StoredRow = {
  id: string;
  unitId: string;
  grade: string;
  chapter: string;
  section: string;
  externalId: string;
  problemCode: string | null;
  familyKey: string | null;
  problemType: string;
  questionType: string | null;
  difficulty: string;
  solutionSource: string;
  source: string;
  sourceMaterialId: string | null;
  content: string;
  answer: string;
  solution: string | null;
  figureSvg: string | null;
  questionGroupKey: string | null;
  actualFormat: string | null;
  actualFormatVersion: string | null;
  actualFormatDigest: string | null;
  metadata: StoredMetadata | null;
};
export type StoredFamily = {
  unitId: string;
  familyKey: string;
  familyCode: string;
  nextSeq: number;
};
type Snapshot = {
  familyKey: string;
  problemType: string;
  solutionSource: string;
  actualFormat: string | null;
  actualFormatVersion: string | null;
  actualFormatDigest: string | null;
};
export type PlanRow = {
  id: string;
  externalId: string;
  problemCode: string | null;
  grade: string;
  section: string;
  /** 본문 · 답 · 풀이 · 그림의 지문 — 도구는 이것을 바꾸지 않는다. 되돌리기 전에 그대로인지 본다 */
  bodySha256: string;
  before: Snapshot & { metadata: StoredMetadata | null };
  after: Snapshot & { metadata: ProblemMetadata };
};
export type FamilyMove = {
  unitId: string;
  before: string;
  after: string;
  familyCode: string;
  nextSeq: number;
};
export type MigrationPlan = {
  rows: PlanRow[];
  families: FamilyMove[];
  /** 이미 옮긴 행(다시 돌려도 아무것도 안 한다) */
  done: string[];
  /** 하나라도 있으면 --apply 는 멈춘다 */
  issues: string[];
};
export type MigrationBackup = {
  kind: "native-descriptive-to-reasoning";
  createdAt: string;
  plan: Pick<MigrationPlan, "rows" | "families">;
};

const definitions = new Map(
  nativeDescriptiveDefinitions().map((d) => [d.definitionId, d]),
);

/** 추론 갈래(`examStudyItemMetadata`)와 같은 칸 — 생성 기록만 이 행의 사실(legacy-math 씨앗 · 변형)이다 */
export function nativeReasoningMetadata(
  definitionId: string,
  seed: number,
  variant: number,
): ProblemMetadata {
  const d = definitions.get(definitionId);
  if (!d) throw new Error(`NATIVE_DEFINITION_UNKNOWN: ${definitionId}`);
  const familyId = nativeFamilyKey(definitionId).slice(REASONING_PREFIX.length);
  const p = generateNativeDescriptive(definitionId, seed, variant);
  const concepts = conceptsOfStrategy(familyId);
  return {
    schemaVersion: 1,
    provenance: "engine",
    contentDomain: curriculumContentDomain({
      grade: d.grade,
      chapter: d.chapter,
      section: d.unitSection,
    }),
    abilityDomain: "reasoning",
    typeKey: familyId,
    details: {
      typeLabel: d.title,
      abilityEvidence: "reviewed-reasoning-method",
      ...(concepts.length && {
        conceptLinks: concepts.map((id) => ({ id, role: "target" as const })),
      }),
      difficultyBasis: [d.difficultyBasis],
      representation: "text",
      rubric: p.rubric,
      verification: ["independent-solution", "native-rubric"],
      generation: {
        engine: "legacy-math",
        familyId: definitionId,
        seed,
        variant,
      },
    },
  };
}

export const bodySha256 = (
  r: Pick<StoredRow, "content" | "answer" | "solution" | "figureSvg">,
) =>
  createHash("sha256")
    .update(JSON.stringify([r.content, r.answer, r.solution, r.figureSvg]))
    .digest("hex");

const snapshot = (r: StoredRow): Snapshot => ({
  familyKey: r.familyKey ?? "",
  problemType: r.problemType,
  solutionSource: r.solutionSource,
  actualFormat: r.actualFormat,
  actualFormatVersion: r.actualFormatVersion,
  actualFormatDigest: r.actualFormatDigest,
});

/** 읽은 값만으로 계획을 세운다(순수). 어긋나는 행은 고치지 않고 `issues` 에 적는다 */
export function planNativeMigration(
  rows: readonly StoredRow[],
  families: readonly StoredFamily[],
  otherNewKeyProblems: readonly { id: string; familyKey: string }[] = [],
): MigrationPlan {
  const plan: MigrationPlan = { rows: [], families: [], done: [], issues: [] };
  const familyByKey = new Map(
    families.map((f) => [`${f.unitId}|${f.familyKey}`, f]),
  );
  const moves = new Map<string, FamilyMove>();
  const ours = new Set(rows.map((r) => r.id));
  for (const other of otherNewKeyProblems)
    if (!ours.has(other.id))
      plan.issues.push(
        `새 키를 이미 다른 문항이 쓴다: ${other.familyKey} (${other.id})`,
      );
  for (const r of rows) {
    const where = `${r.externalId} (${r.problemCode ?? r.id})`;
    const parts = parseNativeExternalId(r.externalId);
    const d = parts && definitions.get(parts.definitionId);
    if (!parts || !d) {
      plan.issues.push(`정의를 모르는 바깥 열쇠: ${where}`);
      continue;
    }
    const oldKey = legacyNativeFamilyKey(d.definitionId);
    const newKey = nativeFamilyKey(d.definitionId);
    const metadata = nativeReasoningMetadata(
      d.definitionId,
      parts.seed,
      parts.variant,
    );
    if (r.familyKey === newKey) {
      const complete =
        r.problemType === NATIVE_PROBLEM_TYPE &&
        r.solutionSource === SOLUTION_SOURCE_AFTER &&
        r.metadata?.provenance === "engine" &&
        r.metadata.typeKey === metadata.typeKey &&
        r.actualFormatDigest !== null;
      if (complete) plan.done.push(r.id);
      else plan.issues.push(`반쯤 옮겨진 행: ${where}`);
      continue;
    }
    if (r.familyKey !== oldKey) {
      plan.issues.push(`예상하지 않은 갈래 키 ${r.familyKey}: ${where}`);
      continue;
    }
    const before = { ...snapshot(r), metadata: r.metadata };
    const issues: string[] = [];
    if (r.unitId !== d.unitId) issues.push("단원이 정의와 다르다");
    if (
      r.grade !== d.grade ||
      r.chapter !== d.chapter ||
      r.section !== d.unitSection
    )
      issues.push("단원 이름이 정의와 다르다");
    if (r.source !== "manual" || r.sourceMaterialId !== null)
      issues.push("출처가 엔진 적재(manual · 출처 자료 없음)가 아니다");
    if (r.questionType !== "서술형") issues.push("서술형이 아니다");
    if (r.difficulty !== d.difficulty) issues.push("난이도가 정의와 다르다");
    if (r.questionGroupKey !== null)
      issues.push("문항 묶음 키가 있다(트리거가 비운다)");
    if (r.metadata && r.metadata.provenance !== "existing_bank")
      issues.push(
        `메타데이터가 이미 ${r.metadata.provenance} 다 — 덮지 않는다`,
      );
    if (
      r.metadata?.contentDomain != null &&
      r.metadata.contentDomain !== metadata.contentDomain
    )
      issues.push("내용 영역이 교육과정 표와 다르다");
    const p = generateNativeDescriptive(
      d.definitionId,
      parts.seed,
      parts.variant,
    );
    if (
      p.content !== r.content ||
      p.answer !== r.answer ||
      p.solution !== r.solution ||
      r.figureSvg !== null
    )
      issues.push("본문 · 답 · 풀이가 엔진이 다시 낸 것과 바이트가 다르다");
    const verifier = legacyNativeVerifiers[d.definitionId];
    const checked = verifier ? verifyNativePrinted(p, verifier) : null;
    if (!checked || checked.issues.length)
      issues.push(
        `독립 검산기가 통과시키지 않았다: ${checked?.issues.join(" · ") ?? "검산기 없음"}`,
      );
    const formatInput = {
      content: r.content,
      answer: r.answer,
      questionType: r.questionType,
      problemType: NATIVE_PROBLEM_TYPE,
      familyKey: newKey,
    };
    const actualFormat = classifyFormat(formatInput);
    if (actualFormat !== "descriptive")
      issues.push(`형식이 ${actualFormat} 로 바뀐다`);
    if (issues.length) {
      plan.issues.push(...issues.map((i) => `${i}: ${where}`));
      continue;
    }
    const family = familyByKey.get(`${r.unitId}|${oldKey}`);
    if (!family)
      plan.issues.push(`문항류 행이 없다(단원 ${r.unitId}, ${oldKey})`);
    else if (familyByKey.has(`${r.unitId}|${newKey}`))
      plan.issues.push(
        `새 키의 문항류 행이 이미 있다(단원 ${r.unitId}, ${newKey})`,
      );
    else
      moves.set(`${r.unitId}|${oldKey}`, {
        unitId: r.unitId,
        before: oldKey,
        after: newKey,
        familyCode: family.familyCode,
        nextSeq: family.nextSeq,
      });
    plan.rows.push({
      id: r.id,
      externalId: r.externalId,
      problemCode: r.problemCode,
      grade: r.grade,
      section: r.section,
      bodySha256: bodySha256(r),
      before,
      after: {
        familyKey: newKey,
        problemType: NATIVE_PROBLEM_TYPE,
        solutionSource: SOLUTION_SOURCE_AFTER,
        actualFormat,
        actualFormatVersion: ACTUAL_FORMAT_VERSION,
        actualFormatDigest: actualFormatDigest({
          ...formatInput,
          questionGroupKey: null,
        }),
        metadata,
      },
    });
  }
  plan.families = [...moves.values()].sort((a, b) =>
    `${a.unitId}|${a.before}`.localeCompare(`${b.unitId}|${b.before}`),
  );
  plan.rows.sort((a, b) => a.externalId.localeCompare(b.externalId));
  return plan;
}

/** 본래 서술형 행 전부와 그 문항류 행 · 새 키를 이미 쓰는 문항을 읽는다. `lock` 이면 거래 끝까지 잠근다 */
export async function readNativeState(sql: SqlClient, lock = false) {
  const rows = await sql.$queryRaw<StoredRow[]>(Prisma.sql`
    SELECT p.id::text AS id, p.unit_id::text AS "unitId", u.grade, u.chapter, u.section,
      p.external_id AS "externalId", p.problem_code AS "problemCode", p.family_key AS "familyKey",
      p.problem_type AS "problemType", p.question_type AS "questionType", p.difficulty::text AS difficulty,
      p.solution_source::text AS "solutionSource", p.source::text AS source,
      p.source_material_id::text AS "sourceMaterialId", p.content, p.answer, p.solution,
      p.figure_svg AS "figureSvg", p.question_group_key AS "questionGroupKey",
      p.actual_format AS "actualFormat", p.actual_format_version AS "actualFormatVersion",
      p.actual_format_digest AS "actualFormatDigest",
      CASE WHEN m.problem_id IS NULL THEN NULL ELSE jsonb_build_object(
        'schemaVersion', m.schema_version, 'contentDomain', m.content_domain,
        'abilityDomain', m.ability_domain, 'typeKey', m.type_key, 'provenance', m.provenance,
        'details', m.details, 'updatedAt', to_char(m.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
      ) END AS metadata
    FROM public.problem p
    JOIN public.unit u ON u.id = p.unit_id
    LEFT JOIN public.problem_metadata m ON m.problem_id = p.id
    WHERE p.external_id LIKE 'engine-native-desc:%'
    ORDER BY p.external_id
    ${lock ? Prisma.sql`FOR UPDATE OF p` : Prisma.empty}`);
  const keys = [...definitions.keys()];
  const oldKeys = keys.map(legacyNativeFamilyKey);
  const newKeys = keys.map(nativeFamilyKey);
  const families = await sql.$queryRaw<StoredFamily[]>(Prisma.sql`
    SELECT f.unit_id::text AS "unitId", f.family_key AS "familyKey",
      f.family_code::text AS "familyCode", f.next_seq::int AS "nextSeq"
    FROM public.problem_family f
    WHERE f.family_key = ANY(${[...oldKeys, ...newKeys]}::text[])
    ORDER BY f.unit_id, f.family_key
    ${lock ? Prisma.sql`FOR UPDATE` : Prisma.empty}`);
  // 새 키를 쓰는 문항 전부 — 본래 서술형 행은 부르는 쪽이 id 로 거른다.
  // (`external_id NOT LIKE …` 로 거르면 바깥 열쇠가 없는 손 문항이 NULL 로 빠진다)
  const otherNewKeyProblems = await sql.$queryRaw<
    { id: string; familyKey: string }[]
  >(Prisma.sql`
    SELECT p.id::text AS id, p.family_key AS "familyKey" FROM public.problem p
    WHERE p.family_key = ANY(${newKeys}::text[])
    ORDER BY p.id`);
  return { rows, families, otherNewKeyProblems };
}

function stable(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.entries(v).sort(([a], [b]) => a.localeCompare(b)),
        )
      : v,
  );
}

const expectCount = (step: string, got: number, want: number) => {
  if (got !== want)
    throw new Error(`MIGRATION_COUNT_MISMATCH ${step}: ${got} ≠ ${want}`);
};

/** 한 거래 안에서: 다시 읽어 계획과 같은지(CAS) → 문항류 → 문항 → 메타데이터 → 형식 → 다시 읽어 검산 */
export async function applyNativeMigration(
  sql: SqlClient,
  plan: MigrationPlan,
) {
  if (plan.issues.length) throw new Error("MIGRATION_HAS_ISSUES");
  const fresh = await readNativeState(sql, true);
  const again = planNativeMigration(
    fresh.rows,
    fresh.families,
    fresh.otherNewKeyProblems,
  );
  // 드라이런 뒤에 생긴 걸림(예: 다른 단원 문항이 새 키를 쓰게 됨)은 행 · 문항류가 같아도 막는다
  if (again.issues.length)
    throw new Error(
      `MIGRATION_HAS_ISSUES: 잠근 뒤 다시 세운 계획에 ${again.issues.length}건 — ${again.issues.join(" · ")}`,
    );
  if (
    stable({ rows: again.rows, families: again.families }) !==
    stable({ rows: plan.rows, families: plan.families })
  )
    throw new Error("MIGRATION_PLAN_STALE");
  const familyData = JSON.stringify(
    plan.families.map((f) => ({
      unit_id: f.unitId,
      before: f.before,
      after: f.after,
    })),
  );
  const familyRows = await sql.$queryRaw<{ unitId: string }[]>(Prisma.sql`
    UPDATE public.problem_family f SET family_key = d.after
    FROM jsonb_to_recordset(${familyData}::jsonb) AS d(unit_id uuid, before text, after text)
    WHERE f.unit_id = d.unit_id AND f.family_key = d.before
    RETURNING f.unit_id::text AS "unitId"`);
  expectCount("problem_family", familyRows.length, plan.families.length);
  const rowData = JSON.stringify(
    plan.rows.map((r) => ({
      id: r.id,
      before_family: r.before.familyKey,
      before_type: r.before.problemType,
      before_source: r.before.solutionSource,
      after_family: r.after.familyKey,
      after_type: r.after.problemType,
    })),
  );
  const problemRows = await sql.$queryRaw<{ id: string }[]>(Prisma.sql`
    UPDATE public.problem p
    SET family_key = d.after_family, problem_type = d.after_type,
      solution_source = ${SOLUTION_SOURCE_AFTER}::text::public.solution_source, updated_at = now()
    FROM jsonb_to_recordset(${rowData}::jsonb)
      AS d(id uuid, before_family text, before_type text, before_source text, after_family text, after_type text)
    WHERE p.id = d.id AND p.family_key = d.before_family AND p.problem_type = d.before_type
      AND p.solution_source::text = d.before_source
    RETURNING p.id::text AS id`);
  expectCount("problem", problemRows.length, plan.rows.length);
  const metadataData = JSON.stringify(
    plan.rows.map(({ id, after: { metadata: m } }) => ({
      problem_id: id,
      schema_version: m.schemaVersion,
      content_domain: m.contentDomain,
      ability_domain: m.abilityDomain,
      type_key: m.typeKey,
      provenance: m.provenance,
      details: m.details,
    })),
  );
  const metadataRows = await sql.$queryRaw<{ id: string }[]>(Prisma.sql`
    INSERT INTO public.problem_metadata
      (problem_id, schema_version, content_domain, ability_domain, type_key, provenance, details)
    SELECT d.problem_id, d.schema_version, d.content_domain, d.ability_domain, d.type_key, d.provenance, d.details
    FROM jsonb_to_recordset(${metadataData}::jsonb) AS d(problem_id uuid, schema_version int,
      content_domain text, ability_domain text, type_key text, provenance text, details jsonb)
    RETURNING problem_id::text AS id`);
  expectCount("problem_metadata", metadataRows.length, plan.rows.length);
  const formatData = JSON.stringify(
    plan.rows.map(({ id, after }) => ({
      id,
      format: after.actualFormat,
      version: after.actualFormatVersion,
      digest: after.actualFormatDigest,
    })),
  );
  const formatRows = await sql.$queryRaw<{ id: string }[]>(Prisma.sql`
    UPDATE public.problem p
    SET actual_format = d.format, actual_format_version = d.version, actual_format_digest = d.digest
    FROM jsonb_to_recordset(${formatData}::jsonb) AS d(id uuid, format text, version text, digest text)
    WHERE p.id = d.id AND p.actual_format IS NULL
    RETURNING p.id::text AS id`);
  expectCount("actual_format", formatRows.length, plan.rows.length);
  // 다시 읽어 행마다 견준다 — 코드 · 바깥 열쇠는 그대로, 바꾼 칸은 계획의 «뒤» 그대로
  const back = await readNativeState(sql);
  const byId = new Map(back.rows.map((r) => [r.id, r]));
  for (const r of plan.rows) {
    const now = byId.get(r.id);
    const want = r.after;
    if (
      !now ||
      now.externalId !== r.externalId ||
      now.problemCode !== r.problemCode ||
      stable(snapshot(now)) !== stable({ ...want, metadata: undefined }) ||
      now.metadata?.provenance !== want.metadata.provenance ||
      now.metadata.typeKey !== want.metadata.typeKey ||
      now.metadata.abilityDomain !== want.metadata.abilityDomain ||
      now.metadata.contentDomain !== want.metadata.contentDomain ||
      stable(now.metadata.details) !== stable(want.metadata.details)
    )
      throw new Error(`MIGRATION_READBACK_MISMATCH: ${r.externalId}`);
  }
  const movedFamilies = new Set(
    back.families.map((f) => `${f.unitId}|${f.familyKey}`),
  );
  for (const f of plan.families)
    if (
      !movedFamilies.has(`${f.unitId}|${f.after}`) ||
      movedFamilies.has(`${f.unitId}|${f.before}`)
    )
      throw new Error(`MIGRATION_READBACK_FAMILY: ${f.after}`);
  return {
    problems: problemRows.length,
    families: familyRows.length,
    metadata: metadataRows.length,
    formats: formatRows.length,
  };
}

const sameMetadata = (
  now: StoredMetadata | null,
  want: ProblemMetadata,
): boolean =>
  !!now &&
  now.schemaVersion === want.schemaVersion &&
  now.provenance === want.provenance &&
  now.contentDomain === want.contentDomain &&
  now.abilityDomain === want.abilityDomain &&
  now.typeKey === want.typeKey &&
  stable(now.details) === stable(want.details);

/**
 * 되돌려도 되는가 — 지금 값이 도구가 쓴 «뒤» 값 그대로인지 본다(순수). 어긋나는 사유마다 행 수를 센다.
 * ⒜ 본문 · 답 · 풀이 · 그림이 백업 때와 같다 ⒝ 메타데이터가 도구가 쓴 값 그대로다
 * ⒞ 새 키를 쓰는 문항은 백업의 행뿐이다 ⒟ 갈래 키 · 유형 · 풀이 출처 · 문항류 행이 도구가 쓴 값이다.
 */
export function revertRefusals(
  backup: MigrationBackup,
  fresh: Awaited<ReturnType<typeof readNativeState>>,
): string[] {
  const { rows, families } = backup.plan;
  const byId = new Map(fresh.rows.map((r) => [r.id, r]));
  const ours = new Set(rows.map((r) => r.id));
  const newKeys = new Set(rows.map((r) => r.after.familyKey));
  const count = new Map<string, number>();
  const bump = (reason: string) =>
    count.set(reason, (count.get(reason) ?? 0) + 1);
  for (const r of rows) {
    const now = byId.get(r.id);
    if (!now || now.externalId !== r.externalId) {
      bump("행이 없거나 바깥 열쇠가 다르다");
      continue;
    }
    if (
      now.familyKey !== r.after.familyKey ||
      now.problemType !== r.after.problemType ||
      now.solutionSource !== r.after.solutionSource
    )
      bump("갈래 키 · 유형 · 풀이 출처가 도구가 쓴 값이 아니다");
    if (!r.bodySha256 || bodySha256(now) !== r.bodySha256)
      bump("본문 · 답 · 풀이가 백업과 다르다");
    if (!sameMetadata(now.metadata, r.after.metadata))
      bump("메타데이터가 도구가 쓴 값이 아니다");
  }
  for (const other of fresh.otherNewKeyProblems)
    if (!ours.has(other.id) && newKeys.has(other.familyKey))
      bump("새 키를 쓰는 다른 문항");
  const familyKeys = new Set(
    fresh.families.map((f) => `${f.unitId}|${f.familyKey}`),
  );
  for (const f of families)
    if (
      !familyKeys.has(`${f.unitId}|${f.after}`) ||
      familyKeys.has(`${f.unitId}|${f.before}`)
    )
      bump("문항류 행이 도구가 쓴 값이 아니다");
  return [...count].map(([reason, n]) => `${reason} ${n}행`);
}

/** 백업의 «뒤» 값이 지금 값일 때만 «앞»으로 돌린다 — 하나라도 어긋나면 한 줄도 안 쓰고 사유와 행 수로 멈춘다 */
export async function revertNativeMigration(
  sql: SqlClient,
  backup: MigrationBackup,
) {
  const { rows, families } = backup.plan;
  const refusals = revertRefusals(backup, await readNativeState(sql, true));
  if (refusals.length)
    throw new Error(`MIGRATION_REVERT_REFUSED: ${refusals.join(" · ")}`);
  const familyData = JSON.stringify(
    families.map((f) => ({
      unit_id: f.unitId,
      before: f.before,
      after: f.after,
    })),
  );
  const familyRows = await sql.$queryRaw<{ unitId: string }[]>(Prisma.sql`
    UPDATE public.problem_family f SET family_key = d.before
    FROM jsonb_to_recordset(${familyData}::jsonb) AS d(unit_id uuid, before text, after text)
    WHERE f.unit_id = d.unit_id AND f.family_key = d.after
    RETURNING f.unit_id::text AS "unitId"`);
  expectCount("problem_family", familyRows.length, families.length);
  const rowData = JSON.stringify(
    rows.map((r) => ({
      id: r.id,
      after_family: r.after.familyKey,
      after_type: r.after.problemType,
      after_source: r.after.solutionSource,
      before_family: r.before.familyKey,
      before_type: r.before.problemType,
      before_source: r.before.solutionSource,
    })),
  );
  const problemRows = await sql.$queryRaw<{ id: string }[]>(Prisma.sql`
    UPDATE public.problem p
    SET family_key = d.before_family, problem_type = d.before_type,
      solution_source = d.before_source::public.solution_source, updated_at = now()
    FROM jsonb_to_recordset(${rowData}::jsonb) AS d(id uuid, after_family text, after_type text,
      after_source text, before_family text, before_type text, before_source text)
    WHERE p.id = d.id AND p.family_key = d.after_family AND p.problem_type = d.after_type
      AND p.solution_source::text = d.after_source
    RETURNING p.id::text AS id`);
  expectCount("problem", problemRows.length, rows.length);
  const withMetadata = rows.filter((r) => r.before.metadata);
  const metadataData = JSON.stringify(
    withMetadata.map(({ id, before: { metadata: m } }) => ({
      problem_id: id,
      schema_version: m!.schemaVersion,
      content_domain: m!.contentDomain,
      ability_domain: m!.abilityDomain,
      type_key: m!.typeKey,
      provenance: m!.provenance,
      details: m!.details,
      updated_at: m!.updatedAt,
    })),
  );
  const metadataRows = await sql.$queryRaw<{ id: string }[]>(Prisma.sql`
    INSERT INTO public.problem_metadata
      (problem_id, schema_version, content_domain, ability_domain, type_key, provenance, details, updated_at)
    SELECT d.problem_id, d.schema_version, d.content_domain, d.ability_domain, d.type_key, d.provenance,
      d.details, d.updated_at
    FROM jsonb_to_recordset(${metadataData}::jsonb) AS d(problem_id uuid, schema_version int,
      content_domain text, ability_domain text, type_key text, provenance text, details jsonb, updated_at timestamptz)
    RETURNING problem_id::text AS id`);
  expectCount("problem_metadata", metadataRows.length, withMetadata.length);
  const withFormat = rows.filter((r) => r.before.actualFormat !== null);
  const formatData = JSON.stringify(
    withFormat.map(({ id, before }) => ({
      id,
      format: before.actualFormat,
      version: before.actualFormatVersion,
      digest: before.actualFormatDigest,
    })),
  );
  const formatRows = await sql.$queryRaw<{ id: string }[]>(Prisma.sql`
    UPDATE public.problem p
    SET actual_format = d.format, actual_format_version = d.version, actual_format_digest = d.digest
    FROM jsonb_to_recordset(${formatData}::jsonb) AS d(id uuid, format text, version text, digest text)
    WHERE p.id = d.id AND p.actual_format IS NULL
    RETURNING p.id::text AS id`);
  expectCount("actual_format", formatRows.length, withFormat.length);
  return {
    problems: problemRows.length,
    families: familyRows.length,
    metadata: metadataRows.length,
    formats: formatRows.length,
  };
}

/** 백업을 먼저 쓴다 — 있으면 멈춘다(앞 회차의 «앞» 값을 덮지 않는다) */
export function writeBackupOnce(
  file: string,
  plan: MigrationPlan,
): MigrationBackup {
  const backup: MigrationBackup = {
    kind: "native-descriptive-to-reasoning",
    createdAt: new Date().toISOString(),
    plan: { rows: plan.rows, families: plan.families },
  };
  const fd = openSync(file, "wx");
  try {
    writeSync(fd, `${JSON.stringify(backup, null, 2)}\n`);
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  return backup;
}

export function summarize(plan: MigrationPlan) {
  const byGrade = Map.groupBy(plan.rows, (r) => r.grade);
  return {
    move: plan.rows.length,
    done: plan.done.length,
    issues: plan.issues,
    byGrade: Object.fromEntries([...byGrade].map(([g, rs]) => [g, rs.length])),
    families: plan.families.map(
      (f) => `${f.familyCode} ${f.before} → ${f.after} (next_seq ${f.nextSeq})`,
    ),
    sample: plan.rows.slice(0, 1).map((r) => ({
      externalId: r.externalId,
      problemCode: r.problemCode,
      before: { ...r.before, metadata: r.before.metadata?.provenance ?? null },
      after: {
        ...r.after,
        metadata: {
          ...r.after.metadata,
          details: Object.keys(r.after.metadata.details),
        },
      },
    })),
  };
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const apply = process.argv.includes("--apply");
  const revertFile = arg("--revert");
  const expectRows = Number(arg("--expect-rows") ?? 30);
  if ((apply || revertFile) && process.env.ALLOW_SHARED_IMPORT !== "1")
    throw new Error(
      "공유 DB 쓰기는 기본 차단이다 — ALLOW_SHARED_IMPORT=1 (D-31)",
    );
  const db = new PrismaClient({ log: [] });
  try {
    if (revertFile) {
      const backup = JSON.parse(
        readFileSync(revertFile, "utf8"),
      ) as MigrationBackup;
      if (backup.kind !== "native-descriptive-to-reasoning")
        throw new Error("BACKUP_KIND");
      const result = await db.$transaction(
        (tx) => revertNativeMigration(tx, backup),
        {
          isolationLevel: "Serializable",
          timeout: 60_000,
        },
      );
      console.log(JSON.stringify({ mode: "revert", ...result }));
      return;
    }
    const state = await readOnly(db, (tx) => readNativeState(tx));
    const plan = planNativeMigration(
      state.rows,
      state.families,
      state.otherNewKeyProblems,
    );
    console.log(
      JSON.stringify(
        { mode: apply ? "apply-plan" : "dry-run", ...summarize(plan) },
        null,
        2,
      ),
    );
    if (!apply) {
      console.log(
        "드라이런 — 운영에 쓰지 않았다. 옮기려면 ALLOW_SHARED_IMPORT=1 … --apply",
      );
      return;
    }
    if (plan.issues.length) throw new Error("MIGRATION_HAS_ISSUES");
    if (plan.rows.length !== expectRows)
      throw new Error(
        `MIGRATION_ROW_COUNT ${plan.rows.length} ≠ --expect-rows ${expectRows}`,
      );
    const backupFile = arg("--backup") ?? DEFAULT_BACKUP;
    writeBackupOnce(backupFile, plan);
    console.log(
      `백업 ${plan.rows.length}행 · 문항류 ${plan.families.length}행 → ${backupFile}`,
    );
    const result = await db.$transaction(
      (tx) => applyNativeMigration(tx, plan),
      {
        isolationLevel: "Serializable",
        timeout: 60_000,
      },
    );
    console.log(JSON.stringify({ mode: "apply", ...result }));
  } finally {
    await db.$disconnect();
  }
}

if (isDirectScript(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(
      error instanceof Error && error.message.startsWith("MIGRATION_")
        ? error.message
        : safeCode(error),
    );
    process.exitCode = 1;
  });
}
