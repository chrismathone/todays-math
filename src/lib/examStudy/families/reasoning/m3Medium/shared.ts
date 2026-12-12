import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningFamily } from "../types";

export function medium(
  family: Omit<ReasoningFamily, "grade" | "difficulty">,
): ReasoningFamily {
  return {
    ...family,
    grade: "중3",
    difficulty: "심화중",
    cases: family.cases.map((entry) => ({
      ...entry,
      steps: entry.steps.map(reasoningJosa),
    })),
  };
}

export function mark(
  full: string,
  partial: string,
  alternative: string,
  error: string,
): MethodMark {
  return {
    full: reasoningJosa(full),
    partial: reasoningJosa(partial),
    alternative: reasoningJosa(alternative),
    error: reasoningJosa(error),
  };
}

// Accept line wrapping, but no unparsed text, extra diagrams or unbounded input.
export function read(
  content: string,
  figure: Record<string, unknown> | undefined,
  pattern: RegExp,
) {
  const line = content.replace(/\s+/g, " ");
  const match = pattern.exec(line);
  if (figure !== undefined || !match || match[0] !== line)
    throw new Error("발문의 조건과 수식을 확인해야 합니다.");
  return match.slice(1);
}

export const list = (values: readonly number[]) =>
  values.map((v) => `$${v}$`).join(", ");
export const pairs = (values: readonly (readonly number[])[]) =>
  values.map((v) => `$(${v.join(",")})$`).join(", ");
export const coefficient = (n: number) =>
  n === 1 ? "" : n === -1 ? "-" : String(n);
export const signed = (n: number) => (n < 0 ? String(n) : `+${n}`);
export const operand = (n: number) => (n < 0 ? `(${n})` : String(n));
export const root = (r: number | string) => `\\sqrt{${r}}`;
