/**
 * 삼차방정식과 사차방정식(HC10214, HC10215), 허근의 성질(HC10218)의 검산 도구. 인쇄된 글만 읽는다.
 *
 * 저작 쪽은 조립제법과 근의 공식으로 근을 적는다. 여기에서는 유리수인 근을 후보를 모두 대입하여 찾고,
 * 몫은 계수를 미지수로 둔 항등식(`divide`)으로, 남은 이차식은 일차항을 없앤 꼴로, 근이 없는 사차식은
 * 두 이차식의 곱으로 가른다. 세 근의 합과 곱을 계수에서 읽는 관계는 쓰지 않는다.
 */
import {
  E,
  coef,
  degree,
  divide,
  divisors,
  minus,
  n,
  need,
  plus,
  put,
  quadPairs,
  rat,
  same,
  times,
  val,
  type Q,
  type Sum,
} from "../../check";
import { q } from "../../check";
import {
  approx,
  conj,
  div,
  gap,
  isReal,
  mul,
  quadRoots,
  reduce,
  write,
} from "../equations/check";

export { approx, conj, div, isReal, mul, reduce, write, gap };
export const X = E("x");

const gcd = (a: bigint, b: bigint): bigint => (b ? gcd(b, a % b) : a);
/** 계수가 모두 유리수인 한 문자의 식을 정수 계수로 고친 계수(낮은 차수부터) */
function integral(f: Sum, letter: string): bigint[] {
  const d = degree(f, letter);
  const cs: Q[] = Array.from({ length: d + 1 }, (_, e) =>
    val(coef(f, letter, e)),
  );
  const lcm = cs.reduce((m, c) => (m * c.d) / gcd(m, c.d), BigInt(1));
  return cs.map((c) => (c.n * lcm) / c.d);
}
/** 유리수인 근의 후보: 상수항의 약수를 최고차항의 계수의 약수로 나눈 수와 0 */
function candidates(f: Sum, letter: string): Q[] {
  const cs = integral(f, letter);
  const low = cs.findIndex((c) => c !== BigInt(0));
  const top = Number(cs[cs.length - 1]);
  const bottom = Number(cs[low]);
  const out: Q[] = low > 0 ? [q(0)] : [];
  for (const p of divisors(bottom))
    for (const d of divisors(top)) out.push(q(p, d), q(-p, d));
  return out;
}
const isRoot = (f: Sum, v: Q, letter: string) => !put(f, letter, rat(v)).size;
/**
 * 방정식 f=0의 근을 중복도까지 모두 구한다. 유리수인 근을 하나씩 떼어 내고, 남은 식이 이차이면 그 두 근을,
 * 사차이면 두 이차식의 곱으로 갈라 각각의 두 근을 낸다. 그 밖의 식은 던진다.
 */
export function rootsOf(f: Sum, letter = "x"): Sum[] {
  const out: Sum[] = [];
  let rest = f;
  for (;;) {
    const d = degree(rest, letter);
    need(d >= 1, "방정식이 아닙니다.");
    if (d === 1) {
      const v = val(coef(rest, letter, 0))
        .div(val(coef(rest, letter, 1)))
        .neg();
      return [...out, rat(v)];
    }
    if (d === 2) return [...out, ...quadRoots(rest, letter)];
    const r = candidates(rest, letter).find((v) => isRoot(rest, v, letter));
    if (r) {
      out.push(rat(r));
      const [quotient, remainder] = divide(
        rest,
        minus(E(letter), rat(r)),
        letter,
      );
      need(!remainder.size, "나머지가 0이 아닙니다.");
      rest = quotient;
      continue;
    }
    need(d === 4, "유리수인 근이 없는 삼차식입니다.");
    const top = val(coef(rest, letter, 4));
    const monic = times(rest, rat(q(1).div(top)));
    const named = letter === "x" ? monic : put(monic, letter, X);
    const pairs = quadPairs(named);
    need(pairs.length > 0, "두 이차식의 곱으로 가를 수 없습니다.");
    const [g, h] = pairs[0];
    return [...out, ...quadRoots(g), ...quadRoots(h)];
  }
}
/** 같은 값을 한 번씩만 남긴다. */
export const distinct = (list: readonly Sum[]) =>
  list.filter((z, i) => list.findIndex((w) => same(w, z)) === i);
export const reals = (list: readonly Sum[]) => list.filter(isReal);
export const imags = (list: readonly Sum[]) => list.filter((z) => !isReal(z));
/** 실수인 근의 값 */
export const size = (z: Sum) => approx(z)[0];
/** 실수를 작은 것부터 */
export const ascending = (list: readonly Sum[]) =>
  [...list].sort((a, b) => size(a) - size(b));
export const sumOf = (list: readonly Sum[]) =>
  list.reduce((a, b) => plus(a, b), n(0));
export const prodOf = (list: readonly Sum[]) =>
  list.reduce((a, b) => mul(a, b), n(1));
/** 허수부분이 양수인 것을 앞에 둔다. 지면은 `p+qi`, `p-qi`의 차례로 쓴다. */
export const byImag = (list: readonly Sum[]) =>
  [...list].sort((a, b) => approx(b)[1] - approx(a)[1]);
/** 정수인 근을 1, -1, 2, -2, …의 차례로 대입할 때 만나는 차례 */
export const bySearch = (list: readonly number[]) =>
  [...list].sort(
    (a, b) => Math.abs(a) - Math.abs(b) || Number(a < 0) - Number(b < 0),
  );
/** 인쇄된 방정식의 좌변에서 우변을 뺀 식. 등호가 없으면 식 그대로이다. */
export const sideOf = (text: string): Sum =>
  text.includes("=") ? gap(text) : E(text);
/** 근의 목록을 답의 글로 쓴다. */
export const rootsText = (list: readonly Sum[], letter = "x") =>
  list.map((z) => `$${letter}=${write(z)}$`).join(" 또는 ");
/** 정수인 값 */
export function whole(z: Sum): number {
  const v = val(reduce(z));
  need(v.d === BigInt(1), "정수가 아닙니다.");
  return Number(v.n);
}

/* ── 허근 ω ─────────────────────────────────────────────────────────────── */

/** 인쇄된 방정식의 허근 둘 */
export function imaginaryRoots(text: string): [Sum, Sum] {
  const list = distinct(imags(rootsOf(sideOf(text))));
  need(list.length === 2, "허근이 둘이 아닙니다.");
  return [list[0], list[1]];
}
/** z의 k제곱. 지수의 나머지를 쓰지 않고 실제로 곱한다. */
export function powerOf(z: Sum, k: number): Sum {
  need(Number.isInteger(k) && k >= 0, "지수가 자연수가 아닙니다.");
  let out = n(1);
  for (let j = 0; j < k; j++) out = mul(out, z);
  return out;
}
/**
 * `\omega`와 `\overline{\omega}`가 든 식의 값. 거듭제곱은 실제로 곱한 값으로 바꾸어 넣고,
 * 나머지 글은 공용 파서로 읽는다.
 */
export function omegaValue(text: string, w: Sum, name = "\\omega"): Sum {
  const bar = conj(w);
  let body = text.replaceAll("\\left", "").replaceAll("\\right", "");
  // 분모에 허수가 있는 분수는 공용 파서가 읽지 못하므로 분자와 분모의 값을 따로 구해 나눈 값으로 바꾼다.
  for (let from = 0; ;) {
    const at = body.indexOf("\\dfrac{", from);
    if (at < 0) break;
    const [top, mid] = braced(body, at + 6);
    const [bottom, end] = braced(body, mid);
    const value = `(${write(div(omegaValue(top, w, name), omegaValue(bottom, w, name)))})`;
    body = body.slice(0, at) + value + body.slice(end);
    from = at + value.length;
  }
  body = body
    .replaceAll(`\\overline{${name}}`, "@V")
    .replaceAll(name, "@W")
    .replace(/@([VW])(?:\^(?:\{(\d+)\}|(\d)))?/g, (_, which, a, b) => {
      const base = which === "V" ? bar : w;
      const k = Number(a ?? b ?? 1);
      return `(${write(powerOf(base, k))})`;
    });
  return reduce(E(body));
}
/** text[open]의 `{`부터 짝이 맞는 `}`까지의 안쪽 글과 그 다음 자리 */
function braced(text: string, open: number): [string, number] {
  need(text[open] === "{", "중괄호가 아닙니다.");
  let depth = 0;
  for (let j = open; j < text.length; j++) {
    if (text[j] === "{") depth++;
    if (text[j] === "}" && --depth === 0)
      return [text.slice(open + 1, j), j + 1];
  }
  throw Error("중괄호의 짝이 맞지 않습니다.");
}
/**
 * 자연수 n이 든 식 f(n)에 n=k를 넣은 글. `\omega^{2n}`, `\omega^{n}`, `n\left(`처럼 n 앞의 계수만 쓴 꼴을 읽는다.
 */
export const atN = (text: string, k: number) =>
  text
    .replace(/\{(\d*)n\}/g, (_, c: string) => `{${(c ? Number(c) : 1) * k}}`)
    .replace(
      /(^|[^a-zA-Z\\])n(?![a-zA-Z])/g,
      (_, before: string) => `${before}${k}`,
    );
/** 두 허근 어느 것을 넣어도 값이 같아야 한다. */
export function bothOmega(equation: string, value: (w: Sum) => Sum): Sum {
  const [a, b] = imaginaryRoots(equation);
  const [u, v] = [reduce(value(a)), reduce(value(b))];
  need(same(u, v), "어느 허근을 넣느냐에 따라 값이 다릅니다.");
  return u;
}
/* ── 수치로 센 근 ───────────────────────────────────────────────────────── */

type C = [re: number, im: number];
/**
 * 실수 계수(높은 차수부터) 다항식의 근을 수치로 모두 구한다(Durand–Kerner). 문자를 넣은 식의 근을
 * 여러 값에 대해 셀 때 쓴다. 저작 쪽의 치환이나 판별식은 쓰지 않는다.
 */
export function numericRoots(cs: readonly number[]): C[] {
  const top = cs[0];
  need(top !== 0, "최고차항의 계수가 0입니다.");
  const a = cs.map((c) => c / top);
  const d = a.length - 1;
  let zs: C[] = Array.from({ length: d }, (_, k) => {
    const r = 1 + Math.max(...a.map(Math.abs));
    const t = (2 * Math.PI * k) / d + 0.4;
    return [r * Math.cos(t), r * Math.sin(t)];
  });
  for (let it = 0; it < 2000; it++) {
    let move = 0;
    // 근이 겹치면 끝까지 돈다. 수를 배열에 담지 않아야 빠르다.
    zs = zs.map(([x, y], i) => {
      let [p, q] = [0, 0];
      for (const c of a) [p, q] = [p * x - q * y + c, p * y + q * x];
      let [u, v] = [1, 0];
      for (let j = 0; j < d; j++) {
        if (j === i) continue;
        const [e, f] = [x - zs[j][0], y - zs[j][1]];
        [u, v] = [u * e - v * f, u * f + v * e];
      }
      const m = u * u + v * v;
      const [re, im] = [(p * u + q * v) / m, (q * u - p * v) / m];
      move = Math.max(move, Math.hypot(re, im));
      return [x - re, y - im];
    });
    if (move < 1e-14) break;
  }
  return zs;
}
const seenReals = new Map<string, readonly number[]>();
/** 서로 다른 실근의 값. 중근은 수치로 둘로 갈라져도 하나로 센다. 한 문항의 검산이 같은 식을 여러 번 물어 기억해 둔다. */
export function distinctReals(cs: readonly number[]): number[] {
  const key = cs.join();
  let out = seenReals.get(key);
  if (!out) {
    const found: number[] = [];
    for (const [re, im] of numericRoots(cs))
      if (Math.abs(im) < 1e-5 && !found.some((v) => Math.abs(v - re) < 1e-4))
        found.push(re);
    out = found.sort((u, v) => u - v);
    seenReals.set(key, out);
  }
  return [...out];
}
/** 인쇄된 식을 x의 다항식으로 읽은 계수(높은 차수부터). 문자는 수로 바꾸어 넣은 뒤에 부른다. */
export function coefsOf(f: Sum, letter = "x"): number[] {
  const d = degree(f, letter);
  return Array.from({ length: d + 1 }, (_, e) => {
    const v = val(coef(f, letter, d - e));
    return Number(v.n) / Number(v.d);
  });
}

export const real = (z: Sum) => {
  need(isReal(z), "실수가 아닙니다.");
  return z;
};
export { n, same };
