import type { ReasoningFamily, ReasoningCase, MethodMark } from "../types";
import { reasoningJosa } from "../reasoningJosa";

export const list = (xs: readonly number[]) =>
  xs.map((x) => `$${x}$`).join(", ");
export const tuple = (xs: readonly number[]) => `$(${xs.join(", ")})$`;
export const pairs = (xs: readonly (readonly number[])[]) =>
  xs.map(tuple).join(", ");
export const range = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
export const divisors = (n: number) => range(1, n).filter((d) => n % d === 0);
export function requireList<T>(xs: T[]): T[] {
  if (!xs.length) throw Error("모든 조건을 만족하는 답이 없습니다.");
  return xs;
}
export function read(
  text: string,
  pattern: RegExp,
  figure?: Record<string, unknown>,
) {
  const match = pattern.exec(text);
  if (figure !== undefined || !match || match[0] !== text)
    throw Error("발문 전체와 자료를 확인하세요.");
  return match.slice(1);
}
export const mark = (
  full: string,
  partial: string,
  alternative: string,
  error: string,
): MethodMark => ({
  full: reasoningJosa(full),
  partial: reasoningJosa(partial),
  alternative: reasoningJosa(alternative),
  error: reasoningJosa(error),
});
export function fifth(
  f: Omit<ReasoningFamily, "grade" | "difficulty"> & {
    difficulty?: ReasoningFamily["difficulty"];
  },
): ReasoningFamily {
  return {
    grade: "초5",
    difficulty: "심화상",
    ...f,
    cases: f.cases.map((task): ReasoningCase => ({
      ...task,
      steps: task.steps.map(reasoningJosa),
    })),
  };
}
