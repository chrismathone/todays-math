import { fracLatex, mathJosa, n, unitNum } from "@/lib/elementary/format";
import type { MethodMark, ReasoningFamily } from "../types";

export const division = "2-2-3 나머지가 있는 (몇십몇)÷(몇)";
export const comparison = "1-6-4 분모가 같은 분수의 크기 비교";
export const circle = "2-3-2 원의 성질";
export const frac = (part: number, whole: number) => n(fracLatex(part, whole));
export const cm = (value: number | string) => unitNum(value, "cm");

export function range(first: number, last: number) {
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

export function list(values: readonly number[], unit = "") {
  return values.map((value) => n(value) + unit).join(", ");
}

/** Author and parser share typography only. A partial match must never
 * silently lose a condition, including a changed or added figure. */
export function read(
  content: string,
  pattern: RegExp,
  figure?: Record<string, unknown>,
) {
  const match = pattern.exec(content);
  if (figure !== undefined || !match || match[0] !== content)
    throw new Error("발문의 조건과 자료를 확인하세요.");
  return match.slice(1);
}

export function mark(
  full: string,
  partial: string,
  alternative: string,
  error: string,
): MethodMark {
  return {
    full: mathJosa(full),
    partial: mathJosa(partial),
    alternative: mathJosa(alternative),
    error: mathJosa(error),
  };
}

export function third(
  author: Omit<ReasoningFamily, "grade" | "difficulty">,
): ReasoningFamily {
  return {
    ...author,
    grade: "초3",
    difficulty: "심화중",
    cases: author.cases.map((entry) => ({
      ...entry,
      content: mathJosa(entry.content),
      steps: entry.steps.map(mathJosa),
    })),
  };
}
