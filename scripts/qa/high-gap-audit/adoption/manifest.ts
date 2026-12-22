/**
 * 공통수학1 회복 849행의 명부 — 행의 꼴, 지문, 엔진으로 다시 만들기, DB 없이 하는 전수 검사.
 *
 * 되살리는 행(422)은 본문을 싣지 않고 지문만 싣는다. 명부가 저장된 글을 바꿀 길이 없게 하려는 것이다.
 * 새 행(427)은 명부의 글과 엔진이 지금 만드는 글이 글자까지 같아야 한다.
 */
import type { Difficulty } from "../../../../src/contracts/difficulty";
import type { ProblemMetadata } from "../../../../src/contracts/problemMetadata.contract";
import {
  asMultipleChoice,
  asShortAnswer,
} from "../../../../src/lib/engine/deriveFormats";
import { choiceSeed } from "../../../../src/lib/engine/expandEngine";
import { createRng } from "../../../../src/lib/elementary/rng";
import {
  HIGH_CONCEPTS,
  HIGH_LESSONS,
  highLessonKey,
} from "../../../../src/lib/examStudy/families/reasoning/high/curriculum";
import { renderFigureSpec } from "../../../../src/lib/figure/renderFigureSpec";
import {
  generateHighGapRevision,
  HIGH_GAP_REVISION_BOOK,
  REVISED,
} from "../../../../src/lib/high/gapRevision/common1";
import {
  generateHighGapReplacement,
  REPLACEMENT,
} from "../../../../src/lib/high/gapRevision/common1New";
import {
  generateHighGapReplacementRound2,
  REPLACEMENT_ROUND2,
} from "../../../../src/lib/high/gapRevision/common1NewRound2";
import { REVISED_ROUND2 } from "../../../../src/lib/high/gapRevision/common1Round2";
import {
  highFamilyKey,
  parseHighExternalId,
} from "../../../../src/lib/high/loadKey";
import { actualFormatDigest } from "../../../../src/lib/problem/actualFormat";
import type { HighEngineEntry } from "../../../../src/lib/problem/engineProvenance";
import { classifyFormat } from "../../../../src/lib/problem/provenance";
import { sha256 } from "../../../db/problem-actual-format";
import { stableJson } from "../../../import/protected-question-maintenance";
import { notation, replayDigest } from "../replay";

export const RECOVERY_VERSION = "high-common1-recovery-v1";
const FORMATS = {
  객관식: "multiple_choice",
  단답형: "short_answer",
} as const;

/** 두 도구가 함께 보는 문항의 내용. DB 에서 읽은 행과 명부의 새 행이 같은 꼴이다. */
export type Body = {
  externalId: string;
  familyKey: string;
  unitId: string;
  grade: string;
  section: string;
  difficulty: string;
  problemType: string;
  questionType: string;
  content: string;
  answer: string;
  solution: string;
  figureSvg: string | null;
};
export type Action = "metadata" | "difficulty" | "insert";
export type RecoveryRow = {
  action: Action;
  /** 한 거래로 다루는 단위 */
  type: string;
  id: string;
  externalId: string;
  familyKey: string;
  unitId: string;
  section: string;
  difficulty: Difficulty;
  questionType: "객관식" | "단답형";
  /** 같은 발문의 묶음. 짝 없이 객관식만 있는 유형(H1-046 · H1-090)은 NULL 이다. */
  groupKey: string | null;
  actualFormat: string;
  actualFormatDigest: string;
  /** 회복을 마친 행의 전체 재현 지문(replay.ts) */
  rowDigest: string;
  metadata: ProblemMetadata;
  /** 이 행이 대신하는 옛 행. 잠긴 채 남아 있어야 한다. */
  replaces: readonly string[];
  evidence: readonly { concept: string; line: string }[];
  structure: string;
  /** 새 행에만 있다 */
  body?: Body;
};
/** 처음 적재한 840행 하나의 운영 상태. 이 값과 다르면 아무것도 쓰지 않는다. */
export type StoredRow = {
  id: string;
  externalId: string;
  unitId: string;
  difficulty: Difficulty;
  allowed: boolean;
  groupKey: string | null;
  rowDigest: string;
  metadataDigest: string;
  formatDigest: string;
};
export type Manifest = {
  version: typeof RECOVERY_VERSION;
  capturedAt: string;
  /** 운영이 쓰는 형식 판. 새 행에 적는다. */
  formatVersion: string;
  /** 지금 코드의 해시. 위와 다르면 운영에 쓸 수 없다. */
  codeFormatVersion: string;
  stored: StoredRow[];
  rows: RecoveryRow[];
};

export const stem = (content: string) => content.split("\n①")[0]!;
/** 같은 문항인가를 가르는 값. H1-032 처럼 발문이 같고 그림만 다른 문항이 있어 그림까지 본다. */
export const face = (b: Pick<Body, "content" | "figureSvg">) =>
  JSON.stringify([stem(b.content), b.figureSvg]);
/** jsonb 를 다녀온 값과 견줄 때 쓴다. updated_at 처럼 저장할 때마다 바뀌는 칸은 넣지 않는다. */
export const metadataDigest = (m: ProblemMetadata) =>
  sha256(
    stableJson([
      m.schemaVersion,
      m.contentDomain,
      m.abilityDomain,
      m.typeKey,
      m.provenance,
      m.details,
    ]),
  );
export const bodyDigest = (b: Body) => replayDigest(b, b.figureSvg);

/**
 * 자체 검증 지문. 메타데이터의 `approvalKey` 에 적어, DB 의 행만 읽고도 «승인한 그 행인가»를 다시 셀 수 있다.
 * 본문 · 정답 · 해설 · 그림 · 단원 · 난도 · 묶음 · 메타데이터 가운데 하나라도 바뀌면 달라진다.
 */
export function approvalKeyOf(
  b: Body,
  groupKey: string | null,
  metadata: ProblemMetadata,
): string {
  const details: Partial<ProblemMetadata["details"]> = { ...metadata.details };
  delete details.approvalKey;
  return sha256(
    stableJson([
      RECOVERY_VERSION,
      bodyDigest(b),
      b.unitId,
      groupKey,
      metadataDigest({ ...metadata, details }),
    ]),
  );
}

export const questionId = (r: { id: string; groupKey: string | null }) =>
  r.groupKey ?? `row:${r.id}`;

export const allowlistEntry = (r: RecoveryRow): HighEngineEntry => ({
  externalId: r.externalId,
  familyKey: r.familyKey,
  unitId: r.unitId,
  difficulty: r.difficulty,
  questionType: r.questionType,
});

/** 외부 키만 보고 새 행을 다시 만든다. 명부에 없는 유형 · 씨앗은 만들지 못한다. */
export async function regenerate(externalId: string) {
  const at = parseHighExternalId(externalId);
  if (!at) throw new Error(`열쇠를 못 읽는다: ${externalId}`);
  const [book, section, type] = at.typeKey.split("|") as [
    string,
    string,
    string,
  ];
  if (book !== HIGH_GAP_REVISION_BOOK)
    throw new Error(`새 판의 열쇠가 아니다: ${externalId}`);
  const p =
    type in REVISED
      ? generateHighGapRevision(type, at.seed, at.variant, REVISED)
      : type in REVISED_ROUND2
        ? generateHighGapRevision(type, at.seed, at.variant, REVISED_ROUND2)
        : type in REPLACEMENT
          ? generateHighGapReplacement(type, at.seed, at.variant)
          : type in REPLACEMENT_ROUND2
            ? generateHighGapReplacementRound2(type, at.seed, at.variant)
            : null;
  if (!p || p.unitSection !== section)
    throw new Error(`등록된 새 판이 아니다: ${externalId}`);
  const familyKey = highFamilyKey(at.typeKey);
  const given = {
    content: p.content,
    answer: p.answer,
    solution: p.solution,
    distractors: p.distractors,
    familyKey,
  } as never;
  const made =
    at.questionType === "객관식"
      ? asMultipleChoice(given, createRng(choiceSeed(familyKey, at.variant)))
      : asShortAnswer(given);
  let figureSvg: string | null = null;
  if (p.figureSpec) {
    const drawn = await renderFigureSpec(p.figureSpec as never);
    if (!drawn.ok) throw new Error(`그림을 못 그렸다: ${externalId}`);
    figureSvg = drawn.svg;
  }
  return {
    familyKey,
    section,
    difficulty: p.difficulty,
    questionType: at.questionType,
    content: made.content,
    answer: made.answer,
    solution: made.solution,
    figureSvg,
  };
}

const lessonOf = (section: string) =>
  HIGH_LESSONS.find((l) => l.section === section);
const conceptOf = new Map(HIGH_CONCEPTS.map((c) => [c.id, c]));
const lessonByKey = new Map(HIGH_LESSONS.map((l) => [highLessonKey(l), l]));

/** 개념 · 성취기준 · 차시. 정밀검토 차시의 개념은 핵심으로도 보조로도 받지 않는다. */
export function conceptFaults(r: RecoveryRow, solution: string): string[] {
  const out: string[] = [];
  const d = r.metadata.details;
  const lesson = lessonOf(r.section);
  if (!lesson) out.push("등록되지 않은 차시");
  else if (lesson.scope !== "linked") out.push("정밀검토 차시");
  const links = d.conceptLinks ?? [];
  if (!links.some((l) => l.role === "target")) out.push("핵심 개념이 없다");
  for (const { id } of links) {
    const concept = conceptOf.get(id);
    if (!concept) out.push(`등록되지 않은 개념 ${id}`);
    else if (lessonByKey.get(concept.section)?.scope !== "linked")
      out.push(`정밀검토 차시의 개념 ${id}`);
    const line = r.evidence.find((e) => e.concept === id)?.line;
    if (!line || !solution.split("\n").includes(line))
      out.push(`${id} 를 쓴 풀이 줄이 해설에 없다`);
  }
  const standards = d.achievementStandards ?? [];
  if (!lesson?.standards.some((s) => standards.includes(s)))
    out.push("차시의 성취기준이 없다");
  const known = new Set(HIGH_LESSONS.flatMap((l) => l.standards));
  if (standards.some((s) => !known.has(s))) out.push("모르는 성취기준");
  return out;
}

/** 메타데이터 · 형식 · 자체 지문. DB 에서 되읽은 행에도 그대로 쓴다. */
export function rowFaults(r: RecoveryRow, b: Body): string[] {
  const out = conceptFaults(r, b.solution);
  const at = parseHighExternalId(r.externalId);
  const m = r.metadata;
  const g = m.details.generation;
  if (!at || highFamilyKey(at.typeKey) !== r.familyKey) out.push("유형 키");
  if (at?.questionType !== r.questionType) out.push("형식 이름");
  if (bodyDigest(b) !== r.rowDigest || b.unitId !== r.unitId)
    out.push("재현 지문");
  if (
    m.schemaVersion !== 1 ||
    m.provenance !== "engine" ||
    !m.contentDomain ||
    !m.abilityDomain ||
    m.typeKey !== at?.typeKey ||
    g?.engine !== "legacy-math" ||
    g.familyId !== at?.typeKey ||
    g.seed !== at?.seed ||
    g.variant !== at?.variant ||
    !m.details.solutionStrategy ||
    !m.details.solutionBranch ||
    !m.details.difficultyBasis?.length ||
    !m.details.verification?.includes(
      "independent-solution: 발문만 읽는 별도 계산",
    )
  )
    out.push("메타데이터");
  if (m.details.approvalKey !== approvalKeyOf(b, r.groupKey, m))
    out.push("자체 검증 지문");
  const input = { ...b, questionGroupKey: r.groupKey };
  if (
    classifyFormat(input) !== FORMATS[r.questionType] ||
    r.actualFormat !== FORMATS[r.questionType]
  )
    out.push("실제 형식");
  if (actualFormatDigest(input) !== r.actualFormatDigest) out.push("형식 지문");
  return out;
}

/** 새 행 하나를 엔진의 글 · 지면 규칙과 견준다. */
export async function insertFaults(r: RecoveryRow): Promise<string[]> {
  const b = r.body;
  if (!b) return ["새 행인데 글이 없다"];
  const out = rowFaults(r, b);
  const made = await regenerate(r.externalId);
  for (const key of Object.keys(made) as (keyof typeof made)[])
    if (made[key] !== b[key]) out.push(`엔진의 ${key} 와 다르다`);
  out.push(...notation(b));
  const marks = r.metadata.details.distractorMarks ?? [];
  if (
    r.questionType === "객관식" &&
    (marks.length !== 4 || new Set(marks.map((x) => x[0])).size !== 4)
  )
    out.push("오답 네 개의 까닭이 없다");
  return out;
}

/** 행 사이의 관계. 같은 발문은 같은 묶음 하나에만 있고, 옛 행과 겹쳐 나갈 수 없다. */
export function relationFaults(m: Manifest): string[] {
  const out: string[] = [];
  const stored = new Map(m.stored.map((s) => [s.externalId, s]));
  const recovered = new Set(m.rows.map((r) => r.externalId));
  const unique = (name: string, values: readonly string[]) => {
    if (new Set(values).size !== values.length) out.push(`${name} 겹침`);
  };
  unique(
    "문항 ID",
    m.rows.map((r) => r.id),
  );
  unique(
    "외부 ID",
    m.rows.map((r) => r.externalId),
  );
  unique(
    "묶음과 형식",
    m.rows.map((r) => `${questionId(r)}|${r.questionType}`),
  );
  const difficulty = new Map<string, string>();
  for (const r of m.rows) {
    const old = stored.get(r.externalId);
    if (r.action === "insert") {
      if (old) out.push(`${r.externalId}: 이미 있는 외부 ID`);
      if (!r.replaces.length) out.push(`${r.externalId}: 대신할 옛 행이 없다`);
    } else if (
      !old ||
      old.id !== r.id ||
      old.unitId !== r.unitId ||
      r.body ||
      // 되살리는 행이 적을 수 있는 것은 같은 묶음의 잠긴 짝뿐이다.
      r.replaces.some(
        (id) => !r.groupKey || stored.get(id)?.groupKey !== r.groupKey,
      ) ||
      (r.action === "metadata") !== (old.difficulty === r.difficulty) ||
      (r.action === "difficulty" && old.allowed) ||
      old.groupKey !== r.groupKey
    )
      out.push(`${r.externalId}: 옛 행과 맞지 않는다`);
    for (const id of r.replaces) {
      const locked = stored.get(id);
      if (!locked || locked.allowed || recovered.has(id))
        out.push(`${id}: 잠긴 옛 행이 아니다`);
    }
    const seen = difficulty.get(questionId(r));
    if (seen !== undefined && seen !== r.difficulty)
      out.push(`${r.externalId}: 같은 묶음인데 난도가 다르다`);
    difficulty.set(questionId(r), r.difficulty);
  }
  // 되살리지 않는 옛 행은 모두 잠겨 있어야 한다. 하나라도 열려 있으면 새 판과 함께 나간다.
  for (const s of m.stored)
    if (!recovered.has(s.externalId) && s.allowed)
      out.push(`${s.externalId}: 되살리지 않는데 열려 있다`);
  return out;
}
