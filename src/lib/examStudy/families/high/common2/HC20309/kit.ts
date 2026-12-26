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

export const term = (k: number) => expr(1, -k);
export const factor = (k: number) => "(" + term(k) + ")";
export const frac = (a: string | number, b: string | number) =>
  "\\dfrac{" + a + "}{" + b + "}";
export const op = (i: number) => (i ? "-" : "+");

export function fraction(p: number, q: number) {
  const z = gcd(p, q);
  need(q !== 0, "분모");
  return Math.abs(q) === z
    ? String(p / q)
    : (p * q < 0 ? "-" : "") + frac(Math.abs(p) / z, Math.abs(q) / z);
}
export const rational = (p: number, q: number) => "$" + fraction(p, q) + "$";
export const clash = (p: number, q: number, errors: [number, number][]) =>
  errors.some(([u, v]) => u * q === v * p) ? "오답과 일치" : "";
