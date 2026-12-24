/**
 * HC20102 «두 점 사이의 거리(2)»의 유형들이 함께 쓰는 작은 함수. 공용 틀(`families/high/*`)을 고치지 않고 이 차시 안에만 둔다.
 *
 * - 글: 분수 · 점 이름(교정이 `\mathrm` 으로 바꾸므로 처음부터 그렇게 적는다) · 일차식 · 이차식.
 * - 후보: 고루 섞어 앞의 3,000개만 낸다(HC20103 과 같은 길 — 시험의 시간 한도).
 */
import { spread } from "../../common1/grid";

export const pick = <T>(list: readonly T[], salt: string): T[] =>
  spread(list, salt).slice(0, 3000);

export const gcd = (x: number, y: number): number =>
  y ? gcd(y, x % y) : Math.abs(x);
/** 점 이름 A → `\mathrm{A}`, 선분 AB → `\overline{\mathrm{AB}}` */
export const P = (name: string) => `\\mathrm{${name}}`;
export const seg = (name: string) => `\\overline{\\mathrm{${name}}}`;

/** 분모가 작은 유리수의 분모(정수면 1). 분모 1000 까지 찾는다. */
export function denOf(v: number): number {
  for (let d = 1; d <= 1000; d++)
    if (Math.abs(v * d - Math.round(v * d)) < 1e-9) return d;
  throw Error(`유리수가 아닙니다: ${v}`);
}
/** 수의 글: 정수 그대로, 분수는 `\dfrac{a}{b}`(음수는 앞에 −) */
export function ft(v: number): string {
  const d = denOf(v);
  const u = Math.round(v * d);
  if (d === 1) return `${u}`;
  return `${u < 0 ? "-" : ""}\\dfrac{${Math.abs(u)}}{${d}}`;
}
/** 곱셈 · 덧셈 자리의 수: 음수는 괄호 */
export const wr = (v: number) => (v < 0 ? `(${ft(v)})` : ft(v));
/** 제곱할 수의 글: 음수 · 분수는 괄호 `(-3)^2` */
export const sqOf = (v: number) =>
  v < 0 || !Number.isInteger(v) ? `(${ft(v)})^2` : `${v}^2`;
/** 문자에서 수를 뺀 글 `x-3` · `x+2` · `x` */
export const minus = (x: string, c: number) =>
  c === 0 ? x : c > 0 ? `${x}-${ft(c)}` : `${x}+${ft(-c)}`;
/** 문자의 일차식 `kx+c` 의 글(계수 ±1 은 숫자를 적지 않는다) */
export const lin = (x: string, k: number, c: number) => {
  const head = k === 0 ? "" : `${k === 1 ? "" : k === -1 ? "-" : ft(k)}${x}`;
  if (!head) return ft(c);
  return c === 0 ? head : `${head}${c > 0 ? "+" : "-"}${ft(Math.abs(c))}`;
};
/** 문자의 이차식 `ax^2+bx+c` 의 글 */
export const quad = (x: string, a2: number, b1: number, c0: number) => {
  const first = `${a2 === 1 ? "" : a2 === -1 ? "-" : ft(a2)}${x}^2`;
  const mid =
    b1 === 0
      ? ""
      : `${b1 > 0 ? "+" : "-"}${Math.abs(b1) === 1 ? "" : ft(Math.abs(b1))}${x}`;
  const last = c0 > 0 ? `+${ft(c0)}` : c0 < 0 ? `-${ft(-c0)}` : "";
  return `${first}${mid}${last}`;
};
/** 이차식을 전개한 글과 완전제곱식의 글을 `=`로 잇는다. 일차항이 없어 두 글이 같으면 하나만 쓴다. */
export const expandedSquare = (
  x: string,
  a2: number,
  b1: number,
  c0: number,
  p: number,
  q: number,
) => {
  const wide = quad(x, a2, b1, c0);
  const sq = square(x, a2, p, q);
  return wide === sq ? wide : `${wide}=${sq}`;
};
/** 완전제곱식 `a(x-p)^2+q` 의 글(p = 0 이면 `ax^2`) */
export const square = (x: string, a2: number, p: number, q: number) => {
  const inner = Number.isInteger(p)
    ? `(${minus(x, p)})^2`
    : `\\left(${minus(x, p)}\\right)^2`;
  const head = `${a2 === 1 ? "" : ft(a2)}${p === 0 ? `${x}^2` : inner}`;
  return q === 0 ? head : `${head}${q > 0 ? "+" : "-"}${ft(Math.abs(q))}`;
};
