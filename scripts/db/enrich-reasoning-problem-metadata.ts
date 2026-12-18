/**
 * 추론 갈래(`reasoning:reasoning-*`) 문항의 빠진 `problem_metadata` 를 **채택 길이 쓰는 값 그대로** 채운다 — 2026-12-17.
 *
 * 원장님 «다른 문항과 모든 것이 같게». 운영의 1,158행(12-15 1,045 · 12-16 113)은 채택 길이 메타데이터를 쓰기 전
 * (`78d9e6f18` · 2026-12-16 16:57 앞)에 들어왔다. 문항 행의 다른 칸(유형 · 풀이 출처 · 실제 형식 · 문항류 · 바깥 열쇠 …)은
 * 메타데이터가 있는 같은 갈래 행과 이미 같다 — 빠진 것은 메타데이터 한 행뿐이다.
 *
 * ## 거짓 값을 쓰지 않는다 — 값은 채택 코드가 낸다
 * 행마다 ⑴ 바깥 열쇠(`reasoning:sha256([갈래, 조건])`)에 맞는 사례를 지금 갈래에서 찾고 ⑵ 그 사례가 나오는 요청으로
 * 생성(`generateExamStudy`)을 다시 돌려 ⑶ 채택 준비(`prepareReasoningAdoption` — 검산 · 그림 · 단원 · 형식 · 메타데이터)를
 * 그대로 지난 값만 쓴다. 다시 만든 행이 DB 행과 **칸마다 바이트까지 같을 때만**(본문 · 답 · 채점 기준이 붙은 풀이 · 그림 ·
 * 난도 · 유형 · 단원 · 실제 형식 지문 · 바깥 열쇠) 채운다. 하나라도 다르면 «걸림»으로 남기고 `--apply` 는 멈춘다.
 * 그림 행은 저장된 SVG 를 그대로 채택 준비의 그림 검사(선분 · 원 · 표기 수)에 넣는다 — 다시 그리지 않는다.
 *
 * `generation.manifestVersion` 은 재생 시점의 등록부와 요청으로 계산한 값이다. 당시 채택의 이 필드 값은 남아 있지 않다.
 * 메타데이터가 있는 440행을 같은 길로 다시 만들면 249행은 모든 칸이 같고 191행은 이 한 칸만 다르다(채택 때 갈래 여럿을
 * 한 요청으로 골랐거나 그 뒤 등록부가 바뀌었다). 씨앗 · 변형은 그 사례를 다시 내는 좌표다(변형 0 — 440행 모두 0).
 *
 * 쓰기:
 *   node --conditions=react-server --import tsx --env-file=<env> scripts/db/enrich-legacy-engine-problem-metadata.ts --reasoning
 *   ALLOW_SHARED_IMPORT=1 … --reasoning --apply --expect-rows <드라이런의 fill> [--backup <파일>]   # 리드만
 *   ALLOW_SHARED_IMPORT=1 … --reasoning --revert <실행 기록 파일>
 *
 * --apply 는 한 거래(SERIALIZABLE) 안에서 문항과 단원을 잠가 계획 때와 같은지 보고(CAS), 실제 넣은 행을 다시 읽어
 * 검증한다. 거래가 커밋된 뒤에만 그 행의 ID 와 지문을 실행 기록 파일에 쓴다. 문항 행은 바꾸지 않는다.
 * --revert 는 실행 기록의 ID 와 문항·메타데이터 지문이 모두 일치할 때만 해당 메타데이터를 지운다.
 */
import { createHash } from "node:crypto";
import {
  accessSync,
  closeSync,
  constants,
  fsyncSync,
  lstatSync,
  openSync,
  readFileSync,
  writeSync,
} from "node:fs";
import { dirname } from "node:path";
import { parseArgs } from "node:util";

import { Prisma, PrismaClient } from "@prisma/client";

import type {
  ExamStudyFamily,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import type { ProblemMetadata } from "@/contracts/problemMetadata.contract";
import type { ReasoningAdoptionRequest } from "@/contracts/reasoningAdoption.contract";
import { readOnly, safeCode, type SqlClient } from "./problem-actual-format";

const FAMILY_PREFIX = "reasoning:";
/** 리드가 커밋하는 원장 자리(30행 이전의 백업과 같은 곳) */
export const DEFAULT_REASONING_BACKUP =
  "scripts/import/ledgers/reasoning-problem-metadata-20261217.json";

export type ReasoningStoredRow = {
  id: string;
  externalId: string | null;
  familyKey: string;
  unitId: string;
  grade: string;
  chapter: string;
  section: string;
  difficulty: string;
  problemType: string;
  questionType: string | null;
  content: string;
  answer: string;
  solution: string | null;
  figureSvg: string | null;
  actualFormat: string | null;
  actualFormatDigest: string | null;
  createdDay: string;
  metadata: ProblemMetadata | null;
};

export type ReasoningPlanRow = {
  id: string;
  externalId: string;
  grade: string;
  createdDay: string;
  /** 계획을 세운 행의 지문 — 적용 · 되돌리기의 CAS */
  rowSha256: string;
  metadata: ProblemMetadata;
};

export type ReasoningMetadataPlan = {
  rows: ReasoningPlanRow[];
  /** 이미 메타데이터가 있는 행 — 건드리지 않는다 */
  done: string[];
  /** «사유 n행» — 하나라도 있으면 --apply 는 멈춘다 */
  issues: string[];
};

/** 실행에서 실제로 넣은 한 행의 ID 와 지문 */
export type ReasoningBackupRow = Omit<ReasoningPlanRow, "metadata"> & {
  metadataSha256: string;
};

export type ReasoningMetadataBackup = {
  kind: "reasoning-problem-metadata-committed";
  createdAt: string;
  /** 넣기 전 값은 «메타데이터 없음»이다 — 되돌리기는 이 행들의 메타데이터를 지운다 */
  rows: ReasoningBackupRow[];
};

/** 행의 지문 — 다시 만든 값과 견준 칸 전부 */
export const reasoningRowSha256 = (r: ReasoningStoredRow) =>
  createHash("sha256")
    .update(
      JSON.stringify([
        r.externalId,
        r.familyKey,
        r.unitId,
        r.grade,
        r.chapter,
        r.section,
        r.difficulty,
        r.problemType,
        r.questionType,
        r.content,
        r.answer,
        r.solution,
        r.figureSvg,
        r.actualFormat,
        r.actualFormatDigest,
      ]),
    )
    .digest("hex");

export async function readReasoningState(
  sql: SqlClient,
  lock = false,
): Promise<ReasoningStoredRow[]> {
  return sql.$queryRaw<ReasoningStoredRow[]>(Prisma.sql`
    SELECT p.id::text AS id, p.external_id AS "externalId", p.family_key AS "familyKey",
      p.unit_id::text AS "unitId", u.grade, u.chapter, u.section, p.difficulty::text AS difficulty,
      p.problem_type AS "problemType", p.question_type AS "questionType", p.content, p.answer,
      p.solution, p.figure_svg AS "figureSvg", p.actual_format AS "actualFormat",
      p.actual_format_digest AS "actualFormatDigest",
      to_char(p.created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Seoul', 'YYYY-MM-DD') AS "createdDay",
      CASE WHEN m.problem_id IS NULL THEN NULL ELSE jsonb_build_object(
        'schemaVersion', m.schema_version, 'contentDomain', m.content_domain,
        'abilityDomain', m.ability_domain, 'typeKey', m.type_key, 'provenance', m.provenance,
        'details', m.details
      ) END AS metadata
    FROM public.problem p
    JOIN public.unit u ON u.id = p.unit_id
    LEFT JOIN public.problem_metadata m ON m.problem_id = p.id
    WHERE p.family_key LIKE 'reasoning:reasoning-%'
    ORDER BY p.id
    ${lock ? Prisma.sql`FOR UPDATE OF p FOR SHARE OF u` : Prisma.empty}`);
}

type Replay = {
  families: ReadonlyMap<string, ExamStudyFamily>;
  generate: (
    recipe: ReasoningAdoptionRequest["recipe"],
    figureSvg: string | null,
  ) => Promise<ExamStudyGeneration>;
  prepare: (
    request: ReasoningAdoptionRequest,
    generation: ExamStudyGeneration,
  ) => {
    externalId: string;
    familyKey: string;
    problemType: string;
    questionType: string;
    difficulty: string;
    content: string;
    answer: string;
    solution: string;
    figureSvg: string | null;
    actualFormat: string;
    actualFormatDigest: string;
    unit: { grade: string; chapter: string; section: string };
    metadata: ProblemMetadata;
  }[];
  sha256: (value: unknown) => string;
  seedFrom: (value: unknown) => number;
};

let replay: Promise<Replay> | undefined;
/** 채택 길의 코드를 그대로 쓴다(`server-only` — `--conditions=react-server` 로 돌린다) */
function loadReplay(): Promise<Replay> {
  replay ??= (async () => {
    const [
      { generateExamStudy },
      { loadReasoningChecks },
      { loadReasoningCollections },
      { sha256, seedFrom },
    ] = await Promise.all([
      import("@/lib/examStudy/generate"),
      import("@/lib/examStudy/adoptReasoningCore"),
      import("@/lib/examStudy/families/reasoning/collections"),
      import("@/lib/examStudy/identity"),
    ]);
    const { REASONING_STUDY_FAMILIES } = await loadReasoningCollections();
    const { prepareReasoningAdoption } = await loadReasoningChecks();
    return {
      families: new Map(REASONING_STUDY_FAMILIES.map((f) => [f.id, f])),
      // 그림은 다시 그리지 않는다 — 저장된 SVG 를 채택 준비의 그림 검사에 그대로 넣는다
      generate: (recipe, figureSvg) =>
        generateExamStudy(recipe, {
          prepare: async () =>
            figureSvg
              ? { ok: true as const, figureSvg }
              : { ok: false as const, reason: "저장된 그림이 없다" },
        }),
      prepare: prepareReasoningAdoption,
      sha256,
      seedFrom,
    };
  })();
  return replay;
}

const COMPARED = [
  "externalId",
  "familyKey",
  "problemType",
  "questionType",
  "difficulty",
  "content",
  "answer",
  "solution",
  "figureSvg",
  "actualFormat",
  "actualFormatDigest",
  "unit",
] as const;

/** 한 행을 채택 길로 다시 만든다 — 메타데이터 또는 걸림 사유 */
async function replayRow(
  r: ReasoningStoredRow,
  x: Replay,
): Promise<{ metadata: ProblemMetadata } | { issue: string }> {
  const family = x.families.get(r.familyKey.slice(FAMILY_PREFIX.length));
  if (!family || family.practiceGroup !== "reasoning")
    return { issue: "등록부에 갈래가 없다" };
  if (family.paramDomain.kind !== "finite")
    return { issue: "유한 갈래가 아니다" };
  const size = family.paramDomain.size;
  let index = -1;
  for (let i = 0; i < size && index < 0; i++) {
    const draft = family.generate(i, 0);
    const key = `reasoning:${x.sha256([family.id, family.canonicalParams(draft)])}`;
    if (key === r.externalId) index = i;
  }
  if (index < 0) return { issue: "바깥 열쇠에 맞는 사례가 없다" };
  // 생성기의 추론 갈래 씨앗: (갈래 판의 출발점 + 요청 씨앗) mod 사례 수 — 이 사례가 변형 0 으로 나오는 요청 씨앗
  const start = x.seedFrom(`${family.id}@${family.version}`);
  const recipe: ReasoningAdoptionRequest["recipe"] = {
    course: family.course as ReasoningAdoptionRequest["recipe"]["course"],
    familyIds: [family.id],
    count: 1,
    seed: (((index - start) % size) + size) % size,
    format: "서술형",
    maxPerFamily: 1,
  };
  let generation: ExamStudyGeneration;
  try {
    generation = await x.generate(recipe, r.figureSvg);
  } catch {
    return { issue: "다시 생성하지 못했다" };
  }
  const [question] = generation.questions;
  if (
    generation.status !== "complete" ||
    generation.questions.length !== 1 ||
    question.seed !== index ||
    question.variant !== 0
  )
    return { issue: "다시 생성한 문항이 그 사례가 아니다" };
  let prepared: ReturnType<Replay["prepare"]>[number];
  try {
    [prepared] = x.prepare(
      { recipe, expectedDigest: generation.digest, itemIds: [question.id] },
      generation,
    );
  } catch {
    return { issue: "채택 준비(검산 · 그림 · 단원)를 지나지 못했다" };
  }
  const stored = {
    ...r,
    unit: JSON.stringify([r.grade, r.chapter, r.section]),
  };
  const again = {
    ...prepared,
    unit: JSON.stringify([
      prepared.unit.grade,
      prepared.unit.chapter,
      prepared.unit.section,
    ]),
  };
  const differs = COMPARED.filter((k) => again[k] !== stored[k]);
  if (differs.length)
    return { issue: `다시 만든 행과 칸이 다르다(${differs.join(",")})` };
  // generation.manifestVersion 은 이 요청의 재생 시점 값이다. 당시 채택의 이 필드 값은 남아 있지 않다.
  return { metadata: prepared.metadata };
}

export async function planReasoningMetadata(
  stored: readonly ReasoningStoredRow[],
): Promise<ReasoningMetadataPlan> {
  const x = await loadReplay();
  const rows: ReasoningPlanRow[] = [];
  const done: string[] = [];
  const issues = new Map<string, number>();
  for (const r of stored) {
    if (r.metadata) {
      done.push(r.id);
      continue;
    }
    const result = await replayRow(r, x);
    if ("issue" in result) {
      issues.set(result.issue, (issues.get(result.issue) ?? 0) + 1);
      continue;
    }
    rows.push({
      id: r.id,
      externalId: r.externalId!,
      grade: r.grade,
      createdDay: r.createdDay,
      rowSha256: reasoningRowSha256(r),
      metadata: result.metadata,
    });
  }
  return {
    rows,
    done,
    issues: [...issues].map(([reason, n]) => `${reason} ${n}행`),
  };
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

/** 메타데이터의 지문 — 칸 차례와 무관(되돌리기의 CAS) */
export const reasoningMetadataSha256 = (m: ProblemMetadata) =>
  createHash("sha256")
    .update(
      stable({
        schemaVersion: m.schemaVersion,
        provenance: m.provenance,
        contentDomain: m.contentDomain,
        abilityDomain: m.abilityDomain,
        typeKey: m.typeKey,
        details: m.details,
      }),
    )
    .digest("hex");

const sameMetadata = (now: ProblemMetadata | null, want: ProblemMetadata) =>
  !!now &&
  now.schemaVersion === want.schemaVersion &&
  now.provenance === want.provenance &&
  now.contentDomain === want.contentDomain &&
  now.abilityDomain === want.abilityDomain &&
  now.typeKey === want.typeKey &&
  stable(now.details) === stable(want.details);

const expectCount = (step: string, got: number, want: number) => {
  if (got !== want)
    throw new Error(
      `REASONING_METADATA_COUNT_MISMATCH ${step}: ${got} ≠ ${want}`,
    );
};

/** 한 거래 안에서: 잠가 다시 읽어 계획 때와 같은지(CAS) → 메타데이터 넣기 → 다시 읽어 검산 */
export async function applyReasoningMetadata(
  sql: SqlClient,
  plan: ReasoningMetadataPlan,
): Promise<ReasoningBackupRow[]> {
  if (plan.issues.length) throw new Error("REASONING_METADATA_HAS_ISSUES");
  const fresh = await readReasoningState(sql, true);
  const byId = new Map(fresh.map((r) => [r.id, r]));
  const planned = new Map(plan.rows.map((r) => [r.id, r]));
  const stale =
    plan.rows.some((p) => {
      const now = byId.get(p.id);
      return (
        !now ||
        now.metadata !== null ||
        now.externalId !== p.externalId ||
        reasoningRowSha256(now) !== p.rowSha256
      );
    }) ||
    // 계획 뒤에 메타데이터 없이 새로 들어온 행 — 드라이런의 수(--expect-rows)가 더는 맞지 않는다
    fresh.some((r) => r.metadata === null && !planned.has(r.id));
  if (stale) throw new Error("REASONING_METADATA_PLAN_STALE");
  const data = JSON.stringify(
    plan.rows.map(({ id, metadata: m }) => ({
      problem_id: id,
      schema_version: m.schemaVersion,
      content_domain: m.contentDomain,
      ability_domain: m.abilityDomain,
      type_key: m.typeKey,
      provenance: m.provenance,
      details: m.details,
    })),
  );
  const inserted = await sql.$queryRaw<{ id: string }[]>(Prisma.sql`
    INSERT INTO public.problem_metadata
      (problem_id, schema_version, content_domain, ability_domain, type_key, provenance, details)
    SELECT d.problem_id, d.schema_version, d.content_domain, d.ability_domain, d.type_key, d.provenance, d.details
    FROM jsonb_to_recordset(${data}::jsonb) AS d(problem_id uuid, schema_version int,
      content_domain text, ability_domain text, type_key text, provenance text, details jsonb)
    ORDER BY d.problem_id
    RETURNING problem_id::text AS id`);
  expectCount("problem_metadata", inserted.length, plan.rows.length);
  const back = new Map((await readReasoningState(sql)).map((r) => [r.id, r]));
  return inserted.map(({ id }) => {
    const p = planned.get(id);
    const now = back.get(id);
    if (
      !p ||
      !now?.metadata ||
      reasoningRowSha256(now) !== p.rowSha256 ||
      !sameMetadata(now.metadata, p.metadata)
    )
      throw new Error("REASONING_METADATA_READBACK_MISMATCH");
    return {
      id,
      externalId: p.externalId,
      grade: p.grade,
      createdDay: p.createdDay,
      rowSha256: p.rowSha256,
      metadataSha256: reasoningMetadataSha256(now.metadata),
    };
  });
}

/** 되돌려도 되는가 — 행 지문과 메타데이터가 도구가 쓴 그대로인지(순수). 어긋나는 사유마다 행 수 */
export function reasoningRevertRefusals(
  backup: ReasoningMetadataBackup,
  fresh: readonly ReasoningStoredRow[],
): string[] {
  const byId = new Map(fresh.map((r) => [r.id, r]));
  const count = new Map<string, number>();
  const bump = (reason: string) =>
    count.set(reason, (count.get(reason) ?? 0) + 1);
  for (const p of backup.rows) {
    const now = byId.get(p.id);
    if (!now || now.externalId !== p.externalId) {
      bump("행이 없거나 바깥 열쇠가 다르다");
      continue;
    }
    if (reasoningRowSha256(now) !== p.rowSha256)
      bump("문항 행이 실행 기록과 다르다");
    if (
      !now.metadata ||
      reasoningMetadataSha256(now.metadata) !== p.metadataSha256
    )
      bump("메타데이터가 도구가 쓴 값이 아니다");
  }
  return [...count].map(([reason, n]) => `${reason} ${n}행`);
}

/** 실행 기록의 값이 지금 값일 때만 지운다. 하나라도 어긋나면 거래를 중단한다. */
export async function revertReasoningMetadata(
  sql: SqlClient,
  backup: ReasoningMetadataBackup,
) {
  if (backup.kind !== "reasoning-problem-metadata-committed")
    throw new Error("REASONING_METADATA_BACKUP_KIND");
  const refusals = reasoningRevertRefusals(
    backup,
    await readReasoningState(sql, true),
  );
  if (refusals.length)
    throw new Error(
      `REASONING_METADATA_REVERT_REFUSED: ${refusals.join(" · ")}`,
    );
  const ids = backup.rows.map((r) => r.id);
  const deleted = await sql.$queryRaw<{ id: string }[]>(Prisma.sql`
    DELETE FROM public.problem_metadata m
    WHERE m.problem_id = ANY(${ids}::uuid[])
    RETURNING m.problem_id::text AS id`);
  expectCount("problem_metadata", deleted.length, ids.length);
  return { metadata: deleted.length };
}

function writeReasoningBackupOnce(
  file: string,
  backup: ReasoningMetadataBackup,
) {
  const fd = openSync(file, "wx");
  try {
    writeSync(fd, `${JSON.stringify(backup, null, 2)}\n`);
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}

/** 거래가 성공한 뒤에만 되돌리기용 실행 기록을 남긴다. */
export async function commitReasoningMetadata(
  transact: (
    apply: (sql: SqlClient) => Promise<ReasoningBackupRow[]>,
  ) => Promise<ReasoningBackupRow[]>,
  plan: ReasoningMetadataPlan,
  backupFile: string,
) {
  if (lstatSync(backupFile, { throwIfNoEntry: false }))
    throw new Error("REASONING_METADATA_BACKUP_EXISTS");
  accessSync(dirname(backupFile), constants.W_OK);

  const rows = await transact((tx) => applyReasoningMetadata(tx, plan));
  const backup: ReasoningMetadataBackup = {
    kind: "reasoning-problem-metadata-committed",
    createdAt: new Date().toISOString(),
    rows,
  };
  try {
    writeReasoningBackupOnce(backupFile, backup);
  } catch (error) {
    // DB 는 이미 커밋되었으므로 새 파일로 옮겨 적을 수 있게 기록을 함께 출력한다.
    throw new Error(
      `REASONING_METADATA_COMMITTED_RECORD_WRITE_FAILED (${safeCode(error)})\n${JSON.stringify(backup, null, 2)}`,
    );
  }
  return { metadata: rows.length };
}

const tally = (values: readonly string[]) =>
  Object.fromEntries(
    [...Map.groupBy(values, (v) => v)]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, vs]) => [k, vs.length]),
  );

/** 드라이런 요약 — 수와 꼴만. 문항 글 · id · 바깥 열쇠 · 조건 값(`parameters` · `logicalKey`)은 싣지 않는다 */
export function summarizeReasoningPlan(plan: ReasoningMetadataPlan) {
  const first = plan.rows[0]?.metadata;
  const g = first?.details.generation;
  return {
    fill: plan.rows.length,
    done: plan.done.length,
    issues: plan.issues,
    byGrade: tally(plan.rows.map((r) => r.grade)),
    byDay: tally(plan.rows.map((r) => r.createdDay)),
    families: new Set(plan.rows.map((r) => r.metadata.typeKey)).size,
    manifests: new Set(
      plan.rows.map((r) => r.metadata.details.generation?.manifestVersion),
    ).size,
    contentDomains: tally(
      plan.rows.map((r) => String(r.metadata.contentDomain)),
    ),
    abilityDomains: tally(
      plan.rows.map((r) => String(r.metadata.abilityDomain)),
    ),
    detailKeys: tally(
      plan.rows.map((r) => Object.keys(r.metadata.details).sort().join(",")),
    ),
    sample: first && {
      schemaVersion: first.schemaVersion,
      provenance: first.provenance,
      contentDomain: first.contentDomain,
      abilityDomain: first.abilityDomain,
      typeKey: first.typeKey,
      typeLabel: first.details.typeLabel,
      abilityEvidence: first.details.abilityEvidence,
      conceptLinks: first.details.conceptLinks,
      representation: first.details.representation,
      verification: first.details.verification,
      rubricPoints: first.details.rubric?.totalPoints,
      generation: g && {
        engine: g.engine,
        engineVersion: g.engineVersion,
        manifestVersion: g.manifestVersion,
        familyId: g.familyId,
        familyVersion: g.familyVersion,
        origin: g.origin,
        seed: g.seed,
        variant: g.variant,
        contentDigest: g.contentDigest,
      },
    },
  };
}

export type ReasoningArgs =
  | { mode: "dry-run" }
  | { mode: "apply"; expectRows: number; backup: string | undefined }
  | { mode: "revert"; revertFile: string };

export function parseReasoningArgs(
  args: string[],
  env: { ALLOW_SHARED_IMPORT?: string } = {
    ALLOW_SHARED_IMPORT: process.env.ALLOW_SHARED_IMPORT,
  },
): ReasoningArgs {
  const { values } = parseArgs({
    args,
    options: {
      apply: { type: "boolean", default: false },
      revert: { type: "string" },
      "expect-rows": { type: "string" },
      backup: { type: "string" },
    },
  });
  if (values.apply && values.revert) throw new Error("APPLY_OR_REVERT");
  if ((values.apply || values.revert) && env.ALLOW_SHARED_IMPORT !== "1")
    throw new Error("SHARED_WRITE_GATE_CLOSED");
  if (values.revert) return { mode: "revert", revertFile: values.revert };
  if (!values.apply) return { mode: "dry-run" };
  const expectRows = Number(values["expect-rows"]);
  if (!values["expect-rows"] || !Number.isInteger(expectRows) || expectRows < 1)
    throw new Error("EXPECT_ROWS_REQUIRED");
  return { mode: "apply", expectRows, backup: values.backup };
}

/** `enrich-legacy-engine-problem-metadata.ts --reasoning …` 이 부른다 */
export async function runReasoningMetadata(argv: string[]) {
  const args = parseReasoningArgs(argv);
  const db = new PrismaClient({ log: [] });
  try {
    if (args.mode === "revert") {
      const backup = JSON.parse(
        readFileSync(args.revertFile, "utf8"),
      ) as ReasoningMetadataBackup;
      const result = await db.$transaction(
        (tx) => revertReasoningMetadata(tx, backup),
        { isolationLevel: "Serializable", timeout: 120_000, maxWait: 20_000 },
      );
      console.log(JSON.stringify({ mode: "revert", ...result }));
      return;
    }
    const stored = await readOnly(db, (tx) => readReasoningState(tx));
    const plan = await planReasoningMetadata(stored);
    console.log(
      JSON.stringify(
        {
          mode: args.mode === "apply" ? "apply-plan" : "dry-run",
          ...summarizeReasoningPlan(plan),
        },
        null,
        2,
      ),
    );
    if (args.mode === "dry-run") {
      console.log(
        "드라이런 — 운영에 쓰지 않았다. 채우려면 ALLOW_SHARED_IMPORT=1 … --reasoning --apply --expect-rows <fill>",
      );
      return;
    }
    if (plan.issues.length) throw new Error("REASONING_METADATA_HAS_ISSUES");
    if (plan.rows.length !== args.expectRows)
      throw new Error(
        `REASONING_METADATA_ROW_COUNT ${plan.rows.length} ≠ --expect-rows ${args.expectRows}`,
      );
    const backupFile = args.backup ?? DEFAULT_REASONING_BACKUP;
    const result = await commitReasoningMetadata(
      (apply) =>
        db.$transaction(apply, {
          isolationLevel: "Serializable",
          timeout: 120_000,
          maxWait: 20_000,
        }),
      plan,
      backupFile,
    );
    console.log(`실행 기록 ${result.metadata}행 → ${backupFile}`);
    console.log(JSON.stringify({ mode: "apply", ...result }));
  } catch (error) {
    throw error instanceof Error && error.message.startsWith("REASONING_")
      ? error
      : new Error(safeCode(error));
  } finally {
    await db.$disconnect();
  }
}
