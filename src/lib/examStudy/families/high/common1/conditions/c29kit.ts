/**
 * HC10229 제한된 범위에서 항상 성립하는 이차부등식 — 저작 쪽 표기 도구. 검산은 `check.ts`에 둔다.
 */
import { P, ft, rangeT, sgn, sqT } from "./kit";

export const H_MINMAX = "h1-02-12-c1";
export const H_AXIS = "h1-02-12-c2";
export const ALL_REAL = "h1-02-28-c1";

/** ax^2+bx+c 의 값 */
export const at = (a: number, b: number, c: number, x: number) => a * x * x + b * x + c;
/** 이차항의 계수의 글 */
export const lead = (a: number) => (a === 1 ? "" : a === -1 ? "-" : `${a}`);
/** 꼭짓점 꼴 `2(x-1)^2+k-2` (상수항 쪽은 k 와 수) */
export const vtxK = (a: number, h: number, c: number) => `${lead(a)}${sqT(h)}+k${c ? sgnF(c) : ""}`;
/** 꼭짓점 꼴 `2(x-1)^2-3` */
export const vtxN = (a: number, h: number, c: number) => `${lead(a)}${sqT(h)}${c ? sgnF(c) : ""}`;
/** 부호를 붙인 수(분수 가능) */
export const sgnF = (v: number) => (Number.isInteger(v) ? sgn(v) : v < 0 ? `-${ft(-v)}` : `+${ft(v)}`);
/** k+c 의 글 */
export const kc = (c: number) => (Number.isInteger(c) ? P.v("k").plus(c).tex : `k${sgnF(c)}`);
/** x 의 범위의 글. 끝이 null 이면 그쪽으로 끝없다. */
export const spanT = (lo: number | null, loIn: boolean, hi: number | null, hiIn: boolean) =>
  rangeT(lo === null ? null : [lo, loIn], hi === null ? null : [hi, hiIn], "x");
/** 수 계수 x 의 이차식에 k 를 더한 글 `x^2-4x+k+3` */
export const quadK = (a: number, b: number, c = 0) => P.coef([a, b, c]).plus(P.v("k")).tex;
/** 수 계수 x 의 다항식의 글 */
export const quadN = (cs: readonly number[]) => P.coef(cs).tex;
/** 위쪽 끝(inc 이면 포함)보다 작은 가장 큰 정수 */
export const intBelowN = (v: number, inc: boolean) => (Number.isInteger(v) ? (inc ? v : v - 1) : Math.floor(v));
/** 아래쪽 끝(inc 이면 포함)보다 큰 가장 작은 정수 */
export const intAboveN = (v: number, inc: boolean) => (Number.isInteger(v) ? (inc ? v : v + 1) : Math.ceil(v));
/** 두 끝 사이의 정수의 개수 */
export const countBetween = (lo: number, loIn: boolean, hi: number, hiIn: boolean) =>
  Math.max(0, intBelowN(hi, hiIn) - intAboveN(lo, loIn) + 1);
/** 오른쪽 · 왼쪽 */
export const side = (right: boolean) => (right ? "오른쪽" : "왼쪽");
