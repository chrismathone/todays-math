import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningCase, ReasoningFamily } from "../types";

/** All the information for these problems is on the page, including any diagram labels. */
export function read(
  text: string,
  figure: Record<string, unknown> | undefined,
  pattern: RegExp,
): string[] {
  const match = pattern.exec(text);
  if (figure !== undefined || !match || match[0] !== text)
    throw new Error("문제의 조건이나 표기를 확인해야 합니다.");
  return match.slice(1);
}

export function medium(
  family: Omit<ReasoningFamily, "grade" | "difficulty">,
): ReasoningFamily {
  return {
    ...family,
    grade: "중1",
    difficulty: "심화중",
    cases: family.cases.map((row): ReasoningCase => ({
      ...row,
      steps: row.steps.map(reasoningJosa),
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

export const list = (values: readonly number[]) =>
  values.map((value) => `$${value}$`).join(", ");
