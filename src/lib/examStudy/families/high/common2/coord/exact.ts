/**
 * 평면좌표 문항의 정확한 수: 유리수와 «유리수 + 유리수·√r» 꼴. 이차방정식의 근을 그대로 들고 다니며 더하고 견준다.
 * 공용 틀에 기대지 않는다(답을 공용 틀의 수로 옮기는 일은 저작 쪽에서 한다).
 */
import { gcd, surd } from "./geom";

/** 유리수 n/d (d > 0, 약분) */
export type Q = readonly [n: number, d: number];
export const q = (n: number, d = 1): Q => {
  if (!d) throw new Error("q: 분모가 0");
  if (!Number.isInteger(n) || !Number.isInteger(d)) throw new Error(`q: 정수가 아니다 ${n}/${d}`);
  const g = gcd(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return [(s * n) / g, (s * d) / g];
};
export const qadd = (a: Q, b: Q) => q(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
export const qmul = (a: Q, b: Q) => q(a[0] * b[0], a[1] * b[1]);
export const qneg = (a: Q): Q => [-a[0], a[1]];
export const qval = (a: Q) => a[0] / a[1];
export const qeq = (a: Q, b: Q) => a[0] === b[0] && a[1] === b[1];
export const qtex = (a: Q) => (a[1] === 1 ? `${a[0]}` : `${a[0] < 0 ? "-" : ""}\\dfrac{${Math.abs(a[0])}}{${a[1]}}`);

/** a + b√r (r 은 제곱 인수가 없는 2 이상의 정수, 또는 b = 0) */
export type Surd = { readonly a: Q; readonly b: Q; readonly r: number };
export const rational = (a: Q): Surd => ({ a, b: q(0), r: 1 });
export const sval = (s: Surd) => qval(s.a) + qval(s.b) * Math.sqrt(s.r);
export const sIsRational = (s: Surd) => s.b[0] === 0 || s.r === 1;
export const seq = (x: Surd, y: Surd) => {
  const [a, b] = [norm(x), norm(y)];
  return qeq(a.a, b.a) && qeq(a.b, b.b) && (a.b[0] === 0 || a.r === b.r);
};
const norm = (s: Surd): Surd => (s.b[0] === 0 || s.r === 1 ? { a: qadd(s.a, s.r === 1 ? s.b : q(0)), b: q(0), r: 1 } : s);

/**
 * 정수 계수 A t² + B t + C = 0 의 실근(중근은 하나). A = 0 이면 일차. 근은 작은 것부터.
 */
export function quadRoots(A: number, B: number, C: number): Surd[] {
  if (![A, B, C].every(Number.isInteger)) throw new Error("quadRoots: 정수 계수만");
  if (A === 0) return B === 0 ? [] : [rational(q(-C, B))];
  const D = B * B - 4 * A * C;
  if (D < 0) return [];
  const [k, r] = surd(D);
  if (D === 0) return [rational(q(-B, 2 * A))];
  const base = q(-B, 2 * A);
  const out =
    r === 1
      ? [rational(qadd(base, q(-k, 2 * A))), rational(qadd(base, q(k, 2 * A)))]
      : [
          { a: base, b: q(-k, 2 * A), r },
          { a: base, b: q(k, 2 * A), r },
        ];
  return out.sort((x, y) => sval(x) - sval(y));
}

/** 근들의 합(√r 이 같은 것끼리 모은다) — 같은 r 이 아니면 «a + b√r + c√s» 가 되므로 그 꼴을 돌려준다 */
export function ssum(xs: readonly Surd[]): { a: Q; parts: { b: Q; r: number }[] } {
  let a = q(0);
  const parts = new Map<number, Q>();
  for (const x of xs.map(norm)) {
    a = qadd(a, x.a);
    if (x.b[0]) parts.set(x.r, qadd(parts.get(x.r) ?? q(0), x.b));
  }
  return { a, parts: [...parts].filter(([, b]) => b[0]).map(([r, b]) => ({ b, r })).sort((x, y) => x.r - y.r) };
}

/** 정수 좌표 X 와 a 에 대한 일차식 좌표 C(a) = (u₁a + v₁, u₂a + v₂) 사이 거리의 제곱의 a 에 대한 계수 [a², a, 1] */
export type Lin = { readonly u: readonly [number, number]; readonly v: readonly [number, number] };
export const at = (c: Lin, a: number): readonly [number, number] => [c.u[0] * a + c.v[0], c.u[1] * a + c.v[1]];
export function d2Lin(x: readonly [number, number], c: Lin): [number, number, number] {
  const [p, s] = [c.v[0] - x[0], c.v[1] - x[1]];
  return [c.u[0] ** 2 + c.u[1] ** 2, 2 * (c.u[0] * p + c.u[1] * s), p * p + s * s];
}
export const sub3 = (x: readonly number[], y: readonly number[]): [number, number, number] => [x[0] - y[0], x[1] - y[1], x[2] - y[2]];
