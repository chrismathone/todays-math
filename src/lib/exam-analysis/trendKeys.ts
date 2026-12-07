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
 * 공용 계산 모듈(`shared/subject` · `shared/question-format` · `shared/constants`)의 주인은 ea-core 다.
 * 그 파일들은 영어 상수까지 끌고 와서 이 갈래는 `math/constants`(글자 그대로 복사)만 쓰고,
 * 수학 갈래의 규칙을 여기서 감쌌다. B 걸음에서 ea-core 판이 main 에 있으면 그것을 부르도록 바꾼다.
 */
import {
  QUESTION_TYPE_KEYS,
  QUESTION_TYPE_LABELS,
  TYPE_TO_STANDARD,
} from "./math/constants";

/** mathlab `shared/subject.ts` normalizeEnumKey — AI 변형(CALCULATION · problem-solving)을 소문자 + 밑줄로 */
function normalizeEnumKey(raw: unknown): string {
  return String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/-/g, "_");
}

/**
 * 유형 → 2022 개정 네 영역 키. mathlab `normalizeQuestionType('MATH', raw)` 의 수학 갈래와 같다
 * (모르는 키는 «변화와 관계»). 빈 값은 원본 집계처럼 `calculation`(→ 수와 연산)으로 본다.
 */
export function trendQuestionType(raw: unknown): string {
  const key = normalizeEnumKey(raw) || "calculation";
  const standard = TYPE_TO_STANDARD[key];
  if (standard) return standard;
  if ((QUESTION_TYPE_KEYS as readonly string[]).includes(key)) return key;
  return "change_relation";
}

/** mathlab `shared/constants.ts` DIFFICULTY_LEGACY_MAP — 옛 4단계 키 → 5단계 */
const DIFFICULTY_LEGACY_MAP: Record<string, string> = {
  concept: "1",
  pattern: "2",
  reasoning: "4",
  creative: "5",
};

/** 난이도 → "1"~"5". 원본 집계처럼 빈 값은 "3" 으로 센다 */
export function trendDifficulty(raw: unknown): string {
  const key = String(raw || "3");
  return DIFFICULTY_LEGACY_MAP[key] || key;
}

export type TrendQuestionFormat = "objective" | "short_answer" | "essay";
const FORMATS: readonly TrendQuestionFormat[] = [
  "objective",
  "short_answer",
  "essay",
];
/** mathlab `shared/question-format.ts` FORMAT_ALIASES */
const FORMAT_ALIASES: Record<string, TrendQuestionFormat> = {
  essay: "essay",
  서술형: "essay",
  서답형: "essay",
  논술형: "essay",
  short_answer: "short_answer",
  shortanswer: "short_answer",
  단답형: "short_answer",
  주관식: "short_answer",
  objective: "objective",
  multiple_choice: "objective",
  multiplechoice: "objective",
  객관식: "objective",
  선택형: "objective",
};

/** mathlab `resolveQuestionFormat` — 반드시 셋 중 하나. 형식이 비었을 때만 번호(«서답형3»)로 서술형을 알아본다 */
export function trendQuestionFormat(q: {
  question_format?: unknown;
  question_number?: unknown;
}): TrendQuestionFormat {
  const raw = String(q.question_format ?? "").trim();
  if (raw) {
    if ((FORMATS as readonly string[]).includes(raw))
      return raw as TrendQuestionFormat;
    const alias = FORMAT_ALIASES[raw.toLowerCase().replace(/[\s-]/g, "")];
    if (alias) return alias;
  }
  if (/서답|서술/.test(String(q.question_number ?? ""))) return "essay";
  return "objective";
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

export const TREND_FORMAT_LABELS: Record<string, string> = {
  objective: "객관식",
  short_answer: "단답형",
  essay: "서술형",
};
