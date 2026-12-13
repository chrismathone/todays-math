import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { ratio } from "../m2Depth/shared";

export { point, segment, roman } from "../challenge/notation";
export { triangle, angle } from "../m2Medium/geometry";
export { questions, deg, line, ray } from "../m3Cyclic/shared";
export { ratio } from "../m2Depth/shared";
export { gcd, tuples } from "../middle/shared";
export { mark } from "../m2Medium/common";

export const isosceles = "이등변삼각형의 성질";
export const right = "직각삼각형의 합동";

// Only variable particles are adjusted here. Full print review (including
// arithmetic) runs in the author tests. The verifier reads printed data alone.
export function plane(family: Omit<ReasoningFamily, "grade">): ReasoningFamily {
  const apply = (mark: ReasoningCase["methods"][number]) => ({
    full: reasoningJosa(mark.full),
    partial: reasoningJosa(mark.partial),
    alternative: reasoningJosa(mark.alternative),
    error: reasoningJosa(mark.error),
  });
  return {
    ...family,
    grade: "중2",
    cases: family.cases.map((c): ReasoningCase => {
      const [first, second, ...rest] = c.methods;
      return {
        ...c,
        steps: c.steps.map(reasoningJosa),
        methods: [apply(first), apply(second), ...rest.map(apply)],
      };
    }),
  };
}

export function possible(ok: boolean): asserts ok {
  if (!ok) throw Error("주어진 조건을 모두 만족하는 도형이 없습니다.");
}

// For independent length checks only. Solve two balances of the form
// a u + b v = c by elimination, preserving a common denominator.
export type Balance = readonly [number, number, number];
export function recover([a, b, c]: Balance, [d, e, f]: Balance) {
  const scale = a * e - b * d;
  if (!scale) {
    if (a * f === d * c && b * f === e * c)
      throw Error("길이가 하나로 정해지지 않습니다.");
    return undefined;
  }
  const u = (c * e - b * f) * Math.sign(scale),
    v = (a * f - c * d) * Math.sign(scale);
  if (u <= 0 || v <= 0) return undefined;
  return { u, v, unit: Math.abs(scale) };
}

// Numerators of ordered pairs in a common length unit. Keep the verification
// grid exact even for new, non-integral givens read from the page.
export function pairs(rows: readonly (readonly [number, number])[], unit = 1) {
  possible(rows.length > 0);
  return [
    ...new Set(
      [...rows]
        .sort(([a, b], [c, d]) => a - c || b - d)
        .map(([a, b]) => `$(${ratio(a, unit)},${ratio(b, unit)})$`),
    ),
  ].join(", ");
}

export const circumcenter = "삼각형의 외심";
export const incenter = "삼각형의 내심";

export const properties = "평행사변형의 성질";
export const criteria = "평행사변형이 되는 조건";

export const special = "직사각형, 마름모, 정사각형";
export const trapezoids = "등변사다리꼴, 여러 가지 사각형";
export const parallelArea = "평행선과 삼각형의 넓이";
