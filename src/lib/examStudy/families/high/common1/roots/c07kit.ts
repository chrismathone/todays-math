/** 절댓값 기호를 포함한 방정식(HC10207) 저작 파일의 표기 도구. 검산은 `absolute.ts`에 따로 둔다. */
import { P, sgn } from "../../mp";
import { factored, pull, surd } from "../equations/kit";
import { PRE, orText, tri } from "./kit";

export const ABS = {
  ...PRE,
  /** 절댓값의 성질, 절댓값이 같은 두 수 */
  sign: "m1-02-02-c3",
  opposite: "m1-02-02-c4",
  distance: "m1-02-02-c2",
  counting: "m3-03-02-c2",
} as const;
/** 일차식 `ax+b` */
export const line = (a: number, b: number) => P.coef([a, b], "x").tex;
/** `(x-3)^2`, h가 0이면 `x^2` */
export const squareOf = (h: number) => (h ? `(x${sgn(-h)})^2` : "x^2");
export const asc = (list: readonly number[]) =>
  [...new Set(list)].sort((a, b) => a - b);
export const x = (list: readonly (number | string)[]) => orText("x", list);
/** (x-h)^2=v의 실근. 작은 것부터 쓴다. */
export function around(h: number, v: number): string[] {
  if (v < 0) return [];
  if (!v) return [`${h}`];
  const [k, m] = pull(v);
  if (m === 1) return [`${h - k}`, `${h + k}`];
  const s = surd([k, m]);
  return [`${h || ""}-${s}`, h ? `${h}+${s}` : s];
}
/** 이차방정식을 인수분해하여 푸는 문장 */
export const byFactor = (r: number, s: number) =>
  `$${tri(1, -r - s, r * s)}=0$에서 $${factored(Math.min(r, s), Math.max(r, s))}=0$이므로 ${x(asc([r, s]))}이다.`;
/** 구한 값 가운데 범위에 맞는 것을 고르는 문장 */
export function keep(
  all: readonly number[],
  range: string,
  ok: (v: number) => boolean,
): string {
  const list = asc(all);
  const good = list.filter(ok);
  if (good.length === list.length)
    return `${list.length > 1 ? "두 값은 모두" : "이 값은"} $${range}$를 만족한다.`;
  if (!good.length)
    return `${list.length > 1 ? "두 값은 모두" : "이 값은"} $${range}$를 만족하지 않으므로 버린다.`;
  return `이 가운데 $${range}$를 만족하는 것은 $x=${good[0]}$뿐이다.`;
}
export const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
export const times = (list: readonly number[]) =>
  list.reduce((a, b) => a * b, 1);
