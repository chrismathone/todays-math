import type {
  ArithmeticGrade,
  ArithmeticStrand,
  ArithmeticV2Answer,
  ArithmeticV2Candidate,
  ArithmeticV2Definition,
  ArithmeticV2Prompt,
} from "../../types";
import {
  abs,
  fractionText,
  gcd,
  rational,
  readRational,
  type Domain,
  type Rational,
} from "../middle/exact";
import { arithmeticExampleIndex } from "../../exampleIndex";
import HIGH_DOMAINS from "./domains.json";

export {
  add,
  cartesian,
  divide,
  fractionText,
  gcd,
  math,
  multiply,
  negate,
  nonzero,
  numericAnswer,
  range,
  rational,
  readNumeric,
  type Domain,
  type Rational,
} from "../middle/exact";
export { filtered, tuples } from "../algebraComplete/shared";

const ZERO = BigInt(0);
const ONE = BigInt(1);

// ───────────────────────── 다항식 (x · y · z, 정수 · 유리수 계수) ─────────────────────────

/** 항 하나 = [x 차수, y 차수, z 차수, 계수]. 배열의 차례가 곧 지면에 쓰는 차례다. */
export type Term = readonly [number, number, number, Rational];
export type Poly = readonly Term[];

const LETTERS = ["x", "y", "z"] as const;
const key = (t: Term) => `${t[0]},${t[1]},${t[2]}`;

/** x 하나인 다항식 — 높은 차수의 계수부터 적는다. `univariate([1, -3, 2])` = x² − 3x + 2 */
export function univariate(coefficients: readonly (number | Rational)[]): Poly {
  const top = coefficients.length - 1;
  return clean(
    coefficients.map((c, i) => [
      top - i,
      0,
      0,
      typeof c === "number" ? rational(c) : c,
    ]),
  );
}
export const term = (x: number, y: number, z: number, c: number): Term => [
  x,
  y,
  z,
  rational(c),
];
export function clean(terms: readonly Term[]): Poly {
  return terms.filter((t) => t[3][0] !== ZERO);
}
/** 동류항을 모으고 x · y · z 의 사전식 내림차순으로 늘어놓는다. */
export function collect(terms: readonly Term[]): Poly {
  const sums = new Map<string, Term>();
  for (const t of terms) {
    const old = sums.get(key(t));
    const c = old
      ? rational(old[3][0] * t[3][1] + t[3][0] * old[3][1], old[3][1] * t[3][1])
      : t[3];
    sums.set(key(t), [t[0], t[1], t[2], c]);
  }
  return clean(
    [...sums.values()].sort(
      (a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2],
    ),
  );
}
export const scale = (p: Poly, k: number): Poly =>
  p.map(([x, y, z, c]) => [x, y, z, rational(c[0] * BigInt(k), c[1])]);
export function product(...factors: readonly Poly[]): Poly {
  return factors.reduce<Poly>(
    (a, b) =>
      collect(
        a.flatMap((s) =>
          b.map((t): Term => [
            s[0] + t[0],
            s[1] + t[1],
            s[2] + t[2],
            rational(s[3][0] * t[3][0], s[3][1] * t[3][1]),
          ]),
        ),
      ),
    [term(0, 0, 0, 1)],
  );
}
export function polyText(p: Poly, latex = false): string {
  let out = "";
  for (const [x, y, z, [n, d]] of p) {
    const powers = [x, y, z].map((e, i) =>
      e === 0
        ? ""
        : e === 1
          ? LETTERS[i]
          : latex
            ? `${LETTERS[i]}^{${e}}`
            : `${LETTERS[i]}^${e}`,
    );
    // 교과서의 차례 xy, yz, zx.
    const letters = x === 1 && y === 0 && z === 1 ? "zx" : powers.join("");
    const size = fractionText([abs(n), d], latex);
    const c =
      letters && abs(n) === d
        ? ""
        : letters && d !== ONE && !latex
          ? `(${size})`
          : size;
    out += `${out ? (n < ZERO ? " - " : " + ") : n < ZERO ? "-" : ""}${c}${letters}`;
  }
  return out || "0";
}
/** 정규형: 항마다 [x 차수, y 차수, z 차수, 분자, 분모]. 지면에 쓰는 차례 그대로. */
export function polyAnswer(p: Poly): ArithmeticV2Answer {
  return {
    kind: "polynomial",
    exact: polyExact(p),
    text: polyText(p),
    latex: polyText(p, true),
  };
}
export const polyExact = (p: Poly): string[] =>
  p.flatMap(([x, y, z, [n, d]]) => [
    String(x),
    String(y),
    String(z),
    String(n),
    String(d),
  ]);
export function readPoly(exact: readonly string[]): Poly | null {
  if (exact.length % 5) return null;
  const out: Term[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < exact.length; i += 5) {
    const degrees = exact.slice(i, i + 3).map((e) => readSmall(e, 0, 12));
    const c = readRational(exact[i + 3], exact[i + 4]);
    if (degrees.some((e) => e === null) || !c || c[0] === ZERO) return null;
    const t: Term = [degrees[0]!, degrees[1]!, degrees[2]!, c];
    if (seen.has(key(t))) return null;
    seen.add(key(t));
    out.push(t);
  }
  return out;
}
export function readPolyAnswer(answer: ArithmeticV2Answer): Poly | null {
  if (answer.kind !== "polynomial") return null;
  const p = readPoly(answer.exact);
  return p && answer.text === polyText(p) && answer.latex === polyText(p, true)
    ? p
    : null;
}
export function readSmall(
  value: string | undefined,
  low: number,
  high: number,
): number | null {
  if (value === undefined || !/^(0|-?[1-9]\d{0,8})$/.test(value)) return null;
  const n = Number(value);
  return n >= low && n <= high ? n : null;
}

// ───────────────────────── 검산 — 전개하지 않고 «값»으로 견준다 ─────────────────────────

export type Point = readonly [number, number, number];
/** 한 점에서의 값. 검산만 쓴다. */
export function valueAt(p: Poly, [x, y, z]: Point): Rational {
  let n = ZERO,
    d = ONE;
  for (const [a, b, c, [tn, td]] of p) {
    const v =
      tn *
      BigInt(x) ** BigInt(a) *
      BigInt(y) ** BigInt(b) *
      BigInt(z) ** BigInt(c);
    n = n * td + v * d;
    d *= td;
  }
  return rational(n, d);
}
export const sameValue = (a: Rational, b: Rational) =>
  a[0] * b[1] === b[0] * a[1];

/**
 * 문자마다 차수가 `degree` 이하인 두 다항식은 (degree + 1)칸 격자의 모든 점에서 같으면 같다.
 * 표본이 아니라 증명이다. `left` 는 발문의 식을 그대로 계산한 값이어야 한다.
 */
export function agreesEverywhere(
  left: (at: Point) => Rational,
  right: Poly,
  letters: 1 | 2 | 3,
  degree: number,
): boolean {
  if (right.some((t) => t[0] > degree || t[1] > degree || t[2] > degree))
    return false;
  if (letters < 3 && right.some((t) => t[2] > 0)) return false;
  if (letters < 2 && right.some((t) => t[1] > 0)) return false;
  const axis = Array.from({ length: degree + 1 }, (_, i) => i - (degree >> 1));
  for (const x of axis)
    for (const y of letters > 1 ? axis : [0])
      for (const z of letters > 2 ? axis : [0])
        if (!sameValue(left([x, y, z]), valueAt(right, [x, y, z])))
          return false;
  return true;
}

// ───────────────────────── 인수분해한 꼴 ─────────────────────────

/** 인수 하나와 거듭제곱. */
export type Factor = readonly [Poly, number];
/** 조판에서는 인수 하나를 묶음으로 두어, 좁은 칸에서 괄호 안이 아니라 인수 사이에서 줄이 바뀐다. */
export function factoredText(factors: readonly Factor[], latex = false) {
  return factors
    .map(([p, e]) => {
      const body = polyText(p, latex);
      const wrapped = p.length > 1 ? `(${body})` : body;
      if (!latex) return e === 1 ? wrapped : `${wrapped}^${e}`;
      return `{${wrapped}${e === 1 ? "" : `^{${e}}`}}`;
    })
    .join(latex ? "\\allowbreak " : "");
}
/** 정규형: 인수마다 [항의 수, 거듭제곱, ...항]. */
export function factoredAnswer(factors: readonly Factor[]): ArithmeticV2Answer {
  return {
    kind: "expression",
    exact: factors.flatMap(([p, e]) => [
      String(p.length),
      String(e),
      ...polyExact(p),
    ]),
    text: factoredText(factors),
    latex: factoredText(factors, true),
  };
}
export function readFactored(answer: ArithmeticV2Answer): Factor[] | null {
  if (answer.kind !== "expression") return null;
  const factors: Factor[] = [];
  let i = 0;
  while (i < answer.exact.length) {
    const count = readSmall(answer.exact[i], 1, 8);
    const power = readSmall(answer.exact[i + 1], 1, 6);
    if (count === null || power === null) return null;
    const p = readPoly(answer.exact.slice(i + 2, i + 2 + count * 5));
    if (!p || p.length !== count) return null;
    factors.push([p, power]);
    i += 2 + count * 5;
  }
  return factors.length &&
    answer.text === factoredText(factors) &&
    answer.latex === factoredText(factors, true)
    ? factors
    : null;
}
export function factoredValue(factors: readonly Factor[], at: Point): Rational {
  let n = ONE,
    d = ONE;
  for (const [p, e] of factors) {
    const v = valueAt(p, at);
    n *= v[0] ** BigInt(e);
    d *= v[1] ** BigInt(e);
  }
  return rational(n, d);
}
/**
 * 더 나눌 수 없는 인수인가 — 유리수 범위. 계수의 공약수도 남으면 안 된다.
 * 일차식은 늘 기약이고, 이차식(한 문자 또는 두 문자 동차)은 판별식이 제곱수가 아니어야 한다.
 */
export function irreducible(p: Poly): boolean {
  if (p.some((t) => t[3][1] !== ONE)) return false;
  const content = p.reduce((g, t) => gcd(g, t[3][0]), ZERO);
  if (content !== ONE || p[0][3][0] < ZERO) return false;
  // 모든 항에 든 문자가 있으면 그 문자로 더 묶인다.
  if ([0, 1, 2].some((i) => p.every((t) => (t[i] as number) > 0)))
    return p.length === 1 && p[0][0] + p[0][1] + p[0][2] === 1;
  const degree = Math.max(...p.map((t) => t[0] + t[1] + t[2]));
  if (degree === 1) return true;
  if (degree !== 2 || p.some((t) => t[2] > 0)) return false;
  const single = p.every((t) => t[1] === 0);
  if (!single && p.some((t) => t[0] + t[1] !== 2)) return false;
  const at = (x: number) => p.find((t) => t[0] === x)?.[3][0] ?? ZERO;
  const disc = at(1) * at(1) - BigInt(4) * at(2) * at(0);
  if (disc < ZERO) return true;
  let root = ZERO;
  while (root * root < disc) root += ONE;
  return root * root !== disc;
}

// ───────────────────────── 복소수 ─────────────────────────

export type Complex = readonly [Rational, Rational];
export const complex = (
  re: number | Rational,
  im: number | Rational,
): Complex => [
  typeof re === "number" ? rational(re) : re,
  typeof im === "number" ? rational(im) : im,
];
export function complexText([re, im]: Complex, latex = false): string {
  if (im[0] === ZERO) return fractionText(re, latex);
  const size: Rational = [abs(im[0]), im[1]];
  const body =
    size[0] === ONE && size[1] === ONE
      ? "i"
      : size[1] !== ONE && !latex
        ? `(${fractionText(size)})i`
        : `${fractionText(size, latex)}i`;
  if (re[0] === ZERO) return `${im[0] < ZERO ? "-" : ""}${body}`;
  return `${fractionText(re, latex)} ${im[0] < ZERO ? "-" : "+"} ${body}`;
}
export function complexAnswer(z: Complex): ArithmeticV2Answer {
  return {
    kind: "complex",
    exact: [...z[0], ...z[1]].map(String),
    text: complexText(z),
    latex: complexText(z, true),
  };
}
export function readComplex(answer: ArithmeticV2Answer): Complex | null {
  if (answer.kind !== "complex" || answer.exact.length !== 4) return null;
  const re = readRational(answer.exact[0], answer.exact[1]);
  const im = readRational(answer.exact[2], answer.exact[3]);
  if (!re || !im) return null;
  const z: Complex = [re, im];
  return answer.text === complexText(z) && answer.latex === complexText(z, true)
    ? z
    : null;
}
/**
 * 검산용 — 복소수의 등식을 i 대신 «p 로 나눈 나머지»에서 본다. p ≡ 1 (mod 4) 이면
 * r² ≡ −1 인 r 이 둘 있고, 두 r 에서 모두 같으면 실수부와 허수부가 p 로 나눈 나머지까지
 * 같다. 값의 크기가 p 의 절반보다 훨씬 작아 그것으로 등식이 정해진다. 실수부 · 허수부를
 * 나누어 곱하는 만드는 쪽의 식을 다시 쓰지 않는다.
 */
const P = BigInt("1000000009"); // 10⁹+9 는 소수이고 4 로 나눈 나머지가 1 이다.
const mod = (n: bigint) => ((n % P) + P) % P;
function powMod(base: bigint, exponent: bigint): bigint {
  let out = ONE;
  for (let b = mod(base), e = exponent; e > ZERO; e /= BigInt(2)) {
    if (e % BigInt(2) === ONE) out = mod(out * b);
    b = mod(b * b);
  }
  return out;
}
const inverse = (n: bigint) => powMod(n, P - BigInt(2));
/** g 가 제곱비잉여이면 g^((P−1)/4) 의 제곱이 −1 이다. 제곱해서 확인한 것만 쓴다. */
const I_ROOT = (() => {
  for (const base of [2, 3, 5, 7, 11, 13, 17, 19]) {
    const r = powMod(BigInt(base), (P - ONE) / BigInt(4));
    if (mod(r * r) === P - ONE) return r;
  }
  throw new Error("i 의 상을 찾지 못했습니다");
})();
export const residue = {
  number: (n: number): bigint => mod(BigInt(n)),
  complex: ([re, im]: Complex, i: bigint): bigint =>
    mod(re[0] * inverse(re[1]) + im[0] * inverse(im[1]) * i),
  sum: (...v: bigint[]): bigint => mod(v.reduce((a, b) => a + b, ZERO)),
  times: (...v: bigint[]): bigint => v.reduce((a, b) => mod(a * b), ONE),
  power: (v: bigint, n: number): bigint => powMod(v, BigInt(n)),
};
/** `left(i)` 는 발문의 식을 i 자리에 넣어 그대로 계산한 나머지. */
export function agreesWithI(
  left: (i: bigint) => bigint,
  right: (i: bigint) => bigint,
): boolean {
  return [I_ROOT, P - I_ROOT].every((i) => left(i) === right(i));
}

// ───────────────────────── 이름 붙은 값 여럿 (a=2, b=-3) ─────────────────────────

/** 정규형: 값마다 [분자, 분모], 발문이 물은 차례. */
export function namedAnswer(
  names: readonly string[],
  values: readonly Rational[],
): ArithmeticV2Answer {
  const show = (latex: boolean) =>
    names
      .map((name, i) => `${name}=${fractionText(values[i], latex)}`)
      .join(latex ? ",\\ " : ", ");
  return {
    kind: "expression",
    exact: values.flatMap((v) => v.map(String)),
    text: show(false),
    latex: show(true),
  };
}
export function readNamed(
  answer: ArithmeticV2Answer,
  names: readonly string[],
): Rational[] | null {
  if (answer.kind !== "expression" || answer.exact.length !== names.length * 2)
    return null;
  const values = names.map((_, i) =>
    readRational(answer.exact[2 * i], answer.exact[2 * i + 1]),
  );
  if (values.some((v) => !v)) return null;
  const again = namedAnswer(names, values as Rational[]);
  return again.text === answer.text && again.latex === answer.latex
    ? (values as Rational[])
    : null;
}

// ───────────────────────── 유형 하나 ─────────────────────────

type HighSpec = {
  id: string;
  grade: ArithmeticGrade;
  strand: ArithmeticStrand;
  unit: string;
  title: string;
  description: string;
  /** 조합을 거르는 도메인은 함수로 적는다 — 처음 그 유형을 낼 때 한 번만 센다. */
  domain: Domain | (() => Domain);
  prompt(parameters: number[]): ArithmeticV2Prompt;
  solve(parameters: number[]): ArithmeticV2Answer;
  /** `solve` 와 다른 길로 확인한다. `solve` 를 부르지 않는다. */
  check(parameters: number[], answer: ArithmeticV2Answer): boolean;
};
/** 여러 유형이 같이 쓰는 표. 처음 쓸 때 한 번만 만든다. */
export function once<T>(build: () => T): () => T {
  let made: { value: T } | undefined;
  return () => (made ??= { value: build() }).value;
}
/**
 * 유형마다 [문항의 수, 목록에 보일 예의 값]. 서버와 화면은 유형 전부의 «개수»와 «예»만 먼저 쓰므로,
 * 여기 적어 두고 조합은 세지 않는다. 고등 유형 전부를 켤 때마다 세면 8초 · 2.4GB 가 든다(2026-12-26).
 * 다시 적기: `npx tsx scripts/arithmetic/high-domains.ts --write`. 실제와 같은지는 시험이 지킨다.
 */
const KNOWN = HIGH_DOMAINS as unknown as Readonly<
  Record<string, readonly [number, readonly number[]] | undefined>
>;
/** 유형의 진짜 도메인. 표(`domains.json`)를 적는 도구와 그것을 지키는 시험만 쓴다. */
export const HIGH_DOMAIN_OF = new Map<string, () => Domain>();
const ANSWER_KEYS = ["kind", "exact", "text", "latex"];
const PROMPT_KEYS = ["layout", "text", "latex", "instruction"];

export function defineHigh(spec: HighSpec): ArithmeticV2Definition {
  const { id, grade, strand, unit, title, description } = spec;
  const build = spec.domain;
  const domain = typeof build === "function" ? once(build) : () => build;
  HIGH_DOMAIN_OF.set(id, domain);
  // 표에 아직 없는 새 유형은 그 자리에서 센다.
  const known = KNOWN[id];
  const size = known ? known[0] : domain().size;
  const example = arithmeticExampleIndex(id, size);
  const has = (parameters: number[]) =>
    known?.[1].join() === parameters.join() || domain().contains(parameters);
  return {
    id,
    grade,
    strand,
    title,
    description,
    labels: [unit, title],
    curriculum: { semester: null, unit },
    rankGroup: id,
    domainSize: size,
    problemAt(index): ArithmeticV2Candidate {
      if (!Number.isSafeInteger(index) || index < 0 || index >= size)
        throw new RangeError(`${id}: invalid index`);
      const parameters =
        known && index === example ? [...known[1]] : domain().at(index);
      return {
        parameters,
        prompt: spec.prompt(parameters),
        answer: spec.solve(parameters),
      };
    },
    verify(candidate): boolean {
      try {
        const { parameters, prompt, answer } = candidate;
        if (
          !Array.isArray(parameters) ||
          !Array.from(parameters).every(
            (p) => Number.isSafeInteger(p) && !Object.is(p, -0),
          ) ||
          !has(parameters) ||
          !Object.keys(answer).every((k) => ANSWER_KEYS.includes(k)) ||
          !Object.keys(prompt).every((k) => PROMPT_KEYS.includes(k))
        )
          return false;
        const expected = spec.prompt(parameters);
        return (
          prompt.layout === "math" &&
          expected.layout === "math" &&
          prompt.text === expected.text &&
          prompt.latex === expected.latex &&
          prompt.instruction === expected.instruction &&
          spec.check(parameters, answer)
        );
      } catch {
        return false;
      }
    },
  };
}
