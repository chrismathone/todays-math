import { stableStringify } from "../../../identity";
import { roman, segment } from "../challenge/notation";

export { point } from "../challenge/notation";
export { mark } from "../m1Medium/shared";

/** Shared helpers of the m2ClaudeSubscriptionOther20261218 source only. */
export const tex = String.raw;
export const m = (value: string | number) => `$${value}$`;
export const seg = segment;
export const tri = (name: string) => tex`\triangle ${roman(name)}`;
export const rm = roman;

export const middleTwo = {
  grade: "중2",
  directSelectionOnly: true,
} as const;

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Reduced fraction in TeX with the sign in front. */
export function frac(n: number, d: number): string {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || d === 0)
    throw Error("분수의 분자와 분모를 확인하세요.");
  const sign = n * d < 0 ? "-" : "";
  const g = gcd(n, d);
  const top = Math.abs(n) / g;
  const bottom = Math.abs(d) / g;
  return bottom === 1 ? `${sign}${top}` : `${sign}\\frac{${top}}{${bottom}}`;
}

/** `a+b` with a negative second term in parentheses. */
export function plus(a: number | string, b: number) {
  return b < 0 ? `${a}+(${b})` : `${a}+${b}`;
}

/** `a-b` with a negative second term in parentheses. */
export function minus(a: number | string, b: number) {
  return b < 0 ? `${a}-(${b})` : `${a}-${b}`;
}

export function need(condition: unknown, message: string): asserts condition {
  if (!condition) throw Error(message);
}

export function sameFigure(
  observed: Record<string, unknown> | undefined,
  expected: Record<string, unknown> | undefined,
) {
  if (stableStringify(observed ?? null) !== stableStringify(expected ?? null))
    throw Error("문제에 지정된 그림과 일치하지 않습니다.");
}

/** Read every signed integer printed inside math spans, in order. */
export function printedIntegers(content: string): number[] {
  const values: number[] = [];
  for (const [, body] of content.matchAll(/\$([^$\n]+)\$/g))
    for (const [token] of body.matchAll(/-?\d+/g)) values.push(Number(token));
  if (values.some((v) => !Number.isSafeInteger(v) || Math.abs(v) > 100_000))
    throw Error("인쇄된 수의 범위를 확인하세요.");
  return values;
}

export const list = (values: readonly (number | string)[]) =>
  values.map((v) => `$${v}$`).join(", ");

export function joinOr(values: readonly (number | string)[]) {
  const parts = values.map((v) => `$${v}$`);
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} 또는 ${parts.at(-1)}`;
}
