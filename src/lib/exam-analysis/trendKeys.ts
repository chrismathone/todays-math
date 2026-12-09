/**
 * 학교 경향 집계가 문항 하나를 읽는 규칙 — 유형 · 난이도 · 형식(수학만, 순수 함수).
 *
 * 원본: mathlab `api/exam-analysis/trends/route.ts` 의 `q.question_type || 'calculation'` ·
 * `normDiff(String(q.difficulty || '3'))` · `resolveQuestionFormat(q)`.
 *
 * 🔴 원본 집계는 유형 키를 정규화하지 않았다 — 옛 키(algebra · function · geometry · statistics)와
 * 2022 개정 네 영역 키(change_relation …)가 따로 세지고, AI 지시문에 영어 키가 그대로 갔다
 * (검토서 §6 «실제로 돌려 본 것» — 운영 사본 18장에서 22개 글 중 11개에 영어 키가 샜다).
 * 그래서 집계 전에 `normalizeQuestionType('MATH', …)` 와 같은 규칙으로 네 영역으로 접는다.
 *
 * 규칙은 공용 계산 모듈(주인 ea-core — `shared/subject` · `shared/question-format` · `shared/constants`)을 부른다.
 * 이 파일은 «학교 경향 집계가 빈 값을 어떻게 세나»(원본 집계의 기본값)만 더한다.
 */
import { DIFFICULTY_LEGACY_MAP } from "./shared/constants";
import {
  FORMAT_LABELS,
  resolveQuestionFormat,
  type FormatSourceQuestion,
} from "./shared/question-format";
import {
  defaultQuestionType,
  normalizeEnumKey,
  normalizeQuestionType,
  questionTypeLabel,
  toExamSubjectKey,
} from "./shared/subject";
import { QUESTION_TYPE_LABELS } from "./math/constants";

/**
 * 유형 → 그 과목의 축 키.
 * - 수학: 2022 개정 네 영역(`normalizeQuestionType('MATH', …)` — 모르는 키는 «변화와 관계»).
 *   빈 값은 원본 집계처럼 `calculation`(→ 수와 연산)으로 본다.
 * - 영어(오늘 영어 «기출분석» 5단계 · 2026-12-08): 내신 6유형(`normalizeQuestionType('ENGLISH', …)`).
 *   빈 값 · 모르는 값은 영어 기본 유형(독해 — `defaultQuestionType`). 수학 키로 새지 않는다.
 */
export function trendQuestionType(raw: unknown, subject = "MATH"): string {
  if (toExamSubjectKey(subject) === "ENGLISH")
    return (
      normalizeQuestionType("ENGLISH", raw) ?? defaultQuestionType("ENGLISH")
    );
  return (
    normalizeQuestionType("MATH", normalizeEnumKey(raw) || "calculation") ??
    "change_relation"
  );
}

/** 접은 유형 키의 라벨 — 과목대로(수학 네 영역 · 영어 6유형). 모르는 키는 그대로 */
export function trendTypeLabel(key: string, subject = "MATH"): string {
  return toExamSubjectKey(subject) === "ENGLISH"
    ? questionTypeLabel(key, "ENGLISH")
    : (TREND_TYPE_LABELS[key] ?? key);
}

/** 난이도 → "1"~"5"(옛 4단계 키는 5단계로). 원본 집계처럼 빈 값은 "3" 으로 센다 */
export function trendDifficulty(raw: unknown): string {
  const key = String(raw || "3");
  return DIFFICULTY_LEGACY_MAP[key] || key;
}

export type TrendQuestionFormat = "objective" | "short_answer" | "essay";

/** 반드시 셋 중 하나 — 형식이 비었을 때만 번호(«서답형3»)로 서술형을 알아본다(`resolveQuestionFormat`) */
export function trendQuestionFormat(
  q: FormatSourceQuestion,
): TrendQuestionFormat {
  return resolveQuestionFormat(q);
}

/** 인사이트 원본 라우트의 DIFF_LABELS */
export const TREND_DIFF_LABELS: Record<string, string> = {
  "1": "기본",
  "2": "표준",
  "3": "응용",
  "4": "심화",
  "5": "최고난도",
};

/**
 * 유형 라벨 — 2022 개정 네 영역(`math/constants` QUESTION_TYPE_LABELS).
 * 원본 인사이트 라우트의 옛 6분류(계산 · 도형 · 응용 · 증명 · 그래프 · 통계)는 지금 자료와 안 맞아 쓰지 않는다.
 */
export const TREND_TYPE_LABELS: Record<string, string> = QUESTION_TYPE_LABELS;

export const TREND_FORMAT_LABELS: Record<string, string> = FORMAT_LABELS;
