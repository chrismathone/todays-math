/**
 * HC20107 «두 직선의 위치관계»의 유형들이 함께 쓰는 작은 함수. 공용 틀(`families/high/*`)을 고치지 않고 이 차시 안에만 둔다.
 *
 * - 유리수: [분자, 분모](분모 양수 · 약분) 와 그 글.
 * - 직선: ax+by+c=0 의 [a, b, c] 와 그 글(계수 1 · 0 을 지운다).
 * - 낱말 거름: 뒤 차시(거리의 공식 · 원 · 대칭이동 · 영역)와 앞 차시(항상 지나는 점 · k 꼴)의 말이 글에 들면 던진다.
 */
import { spread } from "../../common1/grid";
import { E, coefOf, minus } from "../../check";

/** 후보를 고루 섞어 앞의 `cap` 개만 낸다. */
export const pick = <T>(list: readonly T[], salt: string, cap = 3000): T[] =>
  spread(list, salt).slice(0, cap);

export const gcd = (x: number, y: number): number =>
  y ? gcd(y, x % y) : Math.abs(x);
/** 점 이름 A → `\mathrm{A}` */
export const P = (name: string) => `\\mathrm{${name}}`;
/** 곱셈 · 덧셈 자리의 수: 음수는 괄호 */
export const wr = (v: number) => (v < 0 ? `(${v})` : `${v}`);
export const xy = (x: string | number, y: string | number) => `(${x}, ${y})`;

/* ── 유리수 ───────────────────────────────────────────────────────── */

export type R = readonly [n: number, d: number];
export function r(n: number, d = 1): R {
  if (d === 0) throw Error("분모가 0");
  const g = gcd(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return [(s * n) / g, (s * d) / g];
}
export const add = (a: R, b: R) => r(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
export const sub = (a: R, b: R) => r(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
export const mul = (a: R, b: R) => r(a[0] * b[0], a[1] * b[1]);
export const div = (a: R, b: R) => r(a[0] * b[1], a[1] * b[0]);
export const same = (a: R, b: R) => a[0] === b[0] && a[1] === b[1];
export const isInt = (a: R) => a[1] === 1;
/** 유리수의 글: 정수 · `\dfrac{p}{q}` · `-\dfrac{p}{q}` */
export function fr(a: R): string {
  if (a[1] === 1) return `${a[0]}`;
  return `${a[0] < 0 ? "-" : ""}\\dfrac{${Math.abs(a[0])}}{${a[1]}}`;
}
/** 곱셈 자리의 유리수: 음수는 괄호 */
export const frw = (a: R) => (a[0] < 0 ? `\\left(${fr(a)}\\right)` : fr(a));

/** 계수 c 의 항 c·v(첫 항이면 + 를 안 쓴다 · 1 을 지운다 · 0 이면 빈 글) */
export function term(c: R | number, v: string, first: boolean): string {
  const q = typeof c === "number" ? r(c) : c;
  if (q[0] === 0) return "";
  const neg = q[0] < 0;
  const abs: R = [Math.abs(q[0]), q[1]];
  const body = v && abs[0] === 1 && abs[1] === 1 ? "" : fr(abs);
  return `${neg ? "-" : first ? "" : "+"}${body}${v}`;
}
/** 여러 항의 합의 글 */
export function poly(cs: readonly (readonly [R | number, string])[]): string {
  let out = "";
  for (const [c, v] of cs) out += term(c, v, out === "");
  return out || "0";
}

/* ── 직선 ─────────────────────────────────────────────────────────── */

export type Line = readonly [a: number, b: number, c: number];
/** ax+by+c=0 의 글 */
export const lineTex = ([a, b, c]: Line) =>
  `${poly([
    [a, "x"],
    [b, "y"],
    [c, ""],
  ])}=0`;
/** y=mx+n 의 글 */
export const yForm = (m: R, n: R) =>
  `y=${poly([
    [m, "x"],
    [n, ""],
  ])}`;
/** 기울기(b≠0) */
export const slopeOf = ([a, b]: Line): R => r(-a, b);
/** 계수를 서로소인 정수로 · 첫 0 아닌 계수를 양수로 */
export function norm([a, b, c]: Line): Line {
  const g = gcd(gcd(a, b), c) || 1;
  const s = (a !== 0 ? a : b) < 0 ? -1 : 1;
  return [(s * a) / g, (s * b) / g, (s * c) / g];
}

/**
 * 검산 쪽: 인쇄된 직선의 글(`y=…` · `…=0` · `$` 가 있어도 된다)을 읽어 ax+by+c=0 의 [a, b, c] 를 수로 낸다.
 * 저작 쪽 계산을 쓰지 않고 수식 파서(`E`)로만 읽는다.
 */
export function readLine(text: string): [number, number, number] {
  const [l, rr] = text.replace(/\$/g, "").split("=") as [string, string];
  const s = minus(E(l), E(rr));
  const num = (m: string) => {
    const v = coefOf(s, m);
    return Number(v.n) / Number(v.d);
  };
  return [num("x"), num("y"), num("1")];
}
/** 두 직선(수)이 평행(일치 제외) · 일치 · 수직인가 */
export const parallelOf = (u: readonly number[], v: readonly number[]) =>
  Math.abs(u[0]! * v[1]! - u[1]! * v[0]!) < 1e-9;
export const coincideOf = (u: readonly number[], v: readonly number[]) =>
  parallelOf(u, v) &&
  Math.abs(u[0]! * v[2]! - u[2]! * v[0]!) < 1e-9 &&
  Math.abs(u[1]! * v[2]! - u[2]! * v[1]!) < 1e-9;
export const perpendicularOf = (u: readonly number[], v: readonly number[]) =>
  Math.abs(u[0]! * v[0]! + u[1]! * v[1]!) < 1e-9;

/* ── 낱말 거름 ────────────────────────────────────────────────────── */

const BANNED = [
  "사이의 거리",
  "원의",
  "원 위",
  "대칭",
  "영역",
  "항상 지나는",
  "관계없이",
  "+k(",
];
/** 글에 뒤 · 앞 차시의 낱말이 들면 던진다 — 유형의 make 끝에서 부른다. */
export function guard<T>(item: T): T {
  const text = JSON.stringify(item);
  for (const w of BANNED) if (text.includes(w)) throw Error(`차시 밖 낱말: ${w}`);
  return item;
}
