import { mathJosa } from "@/lib/elementary/format";
import type { MethodMark, ReasoningCase, ReasoningFamily } from "../types";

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

export function sixth(
  family: Omit<ReasoningFamily, "grade" | "difficulty">,
): ReasoningFamily {
  return {
    ...family,
    grade: "초6",
    difficulty: "심화중",
    cases: family.cases.map((q): ReasoningCase => ({
      ...q,
      steps: q.steps.map(mathJosa),
    })),
  };
}
