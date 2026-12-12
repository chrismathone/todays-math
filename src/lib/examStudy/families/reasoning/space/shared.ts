export const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

export const numbers = (values: readonly number[], unit = "") =>
  values.map((n) => `$${n}$${unit}`).join(", ");

export const tuples = (rows: readonly (readonly number[])[]) =>
  rows.map((row) => `$(${row.join(", ")})$`).join(", ");

/** These families print all evidence in text. Never ignore a suffix or an extra diagram. */
export function readPrompt(
  content: string,
  pattern: RegExp,
  figure?: Record<string, unknown>,
) {
  const match = pattern.exec(content);
  if (figure != null || !match || match[0] !== content) {
    throw new Error("문제의 조건과 발문을 확인하세요.");
  }
  return match.slice(1);
}

export function requireResults<T>(values: T[]): T[] {
  if (!values.length) throw new Error("조건을 만족하는 경우가 없습니다.");
  return values;
}
