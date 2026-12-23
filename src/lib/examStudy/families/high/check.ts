/**
 * 고등 원작의 검산 도구. 인쇄된 글만 읽는다.
 *
 * 저작 쪽 계산(`mp.ts`)을 가져오지 않는다. 수식은 `equivalence.ts`의 파서로 정확한 값이 되고,
 * 같은 답인지는 전개 · 약분 · 유리화 · 쓴 차례를 정리하여 판정한다.
 */
import {
  constant,
  key,
  parse,
  plus,
  times,
  type Sum,
} from "../reasoning/high/equivalence";
import { Q, q, solveLinear } from "../reasoning/high/exact";
import type { Checked, Fact } from "./spec";

export { parse as E, plus, times, q, Q, solveLinear, type Sum };
const zero = q(0);
export const n = (v: number, d = 1): Sum => constant(q(v, d));
export const minus = (a: Sum, b: Sum) => plus(a, b, -1);
export const scale = (a: Sum, k: number) => times(a, n(k));
export const total = (...list: Sum[]) => list.reduce((a, b) => plus(a, b));
export const product = (...list: Sum[]) => list.reduce((a, b) => times(a, b));
export const power = (a: Sum, k: number): Sum =>
  k === 0 ? n(1) : product(...Array.from({ length: k }, () => a));
export const same = (a: Sum, b: Sum) => key(a) === key(b);
export const isNil = (a: Sum) => !a.size;

/** 문자가 없는 유리수의 값 */
export function val(a: Sum): Q {
  if (!a.size) return zero;
  if (a.size > 1 || !a.has("1|")) throw Error("유리수가 아닙니다.");
  return a.get("1|")!;
}
export function int(a: Sum | string): number {
  const v = val(typeof a === "string" ? parse(a) : a);
  if (v.d !== BigInt(1)) throw Error("정수가 아닙니다.");
  return Number(v.n);
}
export const rat = (v: Q): Sum => constant(v);
/** 문자에 값이나 식을 대입한다. */
export function put(a: Sum, letter: string, value: Sum | number): Sum {
  const v = typeof value === "number" ? n(value) : value;
  let out: Sum = new Map();
  for (const [k, c] of a) {
    const [root, letters] = k.split("|");
    const rest = [...letters].filter((l) => l !== letter);
    const e = letters.length - rest.length;
    out = plus(
      out,
      times(new Map([[`${root}|${rest.join("")}`, c]]), power(v, e)),
    );
  }
  return out;
}
/** 한 문자의 e차항의 계수. 나머지 문자의 식이다. */
export function coef(a: Sum, letter: string, e: number): Sum {
  let out: Sum = new Map();
  for (const [k, c] of a) {
    const [root, letters] = k.split("|");
    const rest = [...letters].filter((l) => l !== letter);
    if (letters.length - rest.length === e)
      out = plus(out, new Map([[`${root}|${rest.join("")}`, c]]));
  }
  return out;
}
/** 주어진 단항식(예: `x^2y`)의 수 계수 */
export function coefOf(a: Sum, mono: string): Q {
  const k = [...parse(mono).keys()][0];
  return a.get(k) ?? zero;
}
export const degree = (a: Sum, letter = "x") =>
  Math.max(
    a.size ? 0 : -1,
    ...[...a.keys()].map((k) => k.split(letter).length - 1),
  );
export const x = parse("x");

/**
 * 나머지를 나눗셈 없이 정한다. 몫과 나머지의 계수를 미지수로 두고 재전개한 식의 계수를 견주는
 * 연립방정식을 푼다. 저작 쪽의 긴 나눗셈과 방법이 다르다.
 */
export function divide(a: Sum, b: Sum, letter = "x"): [Sum, Sum] {
  const [da, db] = [degree(a, letter), degree(b, letter)];
  if (db < 0) throw Error("0으로 나눌 수 없습니다.");
  const X = parse(letter);
  const nq = Math.max(0, da - db + 1);
  const basis = [
    ...Array.from({ length: nq }, (_, i) => times(power(X, i), b)),
    ...Array.from({ length: db }, (_, i) => power(X, i)),
  ];
  const rows = Array.from({ length: Math.max(da, db - 1) + 1 }, (_, e) => e);
  const solved = solveLinear(
    rows.map((e) => basis.map((s) => val(coef(s, letter, e)))),
    rows.map((e) => val(coef(a, letter, e))),
  );
  if (solved.kind !== "one") throw Error("나눗셈의 식이 하나가 아닙니다.");
  const build = (from: number, count: number) =>
    solved.values
      .slice(from, from + count)
      .reduce((s, c, i) => plus(s, times(rat(c), power(X, i))), n(0));
  return [build(0, nq), build(nq, db)];
}
/** 미지수에 대한 일차식들이 모두 0이 되는 값. 없음과 여럿을 구별한다. */
export function trySolve(
  equations: readonly Sum[],
  letters: readonly string[],
): Q[] | "none" | "many" {
  const blank = (s: Sum) => letters.reduce((v, l) => put(v, l, 0), s);
  for (const s of equations)
    for (const k of s.keys())
      if (k.split("|")[1].length > 1) throw Error("일차식이 아닙니다.");
  const r = solveLinear(
    equations.map((s) => letters.map((l) => val(coef(s, l, 1)))),
    equations.map((s) => val(blank(s)).neg()),
  );
  return r.kind === "one" ? r.values : r.kind;
}
export function solve(
  equations: readonly Sum[],
  letters: readonly string[],
): Q[] {
  const out = trySolve(equations, letters);
  if (typeof out === "string") throw Error("해가 하나로 정해지지 않습니다.");
  return out;
}
/** 문자 x의 항등식이 되도록 계수를 모두 뽑는다. */
export const identity = (a: Sum, letter = "x") =>
  Array.from({ length: degree(a, letter) + 1 }, (_, e) => coef(a, letter, e));
/** 여러 문자의 항등식이 되도록 모든 항의 계수를 뽑는다. */
export const cells = (a: Sum, letters: readonly string[]): Sum[] =>
  letters.reduce<Sum[]>((list, l) => list.flatMap((s) => identity(s, l)), [a]);
/** 하나뿐인 정수해 */
export const ints = (rows: readonly Sum[], letters: readonly string[]) =>
  solve(rows, letters).map((v) => int(rat(v)));
export const range = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
/** 문자에 정수를 대입한 정수값 */
export const at = (s: Sum, letter: string, v: number) => int(put(s, letter, v));
/** 양의 약수 */
export const divisors = (v: number) =>
  range(1, Math.abs(v)).filter((d) => v % d === 0);
/** 정수 계수인 한 문자의 식을 답의 글로 쓴다. */
export const show = (s: Sum, letter = "x") =>
  `$${
    identity(s, letter)
      .map((c, e) => `(${int(c)})${e ? `${letter}^${e}` : ""}`)
      .join("+") || "0"
  }$`;
/** 높은 차수부터의 계수로 만든 식 */
export const poly = (cs: readonly number[], letter = "x"): Sum =>
  cs.reduce(
    (s, c, i) => plus(s, scale(power(parse(letter), cs.length - 1 - i), c)),
    n(0),
  );
/** 인쇄된 일차식이 0이 되는 x의 정수값 */
export const root = (text: string) => ints([parse(text)], ["x"])[0];
/** 주어진 수들에서만 0이 되고 최고차항의 계수가 1인 식 */
export const zeros = (rs: readonly number[]) =>
  product(n(1), ...rs.map((r) => poly([1, -r])));
/** 세제곱하면 이 수가 되는 정수 */
export const cubeRoot = (v: number) =>
  only(range(-60, 60).filter((k) => k ** 3 === v));
/** 제곱하면 이 수가 되는 0 이상의 정수. 없으면 undefined */
export const squareRoot = (v: number) => {
  const r = v < 0 ? NaN : Math.round(Math.sqrt(v));
  return r * r === v ? r : undefined;
};
/** 서로 다른 소인수 */
export function primes(v: number): number[] {
  const out: number[] = [];
  let rest = Math.abs(v);
  for (let p = 2; p * p <= rest; p++)
    if (rest % p === 0) {
      out.push(p);
      while (rest % p === 0) rest /= p;
    }
  return rest > 1 ? [...out, rest] : out;
}
export const isPrime = (v: number) => v > 1 && primes(v)[0] === v;
/**
 * 최고차항의 계수가 1인 정수 계수의 사차식을 두 이차식의 곱으로 쓰는 모든 방법.
 * 상수항의 약수와 일차항의 계수를 모두 넣어 본다. 상수항이 0인 식은 다루지 않는다.
 */
export function quadPairs(f: Sum): [Sum, Sum][] {
  const [e, d, c, b, a] = [0, 1, 2, 3, 4].map((k) => int(coef(f, "x", k)));
  if (a !== 1 || e === 0 || degree(f) !== 4) throw Error("다루지 않는 사차식");
  const out: [Sum, Sum][] = [];
  for (const m of divisors(e).flatMap((v) => [v, -v]))
    for (const p of range(-60, 60)) {
      const [w, r] = [e / m, b - p];
      if (m > w || (m === w && p > r)) continue;
      if (m + w + p * r === c && p * w + r * m === d)
        out.push([poly([1, p, m]), poly([1, r, w])]);
    }
  return out;
}
export const only = <T>(list: readonly T[]): T => {
  if (list.length !== 1) throw Error(`하나가 아니라 ${list.length}개입니다.`);
  return list[0];
};
export const need = (ok: boolean, why = "조건에 맞지 않습니다.") => {
  if (!ok) throw Error(why);
};
/** 해설에 `이름=값`으로 쓰여 있어야 하는 중간값. 작은 수가 다른 자리의 같은 수와 우연히 맞는 것을 막는다. */
export const eq = (name: string, value: number | Sum | Q): Fact => ({
  name,
  value: value instanceof Q ? constant(value) : value,
});
export const res = (
  answer: Checked["answer"],
  ...facts: (Fact | readonly Fact[])[]
): Checked => ({
  answer,
  facts: facts.map((f) =>
    Array.isArray(f) ? (f as readonly Fact[]) : [f as Fact],
  ),
});

/* ── 같은 답인지 ─────────────────────────────────────────────────────────── */

const relation = /(\\(?:leq?|geq?|neq?)(?![a-zA-Z])|[=<>,])/;
function side(text: string): string {
  try {
    return `#${key(parse(text))}`;
  } catch {
    return text.replace(/\s/g, "");
  }
}
const spanKey = (math: string) =>
  math
    .split(relation)
    .map((s, i) => (i % 2 ? s.replace(/([lg])eq?$/, "$1e") : side(s)))
    .join("");
/** 쓴 차례를 정리한 글. 값의 목록은 `, `나 ` 또는 `으로 잇는다. */
export function answerKey(text: string): string {
  const spans: string[] = [];
  const outer = text.replace(/\$([^$]+)\$/g, (_, m: string) => {
    spans.push(spanKey(m));
    return `<${spans.length - 1}>`;
  });
  const or = outer.includes(" 또는 ");
  return (
    (or ? "또는:" : "") +
    outer
      .split(/ 또는 |, /)
      .map((s) =>
        s.trim().replace(/<(\d+)>/g, (_, i: string) => `<${spans[Number(i)]}>`),
      )
      .sort()
      .join(" ; ")
  );
}
/** 인쇄된 답이 검산으로 구한 값과 같은가 */
export function matches(printed: string, value: Checked["answer"]): boolean {
  if (typeof value === "string") return answerKey(printed) === answerKey(value);
  const m = /^\$([^$]+)\$(?:개|가지)?$/.exec(printed.trim());
  if (!m) return false;
  const last = m[1].split("=").at(-1)!;
  try {
    return (
      key(parse(last)) === key(typeof value === "number" ? n(value) : value)
    );
  } catch {
    return false;
  }
}
/** 해설의 글에서 등호나 부등호로 갈린 수식 조각 가운데 이 값과 같은 것 */
export function pieceOf(text: string, fact: Fact): string | undefined {
  const named =
    typeof fact === "object" && "name" in fact
      ? fact
      : { name: "", value: fact };
  const { value } = named;
  const wanted = key(typeof value === "number" ? n(value) : value);
  for (const [, math] of text.matchAll(/\$([^$\n]+)\$/g))
    for (const [i, piece] of math.split(relation).entries()) {
      if (i % 2 || !piece.trim()) continue;
      // 이름이 있는 값은 `이름=…=값`으로 쓴 곳에서만 찾는다.
      if (named.name) {
        const parts = math.split(relation).slice(0, i);
        const at = parts.map((s) => s.trim()).lastIndexOf(named.name);
        if (at < 0 || parts.some((s, j) => j > at && j % 2 === 1 && s !== "="))
          continue;
      }
      try {
        if (key(parse(piece)) === wanted) return piece;
      } catch {
        /* 수식이 아닌 표기는 건너뛴다. */
      }
    }
  return undefined;
}
