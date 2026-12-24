/**
 * HC10231 이차방정식의 실근의 부호 — 저작 쪽 표기 · 범위 도구. 검산은 `check.ts`의 `kSigns`가 근을 직접 0 과 견주어 따로 한다.
 *
 * 저작 쪽은 판별식 · 두 근의 합 · 두 근의 곱으로 k 의 범위를 세우고(교과서의 풀이), 오답은 그 조건 가운데 하나를 빠뜨리거나
 * 등호 · 부호를 잘못 다룬 범위를 같은 도구로 계산한다.
 */
import { P, factorK, ft, kroots, minusT, pquad, prodT, rangeT, relT, sgn, toCo, type Co, type End, type Sign } from "./kit";

export const DISC = "h1-02-08-c2";
export const DISC_K = "h1-02-08-c3";
export const VIETA = "h1-02-09-c1";
export const VIETA_K = "h1-02-09-c3";
export const SOLVE_QUAD = "h1-02-26-c1";
export const SYSTEM = "h1-02-30-c1";

/* ── k 의 범위(조각의 합) ─────────────────────────────────────────────── */

/** 조각 하나. 끝이 ±Infinity 이면 그쪽으로 끝없다. lo=hi 이면 한 점이다. */
export type Iv = readonly [lo: number, loIn: boolean, hi: number, hiIn: boolean];
export type KSet = readonly Iv[];
export const ALL: KSet = [[-Infinity, false, Infinity, false]];
export const NONE: KSet = [];
const empty = ([lo, loIn, hi, hiIn]: Iv) => lo > hi || (lo === hi && !(loIn && hiIn));
/** 겹치거나 맞닿은 조각을 잇는다. */
function norm(list: readonly Iv[]): KSet {
  const xs = list.filter((x) => !empty(x)).sort((a, b) => a[0] - b[0] || Number(b[1]) - Number(a[1]));
  const out: [number, boolean, number, boolean][] = [];
  for (const [lo, loIn, hi, hiIn] of xs) {
    const last = out[out.length - 1];
    if (last && (lo < last[2] || (lo === last[2] && (loIn || last[3])))) {
      if (hi > last[2]) [last[2], last[3]] = [hi, hiIn];
      else if (hi === last[2]) last[3] = last[3] || hiIn;
      continue;
    }
    out.push([lo, loIn, hi, hiIn]);
  }
  return out;
}
export function and(a: KSet, b: KSet): KSet {
  const out: Iv[] = [];
  for (const [l1, i1, h1, j1] of a)
    for (const [l2, i2, h2, j2] of b) {
      const [lo, loIn] = l1 > l2 ? [l1, i1] : l2 > l1 ? [l2, i2] : [l1, i1 && i2];
      const [hi, hiIn] = h1 < h2 ? [h1, j1] : h2 < h1 ? [h2, j2] : [h1, j1 && j2];
      out.push([lo, loIn, hi, hiIn]);
    }
  return norm(out);
}
export const andAll = (...sets: KSet[]) => sets.reduce((x, y) => and(x, y), ALL);
export const or = (a: KSet, b: KSet): KSet => norm([...a, ...b]);
export function not(a: KSet): KSet {
  const out: Iv[] = [];
  let lo = -Infinity;
  let loIn = false;
  for (const [l, li, h, hi] of norm(a)) {
    out.push([lo, loIn, l, !li]);
    [lo, loIn] = [h, !hi];
  }
  out.push([lo, loIn, Infinity, false]);
  return norm(out.map(([l, li, h, hi]) => [l, l === -Infinity ? false : li, h, h === Infinity ? false : hi]));
}
export const minusSet = (a: KSet, b: KSet) => and(a, not(b));
/** 한 점 k=v */
export const point = (v: number): KSet => [[v, true, v, true]];
const holds = (v: number, r: Sign) => (r === ">" ? v > 0 : r === "<" ? v < 0 : r === ">=" ? v >= 0 : v <= 0);
/** k 의 다항식(이차 이하, 근이 유리수) f 가 f rel 0 인 k 전체 */
export function solveK(f: P, r: Sign, k = "k"): KSet {
  const d = f.deg(k);
  if (d <= 0) return holds(f.at(k, 0).n, r) ? ALL : NONE;
  const rs = [...new Set(kroots(f, k))];
  const cuts = [-Infinity, ...rs, Infinity];
  const out: Iv[] = [];
  const at = (v: number) => {
    let s = 0;
    for (let e = d; e >= 0; e--) s = s * v + f.at(k, e).n;
    return s;
  };
  for (let i = 0; i < cuts.length - 1; i++) {
    const [lo, hi] = [cuts[i], cuts[i + 1]];
    const mid = lo === -Infinity ? hi - 1 : hi === Infinity ? lo + 1 : (lo + hi) / 2;
    if (holds(at(mid), r)) out.push([lo, false, hi, false]);
  }
  for (const v of rs) if (holds(at(v), r)) out.push([v, true, v, true]);
  return norm(out);
}
/** 범위의 글. 비었으면 던진다. */
export function setT(s: KSet, k = "k"): string {
  if (!s.length) throw Error("범위가 비어 있습니다.");
  return s
    .map(([lo, loIn, hi, hiIn]) => {
      const L: End = lo === -Infinity ? null : [lo, loIn];
      const H: End = hi === Infinity ? null : [hi, hiIn];
      return `$${rangeT(L, H, k)}$`;
    })
    .join(" 또는 ");
}
export const sameSet = (a: KSet, b: KSet) => JSON.stringify(norm(a)) === JSON.stringify(norm(b));
/** 범위 안의 정수. 끝없으면 던진다. */
export function intsIn(s: KSet): number[] {
  const out: number[] = [];
  for (const [lo, loIn, hi, hiIn] of s) {
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) throw Error("정수가 끝없이 많습니다.");
    for (let v = Math.ceil(lo); v <= Math.floor(hi); v++)
      if ((v > lo || (v === lo && loIn)) && (v < hi || (v === hi && hiIn))) out.push(v);
  }
  return out;
}
export const bounded = (s: KSet) => s.length > 0 && s.every(([lo, , hi]) => Number.isFinite(lo) && Number.isFinite(hi));
/** 가장 작은 정수 · 가장 큰 정수(없으면 NaN) */
export const minInt = (s: KSet) => {
  if (!s.length || s[0][0] === -Infinity) return NaN;
  const [lo, loIn] = s[0];
  return Number.isInteger(lo) ? (loIn ? lo : lo + 1) : Math.ceil(lo);
};
export const maxInt = (s: KSet) => {
  const last = s[s.length - 1];
  if (!last || last[2] === Infinity) return NaN;
  const [, , hi, hiIn] = last;
  return Number.isInteger(hi) ? (hiIn ? hi : hi - 1) : Math.floor(hi);
};

/* ── 근의 부호의 세 조건 ──────────────────────────────────────────────── */

const isNum = (f: P) => f.zero || /^-?\d+$/.test(f.tex);
const evenAll = (f: P, k: string) => {
  for (let e = 0; e <= Math.max(f.deg(k), 0); e++) if (f.at(k, e).n % 2) return false;
  return true;
};
/**
 * 이차방정식 Ax^2+Bx+C=0 (계수는 k 의 다항식)의 판별식. B 의 계수가 모두 짝수이면 D/4 를 쓴다.
 * name · 펼치기 전의 글 · 펼친 다항식
 */
export function discP(A: P, B: P, C: P, k = "k") {
  const half = evenAll(B, k);
  const h0 = half ? B.over(2) : B;
  const h = h0.tex.startsWith("-") ? h0.times(-1) : h0;
  const poly = h.times(h).minus(A.times(C).times(half ? 1 : 4));
  const sq = isNum(h) ? `${h.n * h.n}` : /^[a-z]$/.test(h.tex) ? `${h.tex}^2` : `(${h.tex})^2`;
  const raw = minusT(sq, prodT(half ? 1 : 4, [A, C]));
  const chain = raw === poly.tex ? raw : `${raw}=${poly.tex}`;
  return { name: half ? "\\dfrac{D}{4}" : "D", raw, chain, poly, half };
}
/** 수 a 로 나눈 식의 글(a=1 이면 그대로, a=-1 이면 부호를 바꾼다) */
export const overT = (f: P, a: number) => {
  if (a === 1) return f.tex;
  if (a === -1) return f.times(-1).tex;
  const g = f.times(Math.sign(a));
  return `\\dfrac{${g.tex}}{${Math.abs(a)}}`;
};
/** α+β, αβ 의 글(A 가 수일 때) */
export const sumT = (A: number, B: P) => overT(B.times(-1), A);
export const prodT2 = (A: number, C: P) => overT(C, A);
const NO: Co = [0, 0, 1];
/** 계수가 k 의 식인 항 하나의 글(첫 항이 아니면 + 를 붙인다). k 의 일차 이하이면 묶어 쓰고, 이차이면 괄호로 감싼다. */
function coefTerm(c: P, body: string, first: boolean): string {
  if (c.zero) return "";
  let t: string;
  if (c.deg("k") <= 1) {
    const co = toCo(c);
    t = body === "x^2" ? pquad(co, NO, NO) : body === "x" ? pquad(NO, co, NO) : pquad(NO, NO, co);
  } else if (!body) t = c.tex;
  else t = c.tex.startsWith("-") ? `-(${c.times(-1).tex})${body}` : `(${c.tex})${body}`;
  return first || t.startsWith("-") ? t : `+${t}`;
}
/** x 의 이차식 Ax^2+Bx+C 의 글(계수는 k 의 식) */
export const eqT = (A: P, B: P, C: P) => {
  let out = "";
  for (const [c, body] of [
    [A, "x^2"],
    [B, "x"],
    [C, ""],
  ] as const)
    out += coefTerm(c, body, !out);
  return out;
};
/** 이차방정식 ax^2+Bx+C=0(a 는 0 이 아닌 수)의 판별식 · 두 근의 합 · 두 근의 곱 */
export function vieta(a: number, B: P, C: P) {
  const A = P.num(a);
  const d = discP(A, B, C);
  return { d, S: B.times(-1).over(a), M: C.over(a), text: eqT(A, B, C) };
}
/** k 의 식 f 에 대한 부등식 f rel 0 을 풀어 «$…$에서 $…$이다»의 앞부분과 해. 인수분해한 글이 같으면 한 번만 쓴다. */
export function lineK(f: P, r: Sign, name = "") {
  const set = solveK(f, r);
  const head = name ? `${name}=${f.tex}` : f.tex;
  const fac = f.deg("k") === 2 ? factorK(f) : f.tex;
  const math = fac === f.tex ? `$${head}${relT(r)}0$` : `$${head}${relT(r)}0$, 곧 $${fac}${relT(r)}0$`;
  return { set, math, text: `${math}에서 ${setT(set)}` };
}
/** 두 근을 α, β 로 쓴 글 */
export const AB = "$\\alpha$, $\\beta$";
export const SUM = "\\alpha+\\beta";
export const PROD = "\\alpha\\beta";

/** 수 v 의 글(부호 포함) */
export const sg = (v: number) => (Number.isInteger(v) ? sgn(v) : v < 0 ? `-${ft(-v)}` : `+${ft(v)}`);
export { ft };
