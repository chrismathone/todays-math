import type { ArithmeticV2Answer, ArithmeticV2Definition } from "../../types";
import {
  both,
  close,
  coprime,
  isSurd,
  listed,
  lowest,
  numberAnswer,
  numberValue,
  poly,
  q,
  readSurd,
  rootAt,
  shown,
  signOf,
  solvesOnGrid,
  surd,
  surdAnswer,
  tail,
  withEul,
  type Q,
} from "./algebraShared";
import {
  area,
  at,
  combine,
  count,
  derivativeAnswer,
  derive,
  expand,
  expressionAnswer,
  limit,
  near,
  over,
  piecewise,
  power,
  readDerivative,
  readExpression,
  samePlaces,
  slope,
  whole,
  wrapped,
  type Coefficients,
  thin,
} from "./calculusShared";
import {
  defineHigh,
  namedAnswer,
  nonzero,
  polyText,
  range,
  rational,
  readNamed,
  tuples,
  univariate,
  once,
} from "./core";
import {
  agreesOnLine,
  labelledAnswer,
  outsideOrBetween,
  point,
  rangeAnswer,
  ray,
  readDistinctRoots,
  readLabelled,
  relationText,
  rootsAnswer,
} from "./solutions";

const basic = {
  grade: "미적분1" as const,
  strand: "미분" as const,
  unit: "미분계수와 도함수",
};
const tangentUnit = { ...basic, unit: "접선의 방정식과 평균값 정리" };
const shape = { ...basic, unit: "함수의 증가와 감소, 극대와 극소" };
const usage = { ...basic, unit: "방정식과 부등식에의 활용" };
const motion = { ...basic, unit: "속도와 가속도" };

const names = ["a", "b"];
const twoAnswer = (a: number, b: number) =>
  namedAnswer(names, [rational(a), rational(b)]);
const readTwo = (answer: ArithmeticV2Answer): [number, number] | null => {
  const v = readNamed(answer, names);
  return v
    ? [Number(v[0][0]) / Number(v[0][1]), Number(v[1][0]) / Number(v[1][1])]
    : null;
};
const TWO = "상수 $a$, $b$의 값을 구하시오.";
const f = (c: Coefficients, t: boolean) => `f(x)=${poly(c, t)}`;
const curve = (c: Coefficients, t: boolean) => `y=${poly(c, t)}`;
const value = (name: string, x: number, y: number) => `${name}(${x})=${y}`;
/** x³ + ax² + … 처럼 문자가 든 식: 항마다 수 또는 글자. */
const mixed = (terms: readonly (number | string)[], t: boolean) =>
  terms.reduce<string>((out, c, i) => {
    const e = terms.length - 1 - i;
    const x = e === 0 ? "" : e === 1 ? "x" : power("x", e, t);
    if (c === 0) return out;
    if (typeof c === "string") {
      const negative = c.startsWith("-");
      const body = `${negative ? c.slice(1) : c}${x}`;
      return out
        ? `${out} ${negative ? "-" : "+"} ${body}`
        : `${negative ? "-" : ""}${body}`;
    }
    const size = Math.abs(c) === 1 && x ? "" : Math.abs(c);
    return out
      ? `${out} ${c < 0 ? "-" : "+"} ${size}${x}`
      : `${c < 0 ? "-" : ""}${size}${x}`;
  }, "");
const E = 1e-4;
const around = (g: (x: number) => number, p: number) =>
  (g(p + E) + g(p - E)) / 2;

// ───────────────────────── 미분계수 ─────────────────────────

const averageRate = defineHigh({
  ...basic,
  id: "calc-derivative-average-rate",
  title: "평균변화율",
  description: "함숫값의 변화량을 변수의 변화량으로 나눕니다.",
  // [세제곱, 제곱, 일차, 상수, p, r]
  domain: () =>
    tuples(
      [0, 1, -1].flatMap((a) =>
        [0, 1, 2, 3, -1, -2].flatMap((b) =>
          range(-4, 5).flatMap((c) =>
            range(-3, 3).flatMap((d) =>
              range(-3, 2).flatMap((p) =>
                range(p + 1, 4)
                  .filter(
                    (r) =>
                      count([a, b]) > 0 &&
                      c !== 0 &&
                      thin(12, a, b, c, d, p, r),
                  )
                  .map((r) => [a, b, c, d, p, r]),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([a, b, c, d, p, r]) =>
    both(
      (t) => f([a, b, c, d], t),
      `함수 $f(x)$에서 $x$의 값이 $${p}$에서 $${r}$까지 변할 때의 평균변화율을 구하시오.`,
    ),
  solve: ([a, b, c, d, p, r]) =>
    numberAnswer(at([a, b, c, d], r) - at([a, b, c, d], p), r - p),
  // 도함수의 평균과 같다.
  check: ([a, b, c, , p, r], answer) =>
    close(
      numberValue(answer),
      area((x) => 3 * a * x * x + 2 * b * x + c, p, r) / (r - p),
    ),
});

const GIVEN_SLOPE = (k: string) =>
  `다항함수 $f(x)$가 다음을 만족시킬 때, $${k}$의 값을 구하시오.`;
const hTerm = (k: number) =>
  k === 0
    ? ""
    : ` ${k < 0 ? "-" : "+"} ${Math.abs(k) === 1 ? "" : Math.abs(k)}h`;
const limitGiven = defineHigh({
  ...basic,
  id: "calc-derivative-limit-increment",
  title: "미분계수의 정의를 이용한 극한값",
  description: "분모를 괄호 안의 두 값의 차에 맞추어 미분계수의 꼴로 만듭니다.",
  // f′(p) = k, lim {f(p+ah) − f(p+bh)}/(ch)
  domain: () =>
    tuples(
      [0, 1, 2, 3, -1].flatMap((p) =>
        nonzero(6).flatMap((k) =>
          [1, 2, 3, -1, -2].flatMap((a) =>
            [0, 0, -1, -2, -3, 1].flatMap((b, i) =>
              [1, 2, 3]
                .filter(
                  (c) =>
                    i !== 1 &&
                    a !== b &&
                    // 정의 그대로인 것은 뺀다.
                    !(a === 1 && b === 0 && c === 1) &&
                    thin(4, p, k, a, b, c),
                )
                .map((c) => [p, k, a, b, c]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([p, k, a, b, c]) => {
    const inside = (m: number) =>
      p === 0 && m !== 0
        ? `f(${m === 1 ? "" : m === -1 ? "-" : m}h)`
        : `f(${p}${hTerm(m)})`;
    return both(
      () => value("f'", p, k),
      GIVEN_SLOPE(
        limit(
          "0",
          over(`${inside(a)} - ${inside(b)}`, `${c === 1 ? "" : c}h`, true),
          true,
          "h",
        ),
      ),
    );
  },
  solve: ([, k, a, b, c]) => numberAnswer(k * (a - b), c),
  // 조건에 맞는 이차함수로 가까운 곳에서 계산한다.
  check([p, k, a, b, c], answer) {
    const g = (x: number) => 2 + k * (x - p) + 3 * (x - p) ** 2;
    return near(
      numberValue(answer),
      around((h) => (g(p + a * h) - g(p + b * h)) / (c * h), 0),
      1e-6,
    );
  },
});

const limitPoint = defineHigh({
  ...basic,
  id: "calc-derivative-limit-point",
  title: "미분계수를 이용한 여러 가지 극한값",
  description: "함숫값의 차가 나오도록 식을 나누어 정리합니다.",
  // [꼴, p, m = f(p), k = f′(p)] 0 (f(x)−f(p))/(x²−p²) · 1 (x²−p²)/(f(x)−f(p)) · 2 (xf(p)−pf(x))/(x−p) · 3 (x²f(p)−p²f(x))/(x−p)
  domain: () =>
    tuples([
      ...[0, 1].flatMap((mode) =>
        nonzero(5).flatMap((p) => nonzero(8).map((k) => [mode, p, 0, k])),
      ),
      ...[2, 3].flatMap((mode) =>
        [1, 2, 3, -1, -2].flatMap((p) =>
          nonzero(6).flatMap((m) =>
            nonzero(6)
              .filter((k) => thin(2, mode, p, m, k))
              .map((k) => [mode, p, m, k]),
          ),
        ),
      ),
    ]),
  prompt([mode, p, m, k]) {
    const line = poly([1, -p], true);
    const square = poly([1, 0, -p * p], true);
    const difference = `f(x) - f(${p})`;
    const minus = (c: number) =>
      `${c > 0 ? "-" : "+"} ${Math.abs(c) === 1 ? "" : Math.abs(c)}f(x)`;
    const body =
      mode === 0
        ? over(difference, square, true)
        : mode === 1
          ? over(square, difference, true)
          : mode === 2
            ? over(`xf(${p}) ${minus(p)}`, line, true)
            : over(`x^{2}f(${p}) ${minus(p * p)}`, line, true);
    return both(
      (t) =>
        listed(
          mode < 2
            ? [value("f'", p, k)]
            : [value("f", p, m), value("f'", p, k)],
          t,
        ),
      mode < 2
        ? GIVEN_SLOPE(limit(String(p), body, true))
        : `다항함수 $f(x)$가 다음을 만족시킬 때, $${limit(String(p), body, true)}$의 값을 구하시오.`,
    );
  },
  solve([mode, p, m, k]) {
    if (mode === 0) return numberAnswer(k, 2 * p);
    if (mode === 1) return numberAnswer(2 * p, k);
    return numberAnswer(mode === 2 ? m - p * k : 2 * p * m - p * p * k);
  },
  check([mode, p, m, k], answer) {
    const g = (x: number) => m + k * (x - p) + 2 * (x - p) ** 2;
    return near(
      numberValue(answer),
      around((x) => {
        if (mode === 0) return (g(x) - g(p)) / (x * x - p * p);
        if (mode === 1) return (x * x - p * p) / (g(x) - g(p));
        return mode === 2
          ? (x * g(p) - p * g(x)) / (x - p)
          : (x * x * g(p) - p * p * g(x)) / (x - p);
      }, p),
      1e-6,
    );
  },
});

/** 다항식 [세제곱, 제곱, 일차, 상수] */
const CUBICS = once(() =>
  [0, 1, 2, -1].flatMap((a) =>
    range(-4, 4).flatMap((b) =>
      range(-5, 5).flatMap((c) =>
        range(-4, 5)
          .filter((d) => count([a, b]) > 0 && count([a, b, c, d]) > 1)
          .map((d) => [a, b, c, d]),
      ),
    ),
  ),
);
const limitPolynomial = defineHigh({
  ...basic,
  id: "calc-derivative-limit-function",
  title: "주어진 함수의 미분계수를 이용한 극한값",
  description: "극한을 미분계수로 바꾼 다음 도함수의 값을 구합니다.",
  // […식, 꼴, p, k] 0 lim (f(p+kh) − f(p))/h · 1 lim (f(x) − f(p))/(x−p)
  domain: () =>
    tuples(
      CUBICS().flatMap((v) =>
        [0, 1].flatMap((mode) =>
          [1, 2, 3, -1, -2].flatMap((p) =>
            (mode ? [1] : [1, 2, 3, -1])
              .filter(
                (k) => at(derive(v), p) !== 0 && thin(130, ...v, mode, p, k),
              )
              .map((k) => [...v, mode, p, k]),
          ),
        ),
      ),
    ),
  prompt([a, b, c, d, mode, p, k]) {
    const target = mode
      ? limit(
          String(p),
          over(`f(x) - f(${p})`, poly([1, -p], true), true),
          true,
        )
      : limit("0", over(`f(${p}${hTerm(k)}) - f(${p})`, "h", true), true, "h");
    return both(
      (t) => f([a, b, c, d], t),
      `함수 $f(x)$에 대하여 $${target}$의 값을 구하시오.`,
    );
  },
  solve: ([a, b, c, d, , p, k]) =>
    numberAnswer(k * at(derive([a, b, c, d]), p)),
  check([a, b, c, d, mode, p, k], answer) {
    const g = (x: number) => at([a, b, c, d], x);
    return near(
      numberValue(answer),
      mode
        ? around((x) => (g(x) - g(p)) / (x - p), p)
        : around((h) => (g(p + k * h) - g(p)) / h, 0),
      1e-5,
    );
  },
});

const byDefinition = defineHigh({
  ...basic,
  id: "calc-derivative-definition",
  title: "정의를 이용한 미분계수",
  description: "평균변화율을 약분한 다음 극한값을 구합니다.",
  // ax² + bx + c 또는 x³ + bx + c 의 x = p 에서의 미분계수
  domain: () =>
    tuples([
      ...[1, 2, 3, -1, -2].flatMap((a) =>
        range(-5, 5).flatMap((b) =>
          range(-4, 5).flatMap((c) =>
            range(-3, 3)
              .filter(
                (p) => p !== 0 && 2 * a * p + b !== 0 && thin(4, a, b, c, p),
              )
              .map((p) => [0, a, b, c, p]),
          ),
        ),
      ),
      ...range(-4, 4).flatMap((b) =>
        range(-3, 3).flatMap((c) =>
          [1, -1, 2]
            .filter((p) => thin(2, b, c, p))
            .map((p) => [1, 0, b, c, p]),
        ),
      ),
    ]),
  prompt: ([e, a, b, c, p]) =>
    both(
      (t) => f([e, a, b, c], t),
      `함수 $f(x)$에 대하여 미분계수의 정의를 이용하여 $f'(${p})$의 값을 구하시오.`,
    ),
  solve: ([e, a, b, , p]) => numberAnswer(3 * e * p * p + 2 * a * p + b),
  check: ([e, a, b, c, p], answer) =>
    near(
      numberValue(answer),
      around((h) => (at([e, a, b, c], p + h) - at([e, a, b, c], p)) / h, 0),
      1e-6,
    ),
});

/** x^n + kx^m + c, c 는 x = p 에서 0 이 되게 정한다. */
const vanishing = (p: number, n: number, m: number, k: number) => {
  const c = Array<number>(n + 1).fill(0);
  c[0] = 1;
  c[n - m] += k;
  c[n] = -(p ** n + k * p ** m) || 0;
  return c;
};
const limitPower = defineHigh({
  ...basic,
  id: "calc-derivative-limit-power",
  title: "미분계수로 바꾸어 구하는 극한값",
  description: "분자를 함숫값의 차로 보고 도함수에 대입합니다.",
  domain: () =>
    tuples(
      [1, -1].flatMap((p) =>
        range(4, 12).flatMap((n) =>
          range(1, 5).flatMap((m) =>
            range(-3, 4)
              .filter(
                (k) =>
                  m < n - 1 &&
                  (k !== 0 || m === 1) &&
                  n * p ** (n - 1) + k * m * p ** (m - 1) !== 0,
              )
              .map((k) => [p, n, m, k]),
          ),
        ),
      ),
    ),
  prompt: ([p, n, m, k]) =>
    both(
      (t) =>
        limit(
          String(p),
          over(poly(vanishing(p, n, m, k), t), poly([1, -p], t), t),
          t,
        ),
      "극한값을 구하시오.",
    ),
  solve: ([p, n, m, k]) =>
    numberAnswer(n * p ** (n - 1) + k * m * p ** (m - 1)),
  // 조립제법으로 몫을 만들어 대입한다.
  check([p, n, m, k], answer) {
    const out: number[] = [];
    for (const x of vanishing(p, n, m, k)) out.push(x + p * (out.at(-1) ?? 0));
    return out.pop() === 0 && at(out, p) === numberValue(answer);
  },
});

// ───────────────────────── 도함수 ─────────────────────────

const DIFFERENTIATE = "함수를 미분하시오.";
/** 답을 구적으로 되쌓아 원래 함수의 차와 견준다. */
const accumulates = (
  answer: ArithmeticV2Answer,
  g: (x: number) => number,
): boolean => {
  const v = readDerivative(answer);
  return (
    v !== null &&
    [-3, -2, -1, 1, 2, 3].every((x) =>
      near(
        area((s) => at(v.c, s), 0, x),
        g(x) - g(0),
      ),
    )
  );
};
const polynomial = defineHigh({
  ...basic,
  id: "calc-derivative-polynomial",
  title: "다항함수의 도함수",
  description: "지수를 앞으로 내리고 차수를 하나 낮춥니다.",
  // [x⁴, x³, x², x, 상수]
  domain: () =>
    tuples(
      [0, 1, 2, -1, 3].flatMap((e) =>
        range(-3, 4).flatMap((a) =>
          range(-5, 5).flatMap((b) =>
            range(-6, 7).flatMap((c) =>
              range(-7, 8)
                .filter(
                  (d) =>
                    count([e, a, b, c]) > 1 &&
                    count([e, a, b, c, d]) < 5 &&
                    thin(18, e, a, b, c, d),
                )
                .map((d) => [e, a, b, c, d]),
            ),
          ),
        ),
      ),
    ),
  prompt: (v) => both((t) => curve(v, t), DIFFERENTIATE),
  solve: (v) => derivativeAnswer(whole(derive(v))),
  check: (v, answer) => accumulates(answer, (x) => at(v, x)),
});

/** 곱의 꼴 [0, a, b, c, d, e] (ax+b)(cx²+dx+e) · [1, p, r, s, 0, 0] (x+p)(x+r)(x+s) · [2, a, b, c, d, 0] (ax+b)(cx+d) · [3, a, b, c, d, 0] (x²+ax+b)(x²+cx+d) */
const PRODUCTS: number[][] = [
  ...[1, 2, 3].flatMap((a) =>
    nonzero(4).flatMap((b) =>
      [1, 2, 3].flatMap((c) =>
        range(-4, 4).flatMap((d) =>
          range(-4, 4)
            .filter((e) => e !== 0 && coprime(a, b) && thin(7, a, b, c, d, e))
            .map((e) => [0, a, b, c, d, e]),
        ),
      ),
    ),
  ),
  ...range(-4, 2).flatMap((p) =>
    range(p + 1, 4).flatMap((r) =>
      range(r + 1, 6)
        .filter((s) => p * r * s !== 0)
        .map((s) => [1, p, r, s, 0, 0]),
    ),
  ),
  ...[1, 2, 3].flatMap((a) =>
    nonzero(5).flatMap((b) =>
      [2, 3, 4, 5].flatMap((c) =>
        nonzero(5)
          .filter(
            (d) =>
              a < c && coprime(a, b) && coprime(c, d) && thin(3, a, b, c, d),
          )
          .map((d) => [2, a, b, c, d, 0]),
      ),
    ),
  ),
  ...range(-3, 3).flatMap((a) =>
    nonzero(3).flatMap((b) =>
      range(-3, 3).flatMap((c) =>
        nonzero(3)
          .filter(
            (d) =>
              count([a, c]) > 0 &&
              (a < c || (a === c && b < d)) &&
              thin(3, a, b, c, d),
          )
          .map((d) => [3, a, b, c, d, 0]),
      ),
    ),
  ),
];
const productFactors = ([
  mode,
  a,
  b,
  c,
  d,
  e,
]: readonly number[]): Coefficients[] =>
  mode === 0
    ? [
        [a, b],
        [c, d, e],
      ]
    : mode === 1
      ? [
          [1, a],
          [1, b],
          [1, c],
        ]
      : mode === 2
        ? [
            [a, b],
            [c, d],
          ]
        : [
            [1, a, b],
            [1, c, d],
          ];
const productText = (v: readonly number[], t: boolean) =>
  productFactors(v)
    .map((c) => wrapped(c, t))
    .join("");
const productValue = (v: readonly number[], x: number) =>
  productFactors(v).reduce((m, c) => m * at(c, x), 1);
/** 곱의 미분법: 하나씩 미분해 더한다. */
const productRule = (v: readonly number[]) => {
  const factors = productFactors(v);
  return factors
    .map((_, i) => expand(...factors.map((c, j) => (i === j ? derive(c) : c))))
    .reduce((a, b) => combine(a, b));
};
const product = defineHigh({
  ...basic,
  id: "calc-derivative-product",
  title: "곱의 미분법",
  description: "하나씩 미분하여 더한 다음 정리합니다.",
  domain: () => tuples(PRODUCTS),
  prompt: (v) => both((t) => `y=${productText(v, t)}`, DIFFERENTIATE),
  solve: (v) => derivativeAnswer(whole(productRule(v))),
  check: (v, answer) => accumulates(answer, (x) => productValue(v, x)),
});

/** y′ = k(ax + b)^m — 정규형 [k, a, b, m] */
const powerForm = shown(
  "expression",
  ([k, a, b, m], t) => {
    const base = `(${poly([a, b], t)})`;
    return `y'=${k}${m === 1 ? base : power(base, m, t)}`;
  },
  (v) => v.length === 4 && v[1] > 0 && coprime(v[1], v[2]) && v[3] > 0,
);
const powerOfLinear = defineHigh({
  ...basic,
  id: "calc-derivative-power",
  title: "거듭제곱으로 된 함수의 도함수",
  description: "지수와 괄호 안의 일차항의 계수를 함께 곱합니다.",
  // m(ax + b)^n
  domain: () =>
    tuples(
      [3, 4, 5, 6].flatMap((n) =>
        [1, 2, 3, 4, 5].flatMap((a) =>
          nonzero(7)
            .filter((b) => coprime(a, b))
            .map((b) => [n, a, b]),
        ),
      ),
    ),
  prompt: ([n, a, b]) =>
    both(
      (t) => `y=${power(`(${poly([a, b], t)})`, n, t)}`,
      "함수를 미분하여 인수분해된 꼴로 나타내시오.",
    ),
  solve: ([n, a, b]) => powerForm.write(n * a, a, b, n - 1),
  check([n, a, b], answer) {
    const v = powerForm.read(answer);
    if (!v) return false;
    const [k, c, d, m] = v;
    return [-2, -1, 1, 2].every((x) =>
      near(
        area((s) => k * (c * s + d) ** m, 0, x),
        (a * x + b) ** n - b ** n,
      ),
    );
  },
});

const derivativeValue = defineHigh({
  ...basic,
  id: "calc-derivative-value",
  title: "다항함수의 미분계수",
  description: "도함수를 구한 다음 값을 대입합니다.",
  domain: () =>
    tuples(
      [0, 1, -1, 2].flatMap((e) =>
        CUBICS().flatMap(([a, b, c, d]) =>
          [1, 2, -1, -2, 3]
            .filter(
              (p) =>
                Math.abs(at(derive([e, a, b, c, d]), p)) <= 80 &&
                count([e, a, b, c, d]) < 5 &&
                thin(20, e, a, b, c, d, p),
            )
            .map((p) => [e, a, b, c, d, p]),
        ),
      ),
    ),
  prompt: (v) =>
    both(
      (t) => f(v.slice(0, 5), t),
      `함수 $f(x)$에 대하여 $f'(${v[5]})$의 값을 구하시오.`,
    ),
  solve: (v) => numberAnswer(at(derive(v.slice(0, 5)), v[5])),
  check: (v, answer) =>
    close(
      numberValue(answer),
      slope((x) => at(v.slice(0, 5), x), v[5]),
    ),
});

const productValueType = defineHigh({
  ...basic,
  id: "calc-derivative-product-value",
  title: "곱으로 된 함수의 미분계수",
  description: "전개하지 않고 곱의 미분법에 바로 대입합니다.",
  domain: () =>
    tuples(
      PRODUCTS.flatMap((v) =>
        [1, 2, -1, -2]
          .filter((p) => {
            const k = at(productRule(v), p);
            return k !== 0 && Math.abs(k) <= 90 && thin(2, ...v, p);
          })
          .map((p) => [...v, p]),
      ),
    ),
  prompt: (v) =>
    both(
      (t) => `f(x)=${productText(v, t)}`,
      `함수 $f(x)$에 대하여 $f'(${v[6]})$의 값을 구하시오.`,
    ),
  solve: (v) => numberAnswer(at(productRule(v), v[6])),
  check: (v, answer) =>
    close(
      numberValue(answer),
      slope((x) => productValue(v, x), v[6]),
    ),
});

const productGiven = defineHigh({
  ...basic,
  id: "calc-derivative-product-given",
  title: "함숫값과 미분계수로 구하는 곱으로 나타낸 함수의 미분계수",
  description: "곱의 미분법에 주어진 값을 대입합니다.",
  // g = (ax² + bx + c)f(x), f(p) = m, f′(p) = k → g′(p)
  domain: () =>
    tuples(
      [0, 1, 2, -1].flatMap((a) =>
        range(-3, 4).flatMap((b) =>
          range(-4, 5).flatMap((c) =>
            [1, 2, -1].flatMap((p) =>
              nonzero(5).flatMap((m) =>
                nonzero(5)
                  .filter(
                    (k) =>
                      count([a, b]) > 0 &&
                      count([a, b, c]) > 1 &&
                      at([a, b, c], p) !== 0 &&
                      2 * a * p + b !== 0 &&
                      thin(45, a, b, c, p, m, k),
                  )
                  .map((k) => [a, b, c, p, m, k]),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([a, b, c, p, m, k]) =>
    both(
      (t) => listed([value("f", p, m), value("f'", p, k)], t),
      `다항함수 $f(x)$가 다음을 만족시키고 $g(x)=(${poly([a, b, c], true)})f(x)$일 때, $g'(${p})$의 값을 구하시오.`,
    ),
  solve: ([a, b, c, p, m, k]) =>
    numberAnswer((2 * a * p + b) * m + at([a, b, c], p) * k),
  check: ([a, b, c, p, m, k], answer) =>
    close(
      numberValue(answer),
      slope((x) => ((a * x + b) * x + c) * (m + k * (x - p)), p),
    ),
});

const findConstants = defineHigh({
  ...basic,
  id: "calc-derivative-find-constants",
  title: "함숫값과 미분계수로 미지수 구하기",
  description: "함숫값의 식과 미분계수의 식을 연립합니다.",
  // f = ex³ + ax² + bx + c, f(p) = …, f′(r) = …
  domain: () =>
    tuples(
      [0, 1, -1, 2].flatMap((e) =>
        nonzero(5).flatMap((a) =>
          nonzero(6).flatMap((b) =>
            range(-3, 3).flatMap((c) =>
              [1, 2, -1].flatMap((p) =>
                [1, 2, -1, -2]
                  .filter(
                    (r) =>
                      // ap² + bp 와 2ar + b 가 서로 다른 조건이어야 한다.
                      p * p !== 2 * r * p &&
                      (e !== 0 || c !== 0) &&
                      Math.abs(at([e, a, b, c], p)) <= 30 &&
                      thin(24, e, a, b, c, p, r),
                  )
                  .map((r) => [e, a, b, c, p, r]),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([e, a, b, c, p, r]) =>
    both(
      (t) =>
        listed(
          [
            `f(x)=${mixed([e, "a", "b", c], t)}`,
            value("f", p, at([e, a, b, c], p)),
            value("f'", r, at(derive([e, a, b, c]), r)),
          ],
          t,
        ),
      `함수 $f(x)$가 다음을 만족시킬 때, ${TWO}`,
    ),
  solve: ([, a, b]) => twoAnswer(a, b),
  check([e, a, b, c, p, r], answer) {
    const v = readTwo(answer);
    if (!v) return false;
    const g = (x: number) => at([e, v[0], v[1], c], x);
    return (
      close(g(p), at([e, a, b, c], p)) &&
      close(slope(g, r), 3 * e * r * r + 2 * a * r + b)
    );
  },
});

const differentiable = defineHigh({
  ...basic,
  id: "calc-derivative-differentiable",
  title: "미분가능하도록 하는 미지수",
  description: "경계에서 함숫값과 미분계수가 각각 같아야 합니다.",
  // [0, c, d, e, m, a, b] 왼쪽 cx² + dx + e, 오른쪽 ax + b · [1, …] 왼쪽 ax² + b, 오른쪽 dx + e · [2, …] 왼쪽 cx³ + dx, 오른쪽 ax² + b(…)
  domain: () =>
    tuples(
      [0, 1, 2].flatMap((mode) =>
        [1, 2, -1, 3].flatMap((c) =>
          range(-6, 6).flatMap((d) =>
            range(-5, 5).flatMap((e) =>
              [1, 2, -1, -2].flatMap((m) => {
                const [height, k] =
                  mode === 0
                    ? [at([c, d, e], m), 2 * c * m + d]
                    : mode === 1
                      ? [d * m + e, d]
                      : [at([c, 0, d, e], m), 3 * c * m * m + d];
                const a = mode === 0 ? k : k / (2 * m);
                const b = mode === 0 ? height - a * m : height - a * m * m;
                return Number.isInteger(a) &&
                  a !== 0 &&
                  (mode !== 1 || (d !== 0 && c === 1)) &&
                  Math.abs(a) <= 12 &&
                  Math.abs(b) <= 30 &&
                  thin(mode === 1 ? 1 : 5, mode, c, d, e, m)
                  ? [[mode, c, d, e, m, a, b]]
                  : [];
              }),
            ),
          ),
        ),
      ),
    ),
  prompt: ([mode, c, d, e, m]) =>
    both(
      (t) =>
        piecewise(
          mode === 0
            ? [
                [poly([c, d, e], t), 0, m],
                ["ax + b", 3, m],
              ]
            : mode === 1
              ? [
                  [mixed(["a", 0, "b"], t), 0, m],
                  [poly([d, e], t), 3, m],
                ]
              : [
                  [poly([c, 0, d, e], t), 0, m],
                  [mixed(["a", 0, "b"], t), 3, m],
                ],
          t,
        ),
      `함수 $f(x)$가 $x=${m}$에서 미분가능할 때, ${TWO}`,
    ),
  solve: (v) => twoAnswer(v[5], v[6]),
  check([mode, c, d, e, m], answer) {
    const v = readTwo(answer);
    if (!v) return false;
    const [a, b] = v;
    const unknown = (x: number) => (mode === 0 ? a * x + b : a * x * x + b);
    const known = (x: number) =>
      mode === 0
        ? (c * x + d) * x + e
        : mode === 1
          ? d * x + e
          : c * x ** 3 + d * x + e;
    return (
      close(unknown(m), known(m)) && close(slope(unknown, m), slope(known, m))
    );
  },
});

const divisible = defineHigh({
  ...basic,
  id: "calc-derivative-divisible",
  title: "완전제곱식으로 나누어떨어지는 다항식",
  description:
    "나누는 일차식이 0이 되는 값을 다항식과 그 도함수에 대입하면 모두 0입니다.",
  // x³ + cx² + ax + b = (x−p)²(x−r) → c = −2p − r. 꼴 1 은 x³ + ax² + bx + c, 꼴 2 는 x⁴ + ax + b
  domain: () =>
    tuples([
      ...[0, 1].flatMap((mode) =>
        nonzero(4).flatMap((p) =>
          range(-5, 5)
            .filter(
              (r) =>
                r !== p && (mode === 0 || r !== 0) && Math.abs(p * p * r) <= 48,
            )
            .map((r) => [mode, p, r]),
        ),
      ),
      ...nonzero(2).map((p) => [2, p, 0]),
    ]),
  prompt: ([mode, p, r]) =>
    both(
      (t) => {
        const c = expand([1, -p], [1, -p], [1, -r]);
        return mode === 0
          ? mixed([1, c[1], "a", "b"], t)
          : mode === 1
            ? mixed([1, "a", "b", c[3]], t)
            : mixed([1, 0, 0, "a", "b"], t);
      },
      `다음 다항식이 $${power(`(${poly([1, -p], true)})`, 2, true)}$으로 나누어떨어질 때, ${TWO}`,
    ),
  solve([mode, p, r]) {
    if (mode === 2) return twoAnswer(-4 * p ** 3, 3 * p ** 4);
    const c = expand([1, -p], [1, -p], [1, -r]);
    return mode ? twoAnswer(c[1], c[2]) : twoAnswer(c[2], c[3]);
  },
  // 답을 넣은 다항식을 실제로 두 번 나눈다.
  check([mode, p, r], answer) {
    const v = readTwo(answer);
    if (!v) return false;
    const c =
      mode === 0
        ? [1, -2 * p - r, ...v]
        : mode === 1
          ? [1, ...v, -p * p * r]
          : [1, 0, 0, ...v];
    const divide = (d: number[]) => {
      const out: number[] = [];
      for (const k of d) out.push(k + p * (out.at(-1) ?? 0));
      return [out.slice(0, -1), out.at(-1)!] as const;
    };
    const [first, r1] = divide(c);
    return r1 === 0 && divide(first)[1] === 0;
  },
});

const remainder = defineHigh({
  ...basic,
  id: "calc-derivative-remainder",
  title: "완전제곱식으로 나눈 나머지",
  description: "나머지를 일차식으로 놓고 양변을 미분합니다.",
  // xⁿ + kx^m + c 를 (x−p)² 으로
  domain: () =>
    tuples([
      ...[1, -1].flatMap((p) =>
        range(5, 12).flatMap((n) =>
          range(1, 4).flatMap((m) =>
            nonzero(3).flatMap((k) =>
              range(-2, 3)
                .filter((c) => thin(3, p, n, m, k, c))
                .map((c) => [p, n, m, k, c]),
            ),
          ),
        ),
      ),
      ...[2, -2].flatMap((p) =>
        range(3, 4).flatMap((n) =>
          range(1, 2).flatMap((m) =>
            nonzero(3).flatMap((k) => [0, 1, -1].map((c) => [p, n, m, k, c])),
          ),
        ),
      ),
    ]),
  prompt: ([p, n, m, k, c]) =>
    both(
      (t) =>
        `${power("x", n, t)} ${k < 0 ? "-" : "+"} ${Math.abs(k) === 1 ? "" : Math.abs(k)}${m === 1 ? "x" : power("x", m, t)}${tail(c)}`,
      `다음 다항식을 $${power(`(${poly([1, -p], true)})`, 2, true)}$으로 나누었을 때의 나머지를 구하시오.`,
    ),
  solve([p, n, m, k, c]) {
    const a = n * p ** (n - 1) + k * m * p ** (m - 1);
    const b = p ** n + k * p ** m + c - a * p;
    return expressionAnswer(whole([a, b]));
  },
  // 조립제법으로 두 번 나누어 나머지를 만든다.
  check([p, n, m, k, c], answer) {
    const v = readExpression(answer);
    if (!v || v.constant) return false;
    const d = Array<number>(n + 1).fill(0);
    d[0] = 1;
    d[n - m] += k;
    d[n] += c;
    const divide = (e: number[]) => {
      const out: number[] = [];
      for (const x of e) out.push(x + p * (out.at(-1) ?? 0));
      return [out.slice(0, -1), out.at(-1)!] as const;
    };
    const [first, r1] = divide(d);
    const r2 = divide(first)[1];
    return samePlaces(
      (x) => at(v.c, x),
      (x) => r2 * (x - p) + r1,
    );
  },
});

const selfReference = defineHigh({
  ...basic,
  id: "calc-derivative-self-reference",
  title: "미분계수를 포함한 함수",
  description: "미분계수는 상수이므로 한 문자로 놓고 구합니다.",
  // f = ax³ + bx² + k·f′(p)·x^e, e = 1 또는 2 → f′(r)
  domain: () =>
    tuples(
      [0, 1, 2, -1].flatMap((a) =>
        range(-4, 4).flatMap((b) =>
          [1, 2].flatMap((e) =>
            [1, 2, 3, -1, -2].flatMap((k) =>
              [1, -1, 2].flatMap((p) =>
                range(-2, 3)
                  .filter((r) => {
                    const left = 1 - k * e * p ** (e - 1);
                    const right = 3 * a * p * p + 2 * b * p;
                    return (
                      count([a, b]) > 0 &&
                      !(e === 2 && b !== 0) &&
                      left !== 0 &&
                      right !== 0 &&
                      Number.isInteger(right / left) &&
                      r !== p &&
                      !(e === 2 && r === 0) &&
                      thin(2, a, b, e, k, p, r)
                    );
                  })
                  .map((r) => [a, b, e, k, p, r]),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([a, b, e, k, p, r]) =>
    both(
      (t) =>
        `${f([a, b, 0, 0], t)} ${k < 0 ? "-" : "+"} ${Math.abs(k) === 1 ? "" : Math.abs(k)}${e === 2 ? power("x", 2, t) : "x"}f'(${p})`,
      `함수 $f(x)$에 대하여 $f'(${r})$의 값을 구하시오.`,
    ),
  solve([a, b, e, k, p, r]) {
    const K = (3 * a * p * p + 2 * b * p) / (1 - k * e * p ** (e - 1));
    return numberAnswer(3 * a * r * r + 2 * b * r + k * K * e * r ** (e - 1));
  },
  // f′(p) 의 값을 하나씩 넣어 등식이 맞는 것을 찾는다.
  check([a, b, e, k, p, r], answer) {
    const make = (K: number) => (x: number) =>
      a * x ** 3 + b * x * x + k * K * x ** e;
    const found = range(-80, 80).filter((K) => close(slope(make(K), p), K));
    return (
      found.length === 1 && close(numberValue(answer), slope(make(found[0]), r))
    );
  },
});

// ───────────────────────── 접선 ─────────────────────────

/** 직선 여럿 — 정규형은 직선마다 [기울기 분자, 분모, 절편 분자, 분모]. */
const lines = shown(
  "expression",
  (v, t) =>
    range(0, v.length / 4 - 1)
      .map((i) => {
        const [m, md, n, nd] = v.slice(4 * i, 4 * i + 4);
        const body = `y=${polyText(univariate([rational(m, md), rational(n, nd)]), t)}`;
        return t ? `{${body}}` : body;
      })
      .join(t ? ",\\ \\allowbreak " : ", "),
  (v) =>
    v.length > 0 &&
    v.length % 4 === 0 &&
    v.every((n, i) => i % 2 === 1 || lowest(n, v[i + 1])),
);
/** 기울기와 지나는 점으로. 여럿이면 기울기, 절편이 작은 것부터. */
const linesAnswer = (list: readonly (readonly [Q, Q])[]) =>
  lines.write(
    ...[...list]
      .sort(
        ([a, b], [c, d]) =>
          a[0] / a[1] - c[0] / c[1] || b[0] / b[1] - d[0] / d[1],
      )
      .flatMap(([m, n]) => [...m, ...n]),
  );
const readLines = (answer: ArithmeticV2Answer): [number, number][] | null => {
  const v = lines.read(answer);
  return v
    ? range(0, v.length / 4 - 1).map((i) => [
        v[4 * i] / v[4 * i + 1],
        v[4 * i + 2] / v[4 * i + 3],
      ])
    : null;
};
/** 직선이 x = p 에서 곡선에 접하는가 — 차가 겹근을 갖는다. */
const touches = (c: Coefficients, [m, n]: readonly number[], p: number) => {
  const gap = (x: number) => at(c, x) - m * x - n;
  return near(gap(p), 0) && near(slope(gap, p), 0);
};
const sorted = (list: readonly (readonly [number, number])[]) =>
  list.every(
    ([m, n], i) =>
      i === 0 ||
      list[i - 1][0] < m ||
      (list[i - 1][0] === m && list[i - 1][1] < n),
  );

const atPoint = defineHigh({
  ...tangentUnit,
  id: "calc-tangent-at-point",
  title: "곡선 위의 점에서의 접선",
  description: "미분계수로 기울기를 구하고 점을 지나게 합니다.",
  domain: () =>
    tuples(
      CUBICS().flatMap((v) =>
        [0, 1, 2, -1, -2]
          .filter(
            (p) =>
              Math.abs(at(v, p)) <= 12 &&
              at(derive(v), p) !== 0 &&
              thin(12, ...v, p),
          )
          .map((p) => [...v, p]),
      ),
    ),
  prompt: ([a, b, c, d, p]) =>
    both(
      (t) => curve([a, b, c, d], t),
      `다음 곡선 위의 점 $(${p}, ${at([a, b, c, d], p)})$에서의 접선의 방정식을 구하시오.`,
    ),
  solve([a, b, c, d, p]) {
    const m = at(derive([a, b, c, d]), p);
    return linesAnswer([[q(m), q(at([a, b, c, d], p) - m * p)]]);
  },
  check([a, b, c, d, p], answer) {
    const v = readLines(answer);
    return v?.length === 1 && touches([a, b, c, d], v[0], p);
  },
});

const normal = defineHigh({
  ...tangentUnit,
  id: "calc-tangent-normal",
  title: "접선에 수직인 직선",
  description: "수직인 두 직선의 기울기의 곱은 -1입니다.",
  domain: () =>
    tuples(
      CUBICS().flatMap((v) =>
        [0, 1, 2, -1, -2]
          .filter((p) => {
            const m = at(derive(v), p);
            return (
              Math.abs(at(v, p)) <= 9 &&
              m !== 0 &&
              Math.abs(m) <= 6 &&
              thin(12, ...v, p)
            );
          })
          .map((p) => [...v, p]),
      ),
    ),
  prompt: ([a, b, c, d, p]) =>
    both(
      (t) => curve([a, b, c, d], t),
      `다음 곡선 위의 점 $(${p}, ${at([a, b, c, d], p)})$${withEul(at([a, b, c, d], p))} 지나고 이 점에서의 접선에 수직인 직선의 방정식을 구하시오.`,
    ),
  solve([a, b, c, d, p]) {
    const m = at(derive([a, b, c, d]), p);
    return linesAnswer([[q(-1, m), q(at([a, b, c, d], p) * m + p, m)]]);
  },
  check([a, b, c, d, p], answer) {
    const v = readLines(answer);
    if (v?.length !== 1) return false;
    const [m, n] = v[0];
    const g = (x: number) => at([a, b, c, d], x);
    return near(m * p + n, g(p)) && near(m * slope(g, p), -1);
  },
});

const givenSlope = defineHigh({
  ...tangentUnit,
  id: "calc-tangent-given-slope",
  title: "기울기가 주어진 접선",
  description: "도함수의 값이 기울기와 같은 점을 찾습니다.",
  // [0, a, b, c, p, 0] ax² + bx + c, 접점 p · [1, k, p, r, s, d] 기울기 s, f′ − s = 3k(x−p)(x−r), f(0) = d
  domain: () =>
    tuples([
      ...[1, 2, -1, 3].flatMap((a) =>
        range(-5, 5).flatMap((b) =>
          range(-4, 5).flatMap((c) =>
            range(-3, 3)
              .filter((p) => 2 * a * p + b !== 0 && thin(5, a, b, c, p))
              .map((p) => [0, a, b, c, p, 0]),
          ),
        ),
      ),
      ...[1, -1].flatMap((k) =>
        range(-3, 2).flatMap((p) =>
          range(p + 1, 4).flatMap((r) =>
            nonzero(6).flatMap((s) =>
              range(-3, 4)
                .filter((d) => (p + r) % 2 === 0 && thin(2, k, p, r, s, d))
                .map((d) => [1, k, p, r, s, d]),
            ),
          ),
        ),
      ),
    ]),
  prompt(v) {
    const [c, m] = slopeCurve(v);
    return both(
      (t) => curve(c, t),
      `다음 곡선에 접하고 기울기가 $${m}$인 직선의 방정식을 ${v[0] ? "모두 " : ""}구하시오.`,
    );
  },
  solve(v) {
    const [c, m] = slopeCurve(v);
    const points = v[0] ? [v[2], v[3]] : [v[4]];
    return linesAnswer(points.map((p) => [q(m), q(at(c, p) - m * p)]));
  },
  // 눈금에서 접점을 모두 찾아 답의 직선과 하나씩 맞춘다.
  check(v, answer) {
    const [c, m] = slopeCurve(v);
    const list = readLines(answer);
    if (!list || !sorted(list)) return false;
    const points = range(-12, 12).filter((x) =>
      near(
        slope((s) => at(c, s), x),
        m,
      ),
    );
    return (
      points.length === list.length &&
      list.every((l) => l[0] === m) &&
      points.every((p) => list.some((l) => touches(c, l, p)))
    );
  },
});
function slopeCurve(v: readonly number[]): [number[], number] {
  if (v[0] === 0) return [[v[1], v[2], v[3]], 2 * v[1] * v[4] + v[2]];
  const [, k, p, r, s, d] = v;
  return [[k, (-3 * k * (p + r)) / 2 || 0, 3 * k * p * r + s, d], s];
}

const fromOutside = defineHigh({
  ...tangentUnit,
  id: "calc-tangent-from-point",
  title: "곡선 밖의 점에서 그은 접선",
  description: "접점의 좌표를 문자로 놓고 주어진 점을 지나게 합니다.",
  // y = ax² + bx + c, 접점 p < r → 만나는 점 ((p+r)/2, apr + b(p+r)/2 + c)
  // a = 0 이면 y = cx³ + bx + p, 접점 r → 점 (0, p − 2cr³)
  domain: () =>
    tuples([
      ...[1, -1].flatMap((c) =>
        range(-4, 4).flatMap((b) =>
          range(-3, 4).flatMap((d) =>
            [1, -1, 2, -2]
              .filter((r) => thin(2, c, b, d, r))
              .map((r) => [0, b, c, d, r]),
          ),
        ),
      ),
      ...[1, -1, 2].flatMap((a) =>
        range(-4, 4).flatMap((b) =>
          range(-3, 4).flatMap((c) =>
            range(-3, 3).flatMap((p) =>
              [2, 4]
                .filter(
                  (w) =>
                    Math.abs(a * p * (p + w) + b * (p + w / 2) + c) <= 12 &&
                    thin(3, a, b, c, p, w),
                )
                .map((w) => [a, b, c, p, p + w]),
            ),
          ),
        ),
      ),
    ]),
  prompt: ([a, b, c, p, r]) =>
    both(
      (t) => (a === 0 ? curve([c, 0, b, p], t) : curve([a, b, c], t)),
      `점 $${a === 0 ? `(0, ${p - 2 * c * r ** 3})` : `(${(p + r) / 2}, ${a * p * r + (b * (p + r)) / 2 + c})`}$에서 다음 곡선에 그은 접선의 방정식을 ${a ? "모두 " : ""}구하시오.`,
    ),
  solve: ([a, b, c, p, r]) =>
    linesAnswer(
      a === 0
        ? [[q(3 * c * r * r + b), q(p - 2 * c * r ** 3)]]
        : [p, r].map((x) => {
            const m = 2 * a * x + b;
            return [q(m), q(c - a * x * x)] as const;
          }),
    ),
  check([a, b, c, p, r], answer) {
    const list = readLines(answer);
    if (a === 0) {
      // 그 점을 지나는 접선의 접점은 눈금에서 하나뿐이다.
      const g = [c, 0, b, p];
      const y = p - 2 * c * r ** 3;
      const points = range(-40, 40)
        .map((i) => i / 4)
        .filter((s) => near(at(g, s) - s * slope((x) => at(g, x), s), y));
      return (
        list?.length === 1 &&
        points.length === 1 &&
        list[0][1] === y &&
        touches(g, list[0], points[0])
      );
    }
    if (!list || list.length !== 2 || !sorted(list)) return false;
    const [x, y] = [(p + r) / 2, a * p * r + (b * (p + r)) / 2 + c];
    return list.every(
      ([m, n]) =>
        near(m * x + n, y) &&
        // 직선과 포물선이 한 점에서 만난다.
        near((b - m) ** 2, 4 * a * (c - n)),
    );
  },
});

const tangentConstants = defineHigh({
  ...tangentUnit,
  id: "calc-tangent-find-constants",
  title: "접선의 기울기로 미지수 구하기",
  description: "점을 지나는 조건과 기울기의 조건을 함께 씁니다.",
  // y = ex³ + ax² + bx + c (꼴 0), y = x³ + cx² + ax + b (꼴 1), 점 x = p, 기울기 m
  domain: () =>
    tuples(
      [0, 1].flatMap((mode) =>
        [1, -1, 2].flatMap((e) =>
          range(-5, 5).flatMap((a) =>
            range(-6, 6).flatMap((b) =>
              range(-4, 4).flatMap((c) =>
                [1, 2, -1, -2]
                  .filter(
                    (p) =>
                      a !== 0 &&
                      b !== 0 &&
                      c !== 0 &&
                      Math.abs(at(tangentCubic(mode, e, a, b, c), p)) <= 15 &&
                      thin(16, mode, e, a, b, c, p),
                  )
                  .map((p) => [mode, e, a, b, c, p]),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt([mode, e, a, b, c, p]) {
    const g = tangentCubic(mode, e, a, b, c);
    return both(
      (t) => `y=${mixed(mode ? [e, c, "a", "b"] : [e, "a", "b", c], t)}`,
      `다음 곡선 위의 점 $(${p}, ${at(g, p)})$에서의 접선의 기울기가 $${at(derive(g), p)}$일 때, ${TWO}`,
    );
  },
  solve: ([, , a, b]) => twoAnswer(a, b),
  check([mode, e, a, b, c, p], answer) {
    const v = readTwo(answer);
    if (!v) return false;
    const [g, h] = [
      tangentCubic(mode, e, a, b, c),
      tangentCubic(mode, e, v[0], v[1], c),
    ];
    return (
      close(at(g, p), at(h, p)) &&
      close(
        slope((x) => at(h, x), p),
        at(derive(g), p),
      )
    );
  },
});
function tangentCubic(
  mode: number,
  e: number,
  a: number,
  b: number,
  c: number,
): number[] {
  return mode ? [e, c, a, b] : [e, a, b, c];
}

/** 구간 (low, high) 안에서 3kx² + 2bx + c = 0 의 해가 하나일 때 그 해. */
const onlyInside = (
  k: number,
  b: number,
  c: number,
  low: number,
  high: number,
) => {
  const D = b * b - 3 * k * c;
  if (D < 0) return null;
  const found = (D === 0 ? [1] : [1, -1])
    .map((s) => surd(-b, s, D, 3 * k))
    .filter((v) => {
      const x = (v[0] + v[1] * Math.sqrt(v[2])) / v[3];
      return x > low + 1e-9 && x < high - 1e-9;
    });
  return found.length === 1 && isSurd(found[0]) ? found[0] : null;
};
const rolle = defineHigh({
  ...tangentUnit,
  id: "calc-rolle-constant",
  title: "롤의 정리를 만족시키는 값",
  description: "양 끝의 함숫값이 같으면 접선이 x축에 평행한 점이 있습니다.",
  // f = k(x−low)(x−high)(x−r) + d
  domain: () =>
    tuples(
      [1, -1].flatMap((k) =>
        range(-4, 2).flatMap((low) =>
          range(low + 1, 4).flatMap((high) =>
            range(-6, 6).flatMap((r) =>
              range(-2, 3)
                .filter((d) => {
                  if (r > low && r < high) return false;
                  const c = expand([k], [1, -low], [1, -high], [1, -r]);
                  const v = onlyInside(k, c[1], c[2], low, high);
                  return (
                    v !== null &&
                    v[2] <= 21 &&
                    Math.abs(c[3]) <= 20 &&
                    (v[1] === 0 || thin(4, k, low, high, r, d))
                  );
                })
                .map((d) => [k, low, high, r, d]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([k, low, high, r, d]) =>
    both(
      (t) => f(combine(expand([k], [1, -low], [1, -high], [1, -r]), [d]), t),
      `함수 $f(x)$에 대하여 닫힌구간 $[${low}, ${high}]$에서 롤의 정리를 만족시키는 상수 $c$의 값을 구하시오.`,
    ),
  solve([k, low, high, r]) {
    const c = expand([k], [1, -low], [1, -high], [1, -r]);
    return surdAnswer(onlyInside(k, c[1], c[2], low, high)!);
  },
  check([k, low, high, r], answer) {
    const x = readSurd(answer);
    const g = (s: number) => k * (s - low) * (s - high) * (s - r);
    return x > low && x < high && Math.abs(slope(g, x)) < 1e-7;
  },
});
const meanValue = defineHigh({
  ...tangentUnit,
  id: "calc-mean-value-constant",
  title: "평균값 정리를 만족시키는 값",
  description: "평균변화율과 미분계수가 같은 값을 열린구간에서 찾습니다.",
  // f = kx³ + bx² + cx + d, [low, high]
  domain: () =>
    tuples(
      [0, 1, -1].flatMap((k) =>
        range(-3, 3).flatMap((b) =>
          range(-4, 4).flatMap((c) =>
            range(-3, 1).flatMap((low) =>
              range(low + 1, 4)
                .filter((high) => {
                  if (k === 0)
                    return b !== 0 && c !== 0 && thin(5, b, c, low, high);
                  const g = [k, b, c, 0];
                  const m = (at(g, high) - at(g, low)) / (high - low);
                  const v = onlyInside(k, b, c - m, low, high);
                  return (
                    m !== 0 &&
                    v !== null &&
                    v[2] <= 21 &&
                    (v[1] === 0 || thin(8, k, b, c, low, high))
                  );
                })
                .map((high) => [k, b, c, low, high]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([k, b, c, low, high]) =>
    both(
      (t) => f([k, b, c, 0], t),
      `함수 $f(x)$에 대하여 닫힌구간 $[${low}, ${high}]$에서 평균값 정리를 만족시키는 상수 $c$의 값을 구하시오.`,
    ),
  solve([k, b, c, low, high]) {
    if (k === 0) return surdAnswer(surd(low + high, 0, 1, 2));
    const g = [k, b, c, 0];
    return surdAnswer(
      onlyInside(
        k,
        b,
        c - (at(g, high) - at(g, low)) / (high - low),
        low,
        high,
      )!,
    );
  },
  check([k, b, c, low, high], answer) {
    const x = readSurd(answer);
    const g = (s: number) => ((k * s + b) * s + c) * s;
    return (
      x > low &&
      x < high &&
      near(slope(g, x), (g(high) - g(low)) / (high - low))
    );
  },
});

// ───────────────────────── 증가 · 감소, 극대 · 극소 ─────────────────────────

/** f′ = 3k(x−p)(x−r) 또는 6k(x−p)(x−r) 인 삼차함수. p + r 이 홀수이면 두 배한다. */
const fromCritical = (k: number, p: number, r: number, d: number): number[] => {
  const m = (p + r) % 2 === 0 ? k : 2 * k;
  return [m, (-3 * m * (p + r)) / 2 || 0, 3 * m * p * r || 0, d];
};
const CRITICAL = once(() =>
  [1, -1].flatMap((k) =>
    range(-4, 3).flatMap((p) =>
      range(p + 1, 5).flatMap((r) =>
        range(-5, 6)
          .filter((d) => {
            const c = fromCritical(k, p, r, d);
            return (
              Math.abs(at(c, p)) <= 60 && Math.abs(at(c, r)) <= 60 && r - p <= 5
            );
          })
          .map((d) => [k, p, r, d]),
      ),
    ),
  ),
);

/** 구간 — [0, p, r] = [p, r] · [1, p, r] = (−∞, p], [r, ∞) */
const intervals = shown(
  "interval",
  ([mode, p, r], t) =>
    mode
      ? t
        ? `{(-\\infty, ${p}]},\\ \\allowbreak {[${r}, \\infty)}`
        : `(-∞, ${p}], [${r}, ∞)`
      : `[${p}, ${r}]`,
  (v) => v.length === 3 && (v[0] === 0 || v[0] === 1) && v[1] < v[2],
);
const monotone = defineHigh({
  ...shape,
  id: "calc-monotone-intervals",
  title: "삼차함수가 증가하거나 감소하는 구간",
  description: "도함수의 부호를 조사합니다.",
  // […함수, 0 감소 · 1 증가]
  domain: () =>
    tuples(
      CRITICAL().flatMap((v) =>
        [0, 1].filter((up) => thin(2, ...v, up)).map((up) => [...v, up]),
      ),
    ),
  prompt: ([k, p, r, d, up]) =>
    both(
      (t) => f(fromCritical(k, p, r, d), t),
      `함수 $f(x)$가 ${up ? "증가" : "감소"}하는 구간을 구하시오.`,
    ),
  solve: ([k, p, r, , up]) =>
    intervals.write(k > 0 === (up === 1) ? 1 : 0, p, r),
  check([k, p, r, d, up], answer) {
    const v = intervals.read(answer);
    if (!v) return false;
    const c = fromCritical(k, p, r, d);
    // 1/4 칸마다 이웃한 두 값을 견준다.
    return range(-40, 40).every((i) => {
      const [x, y] = [i / 4, (i + 1) / 4];
      const inside = v[0] ? y <= v[1] || x >= v[2] : x >= v[1] && y <= v[2];
      const rises = at(c, y) > at(c, x);
      return inside === (rises === (up === 1));
    });
  },
});

/** 앞머리 k 와 문자의 자리. [0, s, k, m] s(kx³ + 3km²x) + ax² · [1, s, k, b] s(kx³ + bx²) + ax */
const withLetter = ([mode, s, k, m, d]: readonly number[], t: boolean) =>
  `f(x)=${mixed(
    mode ? [s * k, s * m, "a", d] : [s * k, "a", 3 * s * k * m * m, d],
    t,
  )}`;
const LETTERS = [
  ...[1, 2].flatMap((k) => range(1, 5 - k).map((m) => [0, k, m])),
  ...[1, 2].flatMap((k) =>
    nonzero(8)
      .filter((b) => b !== 7 && b !== -7)
      .map((b) => [1, k, b]),
  ),
];
/** 도함수의 가장 작은(s < 0 이면 가장 큰) 값의 부호 — 음이면 부호가 두 번 바뀐다. */
const vertexSign = ([mode, s, k, m]: readonly number[], a: number): number => {
  const [A, B, C] = mode
    ? [3 * s * k, 2 * s * m, a]
    : [3 * s * k, 2 * a, 3 * s * k * m * m];
  return signOf(s * (C - (B * B) / (4 * A)) + 1, 1);
};
const monotoneCondition = defineHigh({
  ...shape,
  id: "calc-monotone-condition",
  title: "실수 전체에서 증가하거나 감소할 조건",
  description: "도함수의 부호가 바뀌지 않도록 판별식을 씁니다.",
  domain: () =>
    tuples(
      LETTERS.flatMap(([mode, k, m]) =>
        [1, -1].flatMap((s) =>
          range(-5, 5)
            .filter((d) => thin(3, mode, s, k, m, d))
            .map((d) => [mode, s, k, m, d]),
        ),
      ),
    ),
  prompt: (v) =>
    both(
      (t) => withLetter(v, t),
      `함수 $f(x)$가 실수 전체의 집합에서 ${v[1] > 0 ? "증가" : "감소"}하도록 하는 실수 $a$의 값의 범위를 구하시오.`,
    ),
  solve: ([mode, s, k, m]) =>
    mode
      ? rangeAnswer([ray(s > 0 ? 3 : 1, point(s * m * m, 3 * k))], "a")
      : rangeAnswer(
          outsideOrBetween(1, point(-3 * k * m), point(3 * k * m)),
          "a",
        ),
  check: (v, answer) =>
    agreesOnLine(answer, (x, n) => vertexSign(v, x / n) >= 0, { name: "a" }),
});

const monotoneInterval = defineHigh({
  ...shape,
  id: "calc-monotone-on-interval",
  title: "주어진 구간에서 증가하거나 감소할 조건",
  description: "구간에서 도함수의 최솟값이나 최댓값을 0과 비교합니다.",
  // kx³ + bx² + ax + d, [low, high], 1 증가 · 0 감소
  domain: () =>
    tuples(
      [1, -1].flatMap((k) =>
        nonzero(6).flatMap((b) =>
          range(-3, 2).flatMap((low) =>
            range(low + 1, 4).flatMap((high) =>
              [1, 0].flatMap((up) =>
                range(-3, 3)
                  .filter((d) => {
                    const [n, m] = steepest(k, b, low, high, up);
                    return (
                      Math.abs(n / m) <= 36 && thin(9, k, b, low, high, up, d)
                    );
                  })
                  .map((d) => [k, b, low, high, up, d]),
              ),
            ),
          ),
        ),
      ),
    ),
  prompt: ([k, b, low, high, up, d]) =>
    both(
      (t) => `f(x)=${mixed([k, b, "a", d], t)}`,
      `함수 $f(x)$가 닫힌구간 $[${low}, ${high}]$에서 ${up ? "증가" : "감소"}하도록 하는 실수 $a$의 값의 범위를 구하시오.`,
    ),
  solve([k, b, low, high, up]) {
    const [n, m] = steepest(k, b, low, high, up);
    return rangeAnswer([ray(up ? 3 : 1, point(-n || 0, m))], "a");
  },
  // 1/3 눈금마다 도함수의 부호를 정수로 계산한다. 꼭짓점도 이 눈금에 있다.
  check: ([k, b, low, high, up], answer) =>
    agreesOnLine(
      answer,
      (x, n) =>
        range(3 * low, 3 * high).every((i) => {
          const v = (k * i * i + 2 * b * i) * n + 3 * x;
          return up ? v >= 0 : v <= 0;
        }),
      { name: "a" },
    ),
});
/** 구간에서 3kx² + 2bx 의 최솟값(up) 또는 최댓값. */
function steepest(
  k: number,
  b: number,
  low: number,
  high: number,
  up: number,
): Q {
  const values: Q[] = [low, high].map((x) => q(3 * k * x * x + 2 * b * x));
  const v = -b / (3 * k);
  if (v > low && v < high) values.push(q(-b * b, 3 * k));
  return values.reduce((u, w) => {
    const less = w[0] / w[1] < u[0] / u[1];
    return less === (up === 1) ? w : u;
  });
}

const EXTREMA = ["극댓값", "극솟값"];
/** 이웃한 값보다 크거나 작은 눈금. */
const peaks = (g: (x: number) => number, sign: number, reach = 12) =>
  range(-reach * 2, reach * 2)
    .map((i) => i / 2)
    .filter(
      (x) => sign * (g(x) - g(x - 0.05)) > 0 && sign * (g(x) - g(x + 0.05)) > 0,
    );
const extremaCubic = defineHigh({
  ...shape,
  id: "calc-extrema-cubic",
  title: "삼차함수의 극값",
  description: "도함수가 0이 되는 곳에서 부호의 변화를 봅니다.",
  domain: () => tuples(CRITICAL()),
  prompt: ([k, p, r, d]) =>
    both(
      (t) => f(fromCritical(k, p, r, d), t),
      "함수 $f(x)$의 극댓값과 극솟값을 차례로 구하시오.",
    ),
  solve([k, p, r, d]) {
    const c = fromCritical(k, p, r, d);
    const [u, v]: Q[] = [q(at(c, p)), q(at(c, r))];
    return labelledAnswer(EXTREMA, k > 0 ? [u, v] : [v, u]);
  },
  check([k, p, r, d], answer) {
    const v = readLabelled(answer, EXTREMA);
    const g = (x: number) => at(fromCritical(k, p, r, d), x);
    const [high, low] = [peaks(g, 1), peaks(g, -1)];
    return (
      v !== null &&
      high.length === 1 &&
      low.length === 1 &&
      close(g(high[0]), v[0][0] / v[0][1]) &&
      close(g(low[0]), v[1][0] / v[1][1])
    );
  },
});

/** 사차함수 [0, k, m, d] k(x⁴ − 2m²x²) + d · [1, k, m, d] k(3x⁴ − 4mx³) + d */
const quarticOf = ([mode, k, m, d]: readonly number[]) =>
  mode ? [3 * k, -4 * k * m, 0, 0, d] : [k, 0, -2 * k * m * m, 0, d];
const extremaQuartic = defineHigh({
  ...shape,
  id: "calc-extrema-quartic",
  title: "사차함수의 극값",
  description: "도함수의 부호가 바뀌지 않는 곳에서는 극값을 갖지 않습니다.",
  domain: () =>
    tuples([
      ...[1, -1, 2].flatMap((k) =>
        [1, 2, 3]
          .filter((m) => m < 3 || k !== 2)
          .flatMap((m) => range(-6, 7).map((d) => [0, k, m, d])),
      ),
      ...[1, -1].flatMap((k) =>
        nonzero(3).flatMap((m) => range(-6, 7).map((d) => [1, k, m, d])),
      ),
    ]),
  prompt: (v) =>
    both(
      (t) => f(quarticOf(v), t),
      v[0]
        ? `함수 $f(x)$의 ${v[1] > 0 ? "극솟값" : "극댓값"}을 구하시오.`
        : "함수 $f(x)$의 극댓값과 극솟값을 차례로 구하시오.",
    ),
  solve(v) {
    const [mode, k, m, d] = v;
    const c = quarticOf(v);
    if (mode) return numberAnswer(at(c, m));
    const [u, w]: Q[] = [q(d), q(at(c, m))];
    return labelledAnswer(EXTREMA, k > 0 ? [u, w] : [w, u]);
  },
  check(v, answer) {
    const g = (x: number) => at(quarticOf(v), x);
    const values = (sign: number) => [...new Set(peaks(g, sign).map(g))];
    const [high, low] = [values(1), values(-1)];
    if (v[0]) {
      const all = [...high, ...low];
      return all.length === 1 && close(all[0], numberValue(answer));
    }
    const w = readLabelled(answer, EXTREMA);
    return (
      w !== null &&
      high.length === 1 &&
      low.length === 1 &&
      close(high[0], w[0][0] / w[0][1]) &&
      close(low[0], w[1][0] / w[1][1])
    );
  },
});

const extremaPositions = defineHigh({
  ...shape,
  id: "calc-extrema-positions",
  title: "극값을 갖는 점으로 미지수 구하기",
  description: "극값을 갖는 두 x의 값에서 도함수가 0임을 이용합니다.",
  // k 와 상수항만 드러내고 x², x 의 계수를 a, b 로 감춘다
  domain: () => tuples(CRITICAL().filter((v) => thin(2, ...v))),
  prompt([k, p, r, d]) {
    const c = fromCritical(k, p, r, d);
    const [high, low] = k > 0 ? [p, r] : [r, p];
    return both(
      (t) => `f(x)=${mixed([c[0], "a", "b", d], t)}`,
      `함수 $f(x)$가 $x=${high}$에서 극대이고 $x=${low}$에서 극소일 때, ${TWO}`,
    );
  },
  solve([k, p, r, d]) {
    const c = fromCritical(k, p, r, d);
    return twoAnswer(c[1], c[2]);
  },
  check([k, p, r, d], answer) {
    const v = readTwo(answer);
    if (!v) return false;
    const lead = (p + r) % 2 === 0 ? k : 2 * k;
    const g = (x: number) => at([lead, v[0], v[1], d], x);
    const [high, low] = k > 0 ? [p, r] : [r, p];
    return (
      peaks(g, 1).join() === String(high) && peaks(g, -1).join() === String(low)
    );
  },
});

const extremaGiven = defineHigh({
  ...shape,
  id: "calc-extrema-given-value",
  title: "극값으로 미지수 구하기",
  description: "함숫값의 조건과 도함수가 0이 되는 조건을 함께 씁니다.",
  // f = ex³ + ax² + bx + c, x = p 에서 극값
  domain: () =>
    tuples(
      [1, -1, 2].flatMap((e) =>
        range(-9, 9).flatMap((a) =>
          range(-5, 5).flatMap((c) =>
            [1, 2, 3, -1, -2, -3]
              .filter((p) => {
                const b = -3 * e * p * p - 2 * a * p;
                return (
                  a !== 0 &&
                  b !== 0 &&
                  a !== -3 * e * p &&
                  Math.abs(b) <= 24 &&
                  Math.abs(at([e, a, b, c], p)) <= 30 &&
                  thin(2, e, a, c, p)
                );
              })
              .map((p) => [e, a, c, p]),
          ),
        ),
      ),
    ),
  prompt([e, a, c, p]) {
    const b = -3 * e * p * p - 2 * a * p;
    // f″(p) = 6ep + 2a
    const kind = 6 * e * p + 2 * a < 0 ? "극댓값" : "극솟값";
    return both(
      (t) => `f(x)=${mixed([e, "a", "b", c], t)}`,
      `함수 $f(x)$가 $x=${p}$에서 ${kind} $${at([e, a, b, c], p)}$${ending(at([e, a, b, c], p))} 가질 때, ${TWO}`,
    );
  },
  solve: ([e, a, , p]) => twoAnswer(a, -3 * e * p * p - 2 * a * p),
  check([e, a, c, p], answer) {
    const v = readTwo(answer);
    if (!v) return false;
    const b = -3 * e * p * p - 2 * a * p;
    const g = (x: number) => at([e, v[0], v[1], c], x);
    const sign = 6 * e * p + 2 * a < 0 ? 1 : -1;
    return (
      close(g(p), at([e, a, b, c], p)) &&
      close(slope(g, p), 0) &&
      sign * (g(p) - g(p - 0.05)) > 0 &&
      sign * (g(p) - g(p + 0.05)) > 0
    );
  },
});
/** 수 뒤의 을 · 를 — 한글로 읽은 끝소리에 받침이 있는가. */
function ending(n: number): string {
  const last = Math.abs(n) % 10;
  // 영 · 일 · 삼 · 육 · 칠 · 팔, 십으로 끝나는 수
  return [0, 1, 3, 6, 7, 8].includes(last) ? "을" : "를";
}

const extremaOther = defineHigh({
  ...shape,
  id: "calc-extrema-other-value",
  title: "도함수와 한 극값으로 다른 극값 구하기",
  description: "적분상수를 구한 다음 다른 극값을 계산합니다.",
  // […함수, 0 극댓값을 준다 · 1 극솟값을 준다]
  domain: () =>
    tuples(
      CRITICAL().flatMap((v) =>
        [0, 1].filter((w) => thin(3, ...v, w)).map((w) => [...v, w]),
      ),
    ),
  prompt([k, p, r, d, which]) {
    const c = fromCritical(k, p, r, d);
    const given = at(c, k > 0 === (which === 0) ? p : r);
    const [one, other] = which ? ["극솟값", "극댓값"] : ["극댓값", "극솟값"];
    return both(
      (t) => `f'(x)=${poly(derive(c), t)}`,
      `도함수가 다음과 같은 함수 $f(x)$의 ${one}이 $${given}$일 때, ${other}을 구하시오.`,
    );
  },
  solve([k, p, r, d, which]) {
    return numberAnswer(
      at(fromCritical(k, p, r, d), k > 0 === (which === 0) ? r : p),
    );
  },
  // 두 극값의 차는 도함수를 그 사이에서 적분한 값이다.
  check([k, p, r, d, which], answer) {
    const c = fromCritical(k, p, r, d);
    const [from, to] = k > 0 === (which === 0) ? [p, r] : [r, p];
    const m = c[0];
    return close(
      numberValue(answer) - at(c, from),
      area((x) => 3 * m * (x - p) * (x - r), from, to),
    );
  },
});

const extremaCondition = defineHigh({
  ...shape,
  id: "calc-extrema-condition",
  title: "극값을 가질 조건",
  description:
    "도함수의 부호가 바뀌려면 도함수가 서로 다른 두 실수에서 0이어야 합니다.",
  // [꼴, 부호, k, m, d, 0 갖지 않는다 · 1 갖는다]
  domain: () =>
    tuples(
      LETTERS.flatMap(([mode, k, m]) =>
        [1, -1].flatMap((s) =>
          [0, 1].flatMap((has) =>
            range(-5, 5)
              .filter((d) => thin(has ? 4 : 8, mode, s, k, m, d, has))
              .map((d) => [mode, s, k, m, d, has]),
          ),
        ),
      ),
    ),
  prompt: (v) =>
    both(
      (t) => withLetter(v, t),
      v[5]
        ? "함수 $f(x)$가 극댓값과 극솟값을 모두 갖도록 하는 실수 $a$의 값의 범위를 구하시오."
        : "함수 $f(x)$가 극값을 갖지 않도록 하는 실수 $a$의 값의 범위를 구하시오.",
    ),
  solve([mode, s, k, m, , has]) {
    if (!mode)
      return rangeAnswer(
        outsideOrBetween(has ? 2 : 1, point(-3 * k * m), point(3 * k * m)),
        "a",
      );
    const relation = s > 0 ? (has ? 0 : 3) : has ? 2 : 1;
    return rangeAnswer([ray(relation, point(s * m * m, 3 * k))], "a");
  },
  check: (v, answer) =>
    agreesOnLine(answer, (x, n) => vertexSign(v, x / n) < 0 === (v[5] === 1), {
      name: "a",
    }),
});

const ENDS = ["최댓값", "최솟값"];
const closedExtrema = defineHigh({
  ...shape,
  id: "calc-extrema-closed-interval",
  title: "닫힌구간에서의 최댓값과 최솟값",
  description: "극값과 양 끝의 함숫값을 비교합니다.",
  domain: () =>
    tuples(
      CRITICAL().flatMap((v) =>
        range(-4, 2).flatMap((low) =>
          range(low + 2, 5)
            .filter((high) => {
              const [, p, r] = v;
              const c = fromCritical(v[0], p, r, v[3]);
              return (
                ((p > low && p < high) || (r > low && r < high)) &&
                Math.abs(at(c, low)) <= 60 &&
                Math.abs(at(c, high)) <= 60 &&
                thin(4, ...v, low, high)
              );
            })
            .map((high) => [...v, low, high]),
        ),
      ),
    ),
  prompt: ([k, p, r, d, low, high]) =>
    both(
      (t) => f(fromCritical(k, p, r, d), t),
      `닫힌구간 $[${low}, ${high}]$에서 함수 $f(x)$의 최댓값과 최솟값을 차례로 구하시오.`,
    ),
  solve([k, p, r, d, low, high]) {
    const c = fromCritical(k, p, r, d);
    const values = [low, high, p, r]
      .filter((x) => x >= low && x <= high)
      .map((x) => at(c, x));
    return labelledAnswer(ENDS, [
      [Math.max(...values), 1],
      [Math.min(...values), 1],
    ]);
  },
  check([k, p, r, d, low, high], answer) {
    const v = readLabelled(answer, ENDS);
    const c = fromCritical(k, p, r, d);
    // 1/8 눈금에서 모두 계산한다. 가장 크고 작은 곳은 정수 자리다.
    const values = range(low * 8, high * 8).map((i) => at(c, i / 8));
    return (
      v !== null &&
      close(Math.max(...values), v[0][0]) &&
      close(Math.min(...values), v[1][0]) &&
      v.every((x) => x[1] === 1)
    );
  },
});

const closedConstant = defineHigh({
  ...shape,
  id: "calc-extrema-closed-constant",
  title: "최댓값이나 최솟값으로 미지수 구하기",
  description: "미지수를 그대로 두고 최댓값이나 최솟값을 구합니다.",
  // [k, p, r, a, low, high, 0 최댓값 · 1 최솟값]
  domain: () =>
    tuples(
      CRITICAL()
        .filter((v) => v[3] !== 0)
        .flatMap((v) =>
          range(-4, 2).flatMap((low) =>
            range(low + 2, 5).flatMap((high) =>
              [0, 1]
                .filter((which) => {
                  const c = fromCritical(v[0], v[1], v[2], v[3]);
                  return (
                    ((v[1] > low && v[1] < high) ||
                      (v[2] > low && v[2] < high)) &&
                    Math.abs(at(c, low)) <= 50 &&
                    Math.abs(at(c, high)) <= 50 &&
                    thin(9, ...v, low, high, which)
                  );
                })
                .map((which) => [...v, low, high, which]),
            ),
          ),
        ),
    ),
  prompt([k, p, r, a, low, high, which]) {
    const c = fromCritical(k, p, r, a);
    const values = [low, high, p, r]
      .filter((x) => x >= low && x <= high)
      .map((x) => at(c, x));
    const given = which ? Math.min(...values) : Math.max(...values);
    return both(
      (t) => `f(x)=${mixed([c[0], c[1], c[2], "a"], t)}`,
      `닫힌구간 $[${low}, ${high}]$에서 함수 $f(x)$의 ${ENDS[which]}이 $${given}$일 때, 상수 $a$의 값을 구하시오.`,
    );
  },
  solve: (v) => numberAnswer(v[3]),
  // 상수항을 뺀 함수의 값을 1/8 눈금에서 모두 계산해 차를 본다.
  check([k, p, r, a, low, high, which], answer) {
    const pick = which ? Math.min : Math.max;
    const top = (c: Coefficients) =>
      pick(...range(low * 8, high * 8).map((i) => at(c, i / 8)));
    const c = fromCritical(k, p, r, a);
    return close(numberValue(answer), top(c) - top([...c.slice(0, 3), 0]));
  },
});

// ───────────────────────── 방정식과 부등식 ─────────────────────────

/** 부호가 바뀌는 곳과 닿기만 하는 곳을 세어 서로 다른 실근의 개수를 구한다. */
const countRoots = (g: (x: number) => number, critical: readonly number[]) => {
  const marks = [-60, ...[...critical].sort((a, b) => a - b), 60];
  let roots = critical.filter((x) => g(x) === 0).length;
  for (let i = 1; i < marks.length; i++) {
    const [u, v] = [g(marks[i - 1]), g(marks[i])];
    if (u * v < 0) roots++;
  }
  return roots;
};
const rootCount = defineHigh({
  ...usage,
  id: "calc-equation-root-count",
  title: "삼차방정식의 실근의 개수",
  description: "극댓값과 극솟값의 부호를 살펴 실근의 개수를 구합니다.",
  domain: () =>
    tuples([
      ...CRITICAL().filter((v) => v[0] > 0 && v[3] !== 0),
      // 한 극값이 0 이라 실근이 둘인 것
      ...range(-3, 2).flatMap((p) =>
        range(p + 1, 4).flatMap((r) =>
          [0, 1].flatMap((which) => {
            const c = fromCritical(1, p, r, 0);
            const d = -at(c, which ? r : p);
            return Math.abs(d) > 6 && Math.abs(d) <= 40 ? [[1, p, r, d]] : [];
          }),
        ),
      ),
    ]),
  prompt: ([k, p, r, d]) =>
    both(
      (t) => `${poly(fromCritical(k, p, r, d), t)}=0`,
      "다음 방정식의 서로 다른 실근의 개수를 구하시오.",
    ),
  solve([k, p, r, d]) {
    const c = fromCritical(k, p, r, d);
    const s = Math.sign(at(c, p)) * Math.sign(at(c, r));
    return numberAnswer(s < 0 ? 3 : s === 0 ? 2 : 1);
  },
  check([k, p, r, d], answer) {
    const c = fromCritical(k, p, r, d);
    return numberValue(answer) === countRoots((x) => at(c, x), [p, r]);
  },
});

/** f(x) = k 꼴로 묻는 삼차함수 — 상수항은 0 이다. */
const LEVELS = once(() =>
  [1, -1].flatMap((s) =>
    range(-3, 3).flatMap((p) =>
      range(p + 1, 5)
        .filter((r) => {
          const c = fromCritical(s, p, r, 0);
          return (
            r - p <= 5 && Math.abs(at(c, p)) <= 80 && Math.abs(at(c, r)) <= 80
          );
        })
        .map((r) => [s, p, r]),
    ),
  ),
);
/** 방정식의 모양: 0 f(x) = k · 1 f(x) − k = 0 · 2 f(x) + k = 0 */
const levelText = (c: Coefficients, form: number, t: boolean) =>
  form === 0
    ? `${poly(c, t)}=k`
    : `${poly(c, t)} ${form === 1 ? "-" : "+"} k=0`;
const levelOf = (form: number, k: number) => (form === 2 ? -k : k);
const levelRange = defineHigh({
  ...usage,
  id: "calc-equation-root-range",
  title: "실근의 개수로 상수의 범위 구하기",
  description: "곡선과 x축에 평행한 직선이 만나는 점의 개수를 셉니다.",
  // […함수, 방정식의 모양, 실근의 개수 3 또는 1]
  domain: () =>
    tuples(
      LEVELS().flatMap((v) =>
        [0, 1, 2].flatMap((form) => [3, 1].map((n) => [...v, form, n])),
      ),
    ),
  prompt: ([s, p, r, form, n]) =>
    both(
      (t) => levelText(fromCritical(s, p, r, 0), form, t),
      `다음 방정식이 ${n === 3 ? "서로 다른 세 실근을" : "한 개의 실근만을"} 갖도록 하는 실수 $k$의 값의 범위를 구하시오.`,
    ),
  solve([s, p, r, form, n]) {
    const c = fromCritical(s, p, r, 0);
    const [u, v] = [levelOf(form, at(c, p)), levelOf(form, at(c, r))];
    return rangeAnswer(
      outsideOrBetween(
        n === 3 ? 0 : 2,
        point(Math.min(u, v)),
        point(Math.max(u, v)),
      ),
      "k",
    );
  },
  check([s, p, r, form, n], answer) {
    const c = fromCritical(s, p, r, 0);
    const v = readScaled(answer);
    if (!v) return false;
    return HALVES().every(
      (k) =>
        inPieces(v, k) ===
        (countRoots((x) => at(c, x) - levelOf(form, k), [p, r]) === n),
    );
  },
});
/** 끝점이 40 을 넘는 범위도 읽는다: 조각마다 [왼쪽 끝, 포함, 오른쪽 끝, 포함]. */
function readScaled(answer: ArithmeticV2Answer) {
  if (answer.kind !== "interval" || answer.exact.length % 10) return null;
  const v = answer.exact.map(Number);
  if (v.some((x) => !Number.isSafeInteger(x))) return null;
  const pieces = range(0, v.length / 10 - 1).map((i) => {
    const side = (at: number) => {
      const [kind, n, k, r, d] = v.slice(at, at + 5);
      return {
        kind,
        n,
        ok:
          k === 0 &&
          r === 1 &&
          d === 1 &&
          kind >= 0 &&
          kind <= 2 &&
          (kind > 0 || n === 0),
      };
    };
    return [side(10 * i), side(10 * i + 5)] as const;
  });
  if (pieces.some(([a, b]) => !a.ok || !b.ok)) return null;
  const again = rangeAnswer(
    pieces.map(([a, b]) => [
      a.kind ? point(a.n) : null,
      a.kind === 2,
      b.kind ? point(b.n) : null,
      b.kind === 2,
    ]),
    "k",
  );
  return again.exact.join() === answer.exact.join() &&
    again.text === answer.text &&
    again.latex === answer.latex
    ? pieces
    : null;
}
/** 반 칸 눈금 — 정수만 보면 k ≥ 48 과 k ＞ 47 이 같아 보인다. */
const HALVES = once(() => range(-180, 180).map((i) => i / 2));
const inPieces = (
  pieces: NonNullable<ReturnType<typeof readScaled>>,
  k: number,
) =>
  pieces.some(
    ([a, b]) =>
      (a.kind === 0 || k > a.n || (k === a.n && a.kind === 2)) &&
      (b.kind === 0 || k < b.n || (k === b.n && b.kind === 2)),
  );

const levelTwo = defineHigh({
  ...usage,
  id: "calc-equation-two-roots",
  title: "서로 다른 두 실근을 가질 때의 상수",
  description: "x축에 평행한 직선이 극대 또는 극소인 점을 지날 때입니다.",
  domain: () =>
    tuples(LEVELS().flatMap((v) => [0, 1, 2].map((form) => [...v, form]))),
  prompt: ([s, p, r, form]) =>
    both(
      (t) => levelText(fromCritical(s, p, r, 0), form, t),
      "다음 방정식이 서로 다른 두 실근을 갖도록 하는 실수 $k$의 값을 모두 구하시오.",
    ),
  solve([s, p, r, form]) {
    const c = fromCritical(s, p, r, 0);
    return rootsAnswer(
      [p, r].map((x) => rootAt(levelOf(form, at(c, x)))),
      "k",
    );
  },
  check([s, p, r, form], answer) {
    const c = fromCritical(s, p, r, 0);
    const v = readDistinctRoots(answer, "k");
    const found = range(-90, 90).filter(
      (k) => countRoots((x) => at(c, x) - levelOf(form, k), [p, r]) === 2,
    );
    return (
      v !== null &&
      v.every((x) => x[1] === 0 && x[3] === 1) &&
      v.map((x) => x[0]).join() === found.join()
    );
  },
});

const levelSigns = defineHigh({
  ...usage,
  id: "calc-equation-root-signs",
  title: "실근의 부호로 상수의 범위 구하기",
  description: "곡선이 y축과 만나는 점의 위치도 함께 살핍니다.",
  // p < 0 < r. […함수, 방정식의 모양, 양의 실근의 개수 1 또는 2]
  domain: () =>
    tuples(
      LEVELS()
        .filter(([, p, r]) => p < 0 && r > 0)
        .flatMap((v) =>
          [0, 1, 2].flatMap((form) => [1, 2].map((n) => [...v, form, n])),
        ),
    ),
  prompt: ([s, p, r, form, n]) =>
    both(
      (t) => levelText(fromCritical(s, p, r, 0), form, t),
      n === 2
        ? "다음 방정식이 서로 다른 두 개의 양의 실근과 한 개의 음의 실근을 갖도록 하는 실수 $k$의 값의 범위를 구하시오."
        : "다음 방정식이 한 개의 양의 실근과 서로 다른 두 개의 음의 실근을 갖도록 하는 실수 $k$의 값의 범위를 구하시오.",
    ),
  solve([s, p, r, form, n]) {
    // 양의 실근이 둘이면 높이가 0 과 f(r) 사이, 하나면 0 과 f(p) 사이다.
    const end = levelOf(form, at(fromCritical(s, p, r, 0), n === 2 ? r : p));
    return rangeAnswer(
      outsideOrBetween(0, point(Math.min(0, end)), point(Math.max(0, end))),
      "k",
    );
  },
  check([s, p, r, form, n], answer) {
    const c = fromCritical(s, p, r, 0);
    const v = readScaled(answer);
    if (!v) return false;
    return HALVES().every((k) => {
      const g = (x: number) => at(c, x) - levelOf(form, k);
      const half = (ends: readonly number[]) =>
        ends.slice(1).filter((x, i) => g(ends[i]) * g(x) < 0).length;
      const [minus, plus] = [half([-60, p, 0]), half([0, r, 60])];
      return inPieces(v, k) === (plus === n && minus === 3 - n);
    });
  },
});

/** 늘 성립하는 부등식의 왼쪽 식(상수항 제외)과 그 최솟값이 나는 자리. */
const alwaysCurve = ([mode, m, d]: readonly number[]): number[] =>
  mode === 0
    ? [1, 0, 0, -4 * m ** 3, d]
    : mode === 1
      ? [3, -4 * m, 0, 0, d]
      : [1, 0, -2 * m * m, 0, d];
const always = defineHigh({
  ...usage,
  id: "calc-inequality-always",
  title: "모든 실수에서 성립하는 부등식",
  description: "좌변의 최솟값을 구하여 0과 비교합니다.",
  // [꼴, m, d, 관계(3 이상 · 2 초과), k 의 부호]
  domain: () =>
    tuples(
      [0, 1, 2].flatMap((mode) =>
        (mode === 2 ? [1, 2] : [1, -1, 2, -2]).flatMap((m) =>
          range(-5, 6).flatMap((d) =>
            [3, 2].flatMap((rel) =>
              [1, -1]
                .filter((s) => thin(2, mode, m, d, rel, s))
                .map((s) => [mode, m, d, rel, s]),
            ),
          ),
        ),
      ),
    ),
  prompt: ([mode, m, d, rel, s]) =>
    both(
      (t) =>
        `${poly(alwaysCurve([mode, m, d]), t)} ${s > 0 ? "+" : "-"} k ${relationText(rel, t)} 0`,
      "모든 실수 $x$에 대하여 다음 부등식이 성립하도록 하는 실수 $k$의 값의 범위를 구하시오.",
    ),
  solve([mode, m, d, rel, s]) {
    const low = at(alwaysCurve([mode, m, d]), m);
    // low + sk 관계 0
    return rangeAnswer([ray(s > 0 ? rel : rel - 2, point(-s * low || 0))], "k");
  },
  check([mode, m, d, rel, s], answer) {
    const v = readScaled(answer);
    if (!v) return false;
    const c = alwaysCurve([mode, m, d]);
    const low = Math.min(...range(-40, 40).map((i) => at(c, i / 4)));
    return HALVES().every(
      (k) =>
        inPieces(v, k) === (rel === 3 ? low + s * k >= 0 : low + s * k > 0),
    );
  },
});

/** 위끝 자리의 이 수는 끝이 없다는 뜻이다: x ≥ low. */
const ENDLESS = 99;
const positive = defineHigh({
  ...usage,
  id: "calc-inequality-on-range",
  title: "정해진 범위에서 성립하는 부등식",
  description: "주어진 범위에서의 최솟값을 구하여 0과 비교합니다.",
  // […삼차식, low, high, 관계, k 의 부호]
  domain: () =>
    tuples(
      CRITICAL()
        .filter((v) => Math.abs(v[3]) <= 4)
        .flatMap((v) =>
          range(-3, 2).flatMap((low) =>
            [ENDLESS, ...range(low + 2, 5)].flatMap((high) =>
              [3, 2].flatMap((rel) =>
                [1, -1]
                  .filter((s) => {
                    const [k, p, r] = v;
                    const c = fromCritical(k, p, r, v[3]);
                    // 극소인 곳이 범위 안에 있다.
                    const dip = k > 0 ? r : p;
                    return (
                      dip > low &&
                      dip < high &&
                      (high === ENDLESS
                        ? k > 0 && low >= 0 && low <= 1
                        : Math.abs(at(c, high)) <= 60) &&
                      Math.abs(at(c, low)) <= 60 &&
                      thin(high === ENDLESS ? 4 : 24, ...v, low, high, rel, s)
                    );
                  })
                  .map((s) => [...v, low, high, rel, s]),
              ),
            ),
          ),
        ),
    ),
  prompt: ([k, p, r, d, low, high, rel, s]) =>
    both(
      (t) =>
        `${poly(fromCritical(k, p, r, d), t)} ${s > 0 ? "+" : "-"} k ${relationText(rel, t)} 0`,
      `$${high === ENDLESS ? `x\\ge ${low}` : `${low}\\le x\\le ${high}`}$일 때, 다음 부등식이 항상 성립하도록 하는 실수 $k$의 값의 범위를 구하시오.`,
    ),
  solve([k, p, r, d, low, high, rel, s]) {
    const c = fromCritical(k, p, r, d);
    const ends = high === ENDLESS ? [low] : [low, high];
    const least = Math.min(at(c, k > 0 ? r : p), ...ends.map((x) => at(c, x)));
    return rangeAnswer(
      [ray(s > 0 ? rel : rel - 2, point(-s * least || 0))],
      "k",
    );
  },
  check([k, p, r, d, low, high, rel, s], answer) {
    const v = readScaled(answer);
    if (!v) return false;
    const c = fromCritical(k, p, r, d);
    const least = Math.min(
      ...range(4 * low, 4 * Math.min(high, 15)).map((i) => at(c, i / 4)),
    );
    return HALVES().every(
      (n) =>
        inPieces(v, n) === (rel === 3 ? least + s * n >= 0 : least + s * n > 0),
    );
  },
});

// ───────────────────────── 속도와 가속도 ─────────────────────────

const POSITION =
  "수직선 위를 움직이는 점 ${\\mathrm{P}}$의 시각 $t$에서의 위치 $x$가 다음과 같을 때,";
const place = (c: Coefficients, t: boolean) => `x=${poly(c, t, "t")}`;
const SPEEDS = ["속도", "가속도"];
const velocity = defineHigh({
  ...motion,
  id: "calc-motion-velocity",
  title: "위치로 속도와 가속도 구하기",
  description: "위치를 한 번 미분하면 속도, 두 번 미분하면 가속도입니다.",
  // x = at³ + bt² + ct, 시각 s
  domain: () =>
    tuples(
      [0, 1, 2, -1].flatMap((a) =>
        range(-9, 9).flatMap((b) =>
          range(-9, 12).flatMap((c) =>
            range(1, 5)
              .filter(
                (s) =>
                  count([a, b]) > 0 &&
                  count([a, b, c]) > 1 &&
                  Math.abs(3 * a * s * s + 2 * b * s + c) <= 60 &&
                  thin(5, a, b, c, s),
              )
              .map((s) => [a, b, c, s]),
          ),
        ),
      ),
    ),
  prompt: ([a, b, c, s]) =>
    both(
      (t) => place([a, b, c, 0], t),
      `${POSITION} $t=${s}$에서의 속도와 가속도를 차례로 구하시오.`,
    ),
  solve([a, b, c, s]) {
    const v = derive([a, b, c, 0]);
    return labelledAnswer(SPEEDS, [
      [at(v, s), 1],
      [at(derive(v), s), 1],
    ]);
  },
  check([a, b, c, s], answer) {
    const v = readLabelled(answer, SPEEDS);
    const x = (t: number) => ((a * t + b) * t + c) * t;
    return (
      v !== null &&
      close(v[0][0] / v[0][1], slope(x, s)) &&
      close(v[1][0] / v[1][1], x(s + 1) - 2 * x(s) + x(s - 1))
    );
  },
});

const turning = defineHigh({
  ...motion,
  id: "calc-motion-turning",
  title: "운동 방향을 바꾸는 시각",
  description: "속도의 부호가 바뀌는 시각을 찾습니다.",
  // [k, p, r, d] 속도 3k(t−p)(t−r) (또는 두 배), p ≤ 0 이면 하나만 답이다
  domain: () =>
    tuples(
      [1, -1].flatMap((k) =>
        range(-3, 5).flatMap((p) =>
          range(p + 1, 7).flatMap((r) =>
            range(0, 4)
              .filter(
                (d) => p !== 0 && r > 0 && r - p <= 7 && thin(2, k, p, r, d),
              )
              .map((d) => [k, p, r, d]),
          ),
        ),
      ),
    ),
  prompt: ([k, p, r, d]) =>
    both(
      (t) => place(fromCritical(k, p, r, d), t),
      `${POSITION} 점 \${\\mathrm{P}}$가 운동 방향을 바꾸는 시각을 모두 구하시오. (단, $t\\gt 0$)`,
    ),
  solve: ([, p, r]) =>
    rootsAnswer(
      [p, r].filter((x) => x > 0).map((x) => rootAt(x)),
      "t",
    ),
  check([k, p, r, d], answer) {
    const c = fromCritical(k, p, r, d);
    const x = (t: number) => at(c, t);
    // 가던 쪽과 다른 쪽으로 가기 시작하는 눈금
    return solvesOnGrid(
      readDistinctRoots(answer, "t"),
      (t) => t > 0 && (x(t) - x(t - 0.01)) * (x(t + 0.01) - x(t)) < 0,
      12,
    );
  },
});

const turningAcceleration = defineHigh({
  ...motion,
  id: "calc-motion-turning-acceleration",
  title: "운동 방향을 바꾸는 순간의 가속도",
  description: "속도의 부호가 바뀌는 시각을 먼저 구합니다.",
  // 속도 3k(t−p)(t−r) (또는 두 배), p < 0 < r
  domain: () =>
    tuples(
      [1, -1].flatMap((k) =>
        range(-5, -1).flatMap((p) =>
          range(1, 6).flatMap((r) =>
            range(0, 6)
              .filter((d) => thin(2, k, p, r, d))
              .map((d) => [k, p, r, d]),
          ),
        ),
      ),
    ),
  prompt: ([k, p, r, d]) =>
    both(
      (t) => place(fromCritical(k, p, r, d), t),
      `${POSITION} 점 \${\\mathrm{P}}$가 운동 방향을 바꾸는 순간의 가속도를 구하시오. (단, $t\\gt 0$)`,
    ),
  solve([k, p, r, d]) {
    const c = fromCritical(k, p, r, d);
    return numberAnswer(at(derive(derive(c)), r));
  },
  check([k, p, r, d], answer) {
    const c = fromCritical(k, p, r, d);
    const x = (t: number) => at(c, t);
    const times = range(1, 40)
      .map((i) => i / 4)
      .filter((t) => (x(t) - x(t - 0.01)) * (x(t + 0.01) - x(t)) < 0);
    return (
      times.length === 1 &&
      close(
        numberValue(answer),
        x(times[0] + 1) - 2 * x(times[0]) + x(times[0] - 1),
      )
    );
  },
});

const atVelocity = defineHigh({
  ...motion,
  id: "calc-motion-at-velocity",
  title: "속도가 정해진 순간의 가속도",
  description: "속도의 식으로 시각을 먼저 구합니다.",
  // x = at³ + bt² + ct, 시각 s 에서의 속도를 준다. 다른 시각은 음수다.
  domain: () =>
    tuples(
      [1, 2, -1, -2].flatMap((a) =>
        range(-6, 9).flatMap((b) =>
          range(-6, 9).flatMap((c) =>
            range(1, 5)
              .filter((s) => {
                // 3at² + 2bt = 3as² + 2bs 의 다른 근: −2b/(3a) − s
                const other = (-2 * b) / (3 * a) - s;
                return (
                  c !== 0 &&
                  other < 0 &&
                  Math.abs(3 * a * s * s + 2 * b * s + c) <= 60 &&
                  thin(3, a, b, c, s)
                );
              })
              .map((s) => [a, b, c, s]),
          ),
        ),
      ),
    ),
  prompt: ([a, b, c, s]) =>
    both(
      (t) => place([a, b, c, 0], t),
      `${POSITION} 속도가 $${at(derive([a, b, c, 0]), s)}$인 순간의 가속도를 구하시오. (단, $t\\ge 0$)`,
    ),
  solve: ([a, b, , s]) => numberAnswer(6 * a * s + 2 * b),
  check([a, b, c, s], answer) {
    const x = (t: number) => ((a * t + b) * t + c) * t;
    const v = 3 * a * s * s + 2 * b * s + c;
    const times = range(0, 160)
      .map((i) => i / 4)
      .filter((t) => near(slope(x, t), v, 1e-10));
    return (
      times.length === 1 &&
      close(
        numberValue(answer),
        x(times[0] + 1) - 2 * x(times[0]) + x(times[0] - 1),
      )
    );
  },
});

const THROW = ["시각", "높이"];
const thrown = defineHigh({
  ...motion,
  id: "calc-motion-highest",
  title: "위로 던진 물체의 최고 높이",
  description: "가장 높은 곳에서는 속도가 0입니다.",
  // h = h₀ + vt − 5t²
  domain: () =>
    tuples(
      range(1, 6).flatMap((s) => range(0, 24).map((i) => [5 * i, 10 * s])),
    ),
  prompt: ([start, v]) =>
    both(
      (t) => `h=${poly([-5, v, start], t, "t")}`,
      "똑바로 위로 던진 물체의 $t$초 후의 높이 $h$(미터)가 다음과 같을 때, 물체가 가장 높은 곳에 있는 시각과 그때의 높이를 차례로 구하시오.",
    ),
  solve: ([start, v]) =>
    labelledAnswer(THROW, [
      [v, 10],
      [start * 20 + v * v, 20],
    ]),
  check([start, v], answer) {
    const w = readLabelled(answer, THROW);
    const h = (t: number) => start + v * t - 5 * t * t;
    const times = range(0, 200).map((i) => i / 10);
    const top = Math.max(...times.map(h));
    return (
      w !== null &&
      close(w[1][0] / w[1][1], top) &&
      close(h(w[0][0] / w[0][1]), top)
    );
  },
});

export const HIGH_DERIVATIVE_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  averageRate,
  byDefinition,
  limitGiven,
  limitPoint,
  limitPolynomial,
  polynomial,
  product,
  powerOfLinear,
  derivativeValue,
  limitPower,
  productValueType,
  productGiven,
  findConstants,
  differentiable,
  divisible,
  remainder,
  selfReference,
  atPoint,
  normal,
  givenSlope,
  fromOutside,
  tangentConstants,
  rolle,
  meanValue,
  monotone,
  monotoneCondition,
  monotoneInterval,
  extremaCubic,
  extremaQuartic,
  extremaPositions,
  extremaGiven,
  extremaOther,
  extremaCondition,
  closedExtrema,
  closedConstant,
  rootCount,
  levelRange,
  levelTwo,
  levelSigns,
  always,
  positive,
  velocity,
  turning,
  turningAcceleration,
  atVelocity,
  thrown,
];
