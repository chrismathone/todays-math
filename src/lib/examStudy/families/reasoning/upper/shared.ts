export function range(first: number, last: number): number[] {
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

export function lcm(a: number, b: number): number {
  let x = a;
  let y = b;
  while (y) [x, y] = [y, x % y];
  return (a / x) * b;
}

export const numbers = (values: readonly number[]) =>
  values.map((n) => `$${n}$`).join(", ");

export const tuples = (rows: readonly (readonly number[])[]) =>
  rows.map((row) => `$(${row.join(", ")})$`).join(", ");

export const seconds = (values: readonly number[]) =>
  values.map((n) => `$${n}$초`).join(", ");

/** Text-only questions. A partial match would silently discard altered conditions. */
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
