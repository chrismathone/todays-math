import { list, range } from "../g5Depth/common";
import { lcm } from "../upper/shared";

export const cm = (n: number) => `$${n}\\,\\mathrm{cm}$`;
export const multiples = (step: number, through: number) =>
  range(1, Math.floor(through / step)).map((k) => k * step);

// For the written proof only. The independent solvers use the original constraints.
export function firstCommon(a: number, b: number) {
  const first = lcm(a, b);
  return {
    first,
    proof: `$${a}$의 배수 ${list(multiples(a, first))}와 $${b}$의 배수 ${list(multiples(b, first))}를 비교하면 처음으로 겹치는 수는 $${first}$이다.`,
  };
}

export const fraction = (n: number, d: number) => `\\frac{${n}}{${d}}`;
