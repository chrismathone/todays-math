/**
 * 삼차방정식의 근의 조건(HC10216) · 근과 계수의 관계(HC10217) 저작 파일이 함께 쓰는 표기 도구.
 * 검산은 `check.ts`에 따로 두고 이 파일을 가져오지 않는다.
 *
 * 계수에 문자 k가 일차로 든 다항식을 다룬다. 계수 하나는 `[a, b]`(a+bk)로 적는다.
 */
import { sgn, wrap } from "../../mp";
export { sgn, wrap };

/** a+bk */
export type L = readonly [a: number, b: number];
export const L0: L = [0, 0];
export const num = (a: number): L => [a, 0];
export const addL = (u: L, v: L): L => [u[0] + v[0], u[1] + v[1]];
export const mulL = (u: L, c: number): L => [u[0] * c, u[1] * c];
export const atL = (u: L, k: number) => u[0] + u[1] * k;
const isNum = (u: L) => u[1] === 0;

/** 일차식 a+bk의 글. `k-1`, `2k`, `-k+3`, `5` */
export function lT(u: L, letter = "k"): string {
  const [a, b] = u;
  const head =
    b === 0 ? "" : b === 1 ? letter : b === -1 ? `-${letter}` : `${b}${letter}`;
  if (!head) return `${a}`;
  return a === 0 ? head : `${head}${sgn(a)}`;
}
/** x^e 의 글 */
const xe = (e: number, x: string) => (e === 0 ? "" : e === 1 ? x : `${x}^${e}`);

/**
 * 높은 차수부터 계수가 a+bk인 다항식의 글. 수와 k의 배수만인 계수는 그대로 쓰고, 둘이 섞인 계수는
 * k의 계수가 양수가 되도록 괄호로 묶는다(`-(k+1)x`). 상수항은 묶지 않는다(`+k-1`).
 */
export function kpoly(cs: readonly L[], x = "x", letter = "k"): string {
  const d = cs.length - 1;
  const out: string[] = [];
  cs.forEach((u, i) => {
    const e = d - i;
    const [a, b] = u;
    if (a === 0 && b === 0) return;
    const first = out.length === 0;
    if (e === 0) {
      const t = lT(u, letter);
      out.push(first || t.startsWith("-") ? t : `+${t}`);
      return;
    }
    if (isNum(u) || a === 0) {
      const c = isNum(u) ? a : b;
      const body =
        Math.abs(c) === 1
          ? `${isNum(u) ? "" : letter}${xe(e, x)}`
          : `${Math.abs(c)}${isNum(u) ? "" : letter}${xe(e, x)}`;
      out.push(c < 0 ? `-${body}` : first ? body : `+${body}`);
      return;
    }
    const neg = b < 0;
    const inner = lT(neg ? mulL(u, -1) : u, letter);
    out.push(`${neg ? "-" : first ? "" : "+"}(${inner})${xe(e, x)}`);
  });
  return out.join("") || "0";
}
/** 계수가 a+bk인 다항식에 수 v를 넣은 값 */
export const kvalue = (cs: readonly L[], v: number): L =>
  cs.reduce<L>((s, c) => addL(mulL(s, v), c), L0);
/**
 * `P(1)=1+k-1-3-k+3=0`처럼 항마다의 값을 이어 쓴다. 섞인 계수는 수와 k의 몫으로 풀어 쓴다.
 */
export function kevalT(cs: readonly L[], v: number, name = "P"): string {
  const d = cs.length - 1;
  const parts: number[][] = [];
  cs.forEach(([a, b], i) => {
    const p = v ** (d - i);
    if (a) parts.push([a * p, 0]);
    if (b) parts.push([0, b * p]);
  });
  const text = parts
    .map(([a, b], i) => {
      const t = b ? lT([0, b]) : `${a}`;
      return i === 0 || t.startsWith("-") ? t : `+${t}`;
    })
    .join("");
  const value = lT(kvalue(cs, v));
  return parts.length > 1
    ? `${name}(${v})=${text}=${value}`
    : `${name}(${v})=${value}`;
}
/** 조립제법으로 x-r로 나눈 몫. 나머지가 k에 관계없이 0이 아니면 던진다. */
export function kdeflate(cs: readonly L[], r: number): L[] {
  const out: L[] = [];
  let carry: L = L0;
  for (const c of cs) {
    carry = addL(mulL(carry, r), c);
    out.push(carry);
  }
  const last = out.pop()!;
  if (last[0] || last[1]) throw Error(`${r}은 k에 관계없이 근이 아닙니다.`);
  return out;
}
/** (x-r)과 계수가 a+bk인 이차식의 곱을 전개한 계수 */
export function kexpand(r: number, q: readonly L[]): L[] {
  const out: L[] = [...q.map((u) => u), L0];
  q.forEach((u, i) => (out[i + 1] = addL(out[i + 1], mulL(u, -r))));
  return out;
}
/** `(x-1)`, `x`, `(x+2)` */
export const lin = (r: number, x = "x") => (r === 0 ? x : `(${x}${sgn(-r)})`);

/** 정수 범위 [a, b] */
export const ints = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
export const isSquare = (v: number) =>
  v >= 0 && Math.round(Math.sqrt(v)) ** 2 === v;
/** $k^2<N$ 인 정수의 끝 m 을 보이는 글: `3^2<16=4^2`, `4^2<20<5^2` */
export const squareGap = (m: number, N: number) =>
  N === (m + 1) ** 2 ? `$${m}^2<${N}=${m + 1}^2$` : `$${m}^2<${N}<${m + 1}^2$`;
export const isqrt = (v: number) => {
  const s = Math.round(Math.sqrt(v));
  if (s * s !== v) throw Error(`${v}은 제곱수가 아닙니다.`);
  return s;
};
export const add = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
/** `2-3+4=3` */
export const sumT = (list: readonly number[]) => {
  const s = add(list);
  const text = list.map((v, i) => (i ? sgn(v) : `${v}`)).join("");
  return list.length > 1 ? `${text}=${s}` : `${s}`;
};
/** `2\times (-3)=-6` */
export const prodT = (list: readonly number[]) => {
  const s = list.reduce((a, b) => a * b, 1);
  const text = list.map((v, i) => (i ? wrap(v) : `${v}`)).join("\\times ");
  return list.length > 1 ? `${text}=${s}` : `${s}`;
};
/** 앞 차시와 중학교에서 배운 개념의 번호 */
export { PRE } from "../cubics/kit";
