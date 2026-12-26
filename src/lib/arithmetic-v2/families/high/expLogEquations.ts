import type { ArithmeticV2Definition } from "../../types";
import {
  both,
  close,
  coprime,
  extremaAgree,
  frac,
  numberAnswer,
  numberValue,
  poly,
  powerPair,
  q,
  rootAt,
  shown,
  signOf,
  solvesOnGrid,
  tail,
} from "./algebraShared";
import { defineHigh, nonzero, range, tuples, once } from "./core";
import { baseText } from "./exponent";
import { log } from "./logarithm";
import {
  agreesOnLine,
  flip,
  holds,
  intersect,
  labelledAnswer,
  oneIn,
  outsideOrBetween,
  pairsAnswer,
  point,
  rangeAnswer,
  ray,
  readDistinctRoots,
  readLabelled,
  readPairs,
  relationText,
  RELATIONS,
  rootsAnswer,
  type Pair,
  type Piece,
} from "./solutions";

const functions = {
  grade: "대수" as const,
  strand: "지수·로그" as const,
  unit: "지수함수와 로그함수",
};
const exponential = {
  grade: "대수" as const,
  strand: "방정식·부등식" as const,
  unit: "지수방정식과 지수부등식",
};
const logarithmic = {
  grade: "대수" as const,
  strand: "방정식·부등식" as const,
  unit: "로그방정식과 로그부등식",
};
const EXP_EQUATION = "방정식을 푸시오.";
const INEQUALITY = "부등식을 푸시오.";
const rel = relationText;
const raised = (b: string, e: string, latex: boolean) =>
  latex ? `${b}^{${e}}` : `${b}^(${e})`;
/** c^s (s = ±1, ±2 …)를 밑으로 적은 글. */
const baseOf = (c: number, s: number, latex: boolean) =>
  s > 0 ? String(c ** s) : baseText(1, c ** -s, latex);
/** 거듭제곱 c^k 를 수로. */
const constant = (c: number, k: number, latex: boolean) =>
  k >= 0 ? String(c ** k) : frac(1, c ** -k, latex);
const between = (low: string, high: string, latex: boolean) =>
  latex ? `\\quad(${low}\\le x\\le ${high})` : ` (${low} ≤ x ≤ ${high})`;

// ───────────────────────── 지수함수와 로그함수 ─────────────────────────

const LABELS = ["최댓값", "최솟값"];
const EXTREMA = "다음 함수의 최댓값과 최솟값을 차례로 구하시오.";
const ratio = (v: readonly [number, number]) => v[0] / v[1];

const exponentialExtrema = defineHigh({
  ...functions,
  id: "alg-exponential-extrema",
  title: "지수함수의 최댓값과 최솟값",
  description: "밑이 1보다 큰지 작은지에 따라 양 끝의 값을 비교합니다.",
  // y = (c^s)^(x+p) + r, low ≤ x ≤ low + width
  domain: () =>
    tuples(
      [2, 3, 5].flatMap((c) =>
        [1, -1].flatMap((s) =>
          range(-2, 2).flatMap((p) =>
            range(-5, 5).flatMap((r) =>
              range(-3, 2).flatMap((low) =>
                [2, 3, 4]
                  .filter((w) => {
                    const e = [s * (low + p), s * (low + w + p)];
                    return (
                      Math.min(...e) >= (c === 2 ? -3 : -1) &&
                      c ** Math.max(...e) <= 81 &&
                      oneIn(2, c, s, p, r, low, w)
                    );
                  })
                  .map((w) => [c, s, p, r, low, w]),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([c, s, p, r, low, w]) =>
    both(
      (t) =>
        `y=${raised(baseOf(c, s, t), poly([1, p], t), t)}${tail(r)}${between(String(low), String(low + w), t)}`,
      EXTREMA,
    ),
  solve([c, s, p, r, low, w]) {
    const ends = [low, low + w].map((x) => {
      const [n, d] = powerPair(c, s * (x + p));
      return [n + r * d, d] as [number, number];
    });
    return labelledAnswer(LABELS, s > 0 ? [ends[1], ends[0]] : ends);
  },
  check([c, s, p, r, low, w], answer) {
    const v = readLabelled(answer, LABELS);
    return (
      v !== null &&
      extremaAgree(
        (x) => (c ** s) ** (x + p) + r,
        low,
        low + w,
        [],
        ratio(v[0]),
        ratio(v[1]),
      )
    );
  },
});

const logarithmExtrema = defineHigh({
  ...functions,
  id: "alg-logarithm-extrema",
  title: "로그함수의 최댓값과 최솟값",
  description: "진수의 범위를 먼저 구하고 양 끝의 값을 비교합니다.",
  // y = log_(c^s) (x + p) + r, c^u ≤ x + p ≤ c^v
  domain: () =>
    tuples(
      [2, 3, 5].flatMap((c) =>
        [1, -1].flatMap((s) =>
          range(-4, 5).flatMap((p) =>
            range(-4, 4).flatMap((r) =>
              [0, 1, 2].flatMap((u) =>
                range(u + 1, u + 3)
                  .filter((v) => c ** v <= 32 && oneIn(2, c, s, p, r, u, v))
                  .map((v) => [c, s, p, r, u, v]),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([c, s, p, r, u, v]) =>
    both((t) => {
      const inside = p === 0 ? "x" : `(${poly([1, p], t)})`;
      const b = s > 0 ? String(c) : frac(1, c, t);
      return `y=${log(b, inside, t)}${tail(r)}${between(String(c ** u - p), String(c ** v - p), t)}`;
    }, EXTREMA),
  solve([, s, , r, u, v]) {
    const ends: [number, number][] = [
      [s * v + r, 1],
      [s * u + r, 1],
    ];
    return labelledAnswer(LABELS, s > 0 ? ends : ends.reverse());
  },
  check([c, s, p, r, u, v], answer) {
    const e = readLabelled(answer, LABELS);
    return (
      e !== null &&
      extremaAgree(
        (x) => Math.log(x + p) / (s * Math.log(c)) + r,
        c ** u - p,
        c ** v - p,
        [],
        ratio(e[0]),
        ratio(e[1]),
      )
    );
  },
});

/** t² − 2mt + r 의 low ≤ t ≤ high 에서의 최댓값 · 최솟값. */
const quadraticExtrema = (m: number, r: number, low: number, high: number) => {
  const f = (t: number) => t * t - 2 * m * t + r;
  const ends = [f(low), f(high)];
  return [Math.max(...ends), m >= low && m <= high ? f(m) : Math.min(...ends)];
};
const exponentialQuadratic = defineHigh({
  ...functions,
  id: "alg-exponential-quadratic-extrema",
  title: "치환하여 구하는 지수함수의 최댓값과 최솟값",
  description: "거듭제곱을 한 문자로 놓고 이차함수로 고칩니다.",
  // y = c^(2x) − 2m c^x + r, low ≤ x ≤ high
  domain: () =>
    tuples(
      [2, 3].flatMap((c) =>
        range(1, 9).flatMap((m) =>
          range(-6, 10).flatMap((r) =>
            [0, 1].flatMap((low) =>
              range(low + 1, 3)
                .filter(
                  (high) =>
                    c ** high <= 9 &&
                    m < c ** high + 3 &&
                    oneIn(2, c, m, r, low, high),
                )
                .map((high) => [c, m, r, low, high]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([c, m, r, low, high]) =>
    both(
      (t) =>
        `y=${raised(String(c * c), "x", t)} - ${2 * m}${t ? " \\times " : "×"}${raised(String(c), "x", t)}${tail(r)}${between(String(low), String(high), t)}`,
      EXTREMA,
    ),
  solve([c, m, r, low, high]) {
    const v = quadraticExtrema(m, r, c ** low, c ** high);
    return labelledAnswer(LABELS, [
      [v[0], 1],
      [v[1], 1],
    ]);
  },
  check([c, m, r, low, high], answer) {
    const v = readLabelled(answer, LABELS);
    return (
      v !== null &&
      extremaAgree(
        (x) => (c * c) ** x - 2 * m * c ** x + r,
        low,
        high,
        [Math.log(m) / Math.log(c)],
        ratio(v[0]),
        ratio(v[1]),
      )
    );
  },
});

const squaredLog = (c: number, latex: boolean) =>
  latex ? `\\left(\\log_{${c}}{x}\\right)^{2}` : `(log_(${c}) x)^2`;
const logarithmQuadratic = defineHigh({
  ...functions,
  id: "alg-logarithm-quadratic-extrema",
  title: "치환하여 구하는 로그함수의 최댓값과 최솟값",
  description: "로그를 한 문자로 놓고 이차함수로 고칩니다.",
  // y = (log_c x)² − 2m log_c x + r, c^u ≤ x ≤ c^v
  domain: () =>
    tuples(
      [2, 3, 5].flatMap((c) =>
        nonzero(4).flatMap((m) =>
          range(-5, 8).flatMap((r) =>
            range(-2, 1).flatMap((u) =>
              range(u + 2, 5)
                .filter(
                  (v) =>
                    c ** v <= 125 &&
                    c ** -u <= 9 &&
                    m >= u - 1 &&
                    m <= v + 1 &&
                    oneIn(2, c, m, r, u, v),
                )
                .map((v) => [c, m, r, u, v]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([c, m, r, u, v]) =>
    both(
      (t) =>
        `y=${squaredLog(c, t)} ${m > 0 ? "-" : "+"} ${2 * Math.abs(m)}${log(String(c), "x", t)}${tail(r)}${between(constant(c, u, t), constant(c, v, t), t)}`,
      EXTREMA,
    ),
  solve([, m, r, u, v]) {
    const e = quadraticExtrema(m, r, u, v);
    return labelledAnswer(LABELS, [
      [e[0], 1],
      [e[1], 1],
    ]);
  },
  check([c, m, r, u, v], answer) {
    const e = readLabelled(answer, LABELS);
    const lg = (x: number) => Math.log(x) / Math.log(c);
    return (
      e !== null &&
      extremaAgree(
        (x) => lg(x) ** 2 - 2 * m * lg(x) + r,
        c ** u,
        c ** v,
        [c ** m],
        ratio(e[0]),
        ratio(e[1]),
      )
    );
  },
});

const composedExtrema = defineHigh({
  ...functions,
  id: "alg-exponential-composed-extremum",
  title: "이차식이 들어 있는 지수함수와 로그함수의 최대·최소",
  description: "이차식의 최댓값이나 최솟값을 먼저 구합니다.",
  // [0, c, s, p, k] = (c^s)^(x² − 2px + p² + k) · [1, c, s, p, k] = log_(c^s) (−x² + 2px − p² + c^k)
  // [2, c, s, p, k] = log_(c^s) (x² − 2px + p² + c^k)
  domain: () =>
    tuples(
      [0, 1, 2].flatMap((mode) =>
        [2, 3, 5].flatMap((c) =>
          [1, -1].flatMap((s) =>
            nonzero(4).flatMap((p) =>
              range(mode ? 1 : -3, 4)
                .filter((k) => c ** Math.abs(k) <= (mode ? 32 : 81))
                .map((k) => [mode, c, s, p, k]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([mode, c, s, p, k]) =>
    both(
      (t) => {
        if (mode === 0)
          return `y=${raised(baseOf(c, s, t), poly([1, -2 * p, p * p + k], t), t)}`;
        const top = c ** k;
        const inside =
          mode === 1
            ? poly([-1, 2 * p, top - p * p], t)
            : poly([1, -2 * p, p * p + top], t);
        return `y=${log(s > 0 ? String(c) : frac(1, c, t), `(${inside})`, t)}`;
      },
      `다음 함수의 ${(mode === 1 ? -s : s) > 0 ? "최솟값" : "최댓값"}을 구하시오.`,
    ),
  solve([mode, c, s, , k]) {
    if (mode) return numberAnswer(s * k);
    return numberAnswer(...powerPair(c, s * k));
  },
  check([mode, c, s, p, k], answer) {
    const v = numberValue(answer);
    const low = (mode === 1 ? -s : s) > 0;
    const values = range(-200, 200).flatMap((i) => {
      const x = i / 20;
      const u = x * x - 2 * p * x + p * p;
      if (mode === 0) return [(c ** s) ** (u + k)];
      const inside = mode === 1 ? c ** k - u : u + c ** k;
      return inside > 1e-9 ? [Math.log(inside) / (s * Math.log(c))] : [];
    });
    return (
      values.some((y) => close(y, v)) &&
      values.every((y) => (low ? signOf(y, v) >= 0 : signOf(y, v) <= 0))
    );
  },
});

/** y = b^(x+p) + r (b = c 또는 1/c) */
const exponentialText = (
  c: number,
  s: number,
  p: number,
  r: number,
  latex: boolean,
) => `y=${raised(baseOf(c, s, latex), poly([1, p], latex), latex)}${tail(r)}`;
/** y = log_b (x + p) + r */
const logarithmText = (
  c: number,
  s: number,
  p: number,
  r: number,
  latex: boolean,
) =>
  `y=${log(s > 0 ? String(c) : frac(1, c, latex), p === 0 ? "x" : `(${poly([1, p], latex)})`, latex)}${tail(r)}`;
const isBase = ([c, s]: readonly number[]) =>
  c > 1 && c < 10 && Math.abs(s) === 1;
const asExponential = shown(
  "expression",
  ([c, s, p, r], t) => exponentialText(c, s, p, r, t),
  isBase,
);
const asLogarithm = shown(
  "expression",
  ([c, s, p, r], t) => logarithmText(c, s, p, r, t),
  isBase,
);
const inverseFunction = defineHigh({
  ...functions,
  id: "alg-exponential-inverse",
  title: "지수함수와 로그함수의 역함수",
  description: "로그의 정의로 식을 고친 뒤 두 문자를 바꿉니다.",
  domain: () =>
    tuples(
      [0, 1].flatMap((mode) =>
        [2, 3, 5, 6, 7].flatMap((c) =>
          [1, -1].flatMap((s) =>
            range(-4, 4).flatMap((p) =>
              range(-5, 5)
                .filter((r) => (p !== 0 || r !== 0) && (s > 0 || c < 5))
                .map((r) => [mode, c, s, p, r]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([mode, c, s, p, r]) =>
    both(
      (t) => (mode ? logarithmText : exponentialText)(c, s, p, r, t),
      "다음 함수의 역함수를 구하시오.",
    ),
  solve: ([mode, c, s, p, r]) =>
    (mode ? asExponential : asLogarithm).write(c, s, -r, -p),
  // 두 함수를 이어 넣으면 처음 값으로 돌아온다.
  check([mode, c, s, p, r], answer) {
    const v = (mode ? asExponential : asLogarithm).read(answer);
    if (!v || v.length !== 4) return false;
    const up = (k: readonly number[], x: number) =>
      (k[0] ** k[1]) ** (x + k[2]) + k[3];
    const down = (k: readonly number[], x: number) =>
      Math.log(x + k[2]) / (k[1] * Math.log(k[0])) + k[3];
    const given = [c, s, p, r];
    return [0.5, 1.25, 3].every((x) =>
      mode
        ? close(up(v, down(given, x - p)), x - p)
        : close(down(v, up(given, x)), x),
    );
  },
});

// ───────────────────────── 지수방정식 ─────────────────────────

/** (c^i)^(ax+b) 관계 (c^j)^(dx+e). d = 0 이면 오른쪽은 수로 적는다. */
const linearSides = ([c, i, a, b, j, d, e]: number[], t: boolean) =>
  [
    raised(baseOf(c, i, t), poly([a, b], t), t),
    d === 0
      ? constant(c, j * e, t)
      : raised(baseOf(c, j, t), poly([d, e], t), t),
  ] as const;
const SAME_BASE: () => number[][] = once(() =>
  [2, 3, 5]
    .flatMap((c) => {
      const bases =
        c === 2 ? [1, 2, 3, -1, -2] : c === 3 ? [1, 2, 3, -1, -2] : [1, 2, -1];
      return bases.flatMap((i) =>
        [1, 2, 3, -1].flatMap((a) =>
          range(-4, 4).flatMap((b) => [
            // 오른쪽이 수
            ...range(-4, 6)
              .filter((k) => k !== 0 && c ** Math.abs(k) <= 243 && k !== i)
              .map((k) => [c, i, a, b, 1, 0, k]),
            ...bases.flatMap((j) =>
              [1, 2, -1].flatMap((d) =>
                range(-4, 4)
                  .filter((e) => i !== j && oneIn(6, c, i, a, b, j, d, e))
                  .map((e) => [c, i, a, b, j, d, e]),
              ),
            ),
          ]),
        ),
      );
    })
    .filter(([, i, a, b, j, d, e]) => {
      const m = i * a - j * d;
      if (m === 0 || (a === 1 && b === 0 && d === 0 && i === 1)) return false;
      const [n, den] = q(j * e - i * b, m);
      return den <= 3 && Math.abs(n / den) <= 8;
    }),
);
const exponentialLinear = defineHigh({
  ...exponential,
  id: "alg-exponential-equation-same-base",
  title: "밑을 같게 하여 푸는 지수방정식",
  description: "양변의 밑을 같게 고치고 지수끼리 비교합니다.",
  domain: () => tuples(SAME_BASE().filter((v) => oneIn(v[5] ? 1 : 3, ...v))),
  prompt: (v) => both((t) => linearSides(v, t).join("="), EXP_EQUATION),
  solve: ([, i, a, b, j, d, e]) =>
    rootsAnswer([rootAt(j * e - i * b, i * a - j * d)]),
  check: ([c, i, a, b, j, d, e], answer) =>
    solvesOnGrid(
      readDistinctRoots(answer),
      (x) =>
        signOf(
          (c ** i) ** (a * x + b),
          d === 0 ? c ** (j * e) : (c ** j) ** (d * x + e),
        ) === 0,
      12,
    ),
});

/** [c, j, d, e, u, v]: c^(x² + mx + n) = (c^j)^(dx + e), 두 근 u < v */
const QUADRATIC_EXPONENTS = once(() =>
  [2, 3, 5].flatMap((c) =>
    [1, 2, 3, -1].flatMap((j) =>
      [0, 1, 2].flatMap((d) =>
        range(-3, 5).flatMap((e) =>
          range(-5, 4).flatMap((u) =>
            range(u, 6)
              .filter((v) => {
                const m = j * d - u - v;
                const n = u * v + j * e;
                if (d === 0 && (j !== 1 || e === 0 || c ** Math.abs(e) > 243))
                  return false;
                if (d > 0 && c ** Math.abs(j) > 27) return false;
                return (
                  (n === 0 || (Math.abs(n) <= 4 && m === 0)) &&
                  Math.abs(m) <= 7 &&
                  (j !== 1 || d === 0)
                );
              })
              .map((v) => [c, j, d, e, u, v]),
          ),
        ),
      ),
    ),
  ),
);
const quadraticSides = ([c, j, d, e, u, v]: number[], t: boolean) =>
  [
    raised(String(c), poly([1, j * d - u - v, u * v + j * e], t), t),
    d === 0 ? constant(c, e, t) : raised(baseOf(c, j, t), poly([d, e], t), t),
  ] as const;
const quadraticDifference = ([c, j, d, e, u, v]: number[], x: number) =>
  signOf(
    c ** (x * x + (j * d - u - v) * x + u * v + j * e),
    d === 0 ? c ** e : (c ** j) ** (d * x + e),
  );
const exponentialQuadraticExponent = defineHigh({
  ...exponential,
  id: "alg-exponential-equation-quadratic",
  title: "지수가 이차식인 지수방정식",
  description: "밑을 같게 한 뒤 지수에 대한 이차방정식을 풉니다.",
  domain: () => tuples(QUADRATIC_EXPONENTS().filter((v) => v[4] !== v[5])),
  prompt: (v) => both((t) => quadraticSides(v, t).join("="), EXP_EQUATION),
  solve: ([, , , , u, v]) => rootsAnswer([rootAt(u), rootAt(v)]),
  check: (v, answer) =>
    solvesOnGrid(
      readDistinctRoots(answer),
      (x) => quadraticDifference(v, x) === 0,
      8,
    ),
});

/**
 * c^(2x) − (c^m + k) c^x + k c^m = 0. k 가 양수면 c 의 거듭제곱, 음수면 버리는 근이다.
 * h = 1 이면 일차항을 c^(x+1) 로 적는다.
 */
/** 일차항을 적는 두 꼴(0, 1)이 다 되면 하나만 고른다 — 표기만 다른 같은 문항을 만들지 않는다. */
const oneForm = (other: boolean, ...v: number[]) =>
  other && oneIn(2, ...v) ? 1 : 0;
const SUBSTITUTIONS = once(() =>
  [2, 3, 5].flatMap((c) =>
    range(0, c === 2 ? 5 : c === 3 ? 3 : 2).flatMap((m) =>
      [...range(-9, -1), ...range(0, m - 1).map((n) => c ** n)].flatMap((k) => {
        const B = c ** m + k;
        return B !== 0 && Math.abs(k * c ** m) <= 200
          ? [[c, m, k, oneForm(B % c === 0, c, m, k)]]
          : [];
      }),
    ),
  ),
);
const substitutionText = ([c, m, k, h]: number[], t: boolean) => {
  const B = -(c ** m + k);
  const size = Math.abs(B) / c ** h;
  const p = raised(String(c), h ? "x + 1" : "x", t);
  const middle = size === 1 ? p : `${size}${t ? " \\times " : "×"}${p}`;
  return `${raised(String(c * c), "x", t)} ${B < 0 ? "-" : "+"} ${middle}${tail(k * c ** m)}`;
};
const substitutionValue = ([c, m, k]: number[], x: number) =>
  signOf((c * c) ** x + k * c ** m, (c ** m + k) * c ** x);
const logOf = (c: number, k: number) => Math.round(Math.log(k) / Math.log(c));
const exponentialSubstitution = defineHigh({
  ...exponential,
  id: "alg-exponential-equation-substitution",
  title: "치환하여 푸는 지수방정식",
  description: "거듭제곱을 한 문자로 놓고 이차방정식을 풉니다.",
  domain: () => tuples(SUBSTITUTIONS()),
  prompt: (v) => both((t) => `${substitutionText(v, t)}=0`, EXP_EQUATION),
  solve: ([c, m, k]) =>
    rootsAnswer(k > 0 ? [rootAt(logOf(c, k)), rootAt(m)] : [rootAt(m)]),
  check: (v, answer) =>
    solvesOnGrid(
      readDistinctRoots(answer),
      (x) => substitutionValue(v, x) === 0,
      8,
    ),
});

const whereAbove = (n: number, t: boolean) =>
  t ? `\\quad(x${rel(2, t)} ${n})` : ` (x ${rel(2, t)} ${n})`;
const unknownBase = defineHigh({
  ...exponential,
  id: "alg-exponential-equation-unknown-base",
  title: "밑에 미지수가 있는 지수방정식",
  description: "지수가 같은 경우와 밑이 1인 경우를 나누어 봅니다.",
  // x^(ax+b) = x^(dx+e) (x > 0). 두 경우가 모두 x = 1 인 것은 뺀다.
  domain: () =>
    tuples(
      [1, 2, 3, 4].flatMap((a) =>
        range(-6, 6).flatMap((b) =>
          [0, 1, 2, 3].flatMap((d) =>
            range(-4, 9)
              .filter((e) => {
                const x = (e - b) / (a - d);
                return (
                  a > d &&
                  (x === 0.5 || Number.isInteger(x)) &&
                  x > 0 &&
                  x !== 1 &&
                  x <= 7 &&
                  (d > 0 || e > 1) &&
                  oneIn(2, a, b, d, e)
                );
              })
              .map((e) => [a, b, d, e]),
          ),
        ),
      ),
    ),
  prompt: ([a, b, d, e]) =>
    both(
      (t) =>
        `${raised("x", poly([a, b], t), t)}=${raised("x", poly([d, e], t), t)}${whereAbove(0, t)}`,
      EXP_EQUATION,
    ),
  solve: ([a, b, d, e]) => rootsAnswer([rootAt(1), rootAt(e - b, a - d)]),
  check: ([a, b, d, e], answer) =>
    solvesOnGrid(
      readDistinctRoots(answer),
      (x) => x > 0 && signOf(x ** (a * x + b), x ** (d * x + e)) === 0,
      12,
    ),
});
const sameExponent = defineHigh({
  ...exponential,
  id: "alg-exponential-equation-same-exponent",
  title: "지수가 같은 지수방정식",
  description: "밑이 같은 경우와 지수가 0인 경우를 나누어 봅니다.",
  // (x+p)^(x+r) = k^(x+r) (x > −p)
  domain: () =>
    tuples(
      range(-6, 6).flatMap((p) =>
        range(-7, 4).flatMap((r) =>
          range(2, 9)
            .filter((k) => p !== 0 && -r > -p && k - p !== -r)
            .map((k) => [p, r, k]),
        ),
      ),
    ),
  prompt: ([p, r, k]) =>
    both((t) => {
      const e = poly([1, r], t);
      return `${raised(`(${poly([1, p], t)})`, e, t)}=${raised(String(k), e, t)}${whereAbove(-p, t)}`;
    }, EXP_EQUATION),
  solve: ([p, r, k]) => rootsAnswer([rootAt(-r), rootAt(k - p)]),
  check: ([p, r, k], answer) =>
    solvesOnGrid(
      readDistinctRoots(answer),
      (x) => x > -p && signOf((x + p) ** (x + r), k ** (x + r)) === 0,
      16,
    ),
});

const SYSTEM = "연립방정식을 푸시오.";
const cases = (first: string, second: string, latex: boolean) =>
  latex
    ? `\\begin{cases}${first}\\\\${second}\\end{cases}`
    : `${first}, ${second}`;
const exponentialSystem = defineHigh({
  ...exponential,
  id: "alg-exponential-system",
  title: "지수가 있는 연립방정식",
  description: "거듭제곱을 각각 한 문자로 놓고 연립방정식을 풉니다.",
  // [0, c, x, y, 0, 0] = cˣ + cʸ, c^(x+y) · [1, x, y, a, b, 0] = 2ˣ·a + 3ʸ·b, 2ˣ − 3ʸ
  domain: () =>
    tuples([
      ...[2, 3, 5].flatMap((c) =>
        range(0, 5).flatMap((x) =>
          range(x + 1, 6)
            .filter((y) => c ** y <= 125 && c ** (x + y) <= 1024)
            .map((y) => [0, c, x, y, 0, 0]),
        ),
      ),
      ...range(0, 5).flatMap((x) =>
        range(0, 3).flatMap((y) =>
          [1, 2, 3].flatMap((a) =>
            [1, 2, -1, -2]
              .filter((b) => a !== -b && x + y > 0 && oneIn(2, x, y, a, b))
              .map((b) => [1, x, y, a, b, 0]),
          ),
        ),
      ),
    ]),
  prompt: ([mode, c, x, y, b]) =>
    both((t) => {
      if (mode === 0)
        return cases(
          `${raised(String(c), "x", t)} + ${raised(String(c), "y", t)}=${c ** x + c ** y}`,
          `${raised(String(c), "x + y", t)}=${c ** (x + y)}`,
          t,
        );
      const [p, r] = [2 ** c, 3 ** x];
      const one = (k: number, body: string) =>
        k === 1 ? body : `${k}${t ? " \\times " : "×"}${body}`;
      const [u, v] = [raised("2", "x", t), raised("3", "y", t)];
      return cases(
        `${one(y, u)} ${b > 0 ? "+" : "-"} ${one(Math.abs(b), v)}=${y * p + b * r}`,
        `${u} ${b > 0 ? "-" : "+"} ${v}=${p + (b > 0 ? -r : r)}`,
        t,
      );
    }, SYSTEM),
  solve: ([mode, c, x, y]) =>
    pairsAnswer(
      mode
        ? [[c, x]]
        : [
            [x, y],
            [y, x],
          ],
    ),
  // 정수의 짝을 모두 넣어 본다. 치환한 식의 해는 많아야 둘(둘째 꼴은 하나)이다.
  check([mode, c, x, y, b], answer) {
    const pairs = readPairs(answer);
    if (!pairs) return false;
    const works: Pair[] = range(-7, 7).flatMap((u) =>
      range(-7, 7)
        .filter((v) => {
          if (mode === 0)
            return (
              signOf(c ** u + c ** v, c ** x + c ** y) === 0 && u + v === x + y
            );
          const [p, r] = [2 ** c, 3 ** x];
          const s = b > 0 ? -1 : 1;
          return (
            Math.abs(y * 2 ** u + b * 3 ** v - (y * p + b * r)) < 1e-9 &&
            Math.abs(2 ** u + s * 3 ** v - (p + s * r)) < 1e-9
          );
        })
        .map((v): Pair => [u, v]),
    );
    return works.map(String).join(";") === pairs.map(String).join(";");
  },
});

const rootSumType = defineHigh({
  ...exponential,
  id: "alg-exponential-equation-root-sum",
  title: "지수방정식의 두 근의 합",
  description: "치환한 이차방정식의 두 근의 곱을 이용합니다.",
  // c^(2x) − B c^x + c^k = 0
  domain: () =>
    tuples(
      [2, 3, 5].flatMap((c) =>
        range(1, 5).flatMap((k) =>
          range(3, 20)
            .filter((B) => {
              const D = B * B - 4 * c ** k;
              return (
                c ** k <= 125 &&
                D > 0 &&
                !Number.isInteger(Math.sqrt(D)) &&
                oneIn(2, c, k, B)
              );
            })
            .map((B) => [c, k, B]),
        ),
      ),
    ),
  prompt: ([c, k, B]) =>
    both(
      (t) =>
        `${raised(String(c * c), "x", t)} - ${B}${t ? " \\times " : "×"}${raised(String(c), "x", t)} + ${c ** k}=0`,
      "다음 방정식의 두 근의 합을 구하시오.",
    ),
  solve: ([, k]) => numberAnswer(k),
  check([c, k, B], answer) {
    const D = Math.sqrt(B * B - 4 * c ** k);
    const x = [(B + D) / 2, (B - D) / 2].map((t) => Math.log(t) / Math.log(c));
    return close(numberValue(answer), x[0] + x[1]);
  },
});

// ───────────────────────── 지수부등식 ─────────────────────────

const exponentialLinearInequality = defineHigh({
  ...exponential,
  id: "alg-exponential-inequality-same-base",
  title: "밑을 같게 하여 푸는 지수부등식",
  description: "밑이 1보다 작으면 지수의 부등호 방향이 바뀝니다.",
  domain: () =>
    tuples(
      SAME_BASE().flatMap((v) =>
        RELATIONS.filter((r) => oneIn(v[5] ? 4 : 9, r, ...v)).map((r) => [
          r,
          ...v,
        ]),
      ),
    ),
  prompt: ([r, ...v]) =>
    both((t) => linearSides(v, t).join(` ${rel(r, t)} `), INEQUALITY),
  // 모두 밑 c 의 지수로 옮긴다: (ia − jd)x 관계 je − ib
  solve([r, , i, a, b, j, d, e]) {
    const [m, n] = [i * a - j * d, j * e - i * b];
    return rangeAnswer([
      m > 0 ? ray(r, point(n, m)) : ray(flip(r), point(-n, -m)),
    ]);
  },
  check: ([r, c, i, a, b, j, d, e], answer) =>
    agreesOnLine(answer, (x, m) =>
      holds(
        r,
        signOf(
          (c ** i) ** ((a * x) / m + b),
          d === 0 ? c ** (j * e) : (c ** j) ** ((d * x) / m + e),
        ),
      ),
    ),
});

const exponentialQuadraticInequality = defineHigh({
  ...exponential,
  id: "alg-exponential-inequality-quadratic",
  title: "지수가 이차식인 지수부등식",
  description: "밑을 같게 한 뒤 지수에 대한 이차부등식을 풉니다.",
  // s = −1 이면 양변의 밑을 역수로 적는다.
  domain: () =>
    tuples(
      QUADRATIC_EXPONENTS()
        .filter((v) => v[4] !== v[5] && v[1] > 0 && v[0] < 5)
        .flatMap((v) =>
          RELATIONS.flatMap((r) =>
            [1, -1]
              .filter((s) => (s > 0 || v[1] < 3) && oneIn(2, r, s, ...v))
              .map((s) => [r, s, ...v]),
          ),
        ),
    ),
  prompt: ([r, s, c, j, d, e, u, v]) =>
    both((t) => {
      const left = raised(
        baseOf(c, s, t),
        poly([1, j * d - u - v, u * v + j * e], t),
        t,
      );
      const right =
        d === 0
          ? constant(c, s * e, t)
          : raised(baseOf(c, s * j, t), poly([d, e], t), t);
      return `${left} ${rel(r, t)} ${right}`;
    }, INEQUALITY),
  solve: ([r, s, , , , , u, v]) =>
    rangeAnswer(outsideOrBetween(s > 0 ? r : flip(r), point(u), point(v))),
  // 지수가 커서 값을 직접 견줄 수 없는 자리가 있어, 밑의 로그를 곱해 견준다.
  check: ([r, s, c, j, d, e, u, v], answer) =>
    agreesOnLine(answer, (x, m) => {
      const z = x / m;
      const left =
        s * Math.log(c) * (z * z + (j * d - u - v) * z + u * v + j * e);
      const right =
        d === 0 ? s * e * Math.log(c) : s * j * Math.log(c) * (d * z + e);
      const gap = left - right;
      return holds(r, Math.abs(gap) < 1e-9 ? 0 : gap);
    }),
});

const exponentialSubstitutionInequality = defineHigh({
  ...exponential,
  id: "alg-exponential-inequality-substitution",
  title: "치환하여 푸는 지수부등식",
  description: "치환한 문자가 양수임을 함께 씁니다.",
  domain: () =>
    tuples(
      SUBSTITUTIONS().flatMap((v) =>
        RELATIONS.filter((r) => v[2] > 0 || oneIn(2, r, ...v)).map((r) => [
          r,
          ...v,
        ]),
      ),
    ),
  prompt: ([r, ...v]) =>
    both((t) => `${substitutionText(v, t)} ${rel(r, t)} 0`, INEQUALITY),
  solve: ([r, c, m, k]) =>
    rangeAnswer(
      k > 0
        ? outsideOrBetween(r, point(logOf(c, k)), point(m))
        : [ray(r, point(m))],
    ),
  check: ([r, ...v], answer) =>
    agreesOnLine(answer, (x, m) => holds(r, substitutionValue(v, x / m))),
});

// ───────────────────────── 로그방정식 ─────────────────────────

const LOG_EQUATION = "방정식을 푸시오.";
const logText = (c: number, s: number, inside: string, t: boolean) =>
  log(
    s > 0 ? String(c ** s) : frac(1, c ** -s, t),
    /^\d*x$|^\d+$/.test(inside) ? inside : `(${inside})`,
    t,
  );
const lg = (c: number, x: number) => (x > 0 ? Math.log(x) / Math.log(c) : NaN);

/** [c, s, a, b, k]: log_(c^s) (ax + b) = k */
const SIMPLE_LOGS = once(() =>
  [2, 3, 4, 5, 10].flatMap((c) =>
    [1, -1].flatMap((s) =>
      [1, 2, 3, -1].flatMap((a) =>
        range(-6, 9).flatMap((b) =>
          range(-2, 5)
            .filter((k) => {
              const e = s * k;
              if (s < 0 && c > 3) return false;
              if (e < 0 || c ** e > 125 || (a === 1 && b === 0)) return false;
              const [n, d] = q(c ** e - b, a);
              return d <= 3 && Math.abs(n / d) <= 36 && coprime(a, b);
            })
            .map((k) => [c, s, a, b, k]),
        ),
      ),
    ),
  ),
);
const logSimple = defineHigh({
  ...logarithmic,
  id: "alg-log-equation-simple",
  title: "로그의 정의로 푸는 로그방정식",
  description: "로그를 지수로 고치고 진수가 양수인지 확인합니다.",
  domain: () => tuples(SIMPLE_LOGS()),
  prompt: ([c, s, a, b, k]) =>
    both((t) => `${logText(c, s, poly([a, b], t), t)}=${k}`, LOG_EQUATION),
  solve: ([c, s, a, b, k]) => rootsAnswer([rootAt(c ** (s * k) - b, a)]),
  check: ([c, s, a, b, k], answer) =>
    solvesOnGrid(readDistinctRoots(answer), (x) => {
      const inside = a * x + b;
      return inside > 1e-9 && Math.abs(lg(c, inside) / s - k) < 1e-9;
    }),
});

/** log_c (x+p) + log_c (x+r) = k: (x+p)(x+r) = c^k = u·v, 풀이 x 에서 두 진수가 u, v */
const LOG_SUMS = once(() =>
  [2, 3, 6, 10].flatMap((c) =>
    [1, 2, 3, 4, 5].flatMap((k) =>
      range(1, 40).flatMap((u) =>
        range(-4, 12)
          .filter((x) => {
            const v = c ** k / u;
            return (
              c ** k <= 100 &&
              Number.isInteger(v) &&
              u < v &&
              Math.abs(u - x) <= 9 &&
              Math.abs(v - x) <= 9 &&
              -(u - x + v - x) - x > -39
            );
          })
          .map((x) => [c, k, u - x, c ** k / u - x, x]),
      ),
    ),
  ),
);
const logSum = defineHigh({
  ...logarithmic,
  id: "alg-log-equation-sum",
  title: "로그의 합 또는 차로 된 로그방정식",
  description: "하나의 로그로 모아 풀고 진수가 양수인 것만 남깁니다.",
  // [0, c, k, p, r, x] 합 · [1, c, k, p, r, x] = log_c (x+p) − log_c (x+r) = k · [2, c, a, p, r, x] = 합 = log_c (ax + ·)
  domain: () =>
    tuples([
      ...LOG_SUMS().map((v) => [0, ...v]),
      ...[2, 3, 5].flatMap((c) =>
        [1, 2, 3].flatMap((k) =>
          range(1, 9).flatMap((u) =>
            range(-6, 9)
              .filter(
                (x) =>
                  c ** k <= 9 &&
                  Math.abs(u * c ** k - x) <= 12 &&
                  Math.abs(u - x) <= 9 &&
                  oneIn(2, c, k, u, x),
              )
              .map((x) => [1, c, k, u * c ** k - x, u - x, x]),
          ),
        ),
      ),
      ...[2, 3, 5].flatMap((c) =>
        [2, 3, 5, 7].flatMap((a) =>
          range(-5, 5).flatMap((p) =>
            range(p + 1, 5).flatMap((r) =>
              range(1, 9)
                .filter((x) => {
                  const right = (x + p) * (x + r) - a * x;
                  const other = -(p + r - a) - x;
                  return (
                    x + p > 0 &&
                    right !== 0 &&
                    Math.abs(right) <= 15 &&
                    a * x + right > 0 &&
                    // 두 해가 모두 살아 있으면 큰 쪽에서 한 번만 센다.
                    other !== x &&
                    !(other > x && other + p > 0) &&
                    oneIn(5, c, a, p, r, x)
                  );
                })
                .map((x) => [2, c, a, p, r, x]),
            ),
          ),
        ),
      ),
    ]),
  prompt: ([mode, c, k, p, r, x]) =>
    both((t) => {
      const one = (e: number) => logText(c, 1, poly([1, e], t), t);
      const right =
        mode === 2
          ? logText(c, 1, poly([k, (x + p) * (x + r) - k * x], t), t)
          : String(k);
      return `${one(p)} ${mode === 1 ? "-" : "+"} ${one(r)}=${right}`;
    }, LOG_EQUATION),
  solve([mode, , k, p, r, x]) {
    if (mode < 2) return rootsAnswer([rootAt(x)]);
    // 다른 근도 진수가 모두 양수면 해다.
    const other = k - p - r - x;
    return rootsAnswer(
      other + p > 0 && other + r > 0 ? [rootAt(x), rootAt(other)] : [rootAt(x)],
    );
  },
  check: ([mode, c, k, p, r, x], answer) =>
    solvesOnGrid(readDistinctRoots(answer), (z) => {
      const [u, v] = [z + p, z + r];
      if (u < 1e-9 || v < 1e-9) return false;
      if (mode === 1) return Math.abs(lg(c, u) - lg(c, v) - k) < 1e-9;
      const right = mode === 0 ? k : lg(c, k * z + (x + p) * (x + r) - k * x);
      return Math.abs(lg(c, u) + lg(c, v) - right) < 1e-9;
    }),
});

/** log_c (x+p) 와 log_(c²) (ax+b): (x+p)² = ax + b 의 두 근 u < v */
const TWO_BASES = once(() =>
  [2, 3, 5].flatMap((c) =>
    range(-5, 5).flatMap((p) =>
      range(-6, 7).flatMap((u) =>
        range(u + 1, 9)
          .filter((v) => {
            const [a, b] = [2 * p + u + v, p * p - u * v];
            return (
              v + p > 0 &&
              u + p !== 0 &&
              a !== 0 &&
              Math.abs(a) <= 9 &&
              Math.abs(b) <= 25 &&
              oneIn(3, c, p, u, v)
            );
          })
          .map((v) => [c, p, u, v]),
      ),
    ),
  ),
);
const twoBaseSides = ([c, p, u, v]: number[], t: boolean) =>
  [
    logText(c, 1, poly([1, p], t), t),
    logText(c, 2, poly([2 * p + u + v, p * p - u * v], t), t),
  ] as const;
const logTwoBases = defineHigh({
  ...logarithmic,
  id: "alg-log-equation-two-bases",
  title: "밑이 다른 로그방정식",
  description: "밑을 같게 고쳐 진수끼리 비교하고, 진수가 양수인 것만 남깁니다.",
  domain: () => tuples(TWO_BASES()),
  prompt: (v) => both((t) => twoBaseSides(v, t).join("="), LOG_EQUATION),
  solve: ([, p, u, v]) =>
    rootsAnswer(u + p > 0 ? [rootAt(u), rootAt(v)] : [rootAt(v)]),
  check: ([c, p, u, v], answer) =>
    solvesOnGrid(readDistinctRoots(answer), (x) => {
      const [l, r] = [x + p, (2 * p + u + v) * x + p * p - u * v];
      return l > 1e-9 && r > 1e-9 && Math.abs(lg(c, l) - lg(c * c, r)) < 1e-9;
    }),
});

/** (log_c x)² − (m+n) log_c x + mn. h = 1 이면 일차항을 log_c x^(m+n) 로 적는다. */
const LOG_SQUARES = once(() =>
  [2, 3, 5, 10].flatMap((c) =>
    range(-3, 4).flatMap((m) =>
      range(m + 1, 5).flatMap((n) => {
        if (c ** n > 1000 || c ** -m > (c === 2 ? 8 : 9)) return [];
        return [[c, m, n, oneForm(Math.abs(m + n) > 1, c, m, n)]];
      }),
    ),
  ),
);
const logSquareText = ([c, m, n, h]: number[], t: boolean) => {
  const s = m + n;
  const square =
    c === 10
      ? t
        ? "\\left(\\log{x}\\right)^{2}"
        : "(log x)^2"
      : squaredLog(c, t);
  const size = Math.abs(s);
  const middle =
    s === 0
      ? ""
      : ` ${s > 0 ? "-" : "+"} ${
          h
            ? log(String(c), t ? `x^{${size}}` : `x^${size}`, t)
            : `${size === 1 ? "" : size}${log(String(c), "x", t)}`
        }`;
  return `${square}${middle}${tail(m * n)}`;
};
const powerRoot = (c: number, m: number) => rootAt(...powerPair(c, m));
/** 해가 c 의 거듭제곱인 식의 검산 — x = c^(i/12) 를 모두 넣는다. */
const solvesOnPowers = (
  answer: Parameters<typeof readDistinctRoots>[0],
  c: number,
  truth: (x: number) => boolean,
) => {
  const roots = readDistinctRoots(answer);
  if (!roots || roots.some((r) => r[1] || r[0] <= 0)) return false;
  const works = range(-120, 120).filter((i) => truth(c ** (i / 12)));
  return (
    works.length === roots.length &&
    works.every((i, at) => close(c ** (i / 12), roots[at][0] / roots[at][3]))
  );
};
const logSubstitution = defineHigh({
  ...logarithmic,
  id: "alg-log-equation-substitution",
  title: "치환하여 푸는 로그방정식",
  description: "로그를 한 문자로 놓고 이차방정식을 풉니다.",
  domain: () => tuples(LOG_SQUARES()),
  prompt: (v) => both((t) => `${logSquareText(v, t)}=0`, LOG_EQUATION),
  solve: ([c, m, n]) => rootsAnswer([powerRoot(c, m), powerRoot(c, n)]),
  check: ([c, m, n, h], answer) =>
    solvesOnPowers(answer, c, (x) => {
      const z = lg(c, x);
      const middle = h ? lg(c, x ** (m + n)) : (m + n) * z;
      return Math.abs(z * z - middle + m * n) < 1e-9;
    }),
});

const logInPower = defineHigh({
  ...logarithmic,
  id: "alg-log-equation-in-exponent",
  title: "지수에 로그가 있는 방정식",
  description: "양변에 로그를 취하여 로그에 대한 이차방정식으로 고칩니다.",
  // x^(log_c x) = c^(−mn) x^(m+n)
  domain: () =>
    tuples(
      [2, 3, 5, 10].flatMap((c) =>
        range(-3, 3).flatMap((m) =>
          range(m + 1, 5)
            .filter(
              (n) =>
                m + n >= 0 &&
                m * n !== 0 &&
                c ** n <= 1000 &&
                c ** -m <= 100 &&
                c ** Math.abs(m * n) <= 10000,
            )
            .map((n) => [c, m, n]),
        ),
      ),
    ),
  prompt: ([c, m, n]) =>
    both((t) => {
      const e = m + n;
      const x = e === 0 ? "" : e === 1 ? "x" : t ? `x^{${e}}` : `x^${e}`;
      const k = c ** Math.abs(m * n);
      const right =
        m * n < 0
          ? `${k}${x}`
          : t
            ? `\\frac{${x || 1}}{${k}}`
            : `${x || 1}/${k}`;
      return `${raised("x", log(String(c), "x", t), t)}=${right}`;
    }, LOG_EQUATION),
  solve: ([c, m, n]) => rootsAnswer([powerRoot(c, m), powerRoot(c, n)]),
  check: ([c, m, n], answer) =>
    solvesOnPowers(
      answer,
      c,
      (x) => signOf(x ** lg(c, x), c ** (-m * n) * x ** (m + n)) === 0,
    ),
});

const logRootProduct = defineHigh({
  ...logarithmic,
  id: "alg-log-equation-root-product",
  title: "로그방정식의 두 근의 곱",
  description: "치환한 이차방정식의 두 근의 합을 이용합니다.",
  // (log_c x)² − p log_c x + r = 0
  domain: () =>
    tuples(
      [2, 3, 5, 10].flatMap((c) =>
        nonzero(6).flatMap((p) =>
          nonzero(7)
            .filter((r) => {
              const D = p * p - 4 * r;
              return (
                D > 0 &&
                !Number.isInteger(Math.sqrt(D)) &&
                c ** Math.abs(p) <= 1000 &&
                oneIn(2, c, p, r)
              );
            })
            .map((r) => [c, p, r]),
        ),
      ),
    ),
  prompt: ([c, p, r]) =>
    both((t) => {
      const square =
        c === 10
          ? t
            ? "\\left(\\log{x}\\right)^{2}"
            : "(log x)^2"
          : squaredLog(c, t);
      const size = Math.abs(p);
      return `${square} ${p > 0 ? "-" : "+"} ${size === 1 ? "" : size}${log(String(c), "x", t)}${tail(r)}=0`;
    }, "다음 방정식의 두 근의 곱을 구하시오."),
  solve: ([c, p]) => numberAnswer(...powerPair(c, p)),
  check([c, p, r], answer) {
    const D = Math.sqrt(p * p - 4 * r);
    return close(numberValue(answer), c ** ((p + D) / 2) * c ** ((p - D) / 2));
  },
});

// ───────────────────────── 로그부등식 ─────────────────────────

const LOG_ASK = "부등식을 푸시오.";
/** ax + b 관계 0 의 해. */
const linearPiece = (r: number, a: number, b: number): Piece =>
  a > 0 ? ray(r, point(-b, a)) : ray(flip(r), point(b, -a));
const logSimpleInequality = defineHigh({
  ...logarithmic,
  id: "alg-log-inequality-simple",
  title: "로그의 정의로 푸는 로그부등식",
  description: "진수가 양수라는 조건과 밑의 크기를 함께 봅니다.",
  domain: () =>
    tuples(
      SIMPLE_LOGS().flatMap((v) =>
        RELATIONS.filter(
          (r) => Math.abs(v[3] / v[2]) < 39 && oneIn(3, r, ...v),
        ).map((r) => [r, ...v]),
      ),
    ),
  prompt: ([r, c, s, a, b, k]) =>
    both(
      (t) => `${logText(c, s, poly([a, b], t), t)} ${rel(r, t)} ${k}`,
      LOG_ASK,
    ),
  solve: ([r, c, s, a, b, k]) =>
    rangeAnswer(
      intersect(
        [linearPiece(2, a, b)],
        [linearPiece(s > 0 ? r : flip(r), a, b - c ** (s * k))],
      ),
    ),
  check: ([r, c, s, a, b, k], answer) =>
    agreesOnLine(answer, (x, m) => {
      const inside = a * x + b * m;
      if (inside <= 0) return false;
      const gap = lg(c, inside / m) / s - k;
      return holds(r, Math.abs(gap) < 1e-9 ? 0 : gap);
    }),
});

const logCompareInequality = defineHigh({
  ...logarithmic,
  id: "alg-log-inequality-compare",
  title: "양변의 밑이 같은 로그부등식",
  description: "두 진수가 모두 양수인 범위에서 진수끼리 비교합니다.",
  // log_(c^s) (ax + b) 관계 log_(c^s) (dx + e)
  domain: () =>
    tuples(
      RELATIONS.flatMap((r) =>
        [2, 3, 5].flatMap((c) =>
          [1, -1].flatMap((s) =>
            [1, 2, 3].flatMap((a) =>
              range(-6, 7).flatMap((b) =>
                [1, 2, -1, -2].flatMap((d) =>
                  range(-6, 9)
                    .filter((e) => {
                      if (a === d || !coprime(a, b) || !coprime(d, e))
                        return false;
                      if (!oneIn(24, r, c, s, a, b, d, e)) return false;
                      const x = q(e - b, a - d);
                      // 풀이의 끝이 조건에 묻히지 않는 것만 둔다.
                      return x[1] <= 3 && (a * x[0]) / x[1] + b > 0;
                    })
                    .map((e) => [r, c, s, a, b, d, e]),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([r, c, s, a, b, d, e]) =>
    both(
      (t) =>
        `${logText(c, s, poly([a, b], t), t)} ${rel(r, t)} ${logText(c, s, poly([d, e], t), t)}`,
      LOG_ASK,
    ),
  solve: ([r, , s, a, b, d, e]) =>
    rangeAnswer(
      intersect(intersect([linearPiece(2, a, b)], [linearPiece(2, d, e)]), [
        linearPiece(s > 0 ? r : flip(r), a - d, b - e),
      ]),
    ),
  check: ([r, c, s, a, b, d, e], answer) =>
    agreesOnLine(answer, (x, m) => {
      const [u, v] = [a * x + b * m, d * x + e * m];
      if (u <= 0 || v <= 0) return false;
      const gap = (lg(c, u) - lg(c, v)) / s;
      return holds(r, Math.abs(gap) < 1e-9 ? 0 : gap);
    }),
});

const logSumInequality = defineHigh({
  ...logarithmic,
  id: "alg-log-inequality-sum",
  title: "로그의 합으로 된 로그부등식",
  description:
    "진수의 조건과 이차부등식의 해를 함께 만족시키는 범위를 구합니다.",
  // 밑 c^s
  domain: () =>
    tuples(
      LOG_SUMS()
        .filter((v) => v[0] < 6)
        .flatMap((v) =>
          RELATIONS.flatMap((r) =>
            [1, -1]
              .filter((s) => oneIn(2, r, s, ...v))
              .map((s) => [r, s, ...v]),
          ),
        ),
    ),
  prompt: ([r, s, c, k, p, e]) =>
    both((t) => {
      const one = (n: number) => logText(c, s, poly([1, n], t), t);
      return `${one(p)} + ${one(e)} ${rel(r, t)} ${s * k}`;
    }, LOG_ASK),
  solve([r, s, , , p, e, x]) {
    const other = -(p + e) - x;
    return rangeAnswer(
      intersect(
        [ray(2, point(Math.max(-p, -e)))],
        outsideOrBetween(s > 0 ? r : flip(r), point(other), point(x)),
      ),
    );
  },
  check: ([r, s, c, k, p, e], answer) =>
    agreesOnLine(answer, (x, m) => {
      const [u, v] = [x + p * m, x + e * m];
      if (u <= 0 || v <= 0) return false;
      const gap = (lg(c, u / m) + lg(c, v / m)) / s - s * k;
      return holds(r, Math.abs(gap) < 1e-9 ? 0 : gap);
    }),
});

const logTwoBaseInequality = defineHigh({
  ...logarithmic,
  id: "alg-log-inequality-two-bases",
  title: "밑이 다른 로그부등식",
  description: "밑을 같게 고치고 진수의 조건과 함께 풉니다.",
  domain: () =>
    tuples(
      TWO_BASES()
        .flatMap((v) =>
          RELATIONS.filter((r) => oneIn(3, r, ...v)).map((r) => [r, ...v]),
        )
        .filter(([r, , p, u, v]) => {
          const [a, b] = [2 * p + u + v, p * p - u * v];
          const end = q(-b, a);
          return (
            24 % end[1] === 0 &&
            Math.abs(end[0] / end[1]) < 39 &&
            intersect(
              intersect([ray(2, point(-p))], [linearPiece(2, a, b)]),
              outsideOrBetween(r, point(u), point(v)),
            ).length > 0
          );
        }),
    ),
  prompt: ([r, ...v]) =>
    both((t) => twoBaseSides(v, t).join(` ${rel(r, t)} `), LOG_ASK),
  solve: ([r, , p, u, v]) =>
    rangeAnswer(
      intersect(
        intersect(
          [ray(2, point(-p))],
          [linearPiece(2, 2 * p + u + v, p * p - u * v)],
        ),
        outsideOrBetween(r, point(u), point(v)),
      ),
    ),
  check: ([r, c, p, u, v], answer) =>
    agreesOnLine(answer, (x, m) => {
      const [l, e] = [x + p * m, (2 * p + u + v) * x + (p * p - u * v) * m];
      if (l <= 0 || e <= 0) return false;
      const gap = lg(c, l / m) - lg(c * c, e / m);
      return holds(r, Math.abs(gap) < 1e-9 ? 0 : gap);
    }),
});

const logSubstitutionInequality = defineHigh({
  ...logarithmic,
  id: "alg-log-inequality-substitution",
  title: "치환하여 푸는 로그부등식",
  description: "로그의 범위를 구한 뒤 진수의 범위로 고칩니다.",
  domain: () =>
    tuples(
      LOG_SQUARES()
        .filter(([c, m, n]) => c ** n < 40 && 24 % c ** Math.max(0, -m) === 0)
        .flatMap((v) => RELATIONS.map((r) => [r, ...v])),
    ),
  prompt: ([r, ...v]) =>
    both((t) => `${logSquareText(v, t)} ${rel(r, t)} 0`, LOG_ASK),
  solve: ([r, c, m, n]) =>
    rangeAnswer(
      intersect(
        [ray(2, point(0))],
        outsideOrBetween(
          r,
          point(...powerPair(c, m)),
          point(...powerPair(c, n)),
        ),
      ),
    ),
  check: ([r, c, m, n], answer) =>
    agreesOnLine(answer, (x, d) => {
      if (x <= 0) return false;
      const z = lg(c, x / d);
      const v = z * z - (m + n) * z + m * n;
      return holds(r, Math.abs(v) < 1e-9 ? 0 : v);
    }),
});

export const HIGH_EXP_LOG_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  inverseFunction,
  exponentialExtrema,
  logarithmExtrema,
  exponentialQuadratic,
  logarithmQuadratic,
  composedExtrema,
  exponentialLinear,
  exponentialQuadraticExponent,
  exponentialSubstitution,
  unknownBase,
  sameExponent,
  exponentialSystem,
  rootSumType,
  exponentialLinearInequality,
  exponentialQuadraticInequality,
  exponentialSubstitutionInequality,
  logSimple,
  logSum,
  logTwoBases,
  logSubstitution,
  logInPower,
  logRootProduct,
  logSimpleInequality,
  logCompareInequality,
  logSumInequality,
  logTwoBaseInequality,
  logSubstitutionInequality,
];
