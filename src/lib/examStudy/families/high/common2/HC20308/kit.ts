import { P } from "../../mp";
import { need } from "../../check";
export { grid, spread, nonzero, span } from "../../common1/grid";
export const expr = (...cs: number[]) => P.coef(cs, "x").tex;
export const signed = (v: number) => (!v ? "" : v > 0 ? "+" + v : String(v));
export const wrap = (v: number) => (v < 0 ? "(" + v + ")" : String(v));
export const tex = (x: number) => "$" + x + "$";
export const read = (s: string) => {
  need(/^[+-]?\d+$/.test(s), "정수 자리");
  return Number(s);
};
export const list = (xs: number[]) => xs.map(tex).join(", ");
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const gcd = (x: number, y: number): number =>
  !y ? Math.abs(x) : gcd(y, x % y);
export function ratio(...xs: number[]) {
  const g = xs.reduce(gcd, 0) || 1;
  return xs.map((v) => Math.abs(v) / g).join(":");
}
export const wrong = (v: number, bad: number[]) =>
  bad.includes(v) && "실수로 맞는 값";

export const term = (r: number) => expr(1, -r);
export const quad = (a: number, b: number) => expr(1, -a - b, a * b);
export const factor = (r: number) => "(" + term(r) + ")";
export const sequence = (xs: number[]) =>
  "$" +
  xs
    .slice()
    .sort((a, b) => a - b)
    .join(", ") +
  "$";
export const frac = (t: string, b: string) => "\\dfrac{" + t + "}{" + b + "}";
