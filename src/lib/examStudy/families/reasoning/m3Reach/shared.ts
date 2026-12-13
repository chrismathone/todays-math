import { reasoningJosa } from "../reasoningJosa";
import { fraction } from "../middle/shared";
import type { ReasoningFamily } from "../types";

export {
  coefficient,
  list,
  operand,
  pairs,
  read,
  signed,
} from "../m3Medium/shared";
export { sequence } from "../m3Intervals/shared";

export function ratio(n: number, d: number) {
  if (!d) throw Error("분모가 영입니다.");
  return (n * d < 0 ? "-" : "") + fraction(Math.abs(n), Math.abs(d));
}

// Keep all letters in this algebra unit italic, including the scoring text.
// Use the same particle rules as the print adapter, also for ordered pairs.
export function mark(
  full: string,
  partial: string,
  alternative: string,
  error: string,
) {
  return {
    full: reasoningJosa(full),
    partial: reasoningJosa(partial),
    alternative: reasoningJosa(alternative),
    error: reasoningJosa(error),
  };
}

export function algebra(
  family: Omit<ReasoningFamily, "grade">,
): ReasoningFamily {
  return {
    ...family,
    grade: "중3",
    cases: family.cases.map((c) => ({
      ...c,
      steps: c.steps.map(reasoningJosa),
    })),
  };
}
