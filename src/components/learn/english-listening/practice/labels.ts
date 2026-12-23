/** 듣기평가 연습 화면의 낱말 — 학년 · 회차 · 판 · 번호 글자. */
import {
  LISTENING_PRACTICE_GRADE_LABELS,
  LISTENING_PRACTICE_GRADES,
  type ListeningPracticeGrade,
  type ListeningPracticeSetKind,
} from "@/contracts/listeningPractice.contract";
import { LISTENING_QUESTION_TYPE_LABELS } from "@/contracts/englishListeningMetadata.contract";

export const GRADES = LISTENING_PRACTICE_GRADES;
export const gradeLabel = (grade: ListeningPracticeGrade) =>
  LISTENING_PRACTICE_GRADE_LABELS[grade];

/** 1 = 봄(3 · 4월 시행) · 2 = 가을(9월 시행) */
export const roundTitle = (year: number, round: number) =>
  `${year} ${round === 1 ? "봄" : "가을"}`;

export const KINDS: readonly ListeningPracticeSetKind[] = [
  "original",
  "low",
  "mid",
  "high",
];
/** 회차 줄의 짧은 이름 */
export const KIND_SHORT: Record<ListeningPracticeSetKind, string> = {
  original: "기출",
  low: "하",
  mid: "중",
  high: "상",
};
/** 고르기 창 · 머리의 이름 */
export const KIND_LONG: Record<ListeningPracticeSetKind, string> = {
  original: "실제 기출",
  low: "변형 하",
  mid: "변형 중",
  high: "변형 상",
};

export const CIRCLED = ["①", "②", "③", "④", "⑤"] as const;
/** 보기 글이 번호 글자 하나면(표 · 소리 보기 — core 의 약속) 번호를 한 번만 그린다 */
export const isNumberOnly = (text: string) =>
  (CIRCLED as readonly string[]).includes(text.trim());

export const typeLabel = (type: string) =>
  (LISTENING_QUESTION_TYPE_LABELS as Record<string, string>)[type] ?? type;

const NATIVE = [
  "",
  "한",
  "두",
  "세",
  "네",
  "다섯",
  "여섯",
  "일곱",
  "여덟",
  "아홉",
];
/** «여덟 문장» — 1 ~ 39 는 우리말 수, 그 밖은 숫자 */
export function nativeCount(n: number): string {
  if (n < 1 || n > 39) return String(n);
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  const ten = ["", "열", "스물", "서른"][tens]!;
  if (!ones) return tens === 2 ? "스무" : ten;
  return `${ten}${NATIVE[ones]}`;
}

/** 0:24 — 남은 시간(올림) */
export function clock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export const GRADE_KEY = "listening-practice:grade";
export const FORM_KEY = "listening-practice:form";

export function remembered<T extends string>(
  key: string,
  allowed: readonly T[],
): T | null {
  try {
    const value = localStorage.getItem(key);
    return value && (allowed as readonly string[]).includes(value)
      ? (value as T)
      : null;
  } catch {
    return null;
  }
}
export function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // 개인 정보 보호 창 — 기억하지 못해도 화면은 돈다
  }
}

/**
 * 말하는 사람 — 한글 글자만(원장님 2026-12-11: «W» 를 단추로 알고 누르셨다). 모르는 값은 그대로.
 * 한 문항의 화자가 하나뿐이면(안내 방송 · 일기 예보) 어디에도 표시하지 않는다 — `showSpeakers`.
 */
const SPEAKER_NAMES: Record<string, string> = {
  W: "여자",
  M: "남자",
  N: "설명",
};
export const speakerName = (code: string) => SPEAKER_NAMES[code] ?? code;
export const showSpeakers = (speakers: readonly (string | null)[]) =>
  // 누가 말하는지 적지 않은 줄은 세지 않는다(손으로 쓴 대본)
  new Set(speakers.filter(Boolean)).size > 1;
