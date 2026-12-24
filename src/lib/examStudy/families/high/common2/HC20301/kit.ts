/**
 * HC20301 «함수»의 순수 함수 — 집합의 글, 절댓값이 든 식의 함숫값, 합의 글. 공용 틀을 부르지 않는다(`check`만).
 * 검산도 이 함수로 인쇄된 글을 다시 읽는다 — 저작 쪽의 조건값을 받지 않는다.
 */
import { E, coef, int, minus, put } from "../../check";
import { P } from "../../mp";

/** 원소를 작은 것부터 «-1, 0, 2»로. 발문은 `\{@\}`로 감싼다. */
export const listText = (xs: readonly number[]) =>
  [...xs].sort((a, b) => a - b).join(", ");
/** «-1, 0, 2» → [-1, 0, 2]. 정수가 아니면 던진다. */
export function readList(text: string): number[] {
  const xs = String(text)
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => {
      if (!/^-?\d+$/.test(t)) throw Error(`집합의 원소가 정수가 아니다: ${t}`);
      return Number(t);
    });
  if (new Set(xs).size !== xs.length) throw Error("같은 원소가 두 번 있다");
  return xs;
}

/**
 * x에 대한 식의 함숫값. 다항식과 `|…|`(안은 다항식, 겹치지 않음)만 읽는다. 절댓값은 안을 먼저 계산해 수로 바꾼 뒤
 * 남은 다항식에 x를 넣는다.
 */
const memo = new Map<string, number>();
export function valueAt(text: string, x: number): number {
  const key = `${text}@${x}`;
  const hit = memo.get(key);
  if (hit !== undefined) return hit;
  const v = evaluate(text, x);
  memo.set(key, v);
  return v;
}
function evaluate(text: string, x: number): number {
  const flat = String(text)
    .replace(/\\left\||\\right\|/g, "|")
    .replace(/\|([^|]+)\|/g, (_, inner: string) => {
      const v = int(put(E(inner), "x", x));
      return `(${Math.abs(v)})`;
    });
  if (flat.includes("|")) throw Error(`절댓값을 읽지 못했다: ${text}`);
  return int(put(E(flat), "x", x));
}

/** 높은 차수부터의 계수로 쓴 x의 다항식 */
export const polyText = (cs: readonly number[], letter = "x") =>
  P.coef(cs, letter).tex;
/** |x-p|+q 꼴(계수 k)의 글 */
export function absText(k: number, p: number, q: number) {
  const inner = p ? `x${p > 0 ? "-" : "+"}${Math.abs(p)}` : "x";
  const head = k === 1 ? "" : k === -1 ? "-" : `${k}`;
  return `${head}|${inner}|${q ? (q > 0 ? `+${q}` : `${q}`) : ""}`;
}

/**
 * 합의 글 «a+b+(−c)=s». 0은 더하지 않는다(바탕의 기계 검사가 «0을 더함»을 막는다 — 값을 나열하는 곳에는 0을 적는다).
 * 더할 것이 하나면 «s»만.
 */
export function sumText(vs: readonly number[]) {
  const s = vs.reduce((a, v) => a + v, 0);
  const shown = vs.filter((v) => v);
  if (shown.length <= 1) return `${s}`;
  return `${shown.map((v, i) => (i && v < 0 ? `(${v})` : `${v}`)).join("+")}=${s}`;
}
export const gcd = (a: number, b: number): number =>
  b ? gcd(b, a % b) : Math.abs(a);
/** 수의 줄을 평행이동 · 부호 · 배수로 맞춘 글: 최솟값을 빼고 차의 최대공약수로 나눈 줄과 위아래를 뒤집은 줄 가운데 작은 것 */
export function lineShape(
  vs: readonly number[],
  set: readonly number[] = [],
): string {
  const all = [...vs, ...set];
  const lo = Math.min(...all);
  const g = all.map((v) => v - lo).reduce(gcd, 0) || 1;
  const hi = Math.max(...all.map((v) => (v - lo) / g));
  const form = (f: (v: number) => number) =>
    `${vs.map(f)}${set.length ? `/${set.map(f).sort((p, q) => p - q)}` : ""}`;
  const a = form((v) => (v - lo) / g),
    b = form((v) => hi - (v - lo) / g);
  return a < b ? a : b;
}
/**
 * 유한 정의역의 함숫값 표의 열쇠. 정의역과 식을 함께 평행이동 · 좌우 뒤집기 · 배수, 함숫값을 평행이동 · 부호 · 배수로
 * 맞춘 뒤 견준다 — 같으면 같은 문항이다(«x²−1»과 «2x²»를 {0, 1}에서 묻는 것).
 */
export function tableKey(
  xs: readonly number[],
  ys: readonly number[],
  /** 함숫값과 함께 옮기는 수의 집합(공역 따위) */
  set: readonly number[] = [],
): string {
  const rows = xs
    .map((x, i) => [x, ys[i]] as const)
    .sort((p, q) => p[0] - q[0]);
  const X = rows.map((r) => r[0]);
  const Y = rows.map((r) => r[1]);
  const gaps = X.slice(1).map((x, i) => x - X[i]);
  const g = gaps.reduce(gcd, 0) || 1;
  const fwd = `${gaps.map((v) => v / g)}|${lineShape(Y, set)}`;
  const back = `${[...gaps].reverse().map((v) => v / g)}|${lineShape([...Y].reverse(), set)}`;
  return fwd < back ? fwd : back;
}
/** 서로 다른 값만, 작은 것부터 */
export const distinct = (vs: readonly number[]) =>
  [...new Set(vs)].sort((a, b) => a - b);
/**
 * 발문의 칸을 공용 변조 시험과 같이 바꾸어(수에 1을 더함 · 식 안의 부호를 바꿈) 답이 그대로인 변조가 있는가.
 * `solve`는 칸에서 답의 열쇠를 다시 구한다(못 구하면 던져도 된다 — 던지면 그 변조는 거절된 것으로 본다).
 */
export function steady(
  slots: readonly string[],
  solve: (s: string[]) => string,
): boolean {
  const base = solve([...slots]);
  return slots.some((slot, i) =>
    variants(slot).some((next) => {
      try {
        return solve(slots.map((v, j) => (i === j ? next : v))) === base;
      } catch {
        return false;
      }
    }),
  );
}
function variants(slot: string): string[] {
  const numbers = [...slot.matchAll(/(?<![\d.^])\d+/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      String(Number(m[0]) + 1) +
      slot.slice(m.index! + m[0].length),
  );
  const signs = [...slot.matchAll(/(?<=[\w)}])[+-]/g)].map(
    (m) =>
      slot.slice(0, m.index) +
      (m[0] === "+" ? "-" : "+") +
      slot.slice(m.index! + 1),
  );
  return [...numbers, ...signs];
}
/** 다항식 f−g 의 계수(x³ 부터 상수항까지). 차수가 셋을 넘으면 던진다. */
export function diffCoefs(f: string, g: string): number[] {
  const d = minus(E(f), E(g));
  const cs = [3, 2, 1, 0].map((e) => int(coef(d, "x", e)));
  for (const e of [4, 5, 6])
    if (int(coef(d, "x", e))) throw Error("차수가 높다");
  return cs;
}
/** a x³+b x²+c x+d=0 의 서로 다른 실근의 개수(a≠0 — 판별식) */
export function cubicRealCount([a, b, c, d]: readonly number[]): number {
  if (!a) throw Error("삼차식이 아니다");
  const D =
    18 * a * b * c * d -
    4 * b ** 3 * d +
    b * b * c * c -
    4 * a * c ** 3 -
    27 * a * a * d * d;
  if (D > 0) return 3;
  if (D < 0) return 1;
  return b * b === 3 * a * c ? 1 : 2;
}
/** 근으로 쓴 일차 인수의 곱: [−1, 2, 2] → «(x+1)(x-2)^2» */
export function factorText(rs: readonly number[]): string {
  const count = new Map<number, number>();
  for (const r of rs) count.set(r, (count.get(r) ?? 0) + 1);
  return [...count]
    .sort((p, q) => p[0] - q[0])
    .map(([r, k]) => {
      const base = r ? `(x${r > 0 ? "-" : "+"}${Math.abs(r)})` : "x";
      return k > 1 ? `${base}^${k}` : base;
    })
    .join("");
}
/** 정의역 곁의 수: 원소 바로 옆이면서 정의역에 없는 정수 */
export const edgeOf = (xs: readonly number[]) =>
  [...new Set(xs.flatMap((x) => [x - 1, x + 1]))].filter(
    (x) => !xs.includes(x),
  );
/** 이차식 x²+bx+c, 일차식 ax+b, |x−p|+q 의 글(겹치지 않게) */
export function exprPool(): string[] {
  const out = new Set<string>();
  for (const a of [1, -1, 2, -2])
    for (let b = -3; b <= 3; b++) out.add(polyText([a, b]));
  for (let b = -3; b <= 3; b++)
    for (let c = -3; c <= 3; c++) {
      out.add(polyText([1, b, c]));
      out.add(polyText([-1, b, c]));
    }
  for (let p = -2; p <= 2; p++)
    for (let q = -2; q <= 2; q++) out.add(absText(1, p, q));
  return [...out];
}
/**
 * f−g=(x−r₁)(x−r₂)(x−r₃) 꼴 문항이 함께 쓰는 열쇠: 근의 모음을 옮기고 뒤집어 맞춘다(sameElement · subsetCount).
 */
export function rootsKey(rs: readonly number[]) {
  const s = [...rs].sort((p, q) => p - q);
  const a = s.map((r) => r - s[0]).join(",");
  const b = [...s]
    .reverse()
    .map((r) => s[s.length - 1] - r)
    .join(",");
  return `h2f1:cubic:${a < b ? a : b}`;
}
/** 음수를 괄호로 싼 수(식 안에 넣을 때) */
export const wrap = (v: number) => (v < 0 ? `(${v})` : `${v}`);
/** √d 를 k√q 꼴로(d 가 제곱수면 정수) */
export function rootText(d: number) {
  let k = 1;
  let q = d;
  for (let p = 2; p * p <= q; p++)
    while (q % (p * p) === 0) {
      q /= p * p;
      k *= p;
    }
  return q === 1 ? `${k}` : `${k > 1 ? k : ""}\\sqrt{${q}}`;
}
/** 분수 n/m 의 글(기약분수, 정수면 정수) */
export function fracText(n: number, m: number) {
  const g = gcd(Math.abs(n), Math.abs(m)) || 1;
  const [a, b] = [(n / g) * Math.sign(m), Math.abs(m) / g];
  return b === 1 ? `${a}` : `${a < 0 ? "-" : ""}\\frac{${Math.abs(a)}}{${b}}`;
}
/**
 * 식의 x에 수를 넣은 글. 계수 뒤에는 곱셈 기호를 넣는다: «2x+4»에 −3 → «2\times (-3)+4», «-x»에 −1 → «-(-1)»
 * (HC20301 재검토 10 — «2(-3)»으로 쓰지 않는다).
 */
export const plug = (e: string, t: number) =>
  e.replace(/(\d?)x/g, (_, d: string) =>
    d ? `${d}\\times ${wrap(t)}` : wrap(t),
  );
