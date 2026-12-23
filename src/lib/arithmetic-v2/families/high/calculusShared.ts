import type { ArithmeticV2Answer } from "../../types";
import {
  lowest,
  plus,
  poly,
  q,
  shown,
  times,
  wrap,
  type Q,
} from "./algebraShared";
import { polyText, rational, univariate } from "./core";
import { relationText } from "./solutions";

/** 다항식은 높은 차수부터의 계수 목록으로 다룬다. */
export type Coefficients = readonly number[];

export const at = (c: Coefficients, x: number) =>
  c.reduce((sum, a) => sum * x + a, 0);
export const expand = (...factors: readonly Coefficients[]): number[] =>
  factors.reduce<number[]>(
    (a, b) => {
      const out = Array<number>(a.length + b.length - 1).fill(0);
      a.forEach((x, i) => b.forEach((y, j) => (out[i + j] += x * y)));
      return out;
    },
    [1],
  );
export const combine = (
  a: Coefficients,
  b: Coefficients,
  k = 1,
  m = 1,
): number[] => {
  const n = Math.max(a.length, b.length);
  const pad = (c: Coefficients) => [
    ...Array<number>(n - c.length).fill(0),
    ...c,
  ];
  const [x, y] = [pad(a), pad(b)];
  return x.map((v, i) => k * v + m * y[i] || 0);
};
export const derive = (c: Coefficients): number[] =>
  c.length < 2
    ? [0]
    : c.slice(0, -1).map((a, i) => a * (c.length - 1 - i) || 0);
/** 상수항이 0 인 부정적분. */
export const antiderive = (c: Coefficients): Q[] => [
  ...c.map((a, i) => q(a, c.length - i)),
  q(0),
];
export const atQ = (c: readonly Q[], x: Q): Q =>
  c.reduce<Q>((sum, a) => plus(times(sum, x), a), q(0));
export const definite = (c: Coefficients, a: number, b: number): Q => {
  const F = antiderive(c);
  return plus(atQ(F, q(b)), times([-1, 1], atQ(F, q(a))));
};
export const count = (c: Coefficients) => c.filter((a) => a !== 0).length;
/** 앞의 0 을 뗀다. */
export const trim = (c: Coefficients): number[] => {
  const i = c.findIndex((a) => a !== 0);
  return i < 0 ? [0] : c.slice(i);
};
/** 항이 둘 이상이거나 음수로 시작하면 괄호를 두른다. */
export const wrapped = (c: Coefficients, t: boolean, name = "x") => {
  const body = poly(c, t, name);
  return count(c) > 1 || body.startsWith("-") ? `(${body})` : body;
};
/** 뒤에 잇는 식: 음수로 시작하면 뺄셈으로. */
export const power = (body: string, n: number, t: boolean) =>
  t ? `${body}^{${n}}` : `${body}^${n}`;
export const over = (top: string, bottom: string, t: boolean) =>
  t
    ? `\\frac{${top}}{${bottom}}`
    : `${/[ +/]/.test(top) ? `(${top})` : top}/${/^[\w²³]+$/.test(bottom) || /^\([^()]*\)$/.test(bottom) ? bottom : `(${bottom})`}`;

/** ∫ 몸 dx. 끝을 주면 정적분이다. 몸의 괄호는 부르는 쪽이 두른다. */
/** 적분 끝 · 극한 아래 · 지수 자리의 분수. 그대로 두면 분자가 절반 크기로 찍혀 π/2 와 π/3 을 못 가른다. */
export const legible = (s: number | string) =>
  String(s).replaceAll("\\frac", "\\tfrac");
export function integral(
  body: string,
  t: boolean,
  ends?: readonly [number | string, number | string],
  name = "x",
) {
  if (t)
    return `\\int${ends ? `_{${legible(ends[0])}}^{${legible(ends[1])}}` : ""}{${body}\\,d${name}}`;
  return `∫${ends ? `_(${ends[0]})^(${ends[1]})` : ""} ${body} d${name}`;
}
/** 적분 둘을 잇는다. 좁은 단에서는 부호 뒤에서 줄이 바뀐다. */
export const joined = (a: string, sign: number, b: string, t: boolean) =>
  t
    ? `{${a}} ${sign > 0 ? "+" : "-"} \\allowbreak {${b}}`
    : `${a} ${sign > 0 ? "+" : "-"} ${b}`;
export const limit = (to: string, body: string, t: boolean, name = "x") =>
  t
    ? `\\lim_{${name} \\to ${legible(to.replace("∞", "\\infty"))}}{${body}}`
    : `lim_(${name}→${to}) ${body}`;

/** 두 조각으로 정한 함수. 관계는 `relationText` 의 번호. */
export const piecewise = (
  pieces: readonly (readonly [string, number, number | string])[],
  t: boolean,
  name = "f(x)",
) =>
  t
    ? `${name}=\\begin{cases} ${pieces.map(([body, r, c]) => `${body} & (x ${r < 0 ? "\\ne" : r === 9 ? "=" : relationText(r, true)} ${c})`).join(" \\\\ ")} \\end{cases}`
    : `${name}={${pieces.map(([body, r, c]) => `${body} (x${r < 0 ? "≠" : r === 9 ? "=" : relationText(r)}${c})`).join(", ")}}`;

// ───────────────────────── 답 ─────────────────────────

/** 유리수 계수의 다항식을 적는 답. 정규형은 [꼬리표, 분자, 분모, …] — 꼬리표 1 은 뒤에 적분상수. */
const withConstant = (head: string) =>
  shown(
    "expression",
    ([c, ...v], t) => {
      const terms = v.flatMap((n, i) => (i % 2 ? [] : [rational(n, v[i + 1])]));
      const body = polyText(univariate(terms), t);
      return `${head}${c ? (body === "0" ? "C" : `${body} + C`) : body}`;
    },
    ([c, ...v]) =>
      (c === 0 || (c === 1 && v.at(-2) === 0)) &&
      v.length >= 2 &&
      v.length % 2 === 0 &&
      v.every((n, i) => i % 2 === 1 || lowest(n, v[i + 1])) &&
      (v.length === 2 || v[0] !== 0),
  );
const plain = withConstant("");
const named = withConstant("f(x)=");
const prime = withConstant("y'=");
const strip = (c: readonly Q[]): readonly Q[] => {
  const i = c.findIndex((a) => a[0] !== 0);
  return i < 0 ? [q(0)] : c.slice(i);
};
/** 부정적분 — 상수항은 C 로 적는다. */
export const primitiveAnswer = (c: readonly Q[]) =>
  plain.write(1, ...strip([...c.slice(0, -1), q(0)]).flat());
export const expressionAnswer = (c: readonly Q[]) =>
  plain.write(0, ...strip(c).flat());
export const functionAnswer = (c: readonly Q[]) =>
  named.write(0, ...strip(c).flat());
export const derivativeAnswer = (c: readonly Q[]) =>
  prime.write(0, ...strip(c).flat());
export const whole = (c: Coefficients): Q[] => c.map((a) => q(a));

export type Shown = { constant: boolean; c: number[] };
const readWith =
  (kind: ReturnType<typeof withConstant>) =>
  (answer: ArithmeticV2Answer): Shown | null => {
    const v = kind.read(answer);
    if (!v) return null;
    const [c, ...rest] = v;
    return {
      constant: c === 1,
      c: rest.flatMap((n, i) => (i % 2 ? [] : [n / rest[i + 1]])),
    };
  };
export const readExpression = readWith(plain);
export const readFunction = readWith(named);
export const readDerivative = readWith(prime);

// ───────────────────────── 검산 ─────────────────────────

/** 차수가 5 이하인 다항식에서 정확한 구적(불의 공식). 부정적분을 쓰지 않는다. */
export function area(
  f: (x: number) => number,
  a: number,
  b: number,
  cells = 1,
): number {
  const h = (b - a) / cells;
  let sum = 0;
  for (let i = 0; i < cells; i++) {
    const v = [7, 32, 12, 32, 7].reduce(
      (s, w, k) => s + w * f(a + h * (i + k / 4)),
      0,
    );
    sum += (h * v) / 90;
  }
  return sum;
}
/** 구간을 1/2 칸으로 잘라 더한다 — 부호가 바뀌는 곳은 모두 1/2 눈금 위에 있다. */
export const byHalves = (f: (x: number) => number, a: number, b: number) =>
  area(f, a, b, Math.round(Math.abs(b - a) * 2) || 1);
/** 다항식의 미분계수를 다섯 점의 차분으로 — 차수가 4 이하이면 정확하다. */
export const slope = (f: (x: number) => number, x: number) =>
  (f(x - 2) - 8 * f(x - 1) + 8 * f(x + 1) - f(x + 2)) / 12;
export const near = (a: number, b: number, e = 1e-7) =>
  Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));
export const samePlaces = (
  f: (x: number) => number,
  g: (x: number) => number,
  points: readonly number[] = [-3, -2, -1, 0, 1, 2, 3],
) => points.every((x) => near(f(x), g(x)));
export { wrap };

/**
 * n 개 가운데 하나만 남긴다. `oneIn` 은 n 이 짝수나 3 · 5 이면 값의 합이 같은 것만 남겨
 * 답의 홀짝이 한쪽으로 몰린다 — 여기서는 비트를 섞은 다음 나눈다.
 */
export const thin = (n: number, ...v: number[]) => {
  let h = 0x9e3779b9;
  for (const x of v) {
    h = Math.imul(h ^ (x + 1000), 0x85ebca6b);
    h ^= h >>> 13;
  }
  h = Math.imul(h ^ (h >>> 16), 0xc2b2ae35);
  return ((h ^ (h >>> 15)) >>> 0) % n === 0;
};
