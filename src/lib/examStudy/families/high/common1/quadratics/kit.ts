/** 이차함수 차시(HC10211~HC10213)의 저작 파일이 함께 쓰는 표기 도구. 검산은 `check.ts`에 따로 둔다. */
import { P, sgn, wrap } from "../../mp";
import { cf } from "../linear";

/** 높은 차수부터의 계수 */
export type Tri = readonly [a: number, b: number, c: number];
export const quadT = ([a, b, c]: Tri, letter = "x") =>
  P.coef([a, b, c], letter).tex;
export const lineT = (m: number, n: number, letter = "x") =>
  P.coef([m, n], letter).tex;
/** 두 점의 x좌표가 p, q이고 그 두 점을 지나는 직선이 y=mx+n인 이차함수 */
export const meeting = (a: number, p: number, q: number, m = 0, n = 0): Tri => [
  a,
  -a * (p + q) + m || 0,
  a * p * q + n || 0,
];
/** 꼭짓점이 (h, k)인 이차함수 */
export const peak = (a: number, h: number, k: number): Tri => [
  a,
  -2 * a * h || 0,
  a * h * h + k,
];
export const at = ([a, b, c]: Tri, x: number) => a * x * x + b * x + c;
/** `2(x-1)^2+3` */
export const vertexT = (a: number, h: number, k: number, letter = "x") =>
  `${cf(a)}${h ? `(${letter}${sgn(-h)})^2` : `${letter}^2`}${sgn(k)}`;
/** `2(x-1)(x+3)` */
export const factorT = (a: number, p: number, q: number, letter = "x") => {
  const one = (r: number) => (r ? `(${letter}${sgn(-r)})` : letter);
  return p === q
    ? `${cf(a)}${one(p)}^2`
    : `${cf(a)}${q === 0 ? one(q) + one(p) : one(p) + one(q)}`;
};
/** 문자 앞에 남는 부호와 계수. 계수 1은 부호만 쓴다. */
export const lead = (c: number) => (c === 1 ? "+" : c === -1 ? "-" : sgn(c));
/** 판별식에 계수를 넣어 구한 값 */
export const discT = ([a, b, c]: Tri) =>
  `${wrap(b)}^2-4\\times ${wrap(a)}\\times ${wrap(c)}=${b * b - 4 * a * c}`;
/** x에 v를 넣은 값 */
export const valueT = (f: Tri, v: number) => {
  const [a, b, c] = f;
  const square = `${a === 1 ? "" : a === -1 ? "-" : `${a}\\times `}${wrap(v)}^2`;
  const middle = !b
    ? ""
    : b === 1
      ? `+${wrap(v)}`
      : b === -1
        ? `-${wrap(v)}`
        : `${sgn(b)}\\times ${wrap(v)}`;
  return `${square}${middle}${sgn(c)}=${at(f, v)}`;
};
/** 일차식에 v를 넣은 값 */
export const lineAt = (m: number, n: number, v: number) => {
  const head =
    m === 1 ? `${v}` : m === -1 ? `-${wrap(v)}` : `${m}\\times ${wrap(v)}`;
  const value = m * v + n;
  return head === `${value}` ? head : `${head}${sgn(n)}=${value}`;
};
