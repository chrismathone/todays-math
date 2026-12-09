/** 단계별 풀이 엔진의 정확한 유리수 — 부동소수를 쓰지 않는다. 분모는 언제나 양수 · 기약. */
export interface Rat {
  readonly n: number;
  readonly d: number;
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

export function rat(n: number, d = 1): Rat {
  if (d === 0) throw new Error("rat: zero denominator");
  if (!Number.isInteger(n) || !Number.isInteger(d))
    throw new Error("rat: non-integer part");
  const s = d < 0 ? -1 : 1;
  const g = gcd(n, d);
  return { n: (s * n) / g || 0, d: Math.abs(d) / g };
}

export const ZERO = rat(0);
export const ONE = rat(1);

export const add = (a: Rat, b: Rat) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Rat, b: Rat) => rat(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Rat, b: Rat) => rat(a.n * b.n, a.d * b.d);
export const neg = (a: Rat) => rat(-a.n, a.d);
export function div(a: Rat, b: Rat): Rat {
  if (b.n === 0) throw new Error("rat: divide by zero");
  return rat(a.n * b.d, a.d * b.n);
}

export const ratEq = (a: Rat, b: Rat) => a.n === b.n && a.d === b.d;
export const isZero = (a: Rat) => a.n === 0;
export const isInt = (a: Rat) => a.d === 1;
export const ratToNumber = (a: Rat) => a.n / a.d;
export const abs = (a: Rat) => rat(Math.abs(a.n), a.d);
export const isNeg = (a: Rat) => a.n < 0;

/** 부호를 뺀 크기의 LaTeX — 정수는 그대로, 분수는 \frac. */
export function absLatex(a: Rat): string {
  const n = Math.abs(a.n);
  return a.d === 1 ? String(n) : `\\frac{${n}}{${a.d}}`;
}

export function ratLatex(a: Rat): string {
  return (a.n < 0 ? "-" : "") + absLatex(a);
}

/** 말로 읽는 글(조사 고르기용) — 분수는 «b분의 a». */
export function absPlain(a: Rat): string {
  const n = Math.abs(a.n);
  return a.d === 1 ? String(n) : `${a.d}분의 ${n}`;
}
