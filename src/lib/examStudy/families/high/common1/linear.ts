/** 일차식으로 나누고 값을 대입하는 차시들이 함께 쓰는 저작 도구 */
import { P, lin, sgn } from "../mp";

export const X = P.v("x");
export const V = (letter: string) => P.v(letter);
export const C = (...cs: number[]) => P.coef(cs);
export const value = (f: P, v: number) => f.put("x", v).n;
/** 근이 r인 일차식 */
export const L = (r: number) => X.minus(r).tex;
/** 여러 일차식의 곱. `x`는 맨 앞에 쓴다. */
export const chain = (rs: readonly number[]) =>
  [...rs]
    .sort((a, b) => Number(b === 0) - Number(a === 0))
    .map((r) => lin(r))
    .join("");
/** 근들로 만든 전개식 */
export const expand = (rs: readonly number[]) =>
  rs.reduce((f, r) => f.times(X.minus(r)), P.num(1));
export const mult = (vs: readonly number[]) => vs.reduce((a, b) => a * b, 1);
/** 괄호 앞의 계수 */
export const cf = (k: number) => (k === 1 ? "" : k === -1 ? "-" : `${k}`);
/** 0이 아닌 수를 이어 더한 식과 그 값 */
export const adds = (vs: readonly number[]) => {
  const terms = vs.filter(Boolean);
  const sum = terms.reduce((a, b) => a + b, 0);
  const text = terms.map((t, i) => (i ? sgn(t) : `${t}`)).join("");
  return terms.length > 1 ? `${text}=${sum}` : `${sum}`;
};
/** 높은 차수부터의 계수 */
export const coefs = (f: P) =>
  Array.from({ length: f.deg() + 1 }, (_, i) => f.at("x", f.deg() - i).n);
/** 다항식의 각 항에 v를 대입하여 더한 식 */
export const run = (cs: readonly number[], v: number) =>
  adds(cs.map((c, i) => c * v ** (cs.length - 1 - i)));
