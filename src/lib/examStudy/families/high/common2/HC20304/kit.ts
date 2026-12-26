import { P } from "../../mp";
import { need } from "../../check";
export { grid, spread, nonzero, span } from "../../common1/grid";
export const expr = (...cs: number[]) => P.coef(cs, "x").tex;
export const signed = (v: number) => (v < 0 ? String(v) : v > 0 ? "+" + v : "");
export const wrap = (v: number) => (v < 0 ? "(" + v + ")" : String(v));
export const tex = (v: number) => "$" + v + "$";
export const list = (xs: number[]) => xs.map(tex).join(", ");
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const read = (v: string) => {
  need(/^-?\d+$/.test(v), "정수 칸을 확인한다.");
  return Number(v);
};
// 부호를 뒤집고 같은 배수로 늘인 조건을 하나로 센다.
export function ratio(...xs: number[]) {
  function gcd(a: number, b: number): number {
    return b === 0 ? a : gcd(b, a % b);
  }
  const unit = xs.map(Math.abs).reduce(gcd, 0) || 1;
  return xs.map((x) => Math.abs(x) / unit).join(":");
}
export const slip = (answer: number, errors: number[]) =>
  errors.includes(answer) && "잘못 푼 값과 답이 같다";
export function bounded(answer: number, errors: number[]) {
  return !Number.isInteger(answer) || !answer || Math.abs(answer) > 90
    ? "답의 범위"
    : slip(answer, errors);
}
