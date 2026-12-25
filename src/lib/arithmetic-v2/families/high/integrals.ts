import type { ArithmeticV2Definition } from "../../types";
import {
  both,
  close,
  coprime,
  frac,
  listed,
  numberAnswer,
  numberValue,
  poly,
  q,
  tail,
  withRo,
} from "./algebraShared";
import {
  antiderive,
  area,
  at,
  atQ,
  byHalves,
  combine,
  count,
  definite,
  derive,
  expand,
  expressionAnswer,
  functionAnswer,
  integral,
  joined,
  limit,
  near,
  over,
  piecewise,
  power,
  primitiveAnswer,
  readExpression,
  readFunction,
  samePlaces,
  slope,
  trim,
  whole,
  wrapped,
  type Coefficients,
  thin,
} from "./calculusShared";
import { defineHigh, nonzero, range, tuples, once } from "./core";
import { labelledAnswer, readLabelled } from "./solutions";

const indefinite = {
  grade: "미적분1" as const,
  strand: "적분" as const,
  unit: "부정적분",
};
const definiteUnit = { ...indefinite, unit: "정적분" };
const application = { ...indefinite, unit: "정적분의 활용" };

const CONSTANT = "(단, $C$는 적분상수)";
const FIND = `부정적분을 구하시오. ${CONSTANT}`;
const VALUE = "정적분의 값을 구하시오.";
const VALUE_OF_EXPRESSION = "식의 값을 구하시오.";
const FUNCTION = "함수 $f(x)$를 구하시오.";
const value = (name: string, x: number, y: number | string) =>
  `${name}(${x})=${y}`;
const abs = (body: string) => `|${body}|`;

// ───────────────────────── 부정적분 ─────────────────────────

const polynomial = defineHigh({
  ...indefinite,
  id: "calc-indefinite-polynomial",
  title: "다항함수의 부정적분",
  description: "항마다 차수를 하나 올리고 그 차수로 나눕니다.",
  domain: () =>
    tuples(
      [0, 0, 1, 2, 4, 8, -4].flatMap((a, i) =>
        [-6, -3, 0, 1, 2, 3, 6, 9].flatMap((b) =>
          [-8, -6, -4, -2, -1, 0, 1, 2, 3, 4, 5, 6].flatMap((c) =>
            range(-7, 7)
              .filter(
                (d) =>
                  i !== 1 &&
                  count([a, b, c]) > 0 &&
                  count([a, b, c, d]) > 1 &&
                  [a % 4, b % 3, c % 2].filter((r) => r !== 0).length < 2 &&
                  thin(3, a, b, c, d),
              )
              .map((d) => [a, b, c, d]),
          ),
        ),
      ),
    ),
  prompt: (c) => both((t) => integral(wrapped(c, t), t), FIND),
  solve: (c) => primitiveAnswer(antiderive(c)),
  // 답을 차분으로 미분해 피적분함수와 견준다.
  check(c, answer) {
    const v = readExpression(answer);
    return (
      v !== null &&
      v.constant &&
      samePlaces(
        (x) => slope((s) => at(v.c, s), x),
        (x) => at(c, x),
      )
    );
  },
});

/** 곱으로 적은 피적분함수. [0, a, b, c, d] (ax+b)(cx+d) · [1, a, b, 0, 0] (ax+b)² · [2, b, d, 0, 0] x(x+b)(x+d) · [3, b, 0, 0, 0] (x+b)(x²−bx+b²) */
const FACTORED: number[][] = [
  ...[1, 2, 3].flatMap((a) =>
    [1, 2, 3].flatMap((c) =>
      nonzero(6).flatMap((b) =>
        nonzero(6)
          .filter(
            (d) =>
              (a < c || (a === c && b < d)) &&
              coprime(a, b) &&
              coprime(c, d) &&
              thin(2, a, b, c, d),
          )
          .map((d) => [0, a, b, c, d]),
      ),
    ),
  ),
  ...[1, 2, 3].flatMap((a) =>
    nonzero(6)
      .filter((b) => coprime(a, b))
      .map((b) => [1, a, b, 0, 0]),
  ),
  ...nonzero(5).flatMap((b) =>
    nonzero(5)
      .filter((d) => b < d)
      .map((d) => [2, b, d, 0, 0]),
  ),
  ...nonzero(5).map((b) => [3, b, 0, 0, 0]),
];
const factorsOf = ([mode, a, b, c, d]: readonly number[]): Coefficients[] =>
  mode === 0
    ? [
        [a, b],
        [c, d],
      ]
    : mode === 1
      ? [
          [a, b],
          [a, b],
        ]
      : mode === 2
        ? [
            [1, 0],
            [1, a],
            [1, b],
          ]
        : [
            [1, a],
            [1, -a, a * a],
          ];
const factorsText = (v: readonly number[], t: boolean) => {
  const f = factorsOf(v);
  return v[0] === 1
    ? power(wrapped(f[0], t), 2, t)
    : f.map((c) => wrapped(c, t)).join("");
};
const valueOf = (v: readonly number[], x: number) =>
  factorsOf(v).reduce((m, c) => m * at(c, x), 1);

const expandFirst = defineHigh({
  ...indefinite,
  id: "calc-indefinite-expand",
  title: "전개하여 구하는 부정적분",
  description: "곱을 전개한 다음 항마다 적분합니다.",
  domain: () => tuples(FACTORED),
  prompt: (v) => both((t) => integral(factorsText(v, t), t), FIND),
  solve: (v) => primitiveAnswer(antiderive(expand(...factorsOf(v)))),
  check(v, answer) {
    const r = readExpression(answer);
    return (
      r !== null &&
      r.constant &&
      samePlaces(
        (x) => slope((s) => at(r.c, s), x),
        (x) => valueOf(v, x),
      )
    );
  },
});

/** [꼴, p, q] → [분자, 분모, (둘째 적분의 분자)] */
const quotientParts = ([mode, p, r]: readonly number[]): {
  top: number[];
  bottom: number[];
  minus?: number;
} =>
  mode === 0
    ? { top: expand([1, p], [1, r]), bottom: [1, p] }
    : mode === 1
      ? { top: [1, 0, 0, p ** 3], bottom: [1, p] }
      : mode === 2
        ? { top: [1, 0, 0], bottom: [1, -p], minus: p * p }
        : { top: [1, 0, 0, 0], bottom: [1, -p], minus: p ** 3 };
const cancelFirst = defineHigh({
  ...indefinite,
  id: "calc-indefinite-cancel",
  title: "약분하여 구하는 부정적분",
  description: "분자를 인수분해하여 분모와 약분한 다음 적분합니다.",
  // [0, p, r] (x+p)(x+r)/(x+p) · [1, p, 0] (x³+p³)/(x+p) · [2, p, 0] ∫x²/(x−p) − ∫p²/(x−p) · [3, p, 0] 세제곱
  domain: () =>
    tuples([
      ...nonzero(7).flatMap((p) =>
        nonzero(7)
          .filter((r) => r !== p && thin(2, p, r))
          .map((r) => [0, p, r]),
      ),
      ...nonzero(5).map((p) => [1, p, 0]),
      ...nonzero(6).map((p) => [2, p, 0]),
      ...nonzero(4).map((p) => [3, p, 0]),
    ]),
  prompt: (v) =>
    both((t) => {
      const { top, bottom, minus } = quotientParts(v);
      const den = poly(bottom, t);
      const first = integral(over(poly(top, t), den, t), t);
      if (minus === undefined) return first;
      return joined(
        first,
        -Math.sign(minus),
        integral(over(String(Math.abs(minus)), den, t), t),
        t,
      );
    }, FIND),
  solve([mode, p, r]) {
    const c =
      mode === 0
        ? [1, r]
        : mode === 1
          ? [1, -p, p * p]
          : mode === 2
            ? [1, p]
            : [1, p, p * p];
    return primitiveAnswer(antiderive(c));
  },
  // (답의 미분) × 분모 = 분자
  check(v, answer) {
    const r = readExpression(answer);
    const { top, bottom, minus = 0 } = quotientParts(v);
    return (
      r !== null &&
      r.constant &&
      samePlaces(
        (x) => slope((s) => at(r.c, s), x) * at(bottom, x),
        (x) => at(top, x) - minus,
      )
    );
  },
});

/** 적분 둘의 피적분함수. [0, s, a, b] (x+a)² ± (x+b)² · [1, −1, a, −a] (x+a)³ − (x−a)³ */
const pairText = (mode: number, a: number, t: boolean, name = "x") =>
  power(`(${poly([1, a], t, name)})`, mode + 2, t);
const COMBINED = [
  ...[1, -1].flatMap((s) =>
    nonzero(6).flatMap((a) =>
      nonzero(6)
        .filter((b) => (s > 0 ? a < b : a !== b))
        .map((b) => [0, s, a, b]),
    ),
  ),
  ...nonzero(4).map((a) => [1, -1, a, -a]),
];
const combinedValue = ([mode, s, a, b]: readonly number[], x: number): number =>
  (x + a) ** (mode + 2) + s * (x + b) ** (mode + 2);
const combinedCoefficients = ([mode, s, a, b]: readonly number[]) => {
  const raise = (c: number) =>
    expand(...Array<Coefficients>(mode + 2).fill([1, c]));
  return trim(combine(raise(a), raise(b), 1, s));
};
const combineFirst = defineHigh({
  ...indefinite,
  id: "calc-indefinite-combine",
  title: "부정적분의 합과 차",
  description: "두 적분을 하나로 묶고 식을 간단히 한 다음 적분합니다.",
  domain: () => tuples(COMBINED),
  prompt: ([mode, s, a, b]) =>
    both(
      (t) =>
        joined(
          integral(pairText(mode, a, t), t),
          s,
          integral(pairText(mode, b, t), t),
          t,
        ),
      FIND,
    ),
  solve: (v) => primitiveAnswer(antiderive(combinedCoefficients(v))),
  check(v, answer) {
    const r = readExpression(answer);
    return (
      r !== null &&
      r.constant &&
      samePlaces(
        (x) => slope((s) => at(r.c, s), x),
        (x) => combinedValue(v, x),
      )
    );
  },
});

const findIntegrand = defineHigh({
  ...indefinite,
  id: "calc-indefinite-find-integrand",
  title: "부정적분이 주어진 함수 구하기",
  description: "양변을 미분하여 함수를 구합니다.",
  // [0, A, B, D, 0] ∫f = Ax³+Bx²+Dx+C · [1, p, a, b, 0] ∫(x+p)f = …, f = ax+b
  domain: () =>
    tuples([
      ...range(-3, 4).flatMap((A) =>
        range(-6, 6).flatMap((B) =>
          range(-6, 6)
            .filter((D) => count([A, B, D]) > 1 && thin(2, A, B, D))
            .map((D) => [0, A, B, D]),
        ),
      ),
      ...nonzero(4).flatMap((p) =>
        [3, 6, -3].flatMap((a) =>
          range(-9, 9)
            .filter((b) => b !== 0 && (b + a * p) % 2 === 0)
            .map((b) => [1, p, a, b]),
        ),
      ),
    ]),
  prompt: ([mode, x, y, z]) =>
    both((t) => {
      if (mode === 0)
        return `${integral("f(x)", t)}=${poly([x, y, z, 0], t)} + C`;
      const F = antiderive(expand([1, x], [y, z])).map(([n]) => n);
      return `${integral(`(${poly([1, x], t)})f(x)`, t)}=${poly(F, t)} + C`;
    }, `다음 등식을 만족시키는 ${FUNCTION} ${CONSTANT}`),
  solve: ([mode, x, y, z]) =>
    functionAnswer(whole(mode ? [y, z] : derive([x, y, z, 0]))),
  // 답을 구적으로 적분해 우변의 차와 견준다.
  check([mode, x, y, z], answer) {
    const f = readFunction(answer);
    if (!f || f.constant) return false;
    const F = mode
      ? (s: number) => (y * s ** 3) / 3 + ((z + x * y) * s * s) / 2 + x * z * s
      : (s: number) => ((x * s + y) * s + z) * s;
    return [-3, -2, -1, 1, 2, 3].every((b) =>
      near(
        area((s) => (mode ? s + x : 1) * at(f.c, s), 0, b),
        F(b) - F(0),
      ),
    );
  },
});

const inverseOperations = defineHigh({
  ...indefinite,
  id: "calc-indefinite-and-derivative",
  title: "부정적분과 미분의 관계",
  description: "적분한 뒤 미분한 것과 미분한 뒤 적분한 것을 구별합니다.",
  // [0, …] d/dx ∫f dx · [1, …] ∫(d/dx f) dx
  domain: () =>
    tuples(
      [0, 1].flatMap((mode) =>
        range(-2, 3).flatMap((a) =>
          range(-5, 5).flatMap((b) =>
            range(-6, 6).flatMap((c) =>
              nonzero(6)
                .filter(
                  (d) => count([a, b, c]) > 0 && thin(8, mode, a, b, c, d),
                )
                .map((d) => [mode, a, b, c, d]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([mode, ...c]) =>
    both((t) => {
      const d = t ? "\\frac{d}{dx}" : "d/dx ";
      const f = `(${poly(c, t)})`;
      return mode
        ? integral(t ? `\\left\\{${d}${f}\\right\\}` : `{${d}${f}}`, t)
        : t
          ? `${d}\\left\\{${integral(f, t)}\\right\\}`
          : `${d}{${integral(f, t)}}`;
    }, `식을 간단히 하시오. ${CONSTANT}`),
  solve: ([mode, ...c]) =>
    mode ? primitiveAnswer(whole(c)) : expressionAnswer(whole(c)),
  // 미분한 뒤 적분하면 상수항이 정해지지 않고, 적분한 뒤 미분하면 그대로다.
  check([mode, ...c], answer) {
    const r = readExpression(answer);
    if (!r || r.constant !== (mode === 1)) return false;
    const lost = mode ? at(c, 0) : 0;
    return samePlaces(
      (x) => at(r.c, x) + lost,
      (x) => at(c, x),
    );
  },
});

/** f = Ax³ + Bx² + Dx + K 와 조건의 자리 p. f(p) 가 K 를 바로 주지 않게 한다. */
const CONDITIONED = once(() =>
  range(-2, 2).flatMap((A) =>
    range(-5, 5).flatMap((B) =>
      range(-6, 6).flatMap((D) =>
        range(-7, 7).flatMap((K) =>
          [-2, -1, 1, 2, 3]
            .filter(
              (p) =>
                count([A, B, D]) > 1 &&
                Math.abs(at([A, B, D, K], p)) <= 20 &&
                thin(30, A, B, D, K, p),
            )
            .map((p) => [A, B, D, K, p]),
        ),
      ),
    ),
  ),
);
const givenDerivative = (v: readonly number[], t: boolean) => [
  `f'(x)=${poly(derive(v.slice(0, 4)), t)}`,
  value("f", v[4], at(v.slice(0, 4), v[4])),
];
const initialCondition = defineHigh({
  ...indefinite,
  id: "calc-indefinite-initial-condition",
  title: "도함수와 함숫값으로 함수 구하기",
  description: "적분한 다음 함숫값으로 적분상수를 정합니다.",
  domain: () => tuples(CONDITIONED()),
  prompt: (v) =>
    both(
      (t) => listed(givenDerivative(v, t), t),
      `다음을 만족시키는 ${FUNCTION}`,
    ),
  solve: (v) => functionAnswer(whole(v.slice(0, 4))),
  check(v, answer) {
    const r = readFunction(answer);
    if (!r || r.constant) return false;
    const [A, B, D, , p] = v;
    return (
      samePlaces(
        (x) => slope((s) => at(r.c, s), x),
        (x) => 3 * A * x * x + 2 * B * x + D,
      ) && close(at(r.c, p), at(v.slice(0, 4), p))
    );
  },
});
const initialValue = defineHigh({
  ...indefinite,
  id: "calc-indefinite-other-value",
  title: "도함수와 한 함숫값으로 다른 함숫값 구하기",
  description: "적분상수를 정하여 함수를 구한 다음 함숫값을 계산합니다.",
  domain: () =>
    tuples(
      CONDITIONED().flatMap((v) =>
        [-3, -2, -1, 0, 2, 3, 4]
          .filter(
            (r) =>
              r !== v[4] &&
              Math.abs(at(v.slice(0, 4), r)) <= 60 &&
              thin(4, ...v, r),
          )
          .map((r) => [...v, r]),
      ),
    ),
  prompt: (v) =>
    both(
      (t) => listed(givenDerivative(v, t), t),
      `다음을 만족시키는 함수 $f(x)$에 대하여 $f(${v[5]})$의 값을 구하시오.`,
    ),
  solve: (v) => numberAnswer(at(v.slice(0, 4), v[5])),
  // f(r) = f(p) + ∫ₚʳ f′
  check(v, answer) {
    const [A, B, D, , p, r] = v;
    return close(
      numberValue(answer),
      at(v.slice(0, 4), p) + area((x) => 3 * A * x * x + 2 * B * x + D, p, r),
    );
  },
});

const relation = defineHigh({
  ...indefinite,
  id: "calc-indefinite-relation",
  title: "함수와 부정적분의 관계식",
  description: "관계식의 양변을 미분하여 도함수를 먼저 구합니다.",
  // F = xf − (2ax³ + bx²), F′ = f → f′ = 6ax + 2b, f = 3ax² + 2bx + K
  domain: () =>
    tuples(
      range(-2, 3).flatMap((a) =>
        range(-5, 5).flatMap((b) =>
          range(-6, 6).flatMap((K) =>
            [-1, 1, 2]
              .filter(
                (p) =>
                  count([a, b]) > 0 &&
                  Math.abs(3 * a * p * p + 2 * b * p + K) <= 30 &&
                  thin(3, a, b, K, p),
              )
              .map((p) => [a, b, K, p]),
          ),
        ),
      ),
    ),
  prompt: ([a, b, K, p]) =>
    both((t) => {
      const rest = poly([-2 * a, -b, 0, 0], t);
      return listed(
        [
          `F(x)=xf(x)${rest.startsWith("-") ? ` - ${rest.slice(1)}` : ` + ${rest}`}`,
          value("f", p, 3 * a * p * p + 2 * b * p + K),
        ],
        t,
      );
    }, `미분가능한 함수 $f(x)$의 한 부정적분 $F(x)$에 대하여 다음이 성립할 때, ${FUNCTION}`),
  solve: ([a, b, K]) => functionAnswer(whole([3 * a, 2 * b, K])),
  // 답으로 F 를 만들어 F(x) − F(0) = ∫₀ˣ f 인지 본다.
  check([a, b, K, p], answer) {
    const r = readFunction(answer);
    if (!r || r.constant) return false;
    const F = (x: number) => x * at(r.c, x) - 2 * a * x ** 3 - b * x * x;
    return (
      [-2, -1, 1, 2, 3].every((x) =>
        near(
          area((s) => at(r.c, s), 0, x),
          F(x) - F(0),
        ),
      ) && close(at(r.c, p), 3 * a * p * p + 2 * b * p + K)
    );
  },
});

// ───────────────────────── 정적분 ─────────────────────────

const tidy = ([n, d]: readonly number[], top = 200, bottom = 6) =>
  Math.abs(n) <= top && d <= bottom;
const answerOf = (v: readonly [number, number]) => numberAnswer(...v);

const definitePolynomial = defineHigh({
  ...definiteUnit,
  id: "calc-definite-polynomial",
  title: "다항함수의 정적분",
  description: "부정적분에 위끝과 아래끝을 차례로 대입하여 뺍니다.",
  // [x³, x², x, 상수, 아래끝, 위끝]
  domain: () =>
    tuples(
      [0, 0, 4, 2, -4].flatMap((a, i) =>
        [-6, -3, 0, 1, 3, 6].flatMap((b) =>
          [-6, -4, -2, -1, 0, 1, 2, 4, 6].flatMap((c) =>
            range(-5, 5).flatMap((d) =>
              range(-2, 3).flatMap((low) =>
                range(-1, 4)
                  .filter(
                    (high) =>
                      i !== 1 &&
                      high !== low &&
                      // 대칭인 구간은 따로 다룬다.
                      low !== -high &&
                      (high > low || thin(5, a, b, c, d)) &&
                      count([a, b, c]) > 0 &&
                      count([a, b, c, d]) > 1 &&
                      tidy(definite([a, b, c, d], low, high), 90) &&
                      thin(12, a, b, c, d, low, high),
                  )
                  .map((high) => [a, b, c, d, low, high]),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: (v) =>
    both((t) => integral(wrapped(v.slice(0, 4), t), t, [v[4], v[5]]), VALUE),
  solve: (v) => answerOf(definite(v.slice(0, 4), v[4], v[5])),
  // 구적으로 다시 구한다.
  check: (v, answer) =>
    close(
      numberValue(answer),
      area((x) => at(v.slice(0, 4), x), v[4], v[5]),
    ),
});

const definiteExpand = defineHigh({
  ...definiteUnit,
  id: "calc-definite-expand",
  title: "전개하여 구하는 정적분",
  description: "곱을 전개한 다음 정적분의 값을 구합니다.",
  domain: () =>
    tuples(
      FACTORED.flatMap((v) =>
        range(-2, 2).flatMap((low) =>
          range(low + 1, 4)
            .filter(
              (high) =>
                tidy(definite(expand(...factorsOf(v)), low, high), 150) &&
                thin(v[0] === 0 ? 5 : 2, ...v, low, high),
            )
            .map((high) => [...v, low, high]),
        ),
      ),
    ),
  prompt: (v) =>
    both((t) => integral(factorsText(v, t), t, [v[5], v[6]]), VALUE),
  solve: (v) => answerOf(definite(expand(...factorsOf(v)), v[5], v[6])),
  check: (v, answer) =>
    close(
      numberValue(answer),
      area((x) => valueOf(v, x), v[5], v[6]),
    ),
});

const definiteCombine = defineHigh({
  ...definiteUnit,
  id: "calc-definite-combine",
  title: "구간이 같은 정적분의 합과 차",
  description: "구간이 같은 두 정적분을 하나로 묶습니다.",
  // […꼴, 아래끝, 위끝, 둘째 적분의 문자(0 x · 1 t)]
  domain: () =>
    tuples(
      COMBINED.flatMap((v) =>
        range(-2, 2).flatMap((low) =>
          range(low + 1, 4).flatMap((high) =>
            [0, 1]
              .filter(
                (letter) =>
                  tidy(definite(combinedCoefficients(v), low, high), 200) &&
                  thin(v[0] ? 2 : 7, ...v, low, high, letter),
              )
              .map((letter) => [...v, low, high, letter]),
          ),
        ),
      ),
    ),
  prompt: ([mode, s, a, b, low, high, letter]) =>
    both((t) => {
      const name = letter ? "t" : "x";
      return joined(
        integral(pairText(mode, a, t), t, [low, high]),
        s,
        integral(pairText(mode, b, t, name), t, [low, high], name),
        t,
      );
    }, VALUE_OF_EXPRESSION),
  solve: (v) =>
    answerOf(definite(combinedCoefficients(v.slice(0, 4)), v[4], v[5])),
  check: ([mode, s, a, b, low, high], answer) =>
    close(
      numberValue(answer),
      area((x) => (x + a) ** (mode + 2), low, high) +
        s * area((x) => (x + b) ** (mode + 2), low, high),
    ),
});

const joinIntervals = defineHigh({
  ...definiteUnit,
  id: "calc-definite-join-intervals",
  title: "구간이 이어진 정적분",
  description: "같은 함수의 정적분은 이어진 구간을 하나로 합칩니다.",
  // [0, …] ∫ₐᵇ + ∫ᵇᶜ = ∫ₐᶜ · [1, …] ∫ₐᶜ − ∫ᵇᶜ = ∫ₐᵇ. 계수 셋 · a · b · c
  domain: () =>
    tuples(
      [0, 1].flatMap((mode) =>
        [0, 3, 6].flatMap((A) =>
          [-4, -2, 0, 2, 4, 6].flatMap((B) =>
            range(-4, 5).flatMap((D) =>
              range(-2, 1).flatMap((a) =>
                range(a + 1, 5).flatMap((b) =>
                  range(b + 1, 7)
                    .filter(
                      (c) =>
                        count([A, B]) > 0 &&
                        count([A, B, D]) > 1 &&
                        tidy(definite([A, B, D], a, mode ? b : c), 100, 1) &&
                        Math.abs(b) > 1 &&
                        thin(11, mode, A, B, D, a, b, c),
                    )
                    .map((c) => [mode, A, B, D, a, b, c]),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([mode, A, B, D, a, b, c]) =>
    both((t) => {
      const f = wrapped([A, B, D], t);
      return joined(
        integral(f, t, mode ? [a, c] : [a, b]),
        mode ? -1 : 1,
        integral(f, t, [b, c]),
        t,
      );
    }, VALUE_OF_EXPRESSION),
  solve: ([mode, A, B, D, a, b, c]) =>
    answerOf(definite([A, B, D], a, mode ? b : c)),
  // 두 적분을 따로 구해 더하거나 뺀다.
  check([mode, A, B, D, a, b, c], answer) {
    const f = (x: number) => (A * x + B) * x + D;
    return close(
      numberValue(answer),
      area(f, a, mode ? c : b) + (mode ? -1 : 1) * area(f, b, c),
    );
  },
});

const symmetric = defineHigh({
  ...definiteUnit,
  id: "calc-definite-symmetric",
  title: "대칭인 구간에서의 정적분",
  description:
    "차수가 홀수인 항의 정적분은 0이고, 짝수인 항은 0부터 적분하여 2배 합니다.",
  // [x⁵, x⁴, x³, x², x, 상수, 끝]
  domain: () =>
    tuples(
      [0, 1, -2, 6].flatMap((e5) =>
        [0, 5, -5].flatMap((e4) =>
          [0, 2, -4, 7].flatMap((e3) =>
            [-6, -3, 0, 3, 6].flatMap((e2) =>
              [-5, 0, 1, 3, 8].flatMap((e1) =>
                range(-4, 5).flatMap((e0) =>
                  [1, 2, 3]
                    .filter(
                      (a) =>
                        count([e5, e3, e1]) > 0 &&
                        count([e4, e2, e0]) > 0 &&
                        count([e5, e4, e3, e2, e1, e0]) < 5 &&
                        count([e5, e4, e3, e2, e1, e0]) > 2 &&
                        tidy(definite([e5, e4, e3, e2, e1, e0], -a, a), 120) &&
                        thin(8, e5, e4, e3, e2, e1, e0, a),
                    )
                    .map((a) => [e5, e4, e3, e2, e1, e0, a]),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: (v) =>
    both((t) => integral(wrapped(v.slice(0, 6), t), t, [-v[6], v[6]]), VALUE),
  solve([, e4, , e2, , e0, a]) {
    const [n, d] = definite([e4, 0, e2, 0, e0], 0, a);
    return numberAnswer(2 * n, d);
  },
  check: (v, answer) =>
    close(
      numberValue(answer),
      area((x) => at(v.slice(0, 6), x), -v[6], v[6]),
    ),
});

/** 부호가 바뀌는 자리에서 나누어 더한 |f| 의 정적분. */
const splitAt = (
  c: Coefficients,
  low: number,
  high: number,
  roots: number[],
) => {
  // 자리는 1/2 의 배수라 두 배한 정수로 다룬다.
  const cuts = [low, ...roots.filter((r) => r > low && r < high), high];
  const F = antiderive(c);
  return cuts.slice(1).reduce((sum, b, i) => {
    const [u, v] = [atQ(F, q(2 * b, 2)), atQ(F, q(2 * cuts[i], 2))];
    const d = q(u[0] * v[1] - v[0] * u[1], u[1] * v[1]);
    return q(sum[0] * d[1] + Math.abs(d[0]) * sum[1], sum[1] * d[1]);
  }, q(0));
};
/** 이차식(또는 일차식)의 근. 1/2 눈금 위에 있는 것만 쓴다. */
const halfRoots = (c: Coefficients) =>
  range(-20, 20)
    .map((i) => i / 2)
    .filter((x) => at(c, x) === 0);

const absolute = defineHigh({
  ...definiteUnit,
  id: "calc-definite-absolute",
  title: "절댓값이 있는 함수의 정적분",
  description: "절댓값 안의 부호가 바뀌는 곳에서 구간을 나눕니다.",
  // [이차, 일차, 상수, 아래끝, 위끝]
  domain: () =>
    tuples([
      ...[1, 2].flatMap((k) =>
        range(-4, 6).flatMap((m) =>
          range(-3, 2).flatMap((low) =>
            range(low + 2, 6)
              .filter(
                (high) =>
                  coprime(k, m) &&
                  m / k > low &&
                  m / k < high &&
                  thin(2, k, m, low, high),
              )
              .map((high) => [0, k, -m || 0, low, high]),
          ),
        ),
      ),
      ...[1, 3].flatMap((k) =>
        range(-3, 3).flatMap((p) =>
          range(p + 1, 5).flatMap((r) =>
            range(-3, 3).flatMap((low) =>
              range(low + 1, 5)
                .filter(
                  (high) =>
                    ((p > low && p < high) || (r > low && r < high)) &&
                    thin(3, k, p, r, low, high),
                )
                .map((high) => [
                  k,
                  -k * (p + r) || 0,
                  k * p * r || 0,
                  low,
                  high,
                ]),
            ),
          ),
        ),
      ),
    ]),
  prompt: ([a, b, c, low, high]) =>
    both((t) => integral(abs(poly([a, b, c], t)), t, [low, high]), VALUE),
  solve([a, b, c, low, high]) {
    const f = trim([a, b, c]);
    return answerOf(splitAt(f, low, high, halfRoots(f)));
  },
  check: ([a, b, c, low, high], answer) =>
    close(
      numberValue(answer),
      byHalves((x) => Math.abs((a * x + b) * x + c), low, high),
    ),
});

const piecewiseIntegral = defineHigh({
  ...definiteUnit,
  id: "calc-definite-piecewise",
  title: "구간마다 다르게 정의된 함수의 정적분",
  description: "식이 바뀌는 곳에서 구간을 나누어 더합니다.",
  // 왼쪽 px+q, 오른쪽 ax²+bx+c, 경계 m, 아래끝, 위끝. 경계에서 이어진다.
  domain: () =>
    tuples(
      range(-3, 3).flatMap((p) =>
        range(-5, 5).flatMap((k) =>
          [0, 3, -3, 6].flatMap((a) =>
            [-4, -2, 0, 2, 4].flatMap((b) =>
              [0, 1, 2].flatMap((m) =>
                [1, 2].flatMap((left) =>
                  [1, 2]
                    .filter(
                      (right) =>
                        count([p, k]) > 0 &&
                        count([a, b]) > 0 &&
                        !(a === 0 && b === p) &&
                        Math.abs(p * m + k - a * m * m - b * m) <= 9 &&
                        thin(20, p, k, a, b, m, left, right),
                    )
                    .map((right) => [
                      p,
                      k,
                      a,
                      b,
                      p * m + k - a * m * m - b * m,
                      m,
                      m - left,
                      m + right,
                    ]),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([p, k, a, b, c, m, low, high]) =>
    both(
      (t) =>
        piecewise(
          [
            [poly([p, k], t), 0, m],
            [poly([a, b, c], t), 3, m],
          ],
          t,
        ),
      `함수 $f(x)$가 다음과 같을 때, $${integral("f(x)", true, [low, high])}$의 값을 구하시오.`,
    ),
  solve([p, k, a, b, c, m, low, high]) {
    const [u, v] = [definite([p, k], low, m), definite([a, b, c], m, high)];
    return numberAnswer(u[0] * v[1] + v[0] * u[1], u[1] * v[1]);
  },
  check: ([p, k, a, b, c, m, low, high], answer) =>
    close(
      numberValue(answer),
      area((x) => p * x + k, low, m) +
        area((x) => (a * x + b) * x + c, m, high),
    ),
});

const findBound = defineHigh({
  ...definiteUnit,
  id: "calc-definite-find-constant",
  title: "정적분의 값으로 미지수 구하기",
  description: "정적분을 계산하여 미지수에 대한 방정식을 세웁니다.",
  // [0, b, a, 0, 0] ∫₀ᵃ(2x+b)dx = a²+ba, a > 0 · [1, A, a, low, high] ∫(Ax²+ax)dx · [2, …] ∫(Ax²+a)dx
  domain: () =>
    tuples([
      ...nonzero(8).flatMap((b) =>
        range(1, 9)
          .filter((a) => a + b > 0)
          .map((a) => [0, b, a, 0, 0]),
      ),
      ...[1, 2].flatMap((mode) =>
        [3, 6, -3].flatMap((A) =>
          nonzero(7).flatMap((a) =>
            range(-2, 1).flatMap((low) =>
              range(low + 1, 3)
                .filter(
                  (high) =>
                    high !== -low &&
                    (mode === 2 ||
                      (high * high - low * low) % 2 === 0 ||
                      a % 2 === 0) &&
                    thin(3, mode, A, a, low, high),
                )
                .map((high) => [mode, A, a, low, high]),
            ),
          ),
        ),
      ),
    ]),
  prompt: ([mode, A, a, low, high]) =>
    both(
      (t) => {
        if (mode === 0)
          return `${integral(`(${poly([2, A], t)})`, t, [0, "a"])}=${a * a + A * a}`;
        const body = `${poly([A, 0, 0], t)} + a${mode === 1 ? "x" : ""}`;
        const [n, d] = definite(mode === 1 ? [A, a, 0] : [A, 0, a], low, high);
        return `${integral(`(${body})`, t, [low, high])}=${frac(n, d, t)}`;
      },
      mode
        ? "다음 등식을 만족시키는 상수 $a$의 값을 구하시오."
        : "다음 등식을 만족시키는 양수 $a$의 값을 구하시오.",
    ),
  solve: ([, , a]) => numberAnswer(a),
  check([mode, A, a, low, high], answer) {
    const x = numberValue(answer);
    if (mode === 0)
      return (
        x > 0 &&
        near(
          area((s) => 2 * s + A, 0, x),
          a * a + A * a,
        )
      );
    const f = (k: number) => (s: number) =>
      A * s * s + (mode === 1 ? k * s : k);
    return near(area(f(x), low, high), area(f(a), low, high));
  },
});

const properties = defineHigh({
  ...definiteUnit,
  id: "calc-definite-properties",
  title: "정적분의 성질",
  description: "구간을 나누거나 합치고, 상수배와 합을 따로 계산합니다.",
  // [0, a, b, c, P, Q] ∫ₐᶜf=P, ∫ᵇᶜf=Q → ∫ₐᵇf · [1, a, b, P, Q, m, n] ∫f=P, ∫g=Q → ∫{mf+ng} · [2, a, b, P, m, n] ∫f=P → ∫{f+2mx+n}
  domain: () =>
    tuples([
      ...range(-2, 1).flatMap((a) =>
        range(a + 1, 4).flatMap((b) =>
          range(b + 1, 6).flatMap((c) =>
            range(-9, 12).flatMap((P) =>
              nonzero(9)
                .filter((Q) => thin(40, a, b, c, P, Q))
                .map((Q) => [0, a, b, c, P, Q, 0]),
            ),
          ),
        ),
      ),
      ...range(-2, 1).flatMap((a) =>
        range(a + 1, 4).flatMap((b) =>
          nonzero(8).flatMap((P) =>
            nonzero(8).flatMap((Q) =>
              [2, 3, 4].flatMap((m) =>
                [-3, -2, -1, 2, 3]
                  .filter((n) => thin(90, a, b, P, Q, m, n))
                  .map((n) => [1, a, b, P, Q, m, n]),
              ),
            ),
          ),
        ),
      ),
      ...range(-2, 1).flatMap((a) =>
        range(a + 1, 4).flatMap((b) =>
          nonzero(9).flatMap((P) =>
            nonzero(3).flatMap((m) =>
              range(-4, 4)
                .filter((n) => thin(16, a, b, P, m, n))
                .map((n) => [2, a, b, P, m, n, 0]),
            ),
          ),
        ),
      ),
    ]),
  prompt([mode, a, b, ...r]) {
    const one = (name: string, x: number, y: number, k: number, t: boolean) =>
      `${integral(`${name}(x)`, t, [x, y])}=${k}`;
    const [P, y, z, w] = r;
    const given = (t: boolean) =>
      mode === 0
        ? [one("f", a, P, y, t), one("f", b, P, z, t)]
        : mode === 1
          ? [one("f", a, b, P, t), one("g", a, b, y, t)]
          : [one("f", a, b, P, t)];
    const body =
      mode === 0
        ? "f(x)"
        : mode === 1
          ? `\\{${z}f(x) ${w < 0 ? "-" : "+"} ${Math.abs(w) === 1 ? "" : Math.abs(w)}g(x)\\}`
          : `\\{f(x) ${y < 0 ? "-" : "+"} ${2 * Math.abs(y)}x${tail(z)}\\}`;
    return both(
      (t) => listed(given(t), t),
      // 구할 적분을 첫 줄에 둔다 — 마지막 줄에 오면 아래 식의 위끝과 맞닿는다.
      `실수 전체의 집합에서 연속인 ${mode === 1 ? "두 함수 $f(x)$, $g(x)$" : "함수 $f(x)$"}가 다음을 만족시킬 때, $${integral(body, true, [a, b])}$의 값을 구하시오.`,
    );
  },
  solve([mode, a, b, ...r]) {
    if (mode === 0) return numberAnswer(r[1] - r[2]);
    if (mode === 1) return numberAnswer(r[2] * r[0] + r[3] * r[1]);
    return numberAnswer(r[0] + r[1] * (b * b - a * a) + r[2] * (b - a));
  },
  // 조건에 맞는 함수를 하나 만들어 실제로 적분한다.
  check([mode, a, b, ...r], answer) {
    const got = numberValue(answer);
    if (mode === 0) {
      const [c, P, Q] = r;
      const [right, left] = [Q / (c - b), (P - Q) / (b - a)];
      return (
        close(left * (b - a) + right * (c - b), P) &&
        close(
          got,
          area(() => left, a, b),
        )
      );
    }
    const f = r[0] / (b - a);
    if (mode === 1) {
      const g = r[1] / (b - a);
      return close(
        got,
        area(() => r[2] * f + r[3] * g, a, b),
      );
    }
    return close(
      got,
      area((x) => f + 2 * r[1] * x + r[2], a, b),
    );
  },
});

const selfReference = defineHigh({
  ...definiteUnit,
  id: "calc-definite-self-reference",
  title: "정적분을 포함한 등식으로 함수 구하기",
  description: "정적분은 상수이므로 한 문자로 놓고 구합니다.",
  // f = ax² + bx + c∫f, K = S/(1 − c(high − low))
  domain: () =>
    tuples(
      [0, 3, 6, -3, 1].flatMap((a) =>
        [-4, -2, 0, 2, 4, 6].flatMap((b) =>
          [1, 2, 3, -1, -2].flatMap((c) =>
            [0, 0, 1, -1].flatMap((low, i) =>
              [1, 2, 3]
                .filter((high) => {
                  const m = 1 - c * (high - low);
                  if (i === 1 || high <= low || m === 0 || count([a, b]) === 0)
                    return false;
                  const S = definite([a, b, 0], low, high);
                  const K = q(S[0] * c, S[1] * m);
                  return K[0] !== 0 && K[1] <= 3 && Math.abs(K[0]) <= 60;
                })
                .map((high) => [a, b, c, low, high]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([a, b, c, low, high]) =>
    both((t) => {
      const k = Math.abs(c) === 1 ? "" : String(Math.abs(c));
      return `f(x)=${poly([a, b, 0], t)} ${c < 0 ? "-" : "+"} ${k}${integral("f(t)", t, [low, high], "t")}`;
    }, `다음 등식을 만족시키는 ${FUNCTION}`),
  solve([a, b, c, low, high]) {
    const S = definite([a, b, 0], low, high);
    return functionAnswer([
      q(a),
      q(b),
      q(S[0] * c, S[1] * (1 - c * (high - low))),
    ]);
  },
  // 답을 실제로 적분해 등식에 넣는다.
  check([a, b, c, low, high], answer) {
    const r = readFunction(answer);
    if (!r || r.constant) return false;
    const K = area((s) => at(r.c, s), low, high);
    return samePlaces(
      (x) => at(r.c, x),
      (x) => a * x * x + b * x + c * K,
    );
  },
});

const definedByIntegral = defineHigh({
  ...definiteUnit,
  id: "calc-definite-defined-function",
  title: "정적분으로 정의된 함수",
  description: "양변을 미분하여 함수를 구합니다.",
  // ∫ₐˣ f = Ax³ + Bx² + Dx + (맞춘 상수)
  domain: () =>
    tuples(
      range(-2, 3).flatMap((A) =>
        range(-5, 5).flatMap((B) =>
          range(-6, 6).flatMap((D) =>
            range(-2, 3)
              .filter(
                (a) =>
                  a !== 0 &&
                  count([A, B]) > 0 &&
                  count([A, B, D]) > 1 &&
                  Math.abs(at([A, B, D, 0], a)) <= 30 &&
                  thin(3, A, B, D, a),
              )
              .map((a) => [A, B, D, a]),
          ),
        ),
      ),
    ),
  prompt: ([A, B, D, a]) =>
    both(
      (t) =>
        `${integral("f(t)", t, [a, "x"], "t")}=${poly([A, B, D, -at([A, B, D, 0], a)], t)}`,
      `모든 실수 $x$에 대하여 다음 등식을 만족시키는 다항${FUNCTION}`,
    ),
  solve: ([A, B, D]) => functionAnswer(whole(derive([A, B, D, 0]))),
  check([A, B, D, a], answer) {
    const r = readFunction(answer);
    if (!r || r.constant) return false;
    const F = (x: number) => ((A * x + B) * x + D) * x;
    return [-3, -2, -1, 0, 1, 2, 3, 4].every((x) =>
      near(
        area((s) => at(r.c, s), a, x),
        F(x) - F(a),
      ),
    );
  },
});

const definedConstant = defineHigh({
  ...definiteUnit,
  id: "calc-definite-defined-constant",
  title: "정적분으로 정의된 함수에서 미지수 구하기",
  description: "위끝과 아래끝이 같아지는 값을 대입하여 미지수를 먼저 구합니다.",
  // ∫ₚˣ f = Ax³ + ax² + Dx + E (꼴 0) 또는 Ax³ + Bx² + ax + E (꼴 1). 끝에 f(r) 을 묻는다.
  domain: () =>
    tuples(
      [0, 1].flatMap((mode) =>
        [1, 2, -1].flatMap((A) =>
          range(-5, 5).flatMap((k) =>
            range(-6, 6).flatMap((m) =>
              [-2, -1, 1, 2].flatMap((p) =>
                range(-1, 3)
                  .filter(
                    (r) =>
                      k !== 0 &&
                      Math.abs(at(mode ? [A, m, k, 0] : [A, k, m, 0], p)) <=
                        20 &&
                      r !== 0 &&
                      thin(18, mode, A, k, m, p, r),
                  )
                  .map((r) => [mode, A, k, m, p, r]),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([mode, A, k, m, p, r]) =>
    both((t) => {
      const E = -at(mode ? [A, m, k, 0] : [A, k, m, 0], p);
      const cube = poly([A, 0, 0, 0], t);
      const later = (c: Coefficients) => {
        const s = poly(c, t);
        return s === "0"
          ? ""
          : s.startsWith("-")
            ? ` - ${s.slice(1)}`
            : ` + ${s}`;
      };
      const right = mode
        ? `${cube}${later([m, 0, 0])} + ax${tail(E)}`
        : `${cube} + a${t ? "x^{2}" : "x^2"}${later([m, 0])}${tail(E)}`;
      return `${integral("f(t)", t, [p, "x"], "t")}=${right}`;
    }, `다항함수 $f(x)$가 모든 실수 $x$에 대하여 다음 등식을 만족시킬 때, $f(${r})$의 값을 구하시오. (단, $a$는 상수)`),
  solve: ([mode, A, k, m, , r]) =>
    numberAnswer(at(derive(mode ? [A, m, k, 0] : [A, k, m, 0]), r)),
  // 우변에 x = p 를 넣어 0 이 되는 a 를 하나씩 찾고, 차분으로 미분한다.
  check([mode, A, k, m, p, r], answer) {
    const E = -at(mode ? [A, m, k, 0] : [A, k, m, 0], p);
    const right = (a: number) => (x: number) =>
      A * x ** 3 + (mode ? m * x * x + a * x : a * x * x + m * x) + E;
    const found = range(-20, 20).filter((a) => right(a)(p) === 0);
    return (
      found.length === 1 &&
      close(numberValue(answer), slope(right(found[0]), r))
    );
  },
});

const integralLimit = defineHigh({
  ...definiteUnit,
  id: "calc-definite-limit",
  title: "정적분으로 정의된 함수의 극한",
  description: "부정적분의 미분계수로 고쳐 구합니다.",
  // [0, a, …] 1/(x−a) ∫ₐˣ · [1, a, k, …] 1/h ∫ₐ^(a+kh) · [2, a, …] 1/(x²−a²) ∫ₐˣ. 계수 셋
  domain: () =>
    tuples(
      [0, 1, 2].flatMap((mode) =>
        [1, 2, 3, -1, -2].flatMap((a) =>
          (mode === 1 ? [1, 2, 3, -1, -2] : [1]).flatMap((k) =>
            range(-2, 3).flatMap((A) =>
              range(-5, 5).flatMap((B) =>
                range(-6, 6)
                  .filter(
                    (D) =>
                      count([A, B]) > 0 &&
                      count([A, B, D]) > 1 &&
                      at([A, B, D], a) !== 0 &&
                      Math.abs(at([A, B, D], a)) <= 30 &&
                      thin(mode === 1 ? 24 : 6, mode, a, k, A, B, D),
                  )
                  .map((D) => [mode, a, k, A, B, D]),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([mode, a, k, A, B, D]) =>
    both((t) => {
      if (mode === 1) {
        const end = `${a} ${k < 0 ? "-" : "+"} ${Math.abs(k) === 1 ? "" : Math.abs(k)}h`;
        return limit(
          "0",
          `${over("1", "h", t)}${integral(wrapped([A, B, D], t), t, [a, end])}`,
          t,
          "h",
        );
      }
      const den = poly(mode ? [1, 0, -a * a] : [1, -a], t);
      return limit(
        String(a),
        `${over("1", den, t)}${integral(wrapped([A, B, D], t, "t"), t, [a, "x"], "t")}`,
        t,
      );
    }, "극한값을 구하시오."),
  solve([mode, a, k, A, B, D]) {
    const f = at([A, B, D], a);
    return mode === 1
      ? numberAnswer(k * f)
      : numberAnswer(f, mode === 2 ? 2 * a : 1);
  },
  // 양쪽에서 아주 가까운 값의 평균과 견준다.
  check([mode, a, k, A, B, D], answer) {
    const f = (x: number) => (A * x + B) * x + D;
    const e = 1e-4;
    const side = (h: number) =>
      mode === 1
        ? area(f, a, a + k * h) / h
        : area(f, a, a + h) / (mode === 2 ? (a + h) ** 2 - a * a : h);
    return near(numberValue(answer), (side(e) + side(-e)) / 2, 1e-6);
  },
});

const EXTREMA = ["극댓값", "극솟값"];
const integralExtrema = defineHigh({
  ...definiteUnit,
  id: "calc-definite-extrema",
  title: "정적분으로 정의된 함수의 극값",
  description: "미분하여 도함수의 부호가 바뀌는 곳을 찾습니다.",
  // f = ∫ₛˣ k(t−p)(t−r)dt, p < r
  domain: () =>
    tuples(
      [3, 6, -3, -6, 1].flatMap((k) =>
        range(-4, 3).flatMap((p) =>
          range(p + 1, 5).flatMap((r) =>
            [-1, 0, 0, 1].flatMap((s, i) => {
              const c = expand([k], [1, -p], [1, -r]);
              return i !== 2 &&
                tidy(definite(c, s, p), 130) &&
                tidy(definite(c, s, r), 130)
                ? [[k, p, r, s]]
                : [];
            }),
          ),
        ),
      ),
    ),
  prompt: ([k, p, r, s]) =>
    both(
      (t) =>
        `f(x)=${integral(wrapped(expand([k], [1, -p], [1, -r]), t, "t"), t, [s, "x"], "t")}`,
      "함수 $f(x)$의 극댓값과 극솟값을 차례로 구하시오.",
    ),
  solve([k, p, r, s]) {
    const c = expand([k], [1, -p], [1, -r]);
    const [u, v] = [definite(c, s, p), definite(c, s, r)];
    return labelledAnswer(EXTREMA, k > 0 ? [u, v] : [v, u]);
  },
  // 1/2 눈금에서 이웃보다 크거나 작은 곳을 찾는다. 극값은 모두 눈금 위에 있다.
  check([k, p, r, s], answer) {
    const v = readLabelled(answer, EXTREMA);
    if (!v) return false;
    const f = (x: number) => area((t) => k * (t - p) * (t - r), s, x);
    const grid = range(-14, 14).map((i) => i / 2);
    const peak = (sign: number) =>
      grid.filter(
        (x) =>
          sign * (f(x) - f(x - 0.25)) > 1e-9 &&
          sign * (f(x) - f(x + 0.25)) > 1e-9,
      );
    const [high, low] = [peak(1), peak(-1)];
    return (
      high.length === 1 &&
      low.length === 1 &&
      close(f(high[0]), v[0][0] / v[0][1]) &&
      close(f(low[0]), v[1][0] / v[1][1])
    );
  },
});

// ───────────────────────── 정적분의 활용 ─────────────────────────

const curve = (c: Coefficients, t: boolean) => `y=${poly(c, t)}`;
const regionOf = (what: string) => `${what} 둘러싸인 도형의 넓이를 구하시오.`;
/** 두 근 사이 k(x−p)(x−r) 의 넓이. */
const lens = (k: number, width: number) =>
  numberAnswer(Math.abs(k) * width ** 3, 6);

const parabolaArea = defineHigh({
  ...application,
  id: "calc-area-parabola",
  title: "이차함수의 그래프와 x축 사이의 넓이",
  description:
    "x축과 만나는 두 점 사이에서 적분하고, x축 아래이면 부호를 바꿉니다.",
  domain: () =>
    tuples(
      [1, -1, 2, -2, 3, -3].flatMap((k) =>
        range(-6, 5).flatMap((p) =>
          range(p + 1, Math.min(p + 7, 7))
            .filter(
              (r) =>
                Math.abs(k * p * r) <= 24 && (Math.abs(k) === 1 || r - p <= 4),
            )
            .map((r) => [k, p, r]),
        ),
      ),
    ),
  prompt: ([k, p, r]) =>
    both(
      (t) => curve(expand([k], [1, -p], [1, -r]), t),
      regionOf("다음 곡선과 $x$축으로"),
    ),
  solve: ([k, p, r]) => lens(k, r - p),
  check([k, p, r], answer) {
    const c = expand([k], [1, -p], [1, -r]);
    const roots = halfRoots(c);
    return (
      roots.length === 2 &&
      close(
        numberValue(answer),
        byHalves((x) => Math.abs(at(c, x)), roots[0], roots[1]),
      )
    );
  },
});

const stripArea = defineHigh({
  ...application,
  id: "calc-area-interval",
  title: "곡선과 x축 및 두 직선 사이의 넓이",
  description: "그래프가 x축 아래에 있는 부분은 부호를 바꾸어 더합니다.",
  // [세제곱, 제곱, 일차, 상수, 아래끝, 위끝]
  domain: () =>
    tuples([
      ...[1, -1, 3].flatMap((k) =>
        range(-3, 3).flatMap((p) =>
          range(p + 1, 5).flatMap((r) =>
            range(-3, 3).flatMap((low) =>
              range(low + 1, 5)
                .filter(
                  (high) =>
                    // 구간 안에서 부호가 바뀐다.
                    ((p > low && p < high) || (r > low && r < high)) &&
                    thin(4, k, p, r, low, high),
                )
                .map((high) => [
                  0,
                  k,
                  -k * (p + r) || 0,
                  k * p * r || 0,
                  low,
                  high,
                ]),
            ),
          ),
        ),
      ),
      ...[1, 4, 2].flatMap((k) =>
        range(-3, -1).flatMap((low) =>
          range(1, 3).map((high) => [k, 0, 0, 0, low, high]),
        ),
      ),
    ]),
  prompt: (v) =>
    both(
      (t) => curve(v.slice(0, 4), t),
      regionOf(
        `다음 곡선과 $x$축 및 두 직선 $x=${v[4]}$, $x=${v[5]}$${withRo(v[5])}`,
      ),
    ),
  solve(v) {
    const f = trim(v.slice(0, 4));
    return answerOf(splitAt(f, v[4], v[5], halfRoots(f)));
  },
  check: (v, answer) =>
    close(
      numberValue(answer),
      byHalves((x) => Math.abs(at(v.slice(0, 4), x)), v[4], v[5]),
    ),
});

const cubicArea = defineHigh({
  ...application,
  id: "calc-area-cubic",
  title: "삼차함수의 그래프와 x축 사이의 넓이",
  description: "x축과 만나는 세 점을 기준으로 구간을 둘로 나눕니다.",
  // k(x−p)(x−m)(x−r)
  domain: () =>
    tuples(
      [1, -1, 2].flatMap((k) =>
        range(-4, 1).flatMap((p) =>
          range(p + 1, 3).flatMap((m) =>
            range(m + 1, 5)
              .filter(
                (r) =>
                  r - p <= 6 &&
                  (k !== 2 || r - p <= 4) &&
                  [p, m, r].some((x) => Math.abs(x) <= 1),
              )
              .map((r) => [k, p, m, r]),
          ),
        ),
      ),
    ),
  prompt: ([k, p, m, r]) =>
    both(
      (t) => curve(expand([k], [1, -p], [1, -m], [1, -r]), t),
      regionOf("다음 곡선과 $x$축으로"),
    ),
  solve([k, p, m, r]) {
    const c = expand([k], [1, -p], [1, -m], [1, -r]);
    return answerOf(splitAt(c, p, r, [m]));
  },
  check([k, p, m, r], answer) {
    const c = expand([k], [1, -p], [1, -m], [1, -r]);
    const roots = halfRoots(c);
    return (
      roots.length === 3 &&
      close(
        numberValue(answer),
        byHalves((x) => Math.abs(at(c, x)), roots[0], roots[2]),
      )
    );
  },
});

/** 두 그래프의 차 k(x−p)(x−r) 와 둘째 그래프. */
const lineArea = defineHigh({
  ...application,
  id: "calc-area-curve-line",
  title: "곡선과 직선 사이의 넓이",
  description: "만나는 점을 구한 다음 위쪽 식에서 아래쪽 식을 빼서 적분합니다.",
  // 곡선 − 직선 = k(x−p)(x−r), 직선 y = mx + n
  domain: () =>
    tuples(
      [1, -1, 2].flatMap((k) =>
        range(-4, 3).flatMap((p) =>
          range(p + 1, 5).flatMap((r) =>
            nonzero(3).flatMap((m) =>
              range(-5, 6)
                .filter((n) => r - p <= 6 && thin(4, k, p, r, m, n))
                .map((n) => [k, p, r, m, n]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([k, p, r, m, n]) =>
    both(
      (t) =>
        listed(
          [
            curve(combine(expand([k], [1, -p], [1, -r]), [m, n]), t),
            curve([m, n], t),
          ],
          t,
        ),
      regionOf("다음 곡선과 직선으로"),
    ),
  solve: ([k, p, r]) => lens(k, r - p),
  check([k, p, r, m, n], answer) {
    const c = combine(expand([k], [1, -p], [1, -r]), [m, n]);
    const gap = (x: number) => at(c, x) - (m * x + n);
    const cross = range(-10, 10).filter((x) => gap(x) === 0);
    return (
      cross.length === 2 &&
      close(
        numberValue(answer),
        byHalves((x) => Math.abs(gap(x)), cross[0], cross[1]),
      )
    );
  },
});

const cubicLineArea = defineHigh({
  ...application,
  id: "calc-area-cubic-line",
  title: "삼차함수의 그래프와 직선 사이의 넓이",
  description: "만나는 세 점을 기준으로 구간을 둘로 나눕니다.",
  // 곡선 − 직선 = k(x−p)(x−m)(x−r), 직선 y = ax + n
  domain: () =>
    tuples(
      [1, -1, 2, -2, 3].flatMap((k) =>
        range(-3, 1).flatMap((p) =>
          range(p + 1, 2).flatMap((m) =>
            range(m + 1, 3).flatMap((r) =>
              nonzero(4).flatMap((a) =>
                range(-3, 3)
                  .filter(
                    (n) =>
                      r - p <= (Math.abs(k) > 1 ? 3 : 5) &&
                      [p, m, r].some((x) => Math.abs(x) <= 1) &&
                      thin(4, k, p, m, r, a, n),
                  )
                  .map((n) => [k, p, m, r, a, n]),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([k, p, m, r, a, n]) =>
    both(
      (t) =>
        listed(
          [
            curve(combine(expand([k], [1, -p], [1, -m], [1, -r]), [a, n]), t),
            curve([a, n], t),
          ],
          t,
        ),
      regionOf("다음 곡선과 직선으로"),
    ),
  solve: ([k, p, m, r]) =>
    answerOf(splitAt(expand([k], [1, -p], [1, -m], [1, -r]), p, r, [m])),
  check([k, p, m, r, a, n], answer) {
    const c = combine(expand([k], [1, -p], [1, -m], [1, -r]), [a, n]);
    const gap = (x: number) => at(c, x) - (a * x + n);
    const cross = range(-10, 10).filter((x) => gap(x) === 0);
    return (
      cross.length === 3 &&
      close(
        numberValue(answer),
        byHalves((x) => Math.abs(gap(x)), cross[0], cross[2]),
      )
    );
  },
});

const curvesArea = defineHigh({
  ...application,
  id: "calc-area-two-curves",
  title: "두 곡선 사이의 넓이",
  description: "만나는 두 점 사이에서 위쪽 식에서 아래쪽 식을 빼서 적분합니다.",
  // 첫째 − 둘째 = (a − A)(x−p)(x−r), 둘째 = Ax² + Bx + D
  domain: () =>
    tuples(
      [1, 2, -1].flatMap((a) =>
        [-1, 1, -2]
          .filter((A) => A !== a)
          .flatMap((A) =>
            range(-3, 2).flatMap((p) =>
              range(p + 1, 4).flatMap((r) =>
                range(-4, 4).flatMap((B) =>
                  range(-4, 5)
                    .filter(
                      (D) =>
                        count([B, D]) > 0 &&
                        r - p <= 4 &&
                        thin(9, a, A, p, r, B, D),
                    )
                    .map((D) => [a - A, p, r, A, B, D]),
                ),
              ),
            ),
          ),
      ),
    ),
  prompt: ([k, p, r, A, B, D]) =>
    both(
      (t) =>
        listed(
          [
            curve(combine(expand([k], [1, -p], [1, -r]), [A, B, D]), t),
            curve([A, B, D], t),
          ],
          t,
        ),
      regionOf("다음 두 곡선으로"),
    ),
  solve: ([k, p, r]) => lens(k, r - p),
  check([k, p, r, A, B, D], answer) {
    const c = combine(expand([k], [1, -p], [1, -r]), [A, B, D]);
    const gap = (x: number) => at(c, x) - at([A, B, D], x);
    const cross = range(-10, 10).filter((x) => gap(x) === 0);
    return (
      cross.length === 2 &&
      close(
        numberValue(answer),
        byHalves((x) => Math.abs(gap(x)), cross[0], cross[1]),
      )
    );
  },
});

const tangentArea = defineHigh({
  ...application,
  id: "calc-area-tangent",
  title: "곡선과 접선 사이의 넓이",
  description: "접선의 방정식을 구하고 다시 만나는 점을 찾습니다.",
  // f = x³ + bx² + cx + d, 접점 x = p, 다시 만나는 점 x = −b − 2p
  domain: () =>
    tuples(
      range(-3, 3).flatMap((b) =>
        range(-4, 4).flatMap((c) =>
          range(-3, 3).flatMap((d) =>
            range(-2, 2)
              .filter((p) => {
                const w = Math.abs(-b - 3 * p);
                return (
                  w > 0 &&
                  w <= 6 &&
                  Math.abs(at([1, b, c, d], p)) <= 12 &&
                  thin(3, b, c, d, p)
                );
              })
              .map((p) => [b, c, d, p]),
          ),
        ),
      ),
    ),
  prompt: ([b, c, d, p]) =>
    both(
      (t) => curve([1, b, c, d], t),
      regionOf(
        `다음 곡선과 이 곡선 위의 점 $(${p}, ${at([1, b, c, d], p)})$에서의 접선으로`,
      ),
    ),
  solve: ([b, , , p]) => numberAnswer((-b - 3 * p) ** 4, 12),
  check([b, c, d, p], answer) {
    const f = (x: number) => ((x + b) * x + c) * x + d;
    const m = Math.round(slope(f, p));
    const gap = (x: number) => f(x) - f(p) - m * (x - p);
    const cross = range(-14, 14).filter((x) => gap(x) === 0);
    return (
      cross.length === 2 &&
      close(
        numberValue(answer),
        byHalves((x) => Math.abs(gap(x)), cross[0], cross[1]),
      )
    );
  },
});

const areaConstant = defineHigh({
  ...application,
  id: "calc-area-find-constant",
  title: "넓이로 미지수 구하기",
  description: "넓이를 미지수에 대한 식으로 나타내어 방정식을 세웁니다.",
  // [0, k, a] y = kx² − kax, 넓이 ka³/6 · [1, k, a] y = k(x² − a²), 넓이 4ka³/3 · [2, k, a] y = kx² 과 y = kax
  domain: () =>
    tuples(
      [0, 1, 2].flatMap((mode) =>
        nonzero(6).flatMap((k) =>
          range(1, 6)
            .filter((a) => mode === 1 || a > 1)
            .map((a) => [mode, k, a]),
        ),
      ),
    ),
  prompt: ([mode, k, a]) =>
    both(
      (t) => {
        const sign = k > 0 ? "-" : "+";
        const m = Math.abs(k) === 1 ? "" : Math.abs(k);
        const square = poly([k, 0, 0], t);
        const line = `y=${k < 0 ? "-" : ""}${m}ax`;
        const body =
          mode === 0
            ? [`y=${square} ${sign} ${m}ax`]
            : mode === 1
              ? [`y=${square} ${sign} ${m}${power("a", 2, t)}`]
              : [`y=${square}`, line];
        return listed(body, t);
      },
      `다음 ${mode === 2 ? "곡선과 직선으로" : "곡선과 $x$축으로"} 둘러싸인 도형의 넓이가 $${frac(...q(Math.abs(k) * a ** 3 * (mode === 1 ? 4 : 1), mode === 1 ? 3 : 6), true)}$일 때, 양수 $a$의 값을 구하시오.`,
    ),
  solve: ([, , a]) => numberAnswer(a),
  check([mode, k, a], answer) {
    const x = numberValue(answer);
    if (!(x > 0)) return false;
    const size = (w: number) =>
      mode === 1
        ? area((s) => Math.abs(k * (s * s - w * w)), -w, w)
        : area((s) => Math.abs(k * (s * s - w * s)), 0, w);
    return near(size(x), size(a));
  },
});

/** 속도 v(t) = k(t−p)(t−r) 또는 일차식. [이차, 일차, 상수] */
const VELOCITIES: number[][] = [
  ...[2, 4, 6, -2, -4, -6].flatMap((k) =>
    range(1, 5).map((p) => [0, k, -k * p]),
  ),
  ...[1, 3, -3, -1].flatMap((k) =>
    range(0, 4).flatMap((p) =>
      range(p + 1, 5).map((r) => [k, -k * (p + r) || 0, k * p * r || 0]),
    ),
  ),
];
const MOVING =
  "원점을 출발하여 수직선 위를 움직이는 점 ${\\mathrm{P}}$의 시각 $t$에서의 속도가 다음과 같을 때,";
const velocity = (c: Coefficients, t: boolean) => `v(t)=${poly(c, t, "t")}`;
const position = defineHigh({
  ...application,
  id: "calc-motion-position",
  title: "속도로 위치 구하기",
  description: "속도를 적분하여 위치 또는 위치의 변화량을 구합니다.",
  // […속도, a, b, s]: a = 0 이면 시각 b 에서의 위치(처음 위치 s), 아니면 a 에서 b 까지의 변화량
  domain: () =>
    tuples(
      VELOCITIES.flatMap((v) =>
        range(0, 4).flatMap((a) =>
          range(a + 1, 7).flatMap((b) =>
            (a ? [0] : [0, ...nonzero(6)])
              .filter(
                (s) =>
                  tidy(definite(v, a, b), 150) &&
                  thin(a ? 3 : s ? 9 : 2, ...v, a, b, s),
              )
              .map((s) => [...v, a, b, s]),
          ),
        ),
      ),
    ),
  prompt: ([x, y, z, a, b, s]) =>
    both(
      (t) => velocity([x, y, z], t),
      a
        ? `${MOVING} 시각 $t=${a}$에서 $t=${b}$까지 점 \${\\mathrm{P}}$의 위치의 변화량을 구하시오.`
        : s
          ? `수직선 위를 움직이는 점 \${\\mathrm{P}}$의 시각 $t$에서의 속도가 다음과 같고 $t=0$에서의 위치가 $${s}$일 때, 시각 $t=${b}$에서의 점 \${\\mathrm{P}}$의 위치를 구하시오.`
          : `${MOVING} 시각 $t=${b}$에서의 점 \${\\mathrm{P}}$의 위치를 구하시오.`,
    ),
  solve([x, y, z, a, b, s]) {
    const [n, d] = definite([x, y, z], a, b);
    return numberAnswer(n + s * d, d);
  },
  check: ([x, y, z, a, b, s], answer) =>
    close(
      numberValue(answer) - s,
      area((t) => (x * t + y) * t + z, a, b),
    ),
});
const distance = defineHigh({
  ...application,
  id: "calc-motion-distance",
  title: "속도로 움직인 거리 구하기",
  description: "속도의 부호가 바뀌는 시각에서 구간을 나눕니다.",
  domain: () =>
    tuples(
      VELOCITIES.flatMap((v) =>
        range(0, 3).flatMap((a) =>
          range(a + 1, 7)
            .filter(
              (b) =>
                // 도중에 방향이 바뀌는 것만 — 아니면 위치의 변화량과 같다.
                halfRoots(trim(v)).some((r) => r > a && r < b) &&
                tidy(splitAt(trim(v), a, b, halfRoots(trim(v))), 150),
            )
            .map((b) => [...v, a, b]),
        ),
      ),
    ),
  prompt: ([x, y, z, a, b]) =>
    both(
      (t) => velocity([x, y, z], t),
      `${MOVING} 시각 $t=${a}$에서 $t=${b}$까지 점 \${\\mathrm{P}}$가 움직인 거리를 구하시오.`,
    ),
  solve([x, y, z, a, b]) {
    const f = trim([x, y, z]);
    return answerOf(splitAt(f, a, b, halfRoots(f)));
  },
  check: ([x, y, z, a, b], answer) =>
    close(
      numberValue(answer),
      byHalves((s) => Math.abs((x * s + y) * s + z), a, b),
    ),
});

export const HIGH_INTEGRAL_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  polynomial,
  expandFirst,
  cancelFirst,
  combineFirst,
  findIntegrand,
  inverseOperations,
  initialCondition,
  initialValue,
  relation,
  definitePolynomial,
  definiteExpand,
  definiteCombine,
  joinIntervals,
  symmetric,
  absolute,
  piecewiseIntegral,
  findBound,
  properties,
  selfReference,
  definedByIntegral,
  definedConstant,
  integralLimit,
  integralExtrema,
  parabolaArea,
  stripArea,
  cubicArea,
  lineArea,
  cubicLineArea,
  curvesArea,
  tangentArea,
  areaConstant,
  position,
  distance,
];
