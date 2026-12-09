/**
 * 영어 총평지 바탕 — 시험지 + 최신 분석에서 **코드가 확정한 사실**만 모은 것.
 * 클라이언트 안전(순수 함수). 서버(총평지 만들기 — `v3Run.ts`)와 화면(«이전 근거» 판정)이 같은 함수로 만들어 서명을 견준다.
 *
 * 원칙
 * - AI 는 여기 있는 사실을 해설할 뿐이다 — 영어 총평지 지시문(`v3.ts`)이 이 사실을 싣고, 거르기가 이 사실로 문장을 가린다.
 * - 미확인은 미확인으로 남긴다(배점 null 을 0으로, 출처 미확인을 교과서로 바꾸지 않는다).
 * - 채점 근거(scoring_source)·성취기준 근거(standards_source) 없는 채점·성취기준 기록은 스냅샷에 싣지 않는다.
 * - 수학 헬퍼 중 영어에 의미가 다른 것(가중 평균·킬러 비중·변별력)은 쓰지 않는다.
 * - 유형 · 능력은 공용 정규화(`shared/subject` 의 normalize* · *Label)를 거쳐 읽는다 — 이름을 여기 박지 않는다
 *   (능력 축은 다른 갈래가 바꿀 수 있다).
 */
import { checkAnalysisReadiness, readCompleteness } from "../../readiness";
import { pointsEqual, roundPoints, sumPoints } from "../../shared/points";
import {
  FORMAT_LABELS,
  resolveQuestionFormat,
} from "../../shared/question-format";
import { countByLevel, questionLevel } from "../../shared/difficulty";
import { readExamRound } from "../../shared/exam-round";
import { hasAnyExamStats, readExamStats } from "../../shared/exam-stats";
import {
  abilityDomainLabel,
  normalizeAbilityDomain,
  normalizeQuestionType,
  questionTypeLabel,
} from "../../shared/subject";
import {
  isConfirmedSource,
  readEnglishQuestionAnalysis,
  SOURCE_LABELS,
  SUBTYPE_LABELS,
  THINKING_LABELS,
  TRANSFORMATION_LABELS,
  VERIFICATION_LABELS,
  type EnglishQuestionAnalysis,
} from "../question-evidence";
import type {
  EnglishCommentaryContext,
  EnglishCommentaryContextQuestion,
  EnglishSourceStatus,
} from "./schema";

/**
 * 소문항 배점 합계 검사 — mathlab `question-evidence-schema.ts::validateEnglishSubquestionPoints` 그대로.
 * 그 파일(근거 저장 검증)은 문항 근거 편집 갈래가 들인다 — 여기서는 총평이 쓰는 이 한 함수만 둔다.
 */
export function validateEnglishSubquestionPoints(
  parts: Array<{ points: number | null }>,
  parentPoints: unknown,
): string | null {
  if (!parts.length || typeof parentPoints !== "number") return null;
  const sum = sumPoints(parts.map((p) => p.points));
  if (
    sum > parentPoints ||
    (parts.every((p) => p.points != null) && !pointsEqual(sum, parentPoints))
  ) {
    return "소문항 배점 합계가 문항 배점과 일치해야 합니다";
  }
  return null;
}

/**
 * 출처 확인 상태 — 시험지 명시 · 교사 확인은 «확인», 그 밖은 «미확인».
 * 🔴 AI 추정(verification `estimated`)도 «미확인»이다(원장님 2026-12-08).
 */
export function englishSourceStatus(source: {
  kind: string;
  verification: string;
}): EnglishSourceStatus {
  return isConfirmedSource(source) ? "confirmed" : "unconfirmed";
}

/** 컨텍스트 입력 — ExamPaper 와 최신 ExamAnalysis 의 필요한 열만. Json 열은 unknown 그대로 받는다. */
export interface EnglishCommentaryInput {
  examPaper: {
    id: string;
    title?: string | null;
    schoolName?: string | null;
    grade?: string | null;
    /** ExamPaper.category (자유 문자열) — examScope.examCategory 가 없을 때만 참고 */
    category?: string | null;
    examScope?: unknown;
    examStats?: unknown;
  };
  analysis: {
    id: string;
    questions: unknown;
    summary?: unknown;
    totalPoints?: number | null;
  };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}
function cleanText(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.replace(/\s+/g, " ").trim();
  return t ? t.slice(0, max) : null;
}
function validPoints(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 100
    ? roundPoints(v)
    : null;
}

/** 채점·성취기준 근거가 없는 기록은 싣지 않는다 — 출처 없는 채점 주장을 원천 차단 */
function sanitizeEvidence(raw: unknown): EnglishQuestionAnalysis {
  const e = readEnglishQuestionAnalysis(raw);
  if (!e.scoring_source) {
    e.accepted_answers = null;
    e.scoring_criteria = null;
    e.subquestions = e.subquestions.map((p) => ({
      ...p,
      scoring_criteria: null,
    }));
  }
  if (!e.standards_source) e.achievement_standards = [];
  // 🔴 AI 추정 출처는 바탕에 싣지 않는다 — 미확인과 같다(원장님 2026-12-08 · 저장값은 그대로)
  if (e.source.verification === "estimated")
    e.source = {
      kind: "unknown",
      title: null,
      location: null,
      evidence: null,
      verification: "unverified",
    };
  return e;
}

function readList<T>(
  raw: unknown,
  pick: (o: Record<string, unknown>) => T | null,
  max = 12,
): T[] {
  if (!Array.isArray(raw)) return [];
  const out: T[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    const v = pick(item);
    if (v) out.push(v);
    if (out.length >= max) break;
  }
  return out;
}

function normalizeQuestions(raw: unknown): EnglishCommentaryContextQuestion[] {
  if (!Array.isArray(raw)) return [];
  const out: EnglishCommentaryContextQuestion[] = [];
  raw.forEach((item) => {
    if (!isPlainObject(item)) return;
    const num = item.question_number;
    if (typeof num !== "string" && typeof num !== "number") return;
    const ref = String(num).trim();
    if (!ref) return;

    const evidence = sanitizeEvidence(item.english_analysis);
    const format = resolveQuestionFormat(item);
    const type = normalizeQuestionType("ENGLISH", item.question_type);
    const ability = normalizeAbilityDomain(
      "ENGLISH",
      item.ability_domain,
      type,
    );
    const points = validPoints(item.points);
    const level = questionLevel(item.difficulty);
    const teacherJudged =
      !!item.difficulty_reviewed ||
      (item.ai_difficulty !== undefined && item.ai_difficulty !== null);
    const rawComment = cleanText(item.ai_comment, 500);
    const review = isPlainObject(item.english_analysis_review)
      ? item.english_analysis_review
      : null;
    const sourceStatus = englishSourceStatus(evidence.source);
    const sourceVerified = sourceStatus === "confirmed";
    const verificationKey: string = evidence.source.verification;

    const ctx: EnglishCommentaryContextQuestion = {
      ref,
      format,
      formatLabel: FORMAT_LABELS[format],
      type,
      typeLabel: type ? questionTypeLabel(type, "ENGLISH") : "미분류",
      ability,
      abilityLabel: ability ? abilityDomainLabel(ability, "ENGLISH") : "미분류",
      topic: cleanText(item.topic, 200),
      points,
      difficulty: level,
      difficultyBasis:
        level === null ? "unknown" : teacherJudged ? "teacher" : "ai",
      // 자동 분석 실패 문항의 ⚠️ 안내문은 근거가 아니다 (shared/question-evidence.ts 와 같은 규칙)
      aiComment: rawComment && !rawComment.startsWith("⚠️") ? rawComment : null,
      keyVocab: readList(item.key_vocab, (o) => {
        const word = cleanText(o.word, 80);
        return word ? { word, meaning: cleanText(o.meaning, 80) } : null;
      }),
      keyStructures: readList(item.key_structures, (o) => {
        const pattern = cleanText(o.pattern, 120);
        return pattern ? { pattern, meaning: cleanText(o.meaning, 80) } : null;
      }),
      evidence,
      evidenceReviewed:
        !!review &&
        typeof review.reviewed_at === "string" &&
        typeof review.reviewed_by === "string",
      subtypeLabel: evidence.subtype ? SUBTYPE_LABELS[evidence.subtype] : null,
      thinkingLabel: evidence.thinking
        ? THINKING_LABELS[evidence.thinking]
        : null,
      sourceLabel: sourceVerified
        ? SOURCE_LABELS[evidence.source.kind]
        : "미확인",
      verificationLabel:
        (VERIFICATION_LABELS as Record<string, string>)[verificationKey] ??
        "미확인",
      transformationLabel: evidence.transformation_evidence
        ? TRANSFORMATION_LABELS[evidence.transformation]
        : null,
      sourceStatus,
      sourceKindLabel: sourceVerified
        ? SOURCE_LABELS[evidence.source.kind]
        : null,
      difficultyReason: cleanText(item.difficulty_reason, 200),
    };
    out.push(ctx);
  });
  return out;
}

const EXAM_CATEGORIES = ["MIDTERM", "FINAL", "MOCK", "OTHER"] as const;
type ExamCategory = (typeof EXAM_CATEGORIES)[number];
const CATEGORY_FROM_KO: Record<string, ExamCategory> = {
  중간: "MIDTERM",
  기말: "FINAL",
  모의: "MOCK",
};

function readExamCategory(
  examScope: unknown,
  category: string | null | undefined,
  categoryKo: string | null,
): ExamCategory | null {
  const fromScope =
    isPlainObject(examScope) && typeof examScope.examCategory === "string"
      ? examScope.examCategory.trim().toUpperCase()
      : "";
  if ((EXAM_CATEGORIES as readonly string[]).includes(fromScope))
    return fromScope as ExamCategory;
  const fromColumn =
    typeof category === "string" ? category.trim().toUpperCase() : "";
  if ((EXAM_CATEGORIES as readonly string[]).includes(fromColumn))
    return fromColumn as ExamCategory;
  return categoryKo ? (CATEGORY_FROM_KO[categoryKo] ?? null) : null;
}

/** examScope 는 레거시 string[] 또는 신형 { topics } — 배열 여부부터 확인한다 (§11) */
function readScopeTopics(examScope: unknown): string[] {
  const raw = Array.isArray(examScope)
    ? examScope
    : isPlainObject(examScope) && Array.isArray(examScope.topics)
      ? examScope.topics
      : [];
  return [
    ...new Set(
      raw.map((t) => cleanText(t, 200)).filter((t): t is string => !!t),
    ),
  ].slice(0, 30);
}

export function buildEnglishCommentaryContext(
  input: EnglishCommentaryInput,
): EnglishCommentaryContext {
  const { examPaper, analysis } = input;
  const questions = normalizeQuestions(analysis.questions);
  const completeness = readCompleteness(analysis.summary);

  const { counts, unknown } = countByLevel(questions);
  const round = readExamRound({
    title: examPaper.title ?? null,
    examScope: examPaper.examScope,
  });
  const examCategory = readExamCategory(
    examPaper.examScope,
    examPaper.category,
    round.categoryKo,
  );
  const stats = readExamStats(examPaper.examStats);

  return {
    contextVersion: 1,
    analysisId: analysis.id,
    exam: {
      examPaperId: examPaper.id,
      title: cleanText(examPaper.title, 200),
      schoolName: cleanText(examPaper.schoolName, 100),
      grade: cleanText(examPaper.grade, 30),
      year: round.year,
      semester: round.semester,
      categoryKo: round.categoryKo,
      examCategory,
      isMock: examCategory === "MOCK",
      scopeTopics: readScopeTopics(examPaper.examScope),
    },
    totals: {
      declaredQuestions: completeness?.declaredQuestions ?? null,
      declaredPoints: completeness?.declaredPoints ?? null,
      completeness: completeness?.status ?? null,
    },
    difficulty: {
      counts,
      unknown,
      teacher: questions.filter((q) => q.difficultyBasis === "teacher").length,
      ai: questions.filter((q) => q.difficultyBasis === "ai").length,
    },
    evidence: {
      verifiedSources: questions.filter((q) => q.sourceStatus === "confirmed")
        .length,
      observed: questions.filter((q) => !!q.evidence.observation).length,
    },
    flags: {
      hasListening: questions.some(
        (q) =>
          q.type === "listening" ||
          (q.evidence.subtype ?? "").startsWith("listening_"),
      ),
      // 직접 답을 쓰는 문항은 **형식**으로만 판정한다 — 영작 유형을 객관식으로 물은 문항은 서술형이 아니다(표시 뷰와 같은 기준)
      hasWrittenResponse: questions.some((q) => q.format !== "objective"),
    },
    examStats: hasAnyExamStats(stats) ? stats : null,
    questions,
  };
}

export interface EnglishCommentaryReadiness {
  ready: boolean;
  /** 사용자 노출 한국어 사유 */
  reasons: string[];
}

/**
 * 만들기 전 차단 — 서버(`v3Run.ts`)와 화면이 같은 함수를 쓴다.
 * 기본 분석 readiness(누락·배점 합계·배점 미인식·단원 미분류) + 문항 번호 중복 + 소문항 배점 초과.
 * 출처 미확인·세부 근거 부족은 차단 사유가 **아니다**.
 */
export function checkEnglishCommentaryReadiness(
  input: EnglishCommentaryInput,
): EnglishCommentaryReadiness {
  const normalized = normalizeQuestions(input.analysis.questions);
  if (!normalized.length)
    return { ready: false, reasons: ["분석된 문항이 없습니다"] };

  const base = checkAnalysisReadiness({
    questions: normalized.map((n) => ({
      points: n.points,
      topic: n.topic,
    })),
    totalPoints: input.analysis.totalPoints ?? null,
    summary: input.analysis.summary,
  });
  const reasons = [...base.reasons];

  const counts = new Map<string, number>();
  for (const n of normalized) counts.set(n.ref, (counts.get(n.ref) ?? 0) + 1);
  const dup = [...counts.entries()].filter(([, c]) => c > 1).map(([r]) => r);
  if (dup.length) reasons.push(`문항 번호가 중복됩니다 (${dup.join(", ")})`);

  for (const n of normalized) {
    const issue = validateEnglishSubquestionPoints(
      n.evidence.subquestions,
      n.points,
    );
    if (issue) reasons.push(`문항 ${n.ref}: ${issue}`);
  }
  return { ready: reasons.length === 0, reasons };
}
