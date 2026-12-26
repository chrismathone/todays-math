/**
 * 공통수학2 집합 단원의 지면 글쓰기 도우미(차시 여럿이 쓴다). 수식 안의 글만 만들고 `$`는 붙이지 않는다.
 * 1x · +- · 0x 같은 찌꺼기가 나오지 않게 계수를 다룬다.
 */
import { gcd } from "./core";

/** 기약분수 또는 정수의 TeX — v = p/q */
export function ratTex(p: number, q = 1): string {
  if (q < 0) [p, q] = [-p, -q];
  const g = gcd(Math.abs(p), q) || 1;
  [p, q] = [p / g, q / g];
  if (q === 1) return `${p}`;
  return `${p < 0 ? "-" : ""}\\dfrac{${Math.abs(p)}}{${q}}`;
}
/** 다항식 cs[0]·xⁿ + … + cs[n] (높은 차수부터). 0 인 항은 뺀다. */
export function polyTex(cs: readonly number[], x = "x"): string {
  const deg = cs.length - 1;
  let out = "";
  cs.forEach((c, i) => {
    if (!c) return;
    const e = deg - i;
    const mono = e === 0 ? "" : e === 1 ? x : `${x}^${e}`;
    const abs = Math.abs(c);
    const body = mono && abs === 1 ? mono : `${abs}${mono}`;
    out += c < 0 ? `-${body}` : out ? `+${body}` : body;
  });
  return out || "0";
}
/** 앞에 부호를 붙인 수(이어 쓰는 항) */
export const signed = (v: number) => (v < 0 ? `${v}` : `+${v}`);
/** 원소를 더하는 식 — 0 은 더하지 않고(«0을 더함» 군더더기), +- 는 - 로. 모두 0 이면 0 */
export const sumTex = (xs: readonly number[]) =>
  xs
    .filter((v) => v !== 0)
    .join("+")
    .replace(/\+-/g, "-") || "0";
/** 집합의 원소나열(작은 것부터) */
export const rosterTex = (xs: readonly (number | string)[]) =>
  `\\{${xs.join(", ")}\\}`;
/** 정수 목록을 작은 것부터 겹치지 않게 */
export const sortedSet = (xs: readonly number[]) =>
  [...new Set(xs)].sort((a, b) => a - b);
