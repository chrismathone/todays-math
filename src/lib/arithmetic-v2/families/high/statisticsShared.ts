import type { ArithmeticV2Answer } from "../../types";
import { frac, numberValue, q, shown, type Q } from "./algebraShared";
import { near, power } from "./calculusShared";
import { range, once } from "./core";
import { typesOf } from "./expression";

/** 확률과 통계의 유형. 단원 이름만 다르다. */
export const unitOf = (unit: string) =>
  typesOf("확률과 통계", "자료·확률", unit);

/** 대문자 하나만 있는 $A$ 는 지면이 점의 이름으로 보고 바로 세운다. 사건 · 확률변수는 묶어 적는다. */
export const ital = (name: string, t: boolean) => (t ? `{${name}}` : name);
/** 지시문에 넣는 기운 대문자. */
export const it = (name: string) => `$${ital(name, true)}$`;
export const is = (answer: ArithmeticV2Answer, x: number) =>
  near(numberValue(answer), x, 1e-9);

// ───────────────────────── 경우의 수 ─────────────────────────

type Index = number | string;
const pick =
  (letter: string, latex: string) => (n: Index, r: Index, t: boolean) =>
    t
      ? `{}_{${n}}${latex}_{${r}}`
      : `${n}${letter}${String(r).length > 1 && typeof r === "string" ? `(${r})` : r}`;
export const P = pick("P", "\\mathrm{P}");
export const C = pick("C", "\\mathrm{C}");
export const H = pick("H", "\\mathrm{H}");
export const PI = pick("Π", "\\Pi");

export const factorial = (n: number): number =>
  range(1, n).reduce((v, k) => v * k, 1);
export const permutations = (n: number, r: number) =>
  range(n - r + 1, n).reduce((v, k) => v * k, 1);
export const choose = (n: number, r: number) =>
  permutations(n, r) / factorial(r);
/** 검산하는 쪽 — 덧셈으로만 쌓은 파스칼의 삼각형. */
export const PASCAL: number[][] = [[1]];
for (const n of range(1, 30))
  PASCAL.push(
    range(0, n).map(
      (r) => (PASCAL[n - 1][r - 1] ?? 0) + (PASCAL[n - 1][r] ?? 0),
    ),
  );
/** 0 ~ base−1 을 r 번 늘어놓는 모든 경우. */
export function* words(base: number, r: number): Generator<number[]> {
  const v = Array<number>(r).fill(0);
  for (;;) {
    yield v;
    let i = r - 1;
    while (i >= 0 && v[i] === base - 1) v[i--] = 0;
    if (i < 0) return;
    v[i]++;
  }
}
export const countWords = (
  base: number,
  r: number,
  test: (v: number[]) => boolean,
) => {
  let n = 0;
  for (const v of words(base, r)) if (test(v)) n++;
  return n;
};
/** 우리말 수: «세 자리», «네 번». */
export const NUM = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟"];

// ───────────────────────── 확률 ─────────────────────────

const call = (name: string) => (body: string, t: boolean) =>
  t ? `\\mathrm{${name}}(${body})` : `${name}(${body})`;
export const Pr = call("P");
export const E = call("E");
export const V = call("V");
export const SD = (body: string, t: boolean) =>
  t ? `\\sigma(${body})` : `σ(${body})`;
export const SQ = (v: number | string, t: boolean) => power(String(v), 2, t);
export const LE = (t: boolean) => (t ? " \\le " : "≤");
export const GE = (t: boolean) => (t ? " \\ge " : "≥");
export const fr = (v: Q, t: boolean) => frac(v[0], v[1], t);
/** 글로 적은 조건 여럿: «흰 공: 3개, 검은 공: 2개». */
export const items = (
  list: readonly (readonly [string, number, string])[],
  t: boolean,
) =>
  list
    .map(([label, n, unit]) =>
      t ? `{\\text{${label}: }{${n}}\\text{${unit}}}` : `${label}: ${n}${unit}`,
    )
    .join(t ? ",\\quad\\allowbreak " : ", ");
/** 사건을 말로: «A: 소수, B: 3의 배수». */
export const eventLines = (
  list: readonly (readonly [string, string])[],
  t: boolean,
) =>
  list
    .map(([name, words]) =>
      t ? `{{${name}}:\\ \\text{${words}}}` : `${name}: ${words}`,
    )
    .join(t ? ",\\quad\\allowbreak " : ", ");
/** \text 하나로만 된 식은 지면이 글 문항으로 보고 지시문보다 앞에 찍는다. 묶어서 식으로 둔다. */
export const sentence = (words: string, t: boolean) =>
  t ? `{\\text{${words}}}` : words;

/** 정규형 [0 | 1] 을 말로 적는 답. */
export const wordAnswer = (...list: readonly string[]) =>
  shown(
    "expression",
    ([i], t) => (t ? `\\text{${list[i]}}` : list[i]),
    (v) => v.length === 1 && v[0] >= 0 && v[0] < list.length,
  );

// ───────────────────────── 확률분포표 ─────────────────────────

/** 확률분포표. 칸에는 수나 글자를 넣는다. 받침(\mathstrut)은 분수가 가로줄에 닿지 않게 한다. */
export const distribution = (
  xs: readonly (number | string)[],
  ps: readonly string[],
  t: boolean,
) =>
  t
    ? `\\begin{array}{c|${"c".repeat(xs.length)}|c}{X}&${xs.join("&")}&\\text{합계}\\\\\\hline{\\huge\\mathstrut}\\mathrm{P}({X}=x)&${ps.join("&")}&1\\end{array}`
    : xs.map((x, i) => `P(X=${x})=${ps[i]}`).join(", ");
/** 확률분포 [값, 무게] 의 평균 · 분산 (무게의 합 D). */
export const meanOf = (xs: readonly number[], w: readonly number[]): Q =>
  q(
    xs.reduce((s, x, i) => s + x * w[i], 0),
    w.reduce((s, k) => s + k, 0),
  );
export const varianceOf = (xs: readonly number[], w: readonly number[]): Q => {
  const D = w.reduce((s, k) => s + k, 0);
  const one = xs.reduce((s, x, i) => s + x * w[i], 0);
  const two = xs.reduce((s, x, i) => s + x * x * w[i], 0);
  return q(D * two - one * one, D * D);
};
/** 검산하는 쪽 — 편차의 제곱의 평균. */
export const spread = (xs: readonly number[], ps: readonly number[]) => {
  const m = xs.reduce((s, x, i) => s + x * ps[i], 0);
  return [m, xs.reduce((s, x, i) => s + (x - m) ** 2 * ps[i], 0)] as const;
};
/** 이항분포의 확률을 한 번씩 던져 가며 쌓는다. */
export const tosses = (n: number, p: number) => {
  let row = [1];
  for (let i = 0; i < n; i++)
    row = [...row, 0].map((v, k) => v * (1 - p) + (k ? row[k - 1] : 0) * p);
  return row;
};

// ───────────────────────── 소수 ─────────────────────────

/** v / 10^s 를 소수로. 끝의 0 은 적지 않는다. */
export const decimal = (v: number, s: number) => {
  const size = String(Math.abs(v)).padStart(s + 1, "0");
  const body =
    s > 0
      ? `${size.slice(0, -s)}.${size.slice(-s)}`.replace(/\.?0+$/, "")
      : size;
  return `${v < 0 ? "-" : ""}${body}`;
};
/** 정규형 [수, 소수 자릿수]. */
const decimals = shown(
  "decimal",
  ([v, s]) => decimal(v, s),
  (v) => v.length === 2 && v[1] >= 0 && v[1] <= 6,
);
export const decimalAnswer = (v: number, s: number) => decimals.write(v, s);
export const isDecimal = (answer: ArithmeticV2Answer, x: number) => {
  const v = decimals.read(answer);
  return v !== null && Math.abs(v[0] / 10 ** v[1] - x) < 1e-9;
};

// ───────────────────────── 표준정규분포 ─────────────────────────

/** 표준정규분포표: Z = u/2 까지의 넓이 × 10000 (u = 0 ~ 6). */
export const TABLE = [0, 1915, 3413, 4332, 4772, 4938, 4987];
/** 검산하는 쪽 — 밀도함수를 직접 적분해 넷째 자리까지 반올림한다. */
const AREAS = once(() =>
  range(0, 6).map((u) => {
    const n = 200;
    const h = u / 2 / n;
    const f = (z: number) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
    let sum = 0;
    for (let i = 0; i < n; i++)
      sum += (h / 6) * (f(i * h) + 4 * f((i + 0.5) * h) + f((i + 1) * h));
    return Math.round(sum * 10000);
  }),
);
/** P(Z ≤ u/2) × 10000 */
export const below = (u: number) => 5000 + Math.sign(u) * AREAS()[Math.abs(u)];
/** [종류, u₁, u₂]: 0 = 사이, 1 = 이상(u₁), 2 = 이하(u₁). 확률 × 10000 을 표의 넓이를 더하고 빼어. */
export const slice = (kind: number, a: number, b: number) => {
  const side = (u: number) => Math.sign(u) * TABLE[Math.abs(u)];
  return kind === 0
    ? side(b) - side(a)
    : kind === 1
      ? 5000 - side(a)
      : 5000 + side(a);
};
export const sliceAgain = (kind: number, a: number, b: number) =>
  kind === 0 ? below(b) - below(a) : kind === 1 ? 10000 - below(a) : below(a);
export const half = (u: number) => decimal(u * 5, 1);
const area = (u: number) =>
  `{\\mathrm{P}(0 \\le {Z} \\le ${half(u)})=${decimal(TABLE[u], 4)}}`;
/** 지시문 끝에 다는 표준정규분포의 값. */
export const tableNote = (...us: readonly number[]) => {
  const list = [...new Set(us.map(Math.abs))]
    .filter((u) => u)
    .sort((a, b) => a - b);
  return `(단, ${it("Z")}가 표준정규분포를 따르는 확률변수일 때, ${list.map((u) => `$${area(u)}$`).join(", ")}이다.)`;
};
/** 확률의 범위: a ≤ X ≤ b · X ≥ a · X ≤ a */
export const between = (
  kind: number,
  a: string,
  b: string,
  t: boolean,
  name = ital("X", t),
) =>
  Pr(
    kind === 0
      ? `${a}${LE(t)}${name}${LE(t)}${b}`
      : `${name}${(kind === 1 ? GE : LE)(t)}${a}`,
    t,
  );
/** 확률을 묻는 구간. 두 끝은 u/2 의 눈금이다. */
export const SLICES: readonly number[][] = [
  ...range(-6, 6).flatMap((a) => range(a + 1, 6).map((b) => [0, a, b])),
  ...[-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6].flatMap((a) => [
    [1, a, 0],
    [2, a, 0],
  ]),
].filter(([kind, a, b]) => kind > 0 || a !== 0 || b !== 0);
/** N(m, s²) · B(n, p) */
export const N = (m: number | string, s: number | string, t: boolean) =>
  call("N")(`${m},${t ? "\\ " : " "}${SQ(s, t)}`, t);
export const B = (n: number | string, p: string, t: boolean) =>
  call("B")(`${n},${t ? "\\ " : " "}${p}`, t);
/** 지면은 \overline 안의 대문자 하나를 선분 이름으로 보고 곧게 찍는다. 한 번 더 묶어 변수로 둔다. */
export const BAR = (t: boolean) => (t ? "\\overline{{X}}" : "X\u0304");
export const HAT = (t: boolean) => (t ? "\\hat{p}" : "p\u0302");
