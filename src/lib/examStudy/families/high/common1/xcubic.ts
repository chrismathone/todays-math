/**
 * HC10215 · HC10218 확장 판이 함께 쓰는 «같은 수» 열쇠와 도구.
 *
 * 방정식 하나를 다루는 문항은 그 방정식이 «같은 수»이다. 한 유형 안에서는 x를 ax+b(a≠0인 유리수)로 바꾸는 것(배수 ·
 * 부호 · 평행이동 · x→c-x), 식 전체에 상수를 곱하는 것을 지운 열쇠(`eqTwin`), 차시 전체에서는 같은 방정식(상수배 ·
 * x→-x)의 열쇠(`eqKey`)를 쓴다. 상수 k만 더해 바뀌는 방정식의 묶음(«=k» 꼴, 상수항만 다른 꼴)은 도함수로
 * 견준다(`levelTwin` · `levelKey`) — 상수항만 다른 두 문항은 같은 문항이다(총괄 기준).
 */

/* 유리수 [분자, 분모](분모는 양수, 약분) */
type F = readonly [number, number];
const g2 = (a: number, b: number): number => (b ? g2(b, a % b) : Math.abs(a));
const fr = (n: number, d = 1): F => {
  if (!Number.isInteger(n) || !Number.isInteger(d) || d === 0) throw Error(`유리수가 아닙니다: ${n}/${d}`);
  const g = g2(n, d) || 1;
  return d < 0 ? [-n / g, -d / g] : [n / g, d / g];
};
const add = (a: F, b: F) => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const mul = (a: F, b: F) => fr(a[0] * b[0], a[1] * b[1]);
const pow = (a: F, k: number) => Array.from({ length: k }).reduce<F>((s) => mul(s, a), [1, 1]);
/** 소인수의 지수 */
function factors(v: number): Map<number, number> {
  const out = new Map<number, number>();
  let n = Math.abs(v);
  for (let p = 2; p * p <= n; p++) while (n % p === 0) (out.set(p, (out.get(p) ?? 0) + 1), (n /= p));
  if (n > 1) out.set(n, (out.get(n) ?? 0) + 1);
  return out;
}
/** f(x+h)의 계수(높은 차수부터) */
function shift(cs: readonly F[], h: F): F[] {
  const c = [...cs];
  const n = c.length - 1;
  for (let i = 0; i < n; i++) for (let j = 1; j <= n - i; j++) c[j] = add(c[j], mul(h, c[j - 1]));
  return c;
}
/**
 * 정수 계수(높은 차수부터)로 적은 다항식의 꼴의 열쇠. x→ax+b(a≠0은 유리수, b는 유리수), 식 전체의 상수배로 같아지는
 * 두 식은 같은 열쇠이다 — 발문의 수를 배수로 바꾸거나 부호를 바꾸거나 평행이동(x→c-x 포함)한 것을 지운다.
 * 최고차항으로 나누고 x^{n-1}의 항을 없애도록 평행이동한 뒤, 남은 계수 d_k(가중치 k)를 x→μx(유리수 μ)로
 * d_k μ^k가 모두 정수이면서 가장 작아지게 맞춘다: 소수 ℓ마다 μ의 지수를 max_k ⌈-v_ℓ(d_k)/k⌉로 정한다. 부호는
 * 처음 0이 아닌 홀수 가중치의 계수가 양수가 되게 정한다.
 */
export function affineKey(cs: readonly number[]): string {
  let list = [...cs];
  while (list.length && list[0] === 0) list = list.slice(1);
  const n = list.length - 1;
  if (n < 1) return `c:${n}`;
  const a = list.map((c) => fr(c, list[0]));
  const d = shift(a, fr(-a[1][0], a[1][1] * n));
  const live = d.map((c, k) => [c, k] as const).filter(([c, k]) => k >= 2 && c[0] !== 0);
  if (!live.length) return `a${n}:0`;
  const primes = new Set<number>();
  for (const [c] of live) for (const v of c) for (const p of factors(v).keys()) primes.add(p);
  let mu: F = [1, 1];
  for (const p of primes) {
    let e = -Infinity;
    for (const [c, k] of live) {
      const v = (factors(c[0]).get(p) ?? 0) - (factors(c[1]).get(p) ?? 0);
      e = Math.max(e, Math.ceil(-v / k));
    }
    mu = mul(mu, e >= 0 ? [p ** e, 1] : [1, p ** -e]);
  }
  let e = d.map((c, k) => mul(c, pow(mu, k)));
  const odd = e.findIndex((c, k) => k >= 2 && k % 2 === 1 && c[0] !== 0);
  if (odd >= 0 && e[odd][0] < 0) e = e.map((c, k) => (k % 2 ? fr(-c[0], c[1]) : c));
  return `a${n}:${e
    .slice(2)
    .map(([u, v]) => (v === 1 ? `${u}` : `${u}/${v}`))
    .join(",")}`;
}
/** 도함수의 계수(높은 차수부터) */
export const derivative = (cs: readonly number[]) =>
  cs.slice(0, -1).map((c, i) => c * (cs.length - 1 - i));
/**
 * 같은 방정식의 열쇠: 식 전체의 상수배와 x→-x만 지운다. 차시 전체(다른 유형끼리)의 «같은 수»에 쓴다 — 같은 식에
 * 다른 것을 묻는 문항을 막는다. 평행이동 · 배율까지 지우는 `affineKey`는 한 유형 안의 쌍둥이에 쓴다.
 */
export function exactKey(cs: readonly number[]): string {
  let list = [...cs];
  while (list.length && list[0] === 0) list = list.slice(1);
  if (!list.every(Number.isInteger)) return `x:${list.join(",")}`;
  const n = list.length - 1;
  const norm = (c: readonly number[]) => {
    const g = c.reduce((s, v) => g2(s, v), 0) || 1;
    const s = c[0] < 0 ? -1 : 1;
    return c.map((v) => (v * s) / g + 0).join(",");
  };
  const minus = list.map((c, i) => ((n - i) % 2 ? -c : c));
  return [norm(list), norm(minus)].sort()[0];
}
/** 상수항만 다른 방정식의 묶음 — 차시 전체 열쇠(«=k» 꼴) */
export const levelKey = (cs: readonly number[]) => `k${exactKey(derivative(cs))}`;
/** 상수항만 다른 방정식의 묶음 — 유형 안 쌍둥이 열쇠 */
export const levelTwin = (cs: readonly number[]) => `k${affineKey(derivative(cs))}`;
/** 방정식 하나 — 차시 전체 열쇠 */
export const eqKey = (cs: readonly number[]) => `e${exactKey(cs)}`;
/** 방정식 하나 — 유형 안 쌍둥이 열쇠 */
export const eqTwin = (cs: readonly number[]) => {
  try {
    return `e${affineKey(cs)}`;
  } catch {
    return `e${exactKey(cs)}`;
  }
};

/** 계수(높은 차수부터)의 곱 */
export function mulc(a: readonly number[], b: readonly number[]): number[] {
  const out = Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((u, i) => b.forEach((v, j) => (out[i + j] += u * v)));
  return out;
}
/** 공통부분 x²+px로 쓴 사차식 (x²+px)²+A(x²+px)+B의 계수 */
export const nested = (p: number, A: number, B: number) => [1, 2 * p, p * p + A, A * p, B];
/** 네 일차식 (x+u)의 곱의 계수 */
export const fourFactors = (u: readonly number[]) =>
  u.reduce<number[]>((f, v) => mulc(f, [1, v]), [1]);
/** 허근 m±ni와 실근 r를 가지는 삼차식의 계수 */
export const conjCubic = (m: number, n: number, r: number) =>
  mulc([1, -2 * m, m * m + n * n], [1, -r]);
/** 계수가 대칭인 사차식 x⁴+ax³+bx²+ax+1(치환 t의 두 값 t1, t2) */
export const symmetric = (t1: number, t2: number) => {
  const a = -(t1 + t2);
  const b = t1 * t2 + 2;
  return [1, a, b, a, 1];
};
/** a 이상 b 이하의 정수 */
export const span = (a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i);
/**
 * 조건마다 정답 자리 0~4를 붙인다. 고르는 단계(`pickMore`)는 앞에서부터 쓸 수 있는 후보 여섯을 모아 그 유형에서 덜
 * 쓰인 정답 번호를 고른다. 조건의 오답이 정답 한쪽에 몰리면 놓을 수 있는 자리가 한두 곳뿐이라, 조건마다 다섯 자리를
 * 한데 두면 여섯 후보가 같은 자리에 몰린다. 그래서 i번째 조건에는 자리 i, i+1, …(5로 나눈 나머지)을 차례로 두고,
 * 앞쪽 조건의 자리를 엇갈려 놓는다(조건 다섯을 묶어 그 안에서 자리를 돌린다).
 */
export const seated = <A extends unknown[] = unknown[]>(list: readonly (readonly unknown[])[]): A[] => {
  const out: A[] = [];
  for (let g = 0; g < list.length; g += 5) {
    const group = list.slice(g, g + 5);
    for (let r = 0; r < 5; r++)
      group.forEach((a, i) => out.push([...a, (i + r) % 5] as unknown as A));
  }
  return out;
};
/** 절댓값이 1 이상 k 이하인 정수 */
export const nonzero = (k: number) => span(-k, k).filter((v) => v !== 0);
/** 제곱수인가 */
export const isSquare = (v: number) => v >= 0 && Number.isInteger(Math.sqrt(v));
/** 제곱 인수가 없는 수인가 */
export const squareFree = (v: number) => {
  for (let q = 2; q * q <= v; q++) if (v % (q * q) === 0) return false;
  return v > 1;
};
/** 분수의 약분한 글(열쇠용) */
export const ratioKey = (a: number, b: number) => {
  const g = (x: number, y: number): number => (y ? g(y, x % y) : Math.abs(x));
  const k = g(a, b) || 1;
  const [n, d] = b < 0 ? [-a / k, -b / k] : [a / k, b / k];
  return `${n}/${d}`;
};
