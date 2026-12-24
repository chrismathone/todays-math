/**
 * 삼차방정식의 근과 계수의 관계(HC10217)의 검산 도구. 인쇄된 글만 읽는다.
 *
 * 저작 쪽은 전개와 계수 비교로 얻는 세 근의 합 · 두 근씩 곱한 것의 합 · 곱을 쓴다. 여기에서는 그 관계를 쓰지 않고
 * 인쇄된 방정식의 근을 수치로 모두 구한 뒤(Durand–Kerner) 물은 식에 근을 바로 넣고, 값을 분모가 작은 유리수로 맞춘다.
 * 문자가 든 방정식은 조건을 근의 대칭식인 «어긋남»으로 바꾸어 문자의 몇 값에서 재고, 그 값들로 다항식을 맞춘 뒤
 * 유리수인 근을 찾는다.
 */
import { need, q, rat, type Q, type Sum } from "../../check";
import { coefsOf, numericRoots, sideOf } from "../cubics/check";
import { Q as QQ } from "../../../advanced/remainingExact";

export type C = readonly [re: number, im: number];
export const cadd = (a: C, b: C): C => [a[0] + b[0], a[1] + b[1]];
export const csub = (a: C, b: C): C => [a[0] - b[0], a[1] - b[1]];
export const cmul = (a: C, b: C): C => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0],
];
export const cdiv = (a: C, b: C): C => {
  const m = b[0] * b[0] + b[1] * b[1];
  need(m > 1e-18, "0으로 나눕니다.");
  return [(a[0] * b[0] + a[1] * b[1]) / m, (a[1] * b[0] - a[0] * b[1]) / m];
};
export const cnum = (v: number): C => [v, 0];
export const csum = (list: readonly C[]) => list.reduce(cadd, cnum(0));
export const cprod = (list: readonly C[]) => list.reduce(cmul, cnum(1));

/** 인쇄된 방정식의 계수(높은 차수부터) */
export const coefsText = (text: string) => coefsOf(sideOf(text));
/** 인쇄된 방정식의 근(수치) */
export const rootsText = (text: string): C[] => numericRoots(coefsText(text));
export const rootsCs = (cs: readonly number[]): C[] => numericRoots(cs);

/** 분모가 작은 유리수로 맞춘다. 맞지 않으면 던진다. */
export function snapQ(v: number, maxD = 2520): Q {
  need(Number.isFinite(v), "값이 수가 아닙니다.");
  for (let d = 1; d <= maxD; d++) {
    const u = Math.round(v * d);
    if (Math.abs(u - v * d) < 1e-6 * Math.max(1, Math.abs(v)) * d)
      return q(u, d);
  }
  throw Error(`유리수로 맞지 않습니다. ${v}`);
}
/** 실수인 값을 유리수 식으로. 허수부분이 남으면 던진다. */
export function realQ(z: C, maxD = 2520): Sum {
  need(
    Math.abs(z[1]) < 1e-6 * Math.max(1, Math.abs(z[0])),
    `실수가 아닙니다. ${z[1]}`,
  );
  return rat(snapQ(z[0], maxD));
}
export const realN = (z: C): number => {
  const v = realQ(z);
  return Number(valQ(v));
};
function valQ(s: Sum): number {
  if (!s.size) return 0;
  const v = s.get("1|")!;
  return Number(v.n) / Number(v.d);
}
/** 근의 세 대칭식(수치): 합, 두 근씩 곱한 것의 합, 곱 */
export function sym3(z: readonly C[]): [C, C, C] {
  need(z.length === 3, "근이 셋이 아닙니다.");
  const [a, b, c] = z;
  return [csum(z), csum([cmul(a, b), cmul(b, c), cmul(c, a)]), cprod(z)];
}
/** 모든 근이 실수인가 */
export const allReal = (z: readonly C[]) =>
  z.every(([, im]) => Math.abs(im) < 1e-6);
/** 실수인 근을 작은 것부터(중근은 수치로 둘로 갈라져도 하나로) */
export function realRoots(z: readonly C[]): number[] {
  const out: number[] = [];
  for (const [re, im] of z)
    if (Math.abs(im) < 1e-6 && !out.some((v) => Math.abs(v - re) < 1e-5))
      out.push(re);
  return out.sort((u, v) => u - v);
}
/** 근이 서로 다른가 */
export function distinct(z: readonly C[]): boolean {
  for (let i = 0; i < z.length; i++)
    for (let j = i + 1; j < z.length; j++)
      if (Math.hypot(z[i][0] - z[j][0], z[i][1] - z[j][1]) < 1e-5) return false;
  return true;
}

const toQQ = (v: Q) => new QQ(v.n, v.d);
/**
 * 문자 k의 값마다 정해지는 수 defect(k)가 k의 다항식(차수 deg 이하)일 때, k = 0, 1, …, deg+2 의 값으로 그 다항식을 맞추고
 * 유리수인 근을 모두 낸다. 맞춘 다항식이 남는 두 점에서도 맞는지 본다.
 */
export function rationalZeros(
  defect: (k: number) => number,
  deg: number,
): number[] {
  const xs = Array.from({ length: deg + 3 }, (_, i) => i - 1);
  const ys = xs.map((x) => toQQ(snapQ(defect(x), 100000)));
  const fit = xs.slice(0, deg + 1);
  // 뉴턴 보간
  const table: QQ[] = ys.slice(0, deg + 1);
  const coefN: QQ[] = [table[0]];
  for (let j = 1; j <= deg; j++) {
    for (let i = deg; i >= j; i--)
      table[i] = table[i].sub(table[i - 1]).div(new QQ(fit[i] - fit[i - j]));
    coefN.push(table[j]);
  }
  // 거듭제곱 꼴로(낮은 차수부터)
  let poly: QQ[] = [new QQ(0)];
  for (let j = deg; j >= 0; j--) {
    // poly = poly * (x - fit[j]) + coefN[j]
    const next: QQ[] = Array.from({ length: poly.length + 1 }, () => new QQ(0));
    poly.forEach((c, i) => {
      next[i + 1] = next[i + 1].add(c);
      next[i] = next[i].sub(c.mul(new QQ(fit[j])));
    });
    next[0] = next[0].add(coefN[j]);
    poly = next;
  }
  const at = (x: QQ) => poly.reduceRight((s, c) => s.mul(x).add(c), new QQ(0));
  for (let i = deg + 1; i < xs.length; i++)
    need(at(new QQ(xs[i])).eq(ys[i]), "어긋남이 그 차수의 다항식이 아닙니다.");
  while (poly.length > 1 && poly[poly.length - 1].eq(new QQ(0))) poly.pop();
  need(poly.length > 1, "어긋남이 k에 관계없이 0입니다.");
  // 정수 계수로
  const lcm = poly.reduce((m, c) => {
    const g = (a: bigint, b: bigint): bigint => (b ? g(b, a % b) : a);
    return (m * c.d) / g(m, c.d);
  }, BigInt(1));
  const ints = poly.map((c) => (c.n * lcm) / c.d);
  const out: number[] = [];
  let low = 0;
  while (ints[low] === BigInt(0)) low++;
  if (low > 0) out.push(0);
  const top = ints[ints.length - 1];
  const bottom = ints[low];
  const divs = (v: bigint) => {
    const a = v < 0 ? -v : v;
    const list: bigint[] = [];
    for (let d = BigInt(1); d * d <= a; d++)
      if (a % d === BigInt(0)) list.push(d, a / d);
    return list;
  };
  for (const p of divs(bottom))
    for (const d of divs(top))
      for (const sgn of [1, -1]) {
        const x = new QQ(BigInt(sgn) * p, d);
        if (at(x).eq(new QQ(0))) {
          const v = Number(x.n) / Number(x.d);
          if (!out.some((w) => Math.abs(w - v) < 1e-12)) out.push(v);
        }
      }
  return out.sort((u, v) => u - v);
}
