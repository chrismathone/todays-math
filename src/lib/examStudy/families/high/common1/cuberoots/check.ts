/**
 * 삼차방정식의 근의 조건(HC10216)의 검산 도구. 인쇄된 글만 읽는다.
 *
 * 저작 쪽은 인수정리로 일차식과 이차식의 곱으로 고친 뒤 이차식의 판별식과 «이차식이 일차식의 근을 가지는가»로
 * 경우를 나눈다. 여기에서는 그 길을 쓰지 않고 삼차식의 판별식
 * Δ = 18abcd - 4b³d + b²c² - 4ac³ - 27a²d² 의 부호로 근을 가른다.
 * Δ > 0 이면 서로 다른 세 실근, Δ = 0 이면 중근(b² = 3ac 이면 삼중근), Δ < 0 이면 한 실근과 두 허근이다.
 * 계수는 문자 k의 일차식이어야 하고, k = j/q 꼴에서 정수 계산으로 잰다.
 */
import {
  coef,
  divide,
  E,
  minus,
  n,
  need,
  plus,
  put,
  times,
  val,
  type Sum,
} from "../../check";
import { isReal, rootsOf, sideOf } from "../cubics/check";

export { sideOf };
const numOf = (s: Sum) => {
  const v = val(s);
  need(v.d === BigInt(1), "계수가 정수가 아닙니다.");
  return v.n;
};
/** 인쇄된 방정식의 x에 대한 계수(높은 차수부터)를 k의 일차식 [상수, k의 계수]로 */
export function linCoefs(
  f: Sum,
  x = "x",
  letter = "k",
): (readonly [bigint, bigint])[] {
  return [3, 2, 1, 0].map((e) => {
    const c = coef(f, x, e);
    const at0 = numOf(put(c, letter, 0));
    const at1 = numOf(put(c, letter, 1));
    const at5 = numOf(put(c, letter, 5));
    need(
      at5 === at0 + BigInt(5) * (at1 - at0),
      "계수가 k의 일차식이 아닙니다.",
    );
    return [at0, at1 - at0] as const;
  });
}
const disc4 = ([a, b, c, d]: bigint[]) =>
  BigInt(18) * a * b * c * d -
  BigInt(4) * b ** BigInt(3) * d +
  b * b * c * c -
  BigInt(4) * a * c ** BigInt(3) -
  BigInt(27) * a * a * d * d;
/** k = j/q 일 때 판별식의 부호와 b²−3ac 가 0인가(계수를 q배 하여 정수로 잰다) */
function signsAt(
  cs0: readonly (readonly [bigint, bigint])[],
  j: number,
  q = 1,
) {
  const cs = cs0.map(([p, r]) => BigInt(q) * p + r * BigInt(j));
  need(cs[0] !== BigInt(0), "삼차방정식이 아닙니다.");
  const D = disc4(cs);
  const t = cs[1] * cs[1] - BigInt(3) * cs[0] * cs[2];
  return { D: D > 0 ? 1 : D < 0 ? -1 : 0, triple: t === BigInt(0) };
}
export type Kind = {
  /** 서로 다른 실근의 개수 */
  distinct: 1 | 2 | 3;
  imaginary: boolean;
  /** 중근(삼중근 포함)이 있는가 */
  repeated: boolean;
  triple: boolean;
};
/** k = j/q 일 때 근의 모양 */
export function kindAt(f: Sum, j: number, q = 1): Kind {
  const { D, triple } = signsAt(linCoefs(f), j, q);
  if (D > 0)
    return { distinct: 3, imaginary: false, repeated: false, triple: false };
  if (D < 0)
    return { distinct: 1, imaginary: true, repeated: false, triple: false };
  return { distinct: triple ? 1 : 2, imaginary: false, repeated: true, triple };
}
/** 계수가 k의 일차식이 아니어도 되는 판정: k = j/q 를 넣고 계수를 유리수로 읽어 판별식을 잰다(느리다). */
export function kindAtAny(f: Sum, j: number, q = 1): Kind {
  const g = put(f, "k", n(j, q));
  const fr = [3, 2, 1, 0].map((e) => val(coef(g, "x", e)));
  const L = fr.reduce((s, v) => (s * v.d) / gcd(s, v.d), BigInt(1));
  const cs = fr.map((v) => (v.n * L) / v.d);
  need(cs[0] !== BigInt(0), "삼차방정식이 아닙니다.");
  const D = disc4(cs);
  const triple = cs[1] * cs[1] - BigInt(3) * cs[0] * cs[2] === BigInt(0);
  if (D > 0)
    return { distinct: 3, imaginary: false, repeated: false, triple: false };
  if (D < 0)
    return { distinct: 1, imaginary: true, repeated: false, triple: false };
  return { distinct: triple ? 1 : 2, imaginary: false, repeated: true, triple };
}
const gcd = (a: bigint, b: bigint): bigint =>
  b === BigInt(0) ? (a < 0 ? -a : a) : gcd(b, a % b);
/** 최고차항의 계수가 1인 삼차식을 x-r(r은 문자가 든 식이어도 된다)로 나눈 몫. 나머지가 0이 아니면 던진다. */
export function quotientBy(f: Sum, r: Sum): Sum {
  const [a, b, c, d] = [3, 2, 1, 0].map((e) => coef(f, "x", e));
  need(!minus(a, n(1)).size, "최고차항의 계수가 1이 아닙니다.");
  const c1 = plus(b, r);
  const c0 = plus(c, times(r, c1));
  need(!plus(d, times(r, c0)).size, "나누어떨어지지 않습니다.");
  return plus(plus(times(E("x^2"), n(1)), times(c1, E("x"))), c0);
}
/** 수만 든 삼차식의 근을 수로(작은 것부터). 근 r 하나를 알 때 몫의 이차식을 근의 공식으로 푼다. 허근이 있으면 null */
export function rootsNum(g: Sum, r: number): number[] | null {
  const cs = [3, 2, 1, 0].map((e) => {
    const v = val(coef(g, "x", e));
    return Number(v.n) / Number(v.d);
  });
  const q0 = cs[0];
  const q1 = cs[1] + r * q0;
  const q2 = cs[2] + r * q1;
  const D = q1 * q1 - 4 * q0 * q2;
  if (D < -1e-12) return null;
  const s = Math.sqrt(Math.max(D, 0));
  return [r, (-q1 - s) / (2 * q0), (-q1 + s) / (2 * q0)].sort((u, w) => u - w);
}
/** 판별식을 0으로 하는 k 가운데 분모가 q의 약수인 것(작은 것부터) */
export function discZeros(f: Sum, q = 4, span = 200): number[] {
  const cs = linCoefs(f);
  const out: number[] = [];
  for (let j = -span * q; j <= span * q; j++)
    if (signsAt(cs, j, q).D === 0) out.push(j / q);
  return out;
}
/** k에 수를 넣은 식 */
export const atK = (f: Sum, k: number, letter = "k") =>
  put(f, letter, Number.isInteger(k) ? k : rat(k));
/**
 * 정수 k를 넓은 범위에서 넣어 조건에 맞는 것을 모은다. 열린 끝(아래 끝은 `lo`를 주지 않았을 때) 가까이에서도
 * 맞는 k가 있으면 끝없이 이어지는 것으로 보고 던진다.
 */
export function scanK(
  ok: (k: number) => boolean,
  lo?: number,
  hi = 300,
): number[] {
  const from = lo ?? -300;
  const out: number[] = [];
  for (let k = from; k <= hi; k++) if (ok(k)) out.push(k);
  need(
    !out.some((k) => k > hi - 20 || (lo === undefined && k < from + 20)),
    "조건에 맞는 k가 끝없이 이어집니다.",
  );
  return out;
}
/** 수만 든 방정식의 근이 모두 정수이면 그 근들(중근은 겹쳐서), 아니면 null */
export function integerRoots(f: Sum, x = "x"): number[] | null {
  const out: number[] = [];
  for (const z of rootsOf(f, x)) {
    if (!isReal(z)) return null;
    let v;
    try {
      v = val(z);
    } catch {
      return null;
    }
    if (v.d !== BigInt(1)) return null;
    out.push(Number(v.n));
  }
  return out.sort((u, w) => u - w);
}
/** 수만 든 방정식의 유리수인 실근(서로 다른 것) */
export function rationalRoots(f: Sum, x = "x"): number[] {
  const out: number[] = [];
  for (const z of rootsOf(f, x)) {
    if (!isReal(z)) continue;
    try {
      const v = val(z);
      const w = Number(v.n) / Number(v.d);
      if (!out.includes(w)) out.push(w);
    } catch {
      /* 무리수 */
    }
  }
  return out.sort((u, w) => u - w);
}
/** 수만 든 방정식에서 r이 몇 겹 근인가 */
export function multiplicity(f: Sum, r: number): number {
  let g = f;
  let m = 0;
  for (;;) {
    const [quotient, rest] = divide(g, minus(E("x"), n(r)), "x");
    if (rest.size) return m;
    m += 1;
    g = quotient;
  }
}
/** k의 값에 관계없이 근이 되는 정수들(넣은 식이 k의 식으로 0) */
export function fixedRoots(f: Sum): number[] {
  const found: number[] = [];
  for (let r = -30; r <= 30; r++) if (!put(f, "x", r).size) found.push(r);
  return found;
}
/** k의 값에 관계없이 근이 되는 정수가 하나뿐일 때 그 수 */
export function fixedRoot(f: Sum): number {
  const found = fixedRoots(f);
  need(found.length === 1, "k에 관계없는 근이 하나가 아닙니다.");
  return found[0];
}
/** 분모 60 이하의 유리수 v */
export function rat(v: number): Sum {
  for (let d = 1; d <= 60; d++)
    if (Math.abs(Math.round(v * d) - v * d) < 1e-9)
      return n(Math.round(v * d), d);
  throw Error(`유리수가 아닙니다. ${v}`);
}
export { n };
