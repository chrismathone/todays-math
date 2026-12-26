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

export const radical = (a: number, h: number, s: number, k: number) =>
  (s < 0 ? "-" : "") + "\\sqrt{" + expr(a, -a * h) + "}" + signed(k);
export const xy = (x: number, y: number) => "(" + x + ", " + y + ")";

export const endpoint = (x: number, y: number) => ({
  at: [x, y] as const,
  name: "$" + xy(x, y) + "$",
});
export function readCoordinates(names: string[]) {
  const values = names
    .map((label) => /^\$\((-?\d+), (-?\d+)\)\$$/.exec(label))
    .filter(Boolean);
  return values
    .map((pair) => [Number(pair![1]), Number(pair![2])] as const)
    .sort((a, b) => a[0] - b[0]);
}
export function readEndpoint(names: string[]) {
  const pts = readCoordinates(names);
  need(pts.length === 1, "끝점 이름표");
  return pts[0]!;
}
