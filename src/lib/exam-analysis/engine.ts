import "server-only";

/**
 * 기출분석 기본 분석 엔진 — mathlab `src/lib/exam-analysis/ai-engine.ts` 의 수학 갈래를 옮긴 것.
 *
 * 바뀐 것(머지 검토 §4):
 * - 부르는 곳: Gemini → Claude 공용 전송(`claudeTransport.ts` — Sonnet 5.5 · effort low · PDF document 블록).
 *   `temperature` 는 보내지 않는다. 호출은 주입할 수 있다(시험은 모킹 — 실호출 금지).
 * - 지시문 끝에 표기 규칙 문단(`EXAM_NOTATION_RULES`)을 붙이고, 받은 단원을 정본으로 맞춘다(`canonicalTopic`).
 * - 사용량(토큰 · 비용)을 재시도까지 합쳐 돌려준다 — 분석 행의 `summary.usage` 에 저장한다.
 * - 보정 플라이휠(원본에서도 꺼져 있었다)은 옮기지 않았다.
 * - 과목은 판(`ExamEngineProfile`)으로 받는다 — 기본은 수학(`MATH_ENGINE_PROFILE`). 오늘 영어 «기출분석»(2026-12-08)은 영어 판
 *   (`english/engineProfile.ts` — 핵심 어휘 · 문항 근거 칸, 표기 규칙 문단 · 단원 정본화 없음)을 넘긴다. 이 파일은 영어 파일을 import 하지 않는다.
 *
 * 그대로인 것(원본의 안전장치): 유형 2022 키 정규화 · 배점 합 신뢰도 벌점 · 번호 구멍 채우기 ·
 * AI 신고 만점/문항 수와 대조한 누락 검사 → 재분석 1회 → 남은 누락은 빈 문항으로 드러내기 · 분포는 문항에서 다시 센다.
 */

import { CLAUDE_DEFAULT_MODEL } from "@/lib/ai/claudeModels";

import { callClaude, type ExamClaudeFile } from "./claudeTransport";
import {
  CONFIDENCE_THRESHOLDS,
  CURRENT_PROMPT_VERSION,
} from "./shared/constants";
import { roundPoints, sumPoints } from "./shared/points";
import { isEssay } from "./shared/question-format";
import {
  defaultQuestionType,
  normalizeAbilityDomain,
  normalizeQuestionType,
} from "./shared/subject";
import { tallyQuestions } from "./shared/summary-tally";
import type {
  AnalysisCompleteness,
  AnalyzedQuestion,
  BasicAnalysisResult,
} from "./types";
import { canonicalTopic, EXAM_NOTATION_RULES } from "./unitName";
import {
  sumExamUsage,
  type ExamAnalysisUsageRecord,
  type ExamClaudeUsage,
} from "./usage";

/**
 * 과목마다 다른 엔진 칸. 나머지(누락 검사 · 재분석 · 번호 구멍 · 배점 벌점 · 분포 다시 세기)는 과목과 상관없이 같다.
 */
export type ExamEngineProfile = {
  subject: "MATH" | "ENGLISH";
  /** 지시문 끝에 붙이는 문단 — 수학은 표기 규칙(측정으로 단원 일치를 올린 것) */
  promptSuffix: string;
  /** 받은 단원 → 저장할 단원 */
  topicOf: (topic: unknown, grade: string | null) => string | null;
  /** 과목만의 문항 칸 — 받은 문항 원본(`raw`)에서 읽어 정리한 것만 덧붙인다 */
  extraFieldsOf?: (raw: Record<string, unknown>) => Partial<AnalyzedQuestion>;
};

export const MATH_ENGINE_PROFILE: ExamEngineProfile = {
  subject: "MATH",
  promptSuffix: EXAM_NOTATION_RULES,
  topicOf: (topic, grade) => canonicalTopic(topic, { grade }),
};

export const EXAM_ANALYSIS_MODEL = CLAUDE_DEFAULT_MODEL;
/** `mathlab_exam_analysis.model_version`(50자) — 옛 판 검사는 `prompt v…` 를 읽는다. `+nr1` = 표기 규칙 문단 */
export const EXAM_ANALYSIS_MODEL_VERSION = `${EXAM_ANALYSIS_MODEL} / prompt ${CURRENT_PROMPT_VERSION.MATH}+nr1`;
/** 측정 원형과 같은 출력 상한 */
export const EXAM_ANALYSIS_MAX_TOKENS = 32_000;
/** 호출 하나의 시간 제한 — 측정 p95 28초 · 최대 43초. 재분석까지 두 번이 라우트 상한(300초) 안에 든다 */
export const EXAM_ANALYSIS_CALL_TIMEOUT_MS = 120_000;

export type ExamVisionCall = (request: {
  prompt: string;
  files: readonly ExamClaudeFile[];
  maxTokens: number;
  timeoutMs: number;
}) => Promise<{
  text: string;
  usage: ExamClaudeUsage;
  costNanoUsd: number | null;
  model: string;
}>;

const defaultCall: ExamVisionCall = (request) => callClaude(request);

// ── JSON 읽기(원본 그대로) ──

/**
 * 코드펜스·앞뒤 설명 문장을 걷어내고 JSON 객체/배열만 남긴다.
 * 모델이 "시험지를 읽겠습니다.{...}" 처럼 JSON 앞에 한국어를 붙이는 경우가 있다.
 */
export function isolateJsonPayload(text: string): string {
  let cleaned = text.trim();

  const fence = cleaned.match(/```(?:json)?\s*\n?([\s\S]*?)```/);
  if (fence) {
    cleaned = fence[1]!.trim();
  } else if (cleaned.startsWith("```")) {
    const lines = cleaned.split("\n");
    lines.shift();
    if (lines[lines.length - 1]?.trim() === "```") lines.pop();
    cleaned = lines.join("\n").trim();
  }

  const objStart = cleaned.indexOf("{");
  const arrStart = cleaned.indexOf("[");
  let start = -1;
  if (objStart === -1) start = arrStart;
  else if (arrStart === -1) start = objStart;
  else start = Math.min(objStart, arrStart);
  if (start < 0) return cleaned;

  const closer = cleaned[start] === "{" ? "}" : "]";
  const end = cleaned.lastIndexOf(closer);
  if (end > start) return cleaned.slice(start, end + 1);
  return cleaned.slice(start);
}

/** JSON 응답에서 코드 펜스 제거 후 파싱 — 잘린 구조 · LaTeX 백슬래시를 한 번씩 고쳐 본다 */
export function parseJsonResponse<T = unknown>(
  text: string,
  onRepair?: (kind: "truncated" | "escape") => void,
): T {
  const cleaned = isolateJsonPayload(text);

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // ── 1단계: 잘린 JSON 구조 복구 + trailing comma 제거 + undefined → null ──
    let fixed = cleaned;
    const openQuotes = (fixed.match(/"/g) || []).length;
    if (openQuotes % 2 !== 0) fixed += '"';
    const openBrackets =
      (fixed.match(/\[/g) || []).length - (fixed.match(/\]/g) || []).length;
    const openBraces =
      (fixed.match(/\{/g) || []).length - (fixed.match(/\}/g) || []).length;
    for (let i = 0; i < openBrackets; i++) fixed += "]";
    for (let i = 0; i < openBraces; i++) fixed += "}";
    fixed = fixed.replace(/,\s*([}\]])/g, "$1");
    fixed = fixed.replace(/:\s*undefined\b/g, ": null");
    try {
      const parsed = JSON.parse(fixed) as T;
      // 괄호를 자동으로 닫아 살려낸 응답이다 = **뒤가 잘렸다**는 뜻.
      onRepair?.("truncated");
      return parsed;
    } catch {
      // ── 2단계: invalid escape character 자동 정정 ──
      // ai_comment 등에 LaTeX(\frac, \( 등)를 JSON 이스케이프 없이 내면 "Bad escaped character".
      // JSON 표준 escape(\" \\ \/ \b \f \n \r \t \uXXXX) 밖의 `\X` 는 `\\X` 로 바꿔 백슬래시를 보존한다.
      let fixed2 = fixed.replace(/\\(?!["\\/bfnrtu])/g, "\\\\");
      fixed2 = fixed2.replace(/"((?:[^"\\]|\\.)*)"/g, (_m, inner: string) => {
        const escaped = inner
          .replace(/\r\n/g, "\\n")
          .replace(/\n/g, "\\n")
          .replace(/\r/g, "\\n")
          .replace(/\t/g, "\\t");
        return `"${escaped}"`;
      });
      try {
        const parsed = JSON.parse(fixed2) as T;
        onRepair?.("escape");
        return parsed;
      } catch (e3) {
        // 원문은 싣지 않는다 — 사용자 화면에 갈 수 있는 오류다
        throw new Error(
          `AI 응답 JSON 파싱 실패: ${e3 instanceof Error ? e3.message : String(e3)}`,
        );
      }
    }
  }
}

// ── 배점 검증 및 신뢰도 페널티(원본 그대로) ──

function validateAndPenalize(result: BasicAnalysisResult): BasicAnalysisResult {
  const { exam_info, questions } = result;

  const questionsWithPoints = questions.filter(
    (q) => q.points !== null && q.points > 0,
  );
  const pointsSum = questionsWithPoints.reduce(
    (sum, q) => sum + (q.points ?? 0),
    0,
  );

  // 총점과 합산이 다른 경우 신뢰도 페널티 (기준 = AI 신고 만점)
  const declaredPoints = exam_info.declared_total_points ?? null;
  if (
    declaredPoints !== null &&
    declaredPoints > 0 &&
    pointsSum > 0 &&
    pointsSum !== declaredPoints
  ) {
    const ratio = Math.abs(pointsSum - declaredPoints) / declaredPoints;
    const penalty = Math.min(ratio * 0.3, 0.2); // 최대 20% 페널티
    result.questions = questions.map((q) => ({
      ...q,
      confidence: Math.max(0, Number((q.confidence - penalty).toFixed(3))),
    }));
  }

  // 문항 수 불일치 페널티 — 반드시 declared_total_questions(AI 신고값)와 비교한다.
  // exam_info.total_questions 는 emit 된 개수라 questions.length 와 항상 같아 검사가 죽는다.
  const declaredQuestions = exam_info.declared_total_questions ?? null;
  if (
    declaredQuestions !== null &&
    declaredQuestions > 0 &&
    questions.length !== declaredQuestions
  ) {
    const penalty = 0.1;
    result.questions = result.questions.map((q) => ({
      ...q,
      confidence: Math.max(0, Number((q.confidence - penalty).toFixed(3))),
    }));
  }

  return result;
}

// ── 누락 감지(원본 그대로) ──

/**
 * AI 신고값(만점/문항수) 대비 실제 산출물을 대조해 누락 여부를 판정.
 * - AI 가 만점/문항수를 신고하지 않음 → 'unverifiable' (기준이 없으면 판정하지 않는다)
 * - 배점 미인식(null) 문항 존재 → 합계 부족이 누락 때문인지 판독 실패 때문인지 구분 불가 → 'unverifiable'
 */
export function assessCompleteness(
  result: BasicAnalysisResult,
  retried = false,
): AnalysisCompleteness {
  const { exam_info, questions } = result;
  const declaredQuestions = exam_info.declared_total_questions ?? null;
  const declaredPoints = exam_info.declared_total_points ?? null;
  const emittedQuestions = questions.length;
  const pointsSum = sumPoints(questions.map((q) => q.points));
  const nullPoints = questions.filter(
    (q) => q.points === null || q.points === 0,
  ).length;

  const base = {
    declaredQuestions,
    declaredPoints,
    emittedQuestions,
    pointsSum,
    filledQuestions: 0,
    retried,
  };

  if (declaredQuestions === null && declaredPoints === null) {
    return {
      ...base,
      status: "unverifiable",
      pointsShortfall: 0,
      reason: "AI가 만점·문항 수를 판독하지 못해 누락 검증을 하지 못했습니다",
    };
  }

  const questionShortfall =
    declaredQuestions !== null && declaredQuestions > emittedQuestions
      ? declaredQuestions - emittedQuestions
      : 0;
  const pointsShortfall =
    declaredPoints !== null && declaredPoints > 0
      ? roundPoints(declaredPoints - pointsSum)
      : 0;

  if (questionShortfall === 0 && nullPoints > 0 && pointsShortfall !== 0) {
    return {
      ...base,
      status: "unverifiable",
      pointsShortfall,
      reason: `${nullPoints}개 문항의 배점이 미인식이라 누락 여부를 확정할 수 없습니다`,
    };
  }

  if (questionShortfall === 0 && Math.abs(pointsShortfall) < 0.5) {
    return { ...base, status: "ok", pointsShortfall: 0, reason: "" };
  }

  const parts: string[] = [];
  if (questionShortfall > 0)
    parts.push(
      `문항 ${questionShortfall}개 누락 (시험지 ${declaredQuestions}문항 중 ${emittedQuestions}문항만 분석)`,
    );
  if (pointsShortfall > 0)
    parts.push(
      `배점 ${roundPoints(pointsShortfall)}점 부족 (만점 ${declaredPoints}점, 분석 합계 ${pointsSum}점)`,
    );
  if (pointsShortfall < 0)
    parts.push(
      `배점 ${roundPoints(-pointsShortfall)}점 초과 (만점 ${declaredPoints}점, 분석 합계 ${pointsSum}점)`,
    );

  return {
    ...base,
    status: "incomplete",
    pointsShortfall,
    reason: parts.join(" · "),
  };
}

/** 재분석 결과가 1차보다 나은지 — 완전한 쪽 > 부족분이 적은 쪽 > 문항이 많은 쪽 */
function isBetterPass(
  next: AnalysisCompleteness,
  prev: AnalysisCompleteness,
): boolean {
  const rank = (c: AnalysisCompleteness) =>
    c.status === "ok" ? 0 : c.status === "unverifiable" ? 1 : 2;
  if (rank(next) !== rank(prev)) return rank(next) < rank(prev);
  const gap = (c: AnalysisCompleteness) =>
    Math.abs(c.pointsShortfall) +
    Math.max(0, (c.declaredQuestions ?? 0) - c.emittedQuestions) * 10;
  if (gap(next) !== gap(prev)) return gap(next) < gap(prev);
  return next.emittedQuestions > prev.emittedQuestions;
}

type Subject = ExamEngineProfile["subject"];

/** placeholder 가 추가된 뒤 exam_info·summary 를 questions 와 다시 맞춘다. */
function syncSummary(
  result: BasicAnalysisResult,
  subject: Subject,
): BasicAnalysisResult {
  const dist = tallyQuestions(result.questions, subject);
  return {
    ...result,
    exam_info: {
      ...result.exam_info,
      total_questions: result.questions.length,
      format_distribution: dist.format,
    },
    summary: {
      ...result.summary,
      difficulty_distribution:
        dist.difficulty as unknown as BasicAnalysisResult["summary"]["difficulty_distribution"],
      type_distribution:
        dist.type as unknown as BasicAnalysisResult["summary"]["type_distribution"],
      average_difficulty: dist.dominantDifficulty,
      dominant_type: dist.dominantType,
    },
  };
}

function makePlaceholder(
  questionNumber: number,
  points: number | null,
  confidenceReason: string,
  comment: string,
  subject: Subject,
): AnalyzedQuestion {
  return {
    question_number: questionNumber,
    question_format: "objective",
    // 판독하지 못한 문항이다 — 난이도를 아는 척하지 않는다 (미정으로 두어 집계에서 빠진다).
    difficulty: null,
    difficulty_reason: null,
    question_type: defaultQuestionType(subject),
    ability_domain: null,
    points,
    topic: null,
    ai_comment: comment,
    confidence: 0,
    confidence_reason: confidenceReason,
    is_correct: null,
    student_answer: null,
    earned_points: null,
    error_type: null,
  };
}

/**
 * 꼬리 누락 보정 — 마지막 문항(들)이 통째로 빠진 경우 placeholder 를 뒤에 덧붙인다.
 * fillNumberGaps 로는 잡히지 않는다(갭 탐색이 min..max 사이만 돈다). 실제 누락은 대부분 배점이 큰 마지막 서술형이다.
 */
export function appendMissingTail(
  result: BasicAnalysisResult,
  completeness: AnalysisCompleteness,
  subject: Subject = "MATH",
): { result: BasicAnalysisResult; filled: number } {
  if (completeness.status !== "incomplete") return { result, filled: 0 };

  const { declaredQuestions, emittedQuestions, pointsShortfall } = completeness;
  const questionShortfall =
    declaredQuestions !== null && declaredQuestions > emittedQuestions
      ? declaredQuestions - emittedQuestions
      : 0;

  // 배점만 부족하면 최소 1개 누락으로 간주. 배점 초과(음수)는 판독 오류라 보정 대상 아님.
  const count =
    questionShortfall > 0 ? questionShortfall : pointsShortfall > 0 ? 1 : 0;
  if (count === 0) return { result, filled: 0 };

  const perQuestion =
    pointsShortfall > 0 ? roundPoints(pointsShortfall / count) : null;

  let maxNum = 0;
  for (const q of result.questions) {
    const n =
      typeof q.question_number === "string"
        ? parseInt(q.question_number, 10)
        : q.question_number;
    if (!isNaN(n) && n > maxNum) maxNum = n;
  }

  const placeholders = Array.from({ length: count }, (_, i) =>
    makePlaceholder(
      maxNum + i + 1,
      perQuestion,
      "자동 분석 누락 — 시험지 확인 필요",
      perQuestion !== null
        ? `⚠️ 마지막 문항이 자동 분석에서 누락되었습니다. 시험지를 확인하고 문항 정보를 직접 입력해 주세요. (배점은 부족분 ${roundPoints(pointsShortfall)}점 기준 자동 배정)`
        : "⚠️ 마지막 문항이 자동 분석에서 누락되었습니다. 시험지를 확인하고 배점과 문항 정보를 직접 입력해 주세요.",
      subject,
    ),
  );

  return {
    result: {
      ...result,
      exam_info: {
        ...result.exam_info,
        total_questions: result.questions.length + count,
      },
      questions: [...result.questions, ...placeholders],
    },
    filled: count,
  };
}

/** 문항 번호 갭 자동 보정 — 객관식/단답형 숫자 번호의 가운데 구멍만(서술형 문자열 번호는 제외) */
function fillNumberGaps(
  result: BasicAnalysisResult,
  subject: Subject,
): BasicAnalysisResult {
  const { exam_info, questions } = result;

  const numericQuestions = questions.filter((q) => {
    if (isEssay(q)) return false;
    const n =
      typeof q.question_number === "string"
        ? parseInt(q.question_number, 10)
        : q.question_number;
    return !isNaN(n);
  });

  if (numericQuestions.length < 2) return result;

  const nums = numericQuestions
    .map((q) => Number(q.question_number))
    .sort((a, b) => a - b);
  const min = nums[0]!;
  const max = nums[nums.length - 1]!;

  const existing = new Set(nums);
  const missing: number[] = [];
  for (let n = min; n <= max; n++) {
    if (!existing.has(n)) missing.push(n);
  }
  if (missing.length === 0) return result;

  const objWithPoints = numericQuestions.filter(
    (q) => q.points !== null && q.points > 0,
  );
  const objAvg =
    objWithPoints.length > 0
      ? objWithPoints.reduce((s, q) => s + (q.points ?? 0), 0) /
        objWithPoints.length
      : 0;

  const currentSum = questions.reduce((s, q) => s + (q.points ?? 0), 0);
  const totalPoints = exam_info.total_points || 100;
  const diff = totalPoints - currentSum;

  let perGap: number | null = null;
  let reason = "판독 실패 — 점수 수동 입력 필요";

  if (objAvg > 0 && missing.length > 0 && diff > 0) {
    const expected = objAvg * missing.length;
    const tolerance = expected * 0.5;
    if (diff >= expected - tolerance && diff <= expected + tolerance) {
      perGap = Math.round(diff / missing.length);
      reason = `갭 자동 보정 (객관식 평균 ${objAvg.toFixed(1)}점 기준)`;
    }
  }

  const placeholders = missing.map((n) =>
    makePlaceholder(
      n,
      perGap,
      reason,
      perGap !== null
        ? "⚠️ 이 문항은 자동 분석에 실패했습니다. 시험지를 확인하고 정보를 직접 입력해 주세요. (점수는 객관식 평균을 기준으로 자동 추정)"
        : "⚠️ 이 문항은 자동 분석에 실패했습니다. 시험지를 확인하고 점수와 정보를 직접 입력해 주세요.",
      subject,
    ),
  );

  const sorted = [...questions, ...placeholders].sort((a, b) => {
    const aIsEssay = isEssay(a);
    const bIsEssay = isEssay(b);
    if (aIsEssay && !bIsEssay) return 1;
    if (!aIsEssay && bIsEssay) return -1;
    const aNum =
      typeof a.question_number === "string"
        ? parseInt(a.question_number, 10) || 0
        : a.question_number;
    const bNum =
      typeof b.question_number === "string"
        ? parseInt(b.question_number, 10) || 0
        : b.question_number;
    return aNum - bNum;
  });

  return {
    ...result,
    exam_info: { ...exam_info, total_questions: sorted.length },
    questions: sorted,
  };
}

function validateBasicResult(result: unknown): result is BasicAnalysisResult {
  if (!result || typeof result !== "object") return false;
  const r = result as Record<string, unknown>;
  if (!r.exam_info || typeof r.exam_info !== "object") return false;
  if (!r.summary || typeof r.summary !== "object") return false;
  if (!Array.isArray(r.questions)) return false;
  const examInfo = r.exam_info as Record<string, unknown>;
  return typeof examInfo.total_questions === "number";
}

type CallRecord = { usage: ExamClaudeUsage; costNanoUsd: number | null };

async function runAnalysisPass(
  input: AnalyzeExamInput,
  calls: CallRecord[],
): Promise<BasicAnalysisResult> {
  const call = input.call ?? defaultCall;
  const profile = input.profile ?? MATH_ENGINE_PROFILE;
  const subject = profile.subject;
  const reply = await call({
    prompt: `${input.prompt}${profile.promptSuffix}`,
    files: input.files,
    maxTokens: EXAM_ANALYSIS_MAX_TOKENS,
    timeoutMs: input.timeoutMs ?? EXAM_ANALYSIS_CALL_TIMEOUT_MS,
  });
  calls.push({ usage: reply.usage, costNanoUsd: reply.costNanoUsd });
  const rawResult = parseJsonResponse<unknown>(reply.text);

  if (!validateBasicResult(rawResult)) {
    throw new Error(
      "AI 분석 결과가 올바른 구조가 아닙니다. exam_info, summary, questions 필드가 필요합니다.",
    );
  }

  const rawQuestions: AnalyzedQuestion[] = rawResult.questions.map((q, idx) => {
    const standardType = normalizeQuestionType(subject, q.question_type);
    const extra =
      profile.extraFieldsOf?.(q as unknown as Record<string, unknown>) ?? {};
    return {
      question_number: q.question_number ?? idx + 1,
      question_format: q.question_format ?? null,
      // ⚠️ null 을 '1'(기본)로 바꾸지 말 것 — 못 읽은 문항이 쉬운 문항으로 집계된다.
      difficulty: q.difficulty ?? null,
      difficulty_reason: q.difficulty_reason ?? null,
      question_type: standardType,
      ability_domain: normalizeAbilityDomain(
        subject,
        q.ability_domain,
        standardType,
      ),
      points: q.points ?? null,
      topic: profile.topicOf(q.topic, input.grade),
      ai_comment: q.ai_comment ?? null,
      ...extra,
      confidence:
        typeof q.confidence === "number"
          ? q.confidence
          : CONFIDENCE_THRESHOLDS.MEDIUM,
      confidence_reason: q.confidence_reason ?? null,
      // 스키마 밖 값(예: 문자열 "false")을 그대로 두면 하류가 "답안 있음"으로 오판한다 → boolean 만 통과.
      is_correct: typeof q.is_correct === "boolean" ? q.is_correct : null,
      student_answer: q.student_answer ?? null,
      earned_points: q.earned_points ?? null,
      error_type: q.error_type ?? null,
    };
  });

  // 보정 이음매 — mathlab `runAnalysisPass` 의 «통합 보정» 자리 그대로(분포를 세기 전). 엔진은 ea-admin 의 것
  // (`calibration.ts`)이고 여기에는 복사하지 않는다. 안 주면 원본 기본 동작(AI 값 그대로 — mathlab 도 비활성).
  // 보정하는 쪽이 바꾼 칸의 원래 값을 `ai_<field>` 에 남긴다(mathlab 규칙).
  const questions = input.calibrate
    ? input.calibrate(rawQuestions)
    : rawQuestions;

  const dist = tallyQuestions(questions, subject);
  const rawSchoolName = (
    rawResult.exam_info as unknown as Record<string, unknown>
  ).school_name;

  // AI 신고값 보존 — 누락 감지의 유일한 독립 기준. 미신고는 null(판정 불가와 구분).
  const declaredQuestions =
    typeof rawResult.exam_info.total_questions === "number" &&
    rawResult.exam_info.total_questions > 0
      ? rawResult.exam_info.total_questions
      : null;
  const declaredPoints =
    typeof rawResult.exam_info.total_points === "number" &&
    rawResult.exam_info.total_points > 0
      ? rawResult.exam_info.total_points
      : null;

  const result: BasicAnalysisResult = {
    exam_info: {
      total_questions: questions.length,
      total_points: declaredPoints ?? 100,
      school_name: typeof rawSchoolName === "string" ? rawSchoolName : null,
      declared_total_questions: declaredQuestions,
      declared_total_points: declaredPoints,
      format_distribution: dist.format,
    },
    summary: {
      difficulty_distribution:
        dist.difficulty as unknown as BasicAnalysisResult["summary"]["difficulty_distribution"],
      type_distribution:
        dist.type as unknown as BasicAnalysisResult["summary"]["type_distribution"],
      average_difficulty: dist.dominantDifficulty,
      dominant_type: dist.dominantType,
    },
    questions,
  };

  return syncSummary(
    fillNumberGaps(validateAndPenalize(result), subject),
    subject,
  );
}

export interface AnalyzeExamInput {
  files: readonly ExamClaudeFile[];
  /** 과목 지시문 빌더의 combined_prompt — 판의 끝 문단(수학은 표기 규칙)은 여기서 붙인다 */
  prompt: string;
  /** 시험지 학년(«중1» …) — 단원 정본화에 쓴다 */
  grade: string | null;
  call?: ExamVisionCall;
  timeoutMs?: number;
  onProgress?: (message: string) => void;
  /** 난이도 등 보정(ea-admin `calibration.ts` 가 B 걸음에서 잇는다) — 없으면 AI 값 그대로 */
  calibrate?: ExamQuestionCalibration;
  /** 과목 판 — 없으면 수학 */
  profile?: ExamEngineProfile;
}

/** 문항 보정 — 한 번의 분석 걸음(재분석 포함)마다 분포를 세기 전에 부른다. 바꾼 칸의 원값은 `ai_<field>` 에 남긴다. */
export type ExamQuestionCalibration = (
  questions: AnalyzedQuestion[],
) => AnalyzedQuestion[];

export interface AnalyzeExamOutput {
  result: BasicAnalysisResult;
  usage: ExamAnalysisUsageRecord;
}

/**
 * 시험지 분석 — 누락 감지 + 1회 재시도 + 남은 누락 드러내기.
 * 호출이 실패해 결과가 없으면 던진다. 그때 든 사용량은 `error.usage`(전송 오류)에 있다.
 */
export async function analyzeExam(
  input: AnalyzeExamInput,
): Promise<AnalyzeExamOutput> {
  if (!input.files.length) throw new Error("분석할 이미지가 없습니다");
  if (!input.prompt.trim()) throw new Error("분석 프롬프트가 비어있습니다");

  const calls: CallRecord[] = [];
  let result = await runAnalysisPass(input, calls);
  let completeness = assessCompleteness(result);

  if (completeness.status === "incomplete") {
    input.onProgress?.("문항 누락 감지 — 재분석 중");
    try {
      const retryResult = await runAnalysisPass(input, calls);
      const retryCompleteness = assessCompleteness(retryResult, true);
      if (isBetterPass(retryCompleteness, completeness)) {
        result = retryResult;
        completeness = retryCompleteness;
      } else {
        completeness = { ...completeness, retried: true };
      }
    } catch (error) {
      // 재분석 실패는 치명적이지 않다 — 1차 결과 + 누락 경고로 진행. 든 토큰은 센다.
      const usage = (error as { usage?: ExamClaudeUsage }).usage;
      if (usage)
        calls.push({
          usage,
          costNanoUsd:
            (error as { costNanoUsd?: number | null }).costNanoUsd ?? null,
        });
      completeness = { ...completeness, retried: true };
    }
  }

  const subject = (input.profile ?? MATH_ENGINE_PROFILE).subject;
  const { result: filled, filled: filledCount } = appendMissingTail(
    result,
    completeness,
    subject,
  );
  const synced = syncSummary(filled, subject);

  return {
    result: {
      ...synced,
      summary: {
        ...synced.summary,
        completeness: { ...completeness, filledQuestions: filledCount },
      },
    },
    usage: sumExamUsage(EXAM_ANALYSIS_MODEL, calls),
  };
}
