export type RainMode = "choice" | "input";
export type RainDifficulty = "easy" | "normal" | "hard";

export const RAIN_MODE_LABELS = {
  choice: "번호 고르기",
  input: "직접 입력",
} satisfies Record<RainMode, string>;

export const RAIN_DIFFICULTY_LABELS = {
  easy: "쉬움",
  normal: "보통",
  hard: "어려움",
} satisfies Record<RainDifficulty, string>;

/** 자판의 전각 숫자·부호와 일반적인 소수 표기를 같은 값으로 읽는다. */
export function normalizeRainAnswer(raw: string): number | null {
  const word = raw
    .trim()
    .replace(/[０-９]/g, (digit) => String(digit.charCodeAt(0) - 0xff10))
    .replace(/[−－]/g, "-")
    .replaceAll("＋", "+")
    .replaceAll("．", ".");
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(word)) return null;
  const number = Number(word);
  return Number.isFinite(number) ? number || 0 : null;
}

/** 지금의 초등 답은 양의 정수, 중등 답은 부호가 있을 수 있는 정수다. */
export function rainInputKeyboard(grade: string): "numeric" | "text" {
  return /^(중1|중2|중3)$/.test(grade) ? "text" : "numeric";
}

/** 기존 번호 고르기 기록은 같은 학년 키에서 계속 읽는다. */
export function rainRecordCondition(
  grade: string,
  mode: RainMode,
  difficulty: RainDifficulty = "normal",
): string {
  if (difficulty !== "normal") return `${grade}::${mode}::${difficulty}`;
  return mode === "input" ? `${grade}::input` : grade;
}
