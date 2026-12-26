/**
 * HC20108 의 검산 쪽 도구(HC20106 `read.ts` 를 옮기고 거리를 더했다). 인쇄된 발문의 칸만 읽어 정확한 유리수(`Q`)와
 * 근호의 합(`Sum`)으로 다시 푼다 — 저작 쪽(`kit.ts`)의 계산을 가져오지 않는다. 직선은 `[a, b, c]`(ax+by+c=0)를 `Q` 로.
 */
import { E, Q, coefOf, need, put, q, rat, same, val, type Sum } from "../../check";

export type QLine = readonly [Q, Q, Q];
export type QPt = readonly [Q, Q];
const ZERO = q(0);
export const isZero = (v: Q) => v.eq(ZERO);

/** `x+2y-4` 꼴의 일차식을 읽는다. x, y 의 일차항과 상수항 밖의 항이 있으면 던진다. */
export function lineOf(text: string): QLine {
  const s = E(text);
  const a = coefOf(s, "x");
  const b = coefOf(s, "y");
  const c = val(put(put(s, "x", 0), "y", 0));
  const back = E(`(${frac(a)})x+(${frac(b)})y+(${frac(c)})`);
  need(same(s, back), "x, y 의 일차식이 아닙니다.");
  need(!(isZero(a) && isZero(b)), "직선이 아닙니다.");
  return [a, b, c];
}
/** k 가 든 `(k+1)x+(2k-1)y-3k` 꼴을 k 에 대해 정리한 두 일차식 [k 가 없는 쪽, k 의 계수 쪽] */
export function splitK(text: string, letter = "k"): [QLine, QLine] {
  const s = E(text);
  const free = put(s, letter, 0);
  const withOne = put(s, letter, 1);
  // s = free + letter·(withOne − free) 이어야 한다(k 에 대하여 일차).
  const part = E(`(${tex(withOne)})-(${tex(free)})`);
  const back = E(`(${tex(free)})+${letter}(${tex(part)})`);
  need(same(s, back), `${letter} 에 대하여 일차식이 아닙니다.`);
  const read = (x: Sum): QLine => [
    coefOf(x, "x"),
    coefOf(x, "y"),
    val(put(put(x, "x", 0), "y", 0)),
  ];
  return [read(free), read(part)];
}
/** 식 Sum 을 다시 읽을 수 있는 글로(검산 안에서만 쓴다) */
function tex(s: Sum): string {
  const parts: string[] = [];
  for (const [k, c] of s) {
    const [, letters] = k.split("|");
    parts.push(`(${frac(c)})${letters}`);
  }
  return parts.join("+") || "0";
}
const frac = (v: Q) => {
  if (v.d === BigInt(1)) return `${v.n}`;
  const neg = v.n < BigInt(0);
  return `${neg ? "-" : ""}\\dfrac{${neg ? -v.n : v.n}}{${v.d}}`;
};

export const qat = (l: QLine, p: QPt) => l[0].mul(p[0]).add(l[1].mul(p[1])).add(l[2]);
/** 두 직선의 교점(크라메르). 만나지 않으면 던진다. */
export function qmeet(l: QLine, m: QLine): QPt {
  const det = l[0].mul(m[1]).sub(m[0].mul(l[1]));
  need(!isZero(det), "두 직선이 만나지 않습니다.");
  return [
    l[1].mul(m[2]).sub(m[1].mul(l[2])).div(det),
    m[0].mul(l[2]).sub(l[0].mul(m[2])).div(det),
  ];
}
/** 두 점을 지나는 직선 */
export function qthrough(p: QPt, r: QPt): QLine {
  const [dx, dy] = [r[0].sub(p[0]), r[1].sub(p[1])];
  need(!(isZero(dx) && isZero(dy)), "두 점이 같습니다.");
  return [dy, dx.neg(), dx.mul(p[1]).sub(dy.mul(p[0]))];
}
export const qslope = (l: QLine) => {
  need(!isZero(l[1]), "기울기가 없습니다.");
  return l[0].neg().div(l[1]);
};
export const qyint = (l: QLine) => {
  need(!isZero(l[1]), "y절편이 없습니다.");
  return l[2].neg().div(l[1]);
};
export const qxint = (l: QLine) => {
  need(!isZero(l[0]), "x절편이 없습니다.");
  return l[2].neg().div(l[0]);
};
/** l + k·m */
export const qplus = (l: QLine, m: QLine, k: Q): QLine => [
  l[0].add(k.mul(m[0])),
  l[1].add(k.mul(m[1])),
  l[2].add(k.mul(m[2])),
];
/** 유리수의 지면 글(저작 쪽 `ft` 와 같은 꼴: 정수 · `\dfrac{a}{b}` · 앞에 −) */
export const qtex = (v: Q) => frac(v);
/** 점의 좌표 글 `(x, y)` */
export const qpt = (p: QPt) => `(${frac(p[0])}, ${frac(p[1])})`;
/** 직선의 일차식(해설에 `…=0` 으로 쓴 조각과 견준다) */
export const lineSum = (l: QLine) =>
  E(`(${frac(l[0])})x+(${frac(l[1])})y+(${frac(l[2])})`);
const B0 = BigInt(0);
const B1 = BigInt(1);
const bgcd = (a: bigint, b: bigint): bigint => {
  let [x, y] = [a < B0 ? -a : a, b < B0 ? -b : b];
  while (y !== B0) [x, y] = [y, x % y];
  return x;
};
/** 직선을 서로소인 정수 계수 · x 의 계수(없으면 y 의 계수) 양수로 맞춘 `ax+by+c=0` 의 글(괄호를 쓴다 — 견주기만 한다) */
export function qlineEq(l: QLine): string {
  const lcm = l.reduce((s, v) => (s * v.d) / bgcd(s, v.d), B1);
  let ints = l.map((v) => (v.n * lcm) / v.d);
  const g0 = ints.reduce((s, v) => bgcd(s, v), B0);
  const g = g0 === B0 ? B1 : g0;
  ints = ints.map((v) => v / g);
  const lead = ints[0] !== B0 ? ints[0] : ints[1];
  if (lead < B0) ints = ints.map((v) => -v);
  return `(${ints[0]})x+(${ints[1]})y+(${ints[2]})=0`;
}
/** `qlineEq` 의 좌변(해설의 `…=0` 조각과 견준다) */
export const qlineSum = (l: QLine) => E(qlineEq(l).slice(0, -2));
/** 칸의 수(정수 · 분수 · 음수) */
export const num = (text: string): Q => val(E(text));
export const R = (v: Q) => rat(v);
export { Q, q };

/** 답이 둘인 값의 글(검산 쪽) `$k=-3$ 또는 $k=7$` — 같은 값이면 하나 */
export const qor = (letter: string, values: readonly Q[]) =>
  [...new Map(values.map((v) => [frac(v), v])).values()]
    .map((v) => `$${letter}=${frac(v)}$`)
    .join(" 또는 ");
/** 칸의 거리 d 에 √S 를 곱한 유리수(d√S 가 유리수가 아니면 던진다) */
export const qtimesRoot = (d: string, S: bigint): Q => val(E(`(${d})\\sqrt{${S}}`));

/** 직선을 서로소인 정수 계수로(검산 안에서만 — `qlineEq` 와 같은 맞춤) */
export function qints(l: QLine): [bigint, bigint, bigint] {
  const lcm = l.reduce((s, v) => (s * v.d) / bgcd(s, v.d), B1);
  let ints = l.map((v) => (v.n * lcm) / v.d);
  const g0 = ints.reduce((s, v) => bgcd(s, v), B0);
  const g = g0 === B0 ? B1 : g0;
  ints = ints.map((v) => v / g);
  return [ints[0], ints[1], ints[2]];
}
/** |u| / √S 의 정확한 값(S 는 자연수) */
export const qover = (u: Q, S: bigint): Sum =>
  E(`\\dfrac{${frac(u.n < B0 ? u.neg() : u)}}{\\sqrt{${S}}}`);
/** 점과 직선 사이의 거리 — 정확한 값 */
export function qdist(l: QLine, p: QPt): Sum {
  const [a, b, c] = qints(l);
  const L: QLine = [q(Number(a)), q(Number(b)), q(Number(c))];
  return qover(qat(L, p), a * a + b * b);
}
/** 평행한 두 직선 사이의 거리(평행하지 않거나 겹치면 던진다) */
export function qgap(l: QLine, m: QLine): Sum {
  need(l[0].mul(m[1]).eq(l[1].mul(m[0])), "두 직선이 평행하지 않습니다.");
  // 둘째 직선을 정수 계수로 맞추고, 첫째 직선을 그 x, y 의 계수에 맞춘다.
  const [a, b, c] = qints(m);
  const r = isZero(l[0]) ? q(Number(b)).div(l[1]) : q(Number(a)).div(l[0]);
  const c1 = l[2].mul(r);
  const diff = c1.sub(q(Number(c)));
  need(!isZero(diff), "두 직선이 겹칩니다.");
  return qover(diff, a * a + b * b);
}
