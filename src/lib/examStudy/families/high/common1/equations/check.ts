/**
 * 복소수 문항의 검산 도구. 인쇄된 글만 읽고 저작 쪽 표기 도구(`kit.ts`, `mp.ts`)를 가져오지 않는다.
 *
 * `equivalence.ts`의 파서는 i를 문자로 읽으므로, 여기에서 i²을 -1로 바꾸어 실수부분과 허수부분을 가른다.
 */
import {
  E,
  coef,
  degree,
  int,
  minus,
  n,
  plus,
  put,
  q,
  range,
  rat,
  times,
  val,
  type Q,
  type Sum,
} from "../../check";

/** i의 거듭제곱을 낮추어 허수단위가 한 번 이하로 나오게 한다. */
export function reduce(a: Sum): Sum {
  let out: Sum = new Map();
  for (const [k, c] of a) {
    const [root, letters] = k.split("|");
    const rest = [...letters].filter((l) => l !== "i").join("");
    const e = letters.length - rest.length;
    const term: Sum = new Map([[`${root}|${e % 2 ? sorted(rest) : rest}`, c]]);
    out = plus(out, times(term, n(Math.floor(e / 2) % 2 ? -1 : 1)));
  }
  return out;
}
const sorted = (rest: string) => [...rest, "i"].sort().join("");
/** 인쇄된 복소수 */
export const C = (text: string): Sum => reduce(E(text));
export const re = (z: Sum): Sum => coef(reduce(z), "i", 0);
export const im = (z: Sum): Sum => coef(reduce(z), "i", 1);
export const parts = (text: string): [Sum, Sum] => {
  const z = C(text);
  return [re(z), im(z)];
};
/** 한 문자에 정수를 넣은 정수 값 */
export const at = (f: Sum, letter: string, v: number) => int(put(f, letter, v));
/** 정수인 근을 직접 대입하여 모두 찾는다. */
export const roots = (f: Sum, letter = "x", reach = 60) =>
  range(-reach, reach).filter((v) => at(f, letter, v) === 0);
/** 이차식의 정수인 근이 빠짐없이 나왔는지 근의 합으로 확인한다. */
export function bothRoots(f: Sum, letter = "x"): number[] {
  const found = roots(f, letter);
  const sum = -int(coef(f, letter, 1));
  if (int(coef(f, letter, 2)) !== 1)
    throw Error("최고차항의 계수가 1이 아닙니다.");
  if (found.length === 2 && found[0] + found[1] === sum) return found;
  if (found.length === 1 && found[0] * 2 === sum) return found;
  throw Error("정수인 근이 둘 다 나오지 않습니다.");
}
export const prime = (v: number) =>
  v > 1 && range(2, Math.floor(Math.sqrt(v))).every((d) => v % d !== 0);

/* ── 사칙연산 ── */
export const mul = (a: Sum, b: Sum) => reduce(times(a, b));
/** 나눗셈. 몫을 미지수로 두지 않고 분모의 두 부분의 제곱의 합으로 나눈다. */
export function div(a: Sum, b: Sum): Sum {
  const [c, d] = [re(b), im(b)];
  const size = val(plus(times(c, c), times(d, d)));
  const top = times(a, minus(c, times(d, E("i"))));
  return reduce(times(top, rat(q(1).div(size))));
}
/** 켤레복소수. i 말고 다른 문자는 모두 실수로 본다. */
export const conj = (z: Sum): Sum => minus(re(z), times(im(z), E("i")));
/** 답을 글로 견줄 때 쓰는 꼴. 두 부분이 정수인 수만 쓴다. */
export function show(z: Sum): string {
  const [a, b] = [int(re(z)), int(im(z))];
  if (!b) return `${a}`;
  const i = `${b < 0 ? "-" : a ? "+" : ""}${Math.abs(b) === 1 ? "" : Math.abs(b)}i`;
  return a ? `${a}${i}` : i;
}

/* ── 거듭제곱 ── 지수의 나머지를 쓰지 않고 지수만큼 실제로 곱한다. */

/** 두 부분이 정수인 복소수의 값 */
export type G = readonly [re: number, im: number];
export const gi = (text: string): G => {
  const z = C(text);
  return [int(re(z)), int(im(z))];
};
export const gmul = (a: G, b: G): G => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0],
];
export const gadd = (...list: readonly G[]): G =>
  list.reduce<G>((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
export function gpow(z: G, k: number): G {
  if (!Number.isInteger(k) || k < 0) throw Error("지수가 자연수가 아닙니다.");
  let out: G = [1, 0];
  for (let j = 0; j < k; j++) out = gmul(out, z);
  return out;
}
export const gsame = (a: G, b: G) => a[0] === b[0] && a[1] === b[1];
export const gs = (z: G): Sum => plus(n(z[0]), times(n(z[1]), E("i")));

/* ── 음수의 제곱근 ── 곱과 몫의 부호 규칙을 쓰지 않고 뜻대로 바꾸어 읽는다. */

/** 근호 안이 음수인 수를 `\sqrt{a}i`로 바꾸어 읽는다. */
export const R = (text: string): Sum =>
  C(text.replace(/\\sqrt\{-(\d+)\}/g, "(\\sqrt{$1}i)"));
/** 정수나 유리수의 제곱근의 근삿값. 부등식과 등식의 조건을 대입으로 가릴 때 쓴다. */
export const rn = (v: number): G =>
  v < 0 ? [0, Math.sqrt(-v)] : [Math.sqrt(v), 0];
/** 근삿값의 나눗셈. 0으로 나누면 어떤 값과도 같지 않다. */
export function ndiv(a: G, b: G): G {
  const s = b[0] * b[0] + b[1] * b[1];
  if (!s) return [NaN, NaN];
  return [(a[0] * b[0] + a[1] * b[1]) / s, (a[1] * b[0] - a[0] * b[1]) / s];
}
export const close = (a: G, b: G) =>
  Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
/* ── 이차방정식 ── 근의 공식을 쓰지 않고 일차항을 없앤 뒤 제곱근을 구하고, 대입하여 확인한다. */

/** 유리수의 제곱근. 음수이면 허수부분이 양수인 쪽이다. */
export function rootOf(v: Q): Sum {
  const [top, under] = [Number(v.n), Number(v.d)];
  if (!top) return n(0);
  const size = times(E(`\\sqrt{${Math.abs(top * under)}}`), n(1, under));
  return top < 0 ? times(size, E("i")) : size;
}
/** 인쇄된 등식의 좌변에서 우변을 뺀 식 */
export function gap(text: string): Sum {
  const sides = text.replace(/\$/g, "").split("=");
  if (sides.length !== 2) throw Error("등식이 아닙니다.");
  return minus(E(sides[0]), E(sides[1]));
}
export const atRoot = (f: Sum, z: Sum, letter = "x") =>
  reduce(put(f, letter, z));
/** 이차식의 최고차항의 계수, (x+h)^2에서의 h, (x+h)^2이 되는 수 */
export function square(f: Sum, letter = "x") {
  if (degree(f, letter) !== 2) throw Error("이차식이 아닙니다.");
  const [c, b, a] = [0, 1, 2].map((e) => val(coef(f, letter, e)));
  const h = b.div(a.mul(q(2)));
  return { a, h, v: h.mul(h).add(c.div(a).neg()) };
}
/** 이차식의 두 근. 앞의 것이 허수부분이 양수이거나 더 크다. */
export function quadRoots(f: Sum, letter = "x"): [Sum, Sum] {
  const { h, v } = square(f, letter);
  const r = rootOf(v);
  const two: [Sum, Sum] = [minus(r, rat(h)), minus(rat(h.neg()), r)];
  if (two.some((z) => atRoot(f, z, letter).size))
    throw Error("대입한 값이 0이 아닙니다.");
  return two;
}
export const isReal = (z: Sum) => !im(z).size;
/** 근삿값 */
export function approx(z: Sum): G {
  const size = (s: Sum) =>
    [...s].reduce((t, [k, c]) => {
      const [r, letters] = k.split("|");
      if (letters) throw Error("문자가 있는 값");
      return t + (Number(c.n) / Number(c.d)) * Math.sqrt(Number(r));
    }, 0);
  return [size(re(z)), size(im(z))];
}
/** 복소수의 값을 답의 글로 쓴다. 분수와 근호가 있어도 된다. */
export function write(z: Sum): string {
  const terms = [...reduce(z)].map(([k, c]) => {
    const [r, letters] = k.split("|");
    const size = c.n < BigInt(0) ? -c.n : c.n;
    return `${c.n < BigInt(0) ? "-" : "+"}\\dfrac{${size}}{${c.d}}${r === "1" ? "" : `\\sqrt{${r}}`}${letters}`;
  });
  return terms.length ? terms.join("").replace(/^\+/, "") : "0";
}
/** 값의 목록인 답 */
export const writeAll = (list: readonly Sum[]) =>
  list.map((z) => `$${write(z)}$`).join(", ");

/** 근삿값이 나타내는 정수 */
export function whole(v: number): number {
  const r = Math.round(v);
  if (!(Math.abs(v - r) < 1e-6)) throw Error("정수가 아닙니다.");
  return r || 0;
}
