import { gcd, simplify } from "@/lib/elementary/math";
import { requireCondition } from "../foundations/shared";
import { range } from "../lessons/shared";

export { gcd, simplify };
export const tex = String.raw;
export const math = (value: number | string) => `$${value}$`;
export const f = (n: number, d: number) => math(tex`\frac{${n}}{${d}}`);
export const list = (values: readonly number[]) => values.map(math).join(", ");
export const pair = (...values: number[]) => math(`(${values.join(", ")})`);
export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
export const divides = (a: number, b: number) => a % b === 0;
export const divisors = (n: number) => range(1, n).filter((k) => divides(n, k));
export const scaled = (n: number, d: number, common: number) => {
  requireCondition(divides(common, d));
  return (common / d) * n;
};
export const fractionList = (values: readonly number[], d: number) =>
  values.map((n) => f(n, d)).join(", ");
export const decimal = (n: number, unit = 1000) => math(String(n / unit));
