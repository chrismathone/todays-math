import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningFamily } from "../types";

// The existing grammar captures only numbers and the names of the printed
// measures and goals. Its matcher rejects added diagrams and unparsed prose.
export {
  angle,
  deg,
  line,
  point,
  questions,
  ray,
  roman,
  segment,
} from "../m3Cyclic/shared";
export { fraction, gcd } from "../middle/shared";
export { list, pairs } from "../m3Medium/shared";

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

export function rangeFamily(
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

// Three sides of a right triangle. The common scale is fixed by a second
// observation in the question. Use the actual ratio, including its order.
export const ratios = ["sin", "cos", "tan"] as const;
export type Ratio = (typeof ratios)[number];

export function ratioTerms(
  kind: Ratio,
  opposite: number,
  adjacent: number,
  hypotenuse: number,
) {
  return [
    kind === "cos" ? adjacent : opposite,
    kind === "tan" ? adjacent : hypotenuse,
  ] as const;
}
export function tripleExplanation(
  kind: Ratio,
  opposite: number,
  adjacent: number,
  hypotenuse: number,
) {
  const [u, v] = ratioTerms(kind, opposite, adjacent, hypotenuse);
  const [m, n, missing, sign] =
    kind === "tan"
      ? ([u, v, hypotenuse, "+"] as const)
      : ([v, u, kind === "sin" ? adjacent : opposite, "-"] as const);
  return `${kind === "tan" ? "두 직각변" : "빗변과 한 직각변"}의 비가 $${m}:${n}$이므로 남은 비의 항은 $\\sqrt{${m}^2${sign}${n}^2}$이고 $\\sqrt{${m * m}${sign}${n * n}}=\\sqrt{${missing * missing}}=${missing}$이다.`;
}
