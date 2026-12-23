import type { ArithmeticV2Answer } from "../../types";
import {
  fractionText,
  gcd,
  math,
  numericAnswer,
  polyText,
  range,
  rational,
  readNumeric,
  readSmall,
  univariate,
} from "./core";
import { endText, squareFree, type End, type Root } from "./solutions";

export const both = (render: (latex: boolean) => string, instruction: string) =>
  math(render(false), render(true), instruction);
/** 조건과 물을 식 사이. 좁은 단에서는 여기에서 줄이 바뀐다. */
export const listed = (parts: readonly string[], latex: boolean) =>
  latex
    ? parts.map((p) => `{${p}}`).join(",\\quad\\allowbreak ")
    : parts.join(", ");

/** 지시문에 넣는 조건: «$A$, $B$». 물을 식은 아랫줄에 하나만 둔다 — «마지막 식» 이라고 찾게 하지 않는다. */
export const given = (...parts: string[]) =>
  parts.map((p) => `$${p}$`).join(", ");

/** 정수 뒤의 조사 — «$x=3$으로 · $x=5$로», «점 $(1, 3)$을 · $(1, 2)$를». */
export const withRo = (n: number) =>
  [0, 3, 6].includes(Math.abs(n) % 10) ? "으로" : "로";
export const withEul = (n: number) =>
  [0, 1, 3, 6, 7, 8].includes(Math.abs(n) % 10) ? "을" : "를";

/** 분수 n/d. */
export type Q = readonly [number, number];
export const q = (n: number, d = 1): Q => {
  const [a, b] = rational(n, d);
  return [Number(a), Number(b)];
};
export const plus = (a: Q, b: Q) => q(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
export const times = (a: Q, b: Q) => q(a[0] * b[0], a[1] * b[1]);
export const frac = (n: number, d: number, latex: boolean) =>
  fractionText(rational(n, d), latex);
export const coprime = (...v: number[]) =>
  v.reduce((g, n) => gcd(g, BigInt(n)), BigInt(0)) === BigInt(1);
/** 음수면 괄호를 두른다. */
export const wrap = (n: number) => (n < 0 ? `(${n})` : String(n));
/** ax + b 꼴. 계수는 높은 차수부터. */
export const poly = (
  coefficients: readonly number[],
  latex: boolean,
  name = "x",
) => polyText(univariate(coefficients), latex).replaceAll("x", name);
/** 뒤에 잇는 수: " + 3", " - 3", "" */
export const tail = (n: number) =>
  n === 0 ? "" : ` ${n < 0 ? "-" : "+"} ${Math.abs(n)}`;

export const numberAnswer = (n: number, d = 1) =>
  numericAnswer(rational(n, d), "rational");
/** 유리수 답의 값. 꼴이 어긋나면 NaN 이라 어떤 비교도 거짓이 된다. */
export function numberValue(answer: ArithmeticV2Answer): number {
  const v = readNumeric(answer, "rational");
  return v ? Number(v[0]) / Number(v[1]) : NaN;
}
export function readFraction(
  answer: ArithmeticV2Answer,
): readonly [bigint, bigint] | null {
  return readNumeric(answer, "rational");
}
/** 소수로 견준다. 답의 후보는 분모가 작아 1e-9 안에서 둘이 겹치지 않는다. */
export const close = (a: number, b: number) =>
  Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
/** 두 값의 차의 부호. 계산 오차만큼의 차는 0 으로 본다. */
export const signOf = (a: number, b: number) =>
  Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b), 1e-300)
    ? 0
    : Math.sign(a - b);

/**
 * 답의 꼴 하나 — 정수 목록이 정규형이고, 글과 조판은 목록에서만 나온다.
 * `canonical` 은 같은 값을 다르게 적은 목록(약분 안 한 분수 등)을 걸러 낸다.
 */
export function shown(
  kind: ArithmeticV2Answer["kind"],
  render: (v: readonly number[], latex: boolean) => string,
  canonical: (v: readonly number[]) => boolean = () => true,
) {
  const write = (...v: number[]): ArithmeticV2Answer => ({
    kind,
    exact: v.map(String),
    text: render(v, false),
    latex: render(v, true),
  });
  return {
    write,
    read(answer: ArithmeticV2Answer): number[] | null {
      if (answer.kind !== kind) return null;
      const v = answer.exact.map((e) => readSmall(e, -9_999_999, 9_999_999));
      if (v.some((e) => e === null)) return null;
      const values = v as number[];
      if (!canonical(values)) return null;
      const again = write(...values);
      return again.text === answer.text && again.latex === answer.latex
        ? values
        : null;
    },
  };
}
export const lowest = (n: number, d: number) => d > 0 && coprime(n, d);

/** (n + k√r)/d 를 정규형으로. */
export function surd(n: number, k: number, r: number, d: number): End {
  const [outer, free] = r === 0 ? [0, 1] : squareFree(r);
  const m = k * outer;
  if (m === 0 || free === 1) {
    const [a, b] = q(n + (free === 1 ? m : 0), d);
    return [a, 0, 1, b];
  }
  const g = Number([n, m, d].reduce((a, b) => gcd(a, BigInt(b)), BigInt(0)));
  const s = d < 0 ? -g : g;
  return [n / s, m / s, free, d / s];
}
export const isSurd = ([n, k, r, d]: readonly number[]) =>
  d > 0 &&
  r > 0 &&
  coprime(n, k, d) &&
  (k === 0 ? r === 1 : r > 1 && squareFree(r)[0] === 1);
export const surdValue = ([n, k, r, d]: readonly number[]) =>
  (n + k * Math.sqrt(r)) / d;
/** −1 + 2√5 는 2√5 − 1 로 적는다. */
export const surdText = (v: readonly number[], latex: boolean) => {
  const [n, k, r, d] = v;
  if (n >= 0) return endText(v as unknown as End, latex);
  // (−2 − √6)/4 는 −(2 + √6)/4 로 적는다.
  if (k < 0 && d > 1) return `-${endText([-n, -k, r, d], latex)}`;
  if (k <= 0) return endText(v as unknown as End, latex);
  const top = `${endText([0, k, r, 1], latex)} - ${-n}`;
  return d === 1 ? top : latex ? `\\frac{${top}}{${d}}` : `(${top})/${d}`;
};
const surdShown = shown("surd", surdText, (v) => v.length === 4 && isSurd(v));
/** 거듭제곱 c^k 를 [분자, 분모]로. */
export const powerPair = (c: number, k: number): [number, number] =>
  k >= 0 ? [c ** k, 1] : [1, c ** -k];
/** 정규형 [n, k, r, d] = (n + k√r)/d. */
export const surdAnswer = (v: End) => surdShown.write(...v);
export function readSurd(answer: ArithmeticV2Answer): number {
  const v = surdShown.read(answer);
  return v ? surdValue(v) : NaN;
}

/** 유리수 근 하나. */
export const rootAt = (n: number, d = 1): Root => {
  const [a, b] = q(n, d);
  return [a, 0, 1, b];
};
const STEP = 24;
/**
 * 방정식의 답 검산 — −reach ~ reach 의 1/24 눈금을 모두 대입해, 참이 되는 눈금이 답과 똑같은지 본다.
 * 도메인은 모든 해가 눈금 위에 있도록 짰고, 치환한 식의 해의 개수가 둘을 넘지 않는다.
 */
export function solvesOnGrid(
  roots: readonly Root[] | null,
  truth: (x: number) => boolean,
  reach = 40,
): boolean {
  if (!roots || roots.some((r) => r[1] !== 0 || STEP % r[3] !== 0))
    return false;
  const marks = new Set(roots.map((r) => (r[0] * STEP) / r[3]));
  if (marks.size !== roots.length) return false;
  let found = 0;
  for (let i = -reach * STEP; i <= reach * STEP; i++) {
    const ok = truth(i / STEP);
    if (ok !== marks.has(i)) return false;
    if (ok) found++;
  }
  return found === roots.length;
}
/** 최댓값 · 최솟값 검산 — 눈금마다의 값이 둘 사이에 있고, 둘 다 실제로 얻어지는가. */
export function extremaAgree(
  value: (x: number) => number,
  low: number,
  high: number,
  extra: readonly number[],
  max: number,
  min: number,
): boolean {
  const points = [
    ...range(0, 240).map((i) => low + ((high - low) * i) / 240),
    ...extra.filter((x) => x >= low && x <= high),
  ];
  const values = points.map(value);
  return (
    values.every(
      (v) => (v < max || close(v, max)) && (v > min || close(v, min)),
    ) &&
    values.some((v) => close(v, max)) &&
    values.some((v) => close(v, min))
  );
}
