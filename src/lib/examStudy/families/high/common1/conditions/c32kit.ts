/**
 * HC10232 이차방정식의 실근의 위치 — 저작 쪽 표기 · 범위 도구. 검산은 `check.ts`의 `kPos`가 근을 직접 수와 견주어 따로 한다.
 *
 * 저작 쪽은 y=f(x)의 그래프로 판별식 · 축의 위치 · 경계값에서의 함숫값의 조건을 세워 k 의 범위를 구하고(교과서의 풀이),
 * 오답은 그 조건 가운데 하나를 빠뜨리거나 등호 · 부호를 잘못 다룬 범위를 같은 도구로 계산한다.
 */
import { P, factorK, ft, kroots, prodT, relT, type Sign } from "./kit";
import { discP, eqT, setT, solveK, type KSet } from "./c31kit";

export const DISC = "h1-02-08-c2";
export const DISC_K = "h1-02-08-c3";
export const GRAPH_X = "h1-02-11-c1";
export const GRAPH_LINE = "h1-02-11-c2";
export const ROOT_X = "h1-02-11-c3";
export const SOLVE_QUAD = "h1-02-26-c1";
export const SYSTEM = "h1-02-30-c1";
export const QUARTIC = "h1-02-15-c1";
export const SIGN_BOTH = "h1-02-31-c1";

export const DOUBLE = "(단, 중근은 두 근이 같은 것으로 본다.)";

/** 항 목록을 이어 쓴 글(첫 항이 아니면 + 를 붙인다, 0 은 뺀다) */
function joinTerms(ts: readonly string[]): string {
  let out = "";
  for (const t of ts) {
    if (t === "0" || !t) continue;
    out += !out || t.startsWith("-") ? t : `+${t}`;
  }
  return out || "0";
}
/** 수 p 의 글(음수는 괄호) */
const paren = (p: number) => (p < 0 ? `(${ft(p)})` : ft(p));
/**
 * f(x)=Ax^2+Bx+C(계수는 k 의 식)에서 f(p) 의 다항식과 «f(p)=넣은 글=정리한 글».
 * 넣은 글과 정리한 글이 같으면 한 번만 쓴다.
 */
export function valAt(A: P, B: P, C: P, p: number, name = "f") {
  const poly = A.times(p * p).plus(B.times(p)).plus(C);
  const a2 = A.times(p * p);
  const raw = joinTerms([
    a2.deg("k") <= 0 ? ft(a2.n) : prodT(p * p, [A]),
    B.zero ? "0" : B.deg("k") <= 0 ? ft(B.n * p) : prodT(p, [B]),
    C.zero ? "0" : C.tex,
  ]);
  const head = `${name}(${ft(p)})`;
  return { poly, raw, head, chain: raw === poly.tex ? `${head}=${raw}` : `${head}=${raw}=${poly.tex}` };
}
/** 이차항의 계수가 수 a 인 f(x) 의 축 x=-B/(2a) 의 k 의 식 */
export const axisOf = (a: number, B: P) => B.times(-1).over(2 * a);

/** 위치 조건 하나: 글과 범위 */
export type Cond = { set: KSet; text: string };
/** f(p) rel 0 의 조건 */
export function valCond(
  A: P,
  B: P,
  C: P,
  p: number,
  r: Sign,
  name = "f",
): Cond & { poly: P; chain: string; math: string; rest: string } {
  const v = valAt(A, B, C, p, name);
  const set = solveK(v.poly, r);
  const fac = v.poly.deg("k") === 2 && kHasRoots(v.poly) ? factorK(v.poly) : v.poly.tex;
  const tail = fac === v.poly.tex ? "" : `, 곧 $${fac}${relT(r)}0$`;
  const math = `$${v.chain}${relT(r)}0$${tail}`;
  // 함숫값을 앞에서 이미 적었을 때 부등식만 푸는 글
  const rest = `$${v.poly.tex}${relT(r)}0$${tail}에서 ${setT(set)}`;
  return { set, poly: v.poly, chain: v.chain, math, rest, text: `${math}에서 ${setT(set)}` };
}
/** 축 rel p 의 조건(이차항의 계수가 수 a) */
export function axisCond(a: number, B: P, p: number, r: Sign): Cond & { axis: P } {
  const axis = axisOf(a, B);
  const set = solveK(axis.minus(p), r);
  const line = `$${axis.tex}${relT(r)}${ft(p)}$`;
  return { set, axis, text: `축의 방정식은 $x=${axis.tex}$이므로 ${line === setT(set) ? line : `${line}에서 ${setT(set)}`}` };
}
/** 판별식 rel 0 의 조건 */
export function discCond(A: P, B: P, C: P, r: Sign): Cond & { d: ReturnType<typeof discP>; math: string } {
  const d = discP(A, B, C);
  const set = solveK(d.poly, r);
  const fac = d.poly.deg("k") === 2 && kHasRoots(d.poly) ? factorK(d.poly) : d.poly.tex;
  const math = `$${d.name}=${d.chain}${relT(r)}0$${fac === d.poly.tex ? "" : `, 곧 $${fac}${relT(r)}0$`}`;
  const all = set.length === 1 && set[0][0] === -Infinity && set[0][2] === Infinity;
  return { set, d, math, text: set.length && !all ? `${math}에서 ${setT(set)}` : `${math}` };
}
/** k 의 이차식이 유리수 근을 가지는가 */
const kHasRoots = (f: P) => {
  try {
    return kroots(f).length > 0;
  } catch {
    return false;
  }
};
/** (α-p)(β-p) 의 글(p 가 음수이면 α+|p| 로 쓴다) */
export const prodAt = (p: number) => {
  const s = p < 0 ? `+${ft(-p)}` : `-${ft(p)}`;
  return `(\\alpha${s})(\\beta${s})`;
};
/** k 의 다항식 a k^2 + b k + c */
export type K2 = [a: number, b: number, c: number];
export const polyK = ([a, b, c]: K2) => P.v("k").times(P.v("k")).times(a).plus(P.v("k").times(b)).plus(c);
/** «f(x)=…라 하면» 의 글 */
export const fDef = (A: P, B: P, C: P, name = "f") => `$${name}(x)=${eqT(A, B, C)}$`;
export { paren };
