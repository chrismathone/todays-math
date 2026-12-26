import type { ArithmeticV2Definition } from "../../types";
import { coprime, listed } from "./algebraShared";
import { limit, thin } from "./calculusShared";
import { nonzero, range } from "./core";
import {
  PI,
  T,
  TRIG,
  X,
  Y,
  abs,
  add,
  agree,
  amount,
  based,
  cos,
  cot,
  csc,
  derivativeView,
  differ,
  differ2,
  either,
  exp,
  form,
  ln,
  log,
  mul,
  named,
  nearly,
  num,
  over,
  pi,
  polynomial,
  pow,
  put,
  root,
  sec,
  SECOND,
  show,
  sin,
  spread,
  sub,
  surdOf,
  tan,
  tower,
  typesOf,
  value,
  valueAnswer,
  type E,
  type View,
} from "./expression";
import { slopeView } from "./transcendental";

const method = typesOf("미적분2", "미분", "여러 가지 미분법");
const line = (a: number, b: number, x: E = X) => polynomial([a, b], x);
const quad = (a: number, b: number, c: number) => polynomial([a, b, c]);
const common = (a: number, b: number): number =>
  b === 0 ? Math.abs(a) : common(b, a % b);
const lower = (n: number) => (n > 1 ? pow(X, n - 1) : num(1));
const POSITIVE = [0.31, 0.52, 0.9, 1.3, 1.9, 2.6, 3.4];
const fractionOf = (a: string, b: string, t: boolean) =>
  t ? `\\frac{${a}}{${b}}` : `(${a})/(${b})`;

// ───────────────────────── 몫의 미분법 ─────────────────────────

const quotientLinear = method(
  "calc2-derivative-quotient-linear",
  "일차식끼리의 몫의 도함수",
  "분모를 제곱하고, 분자는 몫의 미분법의 차례를 지켜 뺍니다.",
  () =>
    [1, 2, 3, 4, 5].flatMap((a) =>
      range(-5, 5).flatMap((b) =>
        [1, 2, 3].flatMap((c) =>
          nonzero(5)
            .filter(
              (d) =>
                a * d !== b * c &&
                coprime(c, d) &&
                coprime(a, b) &&
                thin(5, a, b, c, d),
            )
            .map((d) => [a, b, c, d]),
        ),
      ),
    ),
  ([a, b, c, d]) =>
    derivativeView(over(line(a, b), line(c, d)), () =>
      over(a * d - b * c, pow(line(c, d), 2)),
    ),
);

const quotientQuadratic = method(
  "calc2-derivative-quotient-quadratic",
  "이차식이 있는 몫의 도함수",
  "분자를 전개해 동류항끼리 모읍니다.",
  () => [
    ...nonzero(4).flatMap((a) =>
      range(-4, 4).flatMap((b) =>
        [1, 2, 3, 4, 5]
          .filter((c) => coprime(a, b) && thin(2, a, b, c))
          .map((c) => [0, a, b, c]),
      ),
    ),
    ...[1, 2, 3].flatMap((a) => nonzero(5).map((c) => [1, a, 0, c])),
  ],
  ([mode, a, b, c]) =>
    mode
      ? // ax²/(x + c)
        derivativeView(over(mul(a, pow(X, 2)), line(1, c)), () =>
          over(quad(a, 2 * a * c, 0), pow(line(1, c), 2)),
        )
      : derivativeView(over(line(a, b), quad(1, 0, c)), () =>
          over(quad(-a, -2 * b, a * c), pow(quad(1, 0, c), 2)),
        ),
);

const reciprocal = method(
  "calc2-derivative-reciprocal",
  "분자가 상수인 몫의 도함수",
  "분모의 도함수에 분자를 곱해 음의 부호를 붙이고, 분모의 제곱으로 나눕니다.",
  () => [
    ...nonzero(4).flatMap((a) =>
      [1, 2, 3, 4, 5].flatMap((b) =>
        nonzero(4)
          .filter((c) => coprime(b, c) && thin(3, a, b, c))
          .map((c) => [0, a, b, c]),
      ),
    ),
    ...[1, 2, 3, -1].flatMap((a) =>
      range(-3, 3).flatMap((b) =>
        [1, 2, 3, 4]
          .filter((c) => b * b !== 4 * c && thin(2, 1, a, b, c))
          .map((c) => [1, a, b, c]),
      ),
    ),
  ],
  ([mode, a, b, c]) => {
    const bottom = mode ? quad(1, b, c) : line(b, c);
    return derivativeView(over(a, bottom), () =>
      mode
        ? over(polynomial([-2 * a, -a * b]), pow(bottom, 2))
        : over(-a * b, pow(bottom, 2)),
    );
  },
);

const quotientMixed = method(
  "calc2-derivative-quotient-transcendental",
  "지수·로그·삼각함수가 있는 몫의 도함수",
  "분자를 묶거나 약분해 간단히 합니다.",
  () => [
    ...[1, 2, 3].flatMap((n) => nonzero(3).map((a) => [0, a, n])),
    ...[1, 2, 3].flatMap((n) => nonzero(3).map((a) => [1, a, n])),
    ...nonzero(3).flatMap((a) =>
      range(-4, 4)
        .filter((b) => thin(2, 2, a, b))
        .map((b) => [2, a, b]),
    ),
    ...[1, 2, 3, 4, 5].flatMap((b) => [1, 2, 3, -1].map((a) => [3, a, b])),
    ...nonzero(4).flatMap((a) => [
      [4, a, 0],
      [5, a, 0],
      [6, a, 0],
      [7, a, 0],
    ]),
  ],
  ([mode, a, b]) => {
    const e = exp(X);
    const [S, K] = [sin(X), cos(X)];
    switch (mode) {
      case 0: // a eˣ/xⁿ
        return derivativeView(over(mul(a, e), pow(X, b)), () =>
          over(mul(a, line(1, -b), e), pow(X, b + 1)),
        );
      case 1: // a ln x/xⁿ
        return derivativeView(
          over(mul(a, ln(X)), pow(X, b)),
          () =>
            over(
              a < 0
                ? mul(-a, sub(mul(b, ln(X)), 1))
                : mul(a, sub(1, mul(b, ln(X)))),
              pow(X, b + 1),
            ),
          POSITIVE,
        );
      case 2: // (ax + b)/eˣ
        return derivativeView(over(line(a, b), e), () =>
          over(line(-a, a - b), e),
        );
      case 3: // a eˣ/(eˣ + b)
        return derivativeView(over(mul(a, e), add(e, b)), () =>
          over(mul(a * b, e), pow(add(e, b), 2)),
        );
      case 4:
        return derivativeView(over(mul(a, S), X), () =>
          over(mul(a, sub(mul(X, K), S)), pow(X, 2)),
        );
      case 5:
        return derivativeView(over(mul(a, S), add(1, K)), () =>
          over(a, add(1, K)),
        );
      case 6:
        return derivativeView(over(mul(a, K), add(1, S)), () =>
          over(-a, add(1, S)),
        );
      default:
        return derivativeView(over(mul(a, K), e), () =>
          mul(-1, over(mul(a, add(S, K)), e)),
        );
    }
  },
);

const negativePower = method(
  "calc2-derivative-negative-power",
  "지수가 음의 정수인 함수의 도함수",
  "분수를 음의 지수의 거듭제곱으로 고쳐 미분합니다.",
  () =>
    nonzero(6).flatMap((a) =>
      [1, 2, 3, 4].flatMap((n) =>
        range(-4, 4).flatMap((b) =>
          [1, 2, 3]
            .filter(
              (m) =>
                m < n + 1 &&
                !(m === n) &&
                (b !== 0 || m === 1) &&
                thin(b ? 3 : 1, a, n, b, m),
            )
            .map((m) => [a, n, b, m]),
        ),
      ),
    ),
  ([a, n, b, m]) =>
    derivativeView(add(b ? over(b, pow(X, m)) : 0, over(a, pow(X, n))), () =>
      add(b ? over(-b * m, pow(X, m + 1)) : 0, over(-a * n, pow(X, n + 1))),
    ),
);

const D_TRIG: readonly (() => E)[] = [
  () => cos(X),
  () => mul(-1, sin(X)),
  () => sec(X, 2),
  () => mul(sec(X), tan(X)),
  () => mul(-1, csc(X), cot(X)),
  () => mul(-1, csc(X, 2)),
];
const SMALL = [0.21, 0.43, 0.71, 1.02, 1.31, 1.9, 2.4];
const sixTrig = method(
  "calc2-derivative-six-trig",
  "여러 가지 삼각함수의 도함수",
  "탄젠트, 시컨트, 코시컨트, 코탄젠트의 도함수를 씁니다.",
  () =>
    [2, 3, 4, 5].flatMap((f) =>
      [0, 1, 2, 3, 4, 5].flatMap((g) =>
        nonzero(3).flatMap((a) =>
          nonzero(3)
            .filter((b) => (g < 2 || g < f) && g !== f && thin(4, f, g, a, b))
            .map((b) => [f, g, a, b]),
        ),
      ),
    ),
  ([f, g, a, b]) =>
    derivativeView(
      add(mul(a, TRIG[f](X)), mul(b, TRIG[g](X))),
      () => add(mul(a, D_TRIG[f]()), mul(b, D_TRIG[g]())),
      SMALL,
    ),
);

const trigTimes = method(
  "calc2-derivative-six-trig-product",
  "탄젠트와 시컨트가 있는 곱의 도함수",
  "곱의 미분법과 삼각함수의 도함수를 함께 씁니다.",
  () =>
    [2, 3, 4, 5].flatMap((f) => [
      ...[1, 2, 3].flatMap((n) => [1, 2, 3, -1].map((a) => [0, f, a, n])),
      ...[1, 2, 3, -1].map((a) => [1, f, a, 1]),
    ]),
  ([mode, f, a, n]) => {
    const g = TRIG[f](X);
    if (mode === 0)
      return derivativeView(
        mul(a, pow(X, n), g),
        () => add(mul(a * n, lower(n), g), mul(a, pow(X, n), D_TRIG[f]())),
        SMALL,
      );
    return derivativeView(
      mul(a, exp(X), g),
      () => add(mul(a, exp(X), g), mul(a, exp(X), D_TRIG[f]())),
      SMALL,
    );
  },
);

// ───────────────────────── 합성함수의 미분법 ─────────────────────────

const chainPower = method(
  "calc2-derivative-chain-power",
  "거듭제곱으로 된 합성함수의 도함수",
  "바깥쪽 함수를 먼저 미분하고 안쪽 함수의 도함수를 곱합니다.",
  () => [
    ...[2, 3, 4, 5, -1, -2].flatMap((a) =>
      nonzero(3).flatMap((b) =>
        [3, 4, 5, 6]
          .filter((n) => coprime(a, b) && !(a < 0 && b < 0) && thin(2, a, b, n))
          .map((n) => [0, a, b, n]),
      ),
    ),
    ...[1, 2, 3].flatMap((a) =>
      range(-3, 3).flatMap((b) =>
        [-1, 1, 2].flatMap((c) =>
          [3, 4, 5]
            .filter(
              (n) =>
                coprime(a, b, c) && b * b !== 4 * a * c && thin(4, a, b, c, n),
            )
            .map((n) => [a, b, c, n]),
        ),
      ),
    ),
  ],
  ([a, b, c, n]) => {
    const u = a === 0 ? line(b, c) : quad(a, b, c);
    // 이차식의 도함수에서 공약수를 밖으로 꺼낸다.
    const g = b === 0 ? 2 * a : common(2 * a, b);
    return derivativeView(pow(u, n), () =>
      a === 0
        ? mul(n * b, pow(u, n - 1))
        : mul(n * g, b === 0 ? X : line((2 * a) / g, b / g), pow(u, n - 1)),
    );
  },
);

const chainReciprocal = method(
  "calc2-derivative-chain-reciprocal",
  "거듭제곱이 분모에 있는 함수의 도함수",
  "음의 지수로 고친 뒤 합성함수의 미분법을 씁니다.",
  () => [
    ...[1, 2, 3, 4, 5].flatMap((a) =>
      nonzero(3).flatMap((b) =>
        [2, 3, 4]
          .filter((n) => coprime(a, b) && thin(2, a, b, n))
          .map((n) => [0, a, b, n]),
      ),
    ),
    ...[1, 2, 3].flatMap((a) =>
      [1, 2, 3, 5].flatMap((c) =>
        (coprime(a, c) ? [2, 3, 4] : []).map((n) => [1, a, c, n]),
      ),
    ),
  ],
  ([mode, a, b, n]) => {
    const u = mode ? quad(a, 0, b) : line(a, b);
    return derivativeView(over(1, pow(u, n)), () =>
      over(mode ? mul(-2 * a * n, X) : -a * n, pow(u, n + 1)),
    );
  },
);

const chainExponential = method(
  "calc2-derivative-chain-exponential",
  "지수함수로 된 합성함수의 도함수",
  "지수의 도함수를 앞에 곱합니다.",
  () => [
    ...[1, 2, 3, -1, -2].flatMap((a) =>
      range(-3, 4)
        .filter((b) => thin(1, a, b))
        .map((b) => [0, a, b]),
    ),
    ...[2, 3, 4, 5, -1, -2, -3].flatMap((a) =>
      range(-2, 3).map((b) => [1, a, b]),
    ),
    ...[2, 3, 5].flatMap((p) =>
      [2, 3, -1].flatMap((a) => [0, 1, -1].map((b) => [p + 1, a, b])),
    ),
    ...[1, 2, 3, -1, -2].flatMap((a) => [
      [7, a, 0],
      [8, a, 0],
    ]),
  ],
  ([mode, a, b]) => {
    if (mode === 0)
      return derivativeView(exp(quad(a, b, 0)), () =>
        mul(line(2 * a, b), exp(quad(a, b, 0))),
      );
    if (mode === 1)
      return derivativeView(exp(line(a, b)), () => mul(a, exp(line(a, b))));
    if (mode === 7)
      return derivativeView(exp(mul(a, sin(X))), () =>
        mul(a, exp(mul(a, sin(X))), cos(X)),
      );
    if (mode === 8)
      return derivativeView(exp(mul(a, cos(X))), () =>
        mul(-a, exp(mul(a, cos(X))), sin(X)),
      );
    const p = mode - 1;
    return derivativeView(based(p, line(a, b)), () =>
      mul(a, based(p, line(a, b)), ln(p)),
    );
  },
);

const chainTrig = method(
  "calc2-derivative-chain-trig",
  "삼각함수로 된 합성함수의 도함수",
  "각의 도함수나 거듭제곱을 놓치지 않습니다.",
  () => [
    ...[0, 1, 2].flatMap((f) =>
      [2, 3, 4, 5].flatMap((a) =>
        range(-3, 3)
          .filter((b) => thin(2, f, a, b))
          .map((b) => [0, f, a, b]),
      ),
    ),
    ...[0, 1, 2].flatMap((f) =>
      [2, 3, 4, 5].flatMap((n) => [1, 2, -1].map((k) => [1, f, n, k])),
    ),
    ...[0, 1, 2].flatMap((f) =>
      [1, 2, 3].flatMap((a) => [0, 1, -1].map((b) => [2, f, a, b])),
    ),
  ],
  ([mode, f, a, b]) => {
    const g = TRIG[f];
    if (mode === 1) {
      // k·gⁿ
      const [n, k] = [a, b];
      const down = g(X, n - 1);
      return derivativeView(
        mul(k, g(X, n)),
        () =>
          f === 0
            ? mul(k * n, down, cos(X))
            : f === 1
              ? n === 2
                ? mul(-k * n, sin(X), down)
                : mul(-k * n, down, sin(X))
              : mul(k * n, down, sec(X, 2)),
        SMALL,
      );
    }
    const u = mode ? quad(a, 0, b) : line(a, b);
    const du = mode ? mul(2 * a, X) : num(a);
    return derivativeView(
      g(u),
      () =>
        f === 0
          ? mul(du, cos(u))
          : f === 1
            ? mul(-1, du, sin(u))
            : mul(du, sec(u, 2)),
      [0.11, 0.17, 0.23, 0.29, 0.37, 0.44, 0.52],
    );
  },
);

const chainLog = method(
  "calc2-derivative-chain-log",
  "로그함수로 된 합성함수의 도함수",
  "절댓값 안의 식을 분모에, 그 식의 도함수를 분자에 둡니다.",
  () => [
    ...[2, 3, 4, 5].flatMap((a) =>
      nonzero(5)
        .filter((b) => coprime(a, b) && thin(1, a, b))
        .map((b) => [0, a, b]),
    ),
    ...range(-3, 3).flatMap((b) =>
      [3, 4, 5, 6].filter((c) => thin(1, b, c)).map((c) => [1, b, c]),
    ),
    ...[2, 3, 5].flatMap((p) =>
      [2, 3].flatMap((a) => [1, -1, 5].map((b) => [10 * p + a, a, b])),
    ),
    ...[1, 2, 3, 4, 5].map((a) => [3, a, 0]),
    [4, 0, 0],
    [5, 0, 0],
    ...[2, 3, 4].map((n) => [6, n, 0]),
  ],
  ([mode, a, b]) => {
    if (mode === 0)
      return derivativeView(ln(abs(line(a, b))), () => over(a, line(a, b)));
    if (mode === 1)
      return derivativeView(ln(quad(1, a, b)), () =>
        over(line(2, a), quad(1, a, b)),
      );
    if (mode === 3)
      return derivativeView(ln(add(exp(X), a)), () =>
        over(exp(X), add(exp(X), a)),
      );
    if (mode === 4)
      return derivativeView(ln(abs(cos(X))), () => mul(-1, tan(X)), SMALL);
    if (mode === 5) return derivativeView(ln(abs(sin(X))), () => cot(X), SMALL);
    if (mode === 6)
      return derivativeView(
        pow(ln(X), a),
        () => over(mul(a, a > 2 ? pow(ln(X), a - 1) : ln(X)), X),
        POSITIVE,
      );
    const p = Math.floor(mode / 10);
    return derivativeView(log(p, abs(line(a, b))), () =>
      over(a, mul(line(a, b), ln(p))),
    );
  },
);

const chainRadical = method(
  "calc2-derivative-chain-radical",
  "근호가 있는 함수의 도함수",
  "근호를 지수 1/2로 고쳐 합성함수의 미분법을 씁니다.",
  () => [
    ...[1, 2, 3, 4, 5, 6, -1, -2].flatMap((a) =>
      range(1, 7)
        .filter((b) => thin(1, a, b))
        .map((b) => [0, a, b]),
    ),
    ...[1, 2, 3, -1].flatMap((a) => [1, 2, 3, 4, 5, 7].map((b) => [1, a, b])),
    ...[1, 2, 3, 4].flatMap((a) =>
      [3, 4, 5].filter((b) => a * a !== 4 * b).map((b) => [2, a, b]),
    ),
  ],
  ([mode, a, b]) => {
    const u =
      mode === 0 ? line(a, b) : mode === 1 ? quad(a, 0, b) : quad(1, a, b);
    return derivativeView(
      root(u),
      () =>
        mode === 0
          ? over(a, mul(2, root(u)))
          : mode === 1
            ? over(mul(a, X), root(u))
            : over(line(2, a), mul(2, root(u))),
      [-0.4, -0.2, 0.1, 0.3, 0.6, 0.9],
    );
  },
);

const rationalPower = method(
  "calc2-derivative-rational-power",
  "지수가 유리수인 함수의 도함수",
  "근호를 유리수 지수로 고쳐 미분합니다.",
  () => [
    ...[2, 3, 4].flatMap((d) =>
      [1, 2, 3, 4, 5, 7]
        .filter((n) => coprime(n, d) && n !== d)
        .flatMap((n) =>
          [1, 2, 3, 4, 6, -1, -2]
            .filter((a) => thin(1, n, d, a))
            .map((a) => [a, n, d]),
        ),
    ),
  ],
  ([a, n, d]) => {
    // 근호 안의 거듭제곱: x·√x 는 √(x³) 로 적는다.
    const radical = (m: number) => root(m === 1 ? X : pow(X, m), d);
    return derivativeView(
      mul(a, radical(n)),
      () =>
        n > d
          ? // √(x³) 은 x√x 로 꺼낸다.
            mul(
              num(a * n, d),
              n - d > d ? pow(X, Math.floor((n - d) / d)) : 1,
              (n - d) % d ? radical((n - d) % d) : 1,
            )
          : over(a * n, mul(d, radical(d - n))),
      POSITIVE,
    );
  },
);

const chainProduct = method(
  "calc2-derivative-chain-product",
  "합성함수가 있는 곱의 도함수",
  "곱의 미분법과 합성함수의 미분법을 함께 씁니다.",
  () => [
    ...[2, 3, -1, -2].flatMap((a) =>
      [2, 3, 4, 5].flatMap((b) => [
        [0, a, b],
        [1, a, b],
      ]),
    ),
    ...[2, 3, 4, -1, -2, -3].flatMap((a) => nonzero(4).map((b) => [2, a, b])),
    ...[1, 2, 3, 4].flatMap((a) => [
      [3, a, 1],
      [4, a, 1],
    ]),
    ...[1, 2, 3, 4].flatMap((a) => [2, 3, 4].map((n) => [5, a, n])),
  ],
  ([mode, a, b]) => {
    const e = exp(mul(a, X));
    const [S, K] = [sin(mul(b, X)), cos(mul(b, X))];
    if (mode === 0)
      return derivativeView(mul(e, S), () => mul(e, add(mul(a, S), mul(b, K))));
    if (mode === 1)
      return derivativeView(mul(e, K), () =>
        mul(e, add(mul(a, K), mul(-b, S))),
      );
    if (mode === 2)
      return derivativeView(mul(line(1, b), e), () =>
        mul(line(a, a * b + 1), e),
      );
    if (mode === 3) {
      const u = quad(1, 0, a);
      return derivativeView(mul(X, root(u)), () =>
        over(quad(2, 0, a), root(u)),
      );
    }
    if (mode === 4) {
      const u = quad(1, 0, a);
      return derivativeView(mul(X, ln(u)), () =>
        add(ln(u), over(mul(2, pow(X, 2)), u)),
      );
    }
    // x (x + a)ⁿ
    return derivativeView(mul(X, pow(line(1, a), b)), () =>
      mul(line(b + 1, a), pow(line(1, a), b - 1)),
    );
  },
);

const chainQuotient = method(
  "calc2-derivative-chain-quotient",
  "합성함수가 있는 몫의 도함수",
  "몫의 미분법과 합성함수의 미분법을 함께 쓰고 식을 정리합니다.",
  () => [
    ...[2, 3, 4, -1, -2, -3].flatMap((a) =>
      [1, 2, 3].flatMap((n) => [0, 1].map((mode) => [mode, a, n])),
    ),
    ...[1, 2, 3, 4, 5, -1].map((a) => [2, a, 0]),
    ...nonzero(3).flatMap((a) => [2, 3, 4].map((n) => [3, a, n])),
    ...[2, 3, 4].flatMap((a) => nonzero(4).map((b) => [4, a, b])),
    ...[2, 3, 4, 5].map((a) => [5, a, 0]),
    ...[2, 3, -1, -2].flatMap((a) => [1, 2, 3].map((b) => [6, a, b])),
  ],
  ([mode, a, b]) => {
    const e = exp(mul(a, X));
    switch (mode) {
      case 0: // e^(ax)/xⁿ
        return derivativeView(over(e, pow(X, b)), () =>
          over(mul(line(a, -b), e), pow(X, b + 1)),
        );
      case 1: // xⁿ/e^(ax)
        return derivativeView(over(pow(X, b), e), () =>
          over(mul(lower(b), line(-a, b)), e),
        );
      case 2: {
        const u = quad(1, 0, a);
        return derivativeView(
          over(X, root(u)),
          () => over(a, mul(u, root(u))),
          a < 0 ? [1.2, 1.5, 1.9, 2.4, 3.1] : undefined,
        );
      }
      case 3: // x/(x + a)ⁿ
        return derivativeView(over(X, pow(line(1, a), b)), () =>
          over(line(1 - b, a), pow(line(1, a), b + 1)),
        );
      case 4: // (x + b)/e^(ax)
        return derivativeView(over(line(1, b), e), () =>
          over(line(-a, 1 - a * b), e),
        );
      case 5:
        return derivativeView(over(sin(mul(a, X)), X), () =>
          over(sub(mul(a, X, cos(mul(a, X))), sin(mul(a, X))), pow(X, 2)),
        );
      default:
        return derivativeView(over(e, add(e, b)), () =>
          over(mul(a * b, e), pow(add(e, b), 2)),
        );
    }
  },
);

const chainGiven = method(
  "calc2-derivative-chain-given",
  "함숫값과 미분계수로 구하는 합성함수의 미분계수",
  "합성함수의 미분법으로 나타낸 뒤 함숫값과 미분계수를 대입합니다.",
  () => [
    ...nonzero(4).flatMap((m) =>
      nonzero(4).flatMap((c) =>
        [1, 2, 3].flatMap((k) =>
          [-1, 0, 2, 3, 4]
            .filter((b) => b !== k && thin(5, m, c, k, b))
            .map((b) => [0, k, b, m, c]),
        ),
      ),
    ),
    ...nonzero(4).flatMap((m) =>
      [2, 3, 4].flatMap((c) =>
        [0, 1, 2].flatMap((k) =>
          [-2, -1, 1, 2]
            .filter((b) => thin(4, 1, m, c, k, b) && Math.abs(b) ** c < 17)
            .map((b) => [1, k, b, m, c]),
        ),
      ),
    ),
    ...nonzero(4).flatMap((m) =>
      [0, 1, 2].flatMap((k) =>
        [-1, 0, 1, 2]
          .filter((b) => thin(2, 2, m, k, b))
          .map((b) => [2, k, b, m, 0]),
      ),
    ),
    ...nonzero(4).flatMap((m) =>
      [2, 3, 4].flatMap((c) =>
        [1, 2, 3]
          .filter((k) => thin(2, 3, m, c, k))
          .map((k) => [3, k, 0, m, c]),
      ),
    ),
  ],
  ([mode, k, b, m, c]) => {
    // f(k) = b, f'(k) = m
    const h =
      mode === 0
        ? "g(f(x))"
        : mode === 1
          ? `\\{f(x)\\}^{${c}}`
          : mode === 2
            ? "e^{f(x)}"
            : `f(${c}x)`;
    const at = mode === 3 ? k * c : k;
    return {
      ask: `미분가능한 ${mode === 0 ? "두 함수 $f(x)$, $g(x)$가" : "함수 $f(x)$가"} 다음을 만족시키고 $h(x)=${h}$일 때, $h'(${k})$의 값을 구하시오.`,
      body: (t) =>
        listed(
          [
            ...(mode === 3 ? [] : [`f(${k})=${b}`]),
            `f'(${at})=${m}`,
            ...(mode === 0 ? [`g'(${b})=${c}`] : []),
          ],
          t,
        ),
      answer: () =>
        valueAnswer(
          mode === 0
            ? c * m
            : mode === 1
              ? c * b ** (c - 1) * m
              : mode === 2
                ? mul(m, exp(b))
                : c * m,
        ),
      // 조건에 맞는 함수를 하나 골라 합성한 뒤 차분한다.
      check(answer) {
        const f = (x: number) => b + m * (x - at) + 0.5 * (x - at) ** 2;
        const g = (u: number) => 1 + c * (u - b) - (u - b) ** 2;
        const composite = (x: number) =>
          mode === 0
            ? g(f(x))
            : mode === 1
              ? f(x) ** c
              : mode === 2
                ? Math.exp(f(x))
                : f(c * x);
        return nearly(amount(answer), differ(composite, k), 1e-7);
      },
    };
  },
);

// ───────────────────────── 매개변수 · 음함수 · 역함수 ─────────────────────────

const SLOPE = form(1, ([s], t) => `${t ? "\\frac{dy}{dx}" : "dy/dx"}=${s}`);
/** 매개변수로 나타낸 함수 — t = k 에서 dy/dx 의 값. */
const parametricBody =
  (x: E, y: E) =>
  (t: boolean): string =>
    listed([`x=${show(x, t)}`, `y=${show(y, t)}`], t);
const inT = (e: E) => (s: number) => value(e, [NaN, NaN, s]);
const curveOf = ([mode, a, b, c, d]: readonly number[]): readonly [E, E] =>
  mode === 0
    ? [polynomial([a, b], pow(T, 1)), polynomial([c, d, 0], T)]
    : mode === 1
      ? [polynomial([a, b, 0], T), polynomial([c, 0, d, 0], T)]
      : mode === 2
        ? [mul(a, cos(T)), mul(b, sin(T))]
        : mode === 3
          ? [add(exp(T), mul(a, T)), add(mul(b, exp(T)), mul(c, T))]
          : mode === 4
            ? [mul(a, sub(T, sin(T))), mul(a, sub(1, cos(T)))]
            : [add(T, over(a, T)), sub(T, over(b, T))];
const parametricValue = method(
  "calc2-derivative-parametric",
  "매개변수로 나타낸 함수의 미분계수",
  "x와 y를 각각 매개변수에 대하여 미분한 뒤, y를 미분한 값을 x를 미분한 값으로 나눕니다.",
  () => [
    ...[1, 2, -1].flatMap((a) =>
      [-3, 1, 2].flatMap((b) =>
        [1, 2].flatMap((c) =>
          [-3, -1, 1, 2].flatMap((d) =>
            [-1, 1, 2]
              .filter(
                (k) =>
                  2 * a * k + b !== 0 &&
                  3 * c * k * k + d !== 0 &&
                  thin(4, a, b, c, d, k),
              )
              .map((k) => [1, a, b, c, d, k]),
          ),
        ),
      ),
    ),
    // k 는 도(°)
    ...[1, 2, 3, 4, 5].flatMap((a) =>
      [1, 2, 3, 4, 5].flatMap((b) =>
        [30, 45, 60, 120]
          .filter((k) => a !== b && thin(3, 2, a, b, k))
          .map((k) => [2, a, b, 0, 0, k]),
      ),
    ),
    ...[1, 2, 3].flatMap((a) =>
      [1, 2, 3].flatMap((b) =>
        [-3, -1, 1, 2]
          .filter((c) => b + c !== 0 && !(b === 1 && c === a))
          .map((c) => [3, a, b, c, 0, 0]),
      ),
    ),
    ...[2, 3, 4, 5].flatMap((a) =>
      [1, 2, 3, 5].flatMap((b) =>
        [1, 2, 3]
          .filter((k) => k * k !== a && thin(1, 5, a, b, k))
          .map((k) => [5, a, b, 0, 0, k]),
      ),
    ),
  ],
  (v) => {
    const [mode, a, b, c, d, k] = v;
    const [x, y] = curveOf(v);
    const place = mode === 2 ? pi(k, 180) : num(k);
    return {
      ask: `매개변수 $t$로 나타낸 다음 함수에 대하여 $t=${show(place, true)}$일 때, $\\frac{dy}{dx}$의 값을 구하시오.`,
      body: parametricBody(x, y),
      answer: () => {
        if (mode === 1)
          return valueAnswer(num(3 * c * k * k + d, 2 * a * k + b));
        if (mode === 2) {
          // −(b/a) cot k
          const cotangent: Record<number, E> = {
            30: root(3),
            45: num(1),
            60: surdOf(0, 1, 3, 3),
            120: surdOf(0, -1, 3, 3),
          };
          return valueAnswer(mul(num(-b, a), cotangent[k]));
        }
        if (mode === 3) return valueAnswer(num(b + c, 1 + a));
        return valueAnswer(num(k * k + b, k * k - a));
      },
      check: (answer) =>
        nearly(
          amount(answer),
          differ(inT(y), value(place)) / differ(inT(x), value(place)),
          1e-6,
        ),
    };
  },
);

const parametricExpression = method(
  "calc2-derivative-parametric-expression",
  "매개변수로 나타낸 함수의 도함수",
  "두 함수를 매개변수에 대하여 미분해 나누고 매개변수의 식으로 적습니다.",
  () => [
    ...[1, 2, 3].flatMap((a) =>
      [-2, 0, 1, 3].flatMap((b) =>
        [1, 2, -1].flatMap((c) =>
          [-3, -1, 1, 2]
            .filter((d) => thin(3, a, b, c, d))
            .map((d) => [0, a, b, c, d]),
        ),
      ),
    ),
    ...[1, 2, 3, 4, 5].flatMap((a) =>
      [1, 2, 3, 4, 5].filter((b) => coprime(a, b)).map((b) => [1, a, b, 0, 0]),
    ),
    ...[1, 2, 3, -1].flatMap((a) => [2, 3, -1, -2].map((b) => [2, a, b, 0, 0])),
  ],
  ([mode, a, b, c, d]) => {
    const [x, y] =
      mode === 0
        ? [polynomial([a, 0, b], T), polynomial([c, 0, d, 0], T)]
        : mode === 1
          ? [mul(a, cos(T)), mul(b, sin(T))]
          : [exp(T), add(exp(mul(b, T)), mul(a, exp(T)))];
    return {
      ask: `매개변수 $t$로 나타낸 다음 함수에서 $\\frac{dy}{dx}$를 $t$의 식으로 나타내시오.${mode === 2 ? "" : " (단, 구한 식의 분모는 $0$이 아니다.)"}`,
      body: parametricBody(x, y),
      answer: () =>
        SLOPE.write(
          mode === 0
            ? over(polynomial([3 * c, 0, d], T), mul(2 * a, T))
            : mode === 1
              ? mul(num(-b, a), cot(T))
              : add(mul(b, exp(mul(b - 1, T))), a),
        ),
      check(answer) {
        const v = SLOPE.read(answer);
        return (
          v !== null &&
          agree(
            (s) => value(v[0], s),
            (s) => differ(inT(y), s) / differ(inT(x), s),
            [-1.3, -0.7, 0.4, 0.9, 1.3, 2.2],
          )
        );
      },
    };
  },
);

/** 음함수: 식 = 0 꼴의 왼쪽과, 지면에 적을 등식. */
const at2 = (e: E, x: number, y: number) => value(e, [x, y]);
export const implicitSlope = (F: E, x: number, y: number) =>
  -differ((s) => at2(F, s, y), x) / differ((s) => at2(F, x, s), y);
const implicitExpression = method(
  "calc2-derivative-implicit",
  "음함수의 도함수",
  "양변을 x에 대하여 미분한 뒤 도함수에 대하여 정리합니다.",
  () => [
    ...[1, 2, 3, 4, 9].flatMap((a) =>
      [1, 2, 3, 4, -1, -2, -3].flatMap((b) =>
        [4, 5, 7, 12]
          .filter((c) => coprime(a, b) && thin(2, a, b, c))
          .map((c) => [0, a, b, c]),
      ),
    ),
    ...[1, 2, 3, 4, 6, 8, -2, -4].flatMap((a) =>
      [0, 1, 3].filter((b) => thin(1, 1, a, b)).map((b) => [1, a, b, 0]),
    ),
    ...nonzero(5).flatMap((a) =>
      // x² + 2xy + y² 은 두 직선이라 뺀다.
      [1, 2, 3, 6].filter(() => Math.abs(a) !== 2).map((b) => [2, a, b, 0]),
    ),
    ...[1, 2, 3].flatMap((a) =>
      [1, 2, -1].flatMap((b) => [5, 9].map((c) => [3, a, b, c])),
    ),
    ...nonzero(4).map((c) => [4, 1, 1, c]),
    ...[2, 3, 4, 5].map((c) => [5, 1, 1, c]),
    ...[1, 2, 3].flatMap((a) => [1, 2, 3].map((b) => [6, a, b, 9])),
    ...nonzero(3).map((a) => [7, a, 1, 0]),
  ],
  ([mode, a, b, c]) => {
    const [x2, y2] = [pow(X, 2), pow(Y, 2)];
    const [left, right]: readonly [E, E] =
      mode === 0
        ? [add(mul(a, x2), mul(b, y2)), num(c)]
        : mode === 1
          ? [y2, add(mul(a, X), b)]
          : mode === 2
            ? [add(x2, mul(a, X, Y), y2), num(b)]
            : mode === 3
              ? [add(mul(a, pow(X, 3)), mul(b, pow(Y, 3))), num(c)]
              : mode === 4
                ? [mul(X, Y), num(c)]
                : mode === 5
                  ? [add(root(X), root(Y)), num(c)]
                  : mode === 6
                    ? [add(mul(a, exp(X)), mul(b, exp(Y))), num(c)]
                    : [sin(Y), mul(a, X)];
    return {
      ask: "다음 방정식에서 음함수의 미분법을 이용하여 $\\frac{dy}{dx}$를 구하시오. (단, 구한 식의 분모는 $0$이 아니다.)",
      body: (t) => `${show(left, t)}=${show(right, t)}`,
      answer: () =>
        SLOPE.write(
          mode === 0
            ? over(mul(-a, X), mul(b, Y))
            : mode === 1
              ? over(a, mul(2, Y))
              : mode === 2
                ? a > 0
                  ? mul(
                      -1,
                      over(
                        add(mul(2, X), mul(a, Y)),
                        add(mul(a, X), mul(2, Y)),
                      ),
                    )
                  : over(add(mul(2, X), mul(a, Y)), add(mul(-a, X), mul(-2, Y)))
                : mode === 3
                  ? over(mul(-a, x2), mul(b, y2))
                  : mode === 4
                    ? mul(-1, over(Y, X))
                    : mode === 5
                      ? mul(-1, over(root(Y), root(X)))
                      : mode === 6
                        ? over(mul(-a, exp(X)), mul(b, exp(Y)))
                        : over(a, cos(Y)),
        ),
      check(answer) {
        const v = SLOPE.read(answer);
        const F = sub(left, right);
        return (
          v !== null &&
          [
            [0.7, 1.3],
            [-1.1, 2.3],
            [1.9, -0.8],
            [-0.6, -1.7],
          ].every(([p, r]) => {
            const [x, y] = mode === 5 ? [Math.abs(p), Math.abs(r)] : [p, r];
            return nearly(at2(v[0], x, y), implicitSlope(F, x, y), 1e-6);
          })
        );
      },
    };
  },
);

/** [꼴, p, q, a, b] — 점 (p, q) 를 지나는 음함수 곡선. */
export const IMPLICIT_ROWS: number[][] = [
  ...nonzero(3).flatMap((p) =>
    nonzero(3).flatMap((q) =>
      [1, 2, 3, -1].flatMap((a) =>
        range(-3, 3)
          .filter(
            (b) =>
              b * b !== 4 * a &&
              2 * a * q + b * p !== 0 &&
              2 * p + b * q !== 0 &&
              p * p + a * q * q + b * p * q !== 0 &&
              thin(8, p, q, a, b),
          )
          .map((b) => [0, p, q, a, b]),
      ),
    ),
  ),
  ...nonzero(2).flatMap((p) =>
    nonzero(2).flatMap((q) =>
      nonzero(3)
        .filter(
          (a) =>
            3 * q * q + a * p !== 0 &&
            3 * p * p + a * q !== 0 &&
            p ** 3 + q ** 3 + a * p * q !== 0 &&
            !(Math.abs(a) === 3 && p ** 3 + q ** 3 + a * p * q === a / 3) &&
            thin(2, 1, p, q, a),
        )
        .map((a) => [1, p, q, a, 0]),
    ),
  ),
];
export const implicitCurve = ([mode, p, q, a, b]: readonly number[]) => {
  const left = mode
    ? add(pow(X, 3), mul(a, X, Y), pow(Y, 3))
    : add(pow(X, 2), mul(b, X, Y), mul(a, pow(Y, 2)));
  const right = mode
    ? p ** 3 + q ** 3 + a * p * q
    : p * p + a * q * q + b * p * q;
  const slope: readonly [number, number] = mode
    ? [-(3 * p * p + a * q), 3 * q * q + a * p]
    : [-(2 * p + b * q), 2 * a * q + b * p];
  return { left, right, slope };
};
const implicitValue = method(
  "calc2-derivative-implicit-value",
  "음함수로 나타낸 곡선 위의 점에서의 미분계수",
  "양변을 x에 대하여 미분한 식에 점의 좌표를 대입합니다.",
  IMPLICIT_ROWS,
  (v) => {
    const { left, right, slope } = implicitCurve(v);
    const [, p, q] = v;
    return {
      ask: `다음 곡선 위의 점 $(${p}, ${q})$에서의 $\\frac{dy}{dx}$의 값을 구하시오.`,
      body: (t) => `${show(left, t)}=${right}`,
      answer: () => valueAnswer(num(...slope)),
      check: (answer) =>
        at2(left, p, q) === right &&
        nearly(amount(answer), implicitSlope(left, p, q), 1e-7),
    };
  },
);

const wrapPlace = (e: E) => {
  const s = show(e, true);
  return s.includes("\\frac") ? `\\left(${s}\\right)` : `(${s})`;
};
const inverseSlope = method(
  "calc2-derivative-inverse",
  "역함수의 미분계수",
  "함숫값이 주어진 수가 되는 x의 값을 찾아 미분계수의 역수를 구합니다.",
  () => [
    ...[1, 2].flatMap((a) =>
      [1, 2, 3, 4, 5].flatMap((b) =>
        range(-4, 4).flatMap((c) =>
          [-1, 0, 1, 2]
            .filter((k) => thin(5, a, b, c, k))
            .map((k) => [0, a, b, c, k]),
        ),
      ),
    ),
    ...[1, 2, 3, 4].flatMap((a) =>
      [1, 2, 3].flatMap((b) =>
        range(-2, 3)
          .filter((c) => thin(3, 1, a, b, c))
          .map((c) => [1, a, b, c, 0]),
      ),
    ),
    ...[1, 2, 3, 4].flatMap((a) =>
      [1, 2, 3].flatMap((b) =>
        range(-2, 3)
          .filter((c) => thin(3, 2, a, b, c))
          .map((c) => [2, a, b, c, 1]),
      ),
    ),
    // a tan x · a sin x, k 는 도(°)
    ...[1, 2, 3].flatMap((a) =>
      [0, 45, -45, 60, 30].map((k) => [3, a, 0, 0, k]),
    ),
    ...[1, 2, 3, 4].flatMap((a) => [0, 30, -30].map((k) => [4, a, 0, 0, k])),
  ],
  ([mode, a, b, c, k]) => {
    if (mode > 2) {
      const g = mode === 3 ? tan : sin;
      const y = put(mul(a, g(X)), pi(k, 180));
      return {
        ask: `$-\\frac{\\pi}{2} \\lt x \\lt \\frac{\\pi}{2}$에서 정의된 함수 $f(x)$의 역함수를 $g(x)$라 할 때, $g'${wrapPlace(y)}$의 값을 구하시오.`,
        body: (t) => `f(x)=${show(mul(a, g(X)), t)}`,
        answer: () =>
          valueAnswer(
            mode === 3
              ? // cos²k/a
                num({ 0: 4, 30: 3, 45: 2, 60: 1 }[Math.abs(k)]!, 4 * a)
              : k
                ? mul(num(2, 3 * a), root(3))
                : num(1, a),
          ),
        check: (answer) =>
          nearly(
            amount(answer),
            differ(
              (s) => (mode === 3 ? Math.atan(s / a) : Math.asin(s / a)),
              value(y),
            ),
            1e-7,
          ),
      };
    }
    const f =
      mode === 0
        ? polynomial([a, 0, b, c])
        : mode === 1
          ? add(mul(a, exp(X)), mul(b, X), c)
          : add(mul(a, ln(X)), mul(b, X), c);
    const y = Math.round(value(f, k));
    return {
      ask: `함수 $f(x)$의 역함수를 $g(x)$라 할 때, $g'(${y})$의 값을 구하시오.`,
      body: (t) => `f(x)=${show(f, t)}`,
      answer: () => valueAnswer(num(1, mode === 0 ? 3 * a * k * k + b : a + b)),
      // 역함수의 값을 이분법으로 구해 차분한다.
      check(answer) {
        const g = (target: number) => {
          let [low, high] = [mode === 2 ? 1e-9 : -6, 6];
          for (let i = 0; i < 80; i++) {
            const m = (low + high) / 2;
            if (value(f, m) < target) low = m;
            else high = m;
          }
          return (low + high) / 2;
        };
        return nearly(amount(answer), differ(g, y, 1e-2), 1e-5);
      },
    };
  },
);

const inverseGiven = method(
  "calc2-derivative-inverse-given",
  "함숫값과 미분계수로 구하는 역함수의 미분계수",
  "대응하는 점에서의 원래 함수의 미분계수의 역수를 구합니다.",
  () =>
    range(-3, 4).flatMap((a) =>
      range(-4, 5).flatMap((b) =>
        [2, 3, 4, 5, 6, -2, -3, -4]
          .flatMap((m) => [0, 1].map((mode) => [mode, a, b, m]))
          .filter((v) => a !== b && thin(6, ...v)),
      ),
    ),
  ([mode, a, b, m]) => ({
    ask: `미분가능한 함수 $f(x)$의 역함수 $g(x)$가 미분가능하고 다음이 성립할 때, $g'(${b})$의 값을 구하시오.`,
    body: (t) =>
      mode
        ? `${limit(String(a), fractionOf(b === 0 ? "f(x)" : `f(x) ${b > 0 ? "-" : "+"} ${Math.abs(b)}`, show(line(1, -a), t), t), t)}=${m}`
        : listed([`f(${a})=${b}`, `f'(${a})=${m}`], t),
    answer: () => valueAnswer(num(1, m)),
    // f(x) = b + m(x − a) 의 역함수를 차분한다.
    check: (answer) =>
      nearly(
        amount(answer),
        differ((y) => a + (y - b) / m, b),
        1e-9,
      ),
  }),
);

const inYAnswer = method(
  "calc2-derivative-inverse-expression",
  "역함수의 미분법",
  "주어진 식을 y에 대하여 미분한 뒤 역수를 취합니다.",
  () => [
    ...[1, 2, 3].flatMap((a) =>
      [1, 2, 3, 4, 5].flatMap((b) =>
        [-2, 0, 1, 4].filter((c) => thin(2, a, b, c)).map((c) => [0, a, b, c]),
      ),
    ),
    ...[1, 2, 3].flatMap((a) =>
      [1, 2, 3, 4].flatMap((b) => [
        [1, a, b, 0],
        [2, a, b, 0],
      ]),
    ),
  ],
  ([mode, a, b, c]) => {
    const x =
      mode === 0
        ? polynomial([a, 0, b, c], Y)
        : mode === 1
          ? add(mul(a, exp(Y)), mul(b, Y))
          : add(pow(Y, 5), mul(a, pow(Y, 3)), mul(b, Y));
    return {
      ask: "다음 함수에서 역함수의 미분법을 이용하여 $\\frac{dy}{dx}$를 $y$의 식으로 나타내시오.",
      body: (t) => `x=${show(x, t)}`,
      answer: () =>
        SLOPE.write(
          over(
            1,
            mode === 0
              ? polynomial([3 * a, 0, b], Y)
              : mode === 1
                ? add(mul(a, exp(Y)), b)
                : polynomial([5, 0, 3 * a, 0, b], Y),
          ),
        ),
      check(answer) {
        const v = SLOPE.read(answer);
        return (
          v !== null &&
          agree(
            (y) => at2(v[0], NaN, y),
            (y) => 1 / differ((s) => at2(x, NaN, s), y),
          )
        );
      },
    };
  },
);

// ───────────────────────── 로그미분법 · 이계도함수 ─────────────────────────

const logarithmic = method(
  "calc2-derivative-logarithmic",
  "로그미분법으로 구하는 미분계수",
  "양변에 자연로그를 취한 뒤 미분합니다.",
  () => [
    ...[0, 1, 2, 3].flatMap((a) =>
      [-1, 1, 2].flatMap((b) =>
        [1, 2, 3].flatMap((c) =>
          [2, 3].flatMap((m) =>
            [2, 3]
              .filter(
                (n) => a !== b && c !== a && c !== b && thin(3, a, b, c, m, n),
              )
              .map((n) => [0, a, b, c, m, n]),
          ),
        ),
      ),
    ),
    ...[1, 2, 3, 4, 5, -1, -2].map((a) => [1, a, 0, 0, 0, 0]),
    ...[1, 2, 3, 4, 5].map((a) => [1, a, 1, 0, 0, 0]),
    ...[1, 2, 3].flatMap((a) => [1, 2, -1].map((k) => [2, a, k, 0, 0, 0])),
  ],
  ([mode, a, b, c, m, n]) => {
    if (mode === 0) {
      // (x + a)ᵐ(x + b)ⁿ/(x + c)² 의 x = 0 또는 1 에서의 미분계수
      const k = b === -1 ? 2 : a === 0 ? 1 : 0;
      const f = over(
        mul(pow(line(1, a), m), pow(line(1, b), n)),
        pow(line(1, c), 2),
      );
      const [u, v, w] = [k + a, k + b, k + c];
      return slopeView(f, k, () => {
        const [top, bottom] = [u ** m * v ** n, w * w];
        // f(k)·(m/u + n/v − 2/w)
        return num(
          top * (m * v * w + n * u * w - 2 * u * v),
          bottom * u * v * w,
        );
      });
    }
    // 밑에 x 가 있으므로 x > 0 을 밝힌다.
    const positive = (view: View): View => ({
      ...view,
      ask: `${view.ask} (단, $x \\gt 0$)`,
    });
    if (mode === 1)
      return positive(
        slopeView(tower(X, mul(a, X)), b ? exp(1) : 1, () =>
          b ? mul(2 * a, exp(mul(a, exp(1)))) : a,
        ),
      );
    // x^(a ln x), x = eᵏ : 2a ln x/x·x^(a ln x)
    return positive(
      slopeView(tower(X, mul(a, ln(X))), exp(b), () =>
        mul(2 * a * b, exp(a * b * b - b)),
      ),
    );
  },
);

const secondView = (
  f: E,
  second: () => E,
  points?: readonly number[],
): View => ({
  ask: "다음 함수의 이계도함수를 구하시오.",
  body: (t) => `y=${show(f, t)}`,
  answer: () => SECOND.write(second()),
  check(answer) {
    const v = SECOND.read(answer);
    return (
      v !== null &&
      agree(
        (x) => value(v[0], x),
        (x) => differ2((s) => value(f, s), x),
        points,
        1e-5,
      )
    );
  },
});
const POINTS_NEAR = [-0.7, -0.35, 0.2, 0.45, 0.8, 1.1];
/** [f, f''] */
const secondOf = ([mode, a, b]: readonly number[]): readonly [E, () => E] => {
  const e = exp(X);
  const [S, K] = [sin(X), cos(X)];
  switch (mode) {
    case 0:
      return [mul(line(a, b), e), () => mul(line(a, 2 * a + b), e)];
    case 1:
      return [exp(line(a, b)), () => mul(a * a, exp(line(a, b)))];
    case 2:
      return [sin(line(a, b)), () => mul(-a * a, sin(line(a, b)))];
    case 3:
      return [cos(line(a, b)), () => mul(-a * a, cos(line(a, b)))];
    case 4: // a xⁿ ln x
      return [
        mul(a, pow(X, b), ln(X)),
        () =>
          b === 1
            ? over(a, X)
            : add(
                mul(a * b * (b - 1), b > 2 ? pow(X, b - 2) : 1, ln(X)),
                mul(a * (2 * b - 1), b > 2 ? pow(X, b - 2) : 1),
              ),
      ];
    case 5:
      return [
        ln(quad(1, 0, a)),
        () => over(quad(-2, 0, 2 * a), pow(quad(1, 0, a), 2)),
      ];
    case 6:
      return [mul(a, e, S), () => mul(2 * a, e, K)];
    case 7:
      return [mul(a, e, K), () => mul(-2 * a, e, S)];
    case 8:
      return [over(a, line(1, b)), () => over(2 * a, pow(line(1, b), 3))];
    case 9:
      return [mul(a, X, S), () => add(mul(2 * a, K), mul(-a, X, S))];
    default:
      return [mul(a, X, K), () => add(mul(-2 * a, S), mul(-a, X, K))];
  }
};
const SECOND_ROWS: number[][] = [
  ...[1, 2, 3, -1, -2].flatMap((a) =>
    range(-3, 3)
      .filter((b) => thin(2, a, b))
      .map((b) => [0, a, b]),
  ),
  ...[2, 3, 4, -1, -2].flatMap((a) => [0, 1, -1].map((b) => [1, a, b])),
  ...[2, 3].flatMap((mode) =>
    [2, 3, 4, 5].flatMap((a) => [0, 1, -2].map((b) => [mode, a, b])),
  ),
  ...[1, 2, 3, -1, -2].flatMap((a) => [1, 2, 3, 4].map((n) => [4, a, n])),
  ...[1, 2, 3, 4, 5].map((a) => [5, a, 0]),
  ...[1, 2, 3, -1].flatMap((a) => [
    [6, a, 0],
    [7, a, 0],
    [9, a, 0],
    [10, a, 0],
  ]),
  ...[1, 2, 3, -1].flatMap((a) => [2, 3, -2, 4].map((b) => [8, a, b])),
];
const second = method(
  "calc2-second-derivative",
  "이계도함수",
  "도함수를 정리한 뒤 한 번 더 미분합니다.",
  SECOND_ROWS,
  (v) => {
    const [f, answer] = secondOf(v);
    return secondView(f, answer, v[0] === 4 ? POSITIVE : POINTS_NEAR);
  },
);

const secondValue = method(
  "calc2-second-derivative-value",
  "이계도함수의 값",
  "이계도함수를 구해 주어진 수를 대입합니다.",
  () =>
    SECOND_ROWS.flatMap((v) => {
      const [mode, , b] = v;
      const places =
        mode === 4
          ? [1, 2, 3]
          : mode === 2 || mode === 3
            ? b === 0
              ? [0]
              : []
            : mode === 9 || mode === 10 || mode === 6 || mode === 7
              ? [0, 100]
              : [0, 1, -1];
      // 100 은 π. 답이 0 이거나 정리되지 않는 자리는 뺀다.
      return places
        .filter(
          (k) =>
            !(mode === 8 && k + b === 0) && !(mode === 4 && b > 2 && k > 1),
        )
        .map((k) => [...v, k])
        .filter((w) => Math.abs(value(secondOf(w)[1](), k0(w[3]))) > 1e-9);
    }),
  (v) => {
    const k = v[3];
    const [f] = secondOf(v);
    const x = k === 100 ? PI : num(k);
    return {
      ask: `함수 $f(x)$가 다음과 같을 때, $f''(${show(x, true)})$의 값을 구하시오.`,
      body: (t) => `f(x)=${show(f, t)}`,
      answer: () => valueAnswer(valueAt(v)),
      check: (reply) =>
        nearly(
          amount(reply),
          differ2((s) => value(f, s), value(x)),
          1e-5,
        ),
    };
  },
);
function k0(k: number) {
  return k === 100 ? Math.PI : k;
}
/** f''(k) 를 정확한 식으로. */
function valueAt([mode, a, b, k]: readonly number[]): E {
  switch (mode) {
    case 0:
      return mul(a * k + 2 * a + b, exp(k));
    case 1:
      return mul(a * a, exp(a * k + b));
    case 2:
      return num(0);
    case 3:
      return num(-a * a);
    case 4:
      return b === 1
        ? num(a, k)
        : add(
            mul(a * b * (b - 1) * k ** (b - 2), ln(k)),
            a * (2 * b - 1) * k ** (b - 2),
          );
    case 5:
      return num(2 * (a - k * k), (k * k + a) ** 2);
    case 6:
      return k === 100 ? mul(-2 * a, exp(PI)) : num(2 * a);
    case 8:
      return num(2 * a, (k + b) ** 3);
    case 9:
      return num(k === 100 ? -2 * a : 2 * a);
    default:
      return mul(a, k === 100 ? PI : 0);
  }
}

const ROOTS = either("a");
const AB = named("a", "b");
const secondConstants = method(
  "calc2-second-derivative-constants",
  "이계도함수로 미지수 구하기",
  "도함수와 이계도함수를 구해 주어진 조건에 대입합니다.",
  () => [
    ...range(-4, 5).flatMap((p) =>
      range(p + 1, 6)
        .filter((q) => thin(1, p, q) && p * q !== 0 && p + q !== 0)
        .map((q) => [0, p, q]),
    ),
    ...nonzero(5).flatMap((a) =>
      range(-4, 4)
        .filter((b) => thin(1, 1, a, b))
        .map((b) => [1, a, b]),
    ),
  ],
  ([mode, a, b]) => {
    if (mode === 0) {
      const p = -(a + b);
      const text = `y''${p > 0 ? "+" : "-"}${Math.abs(p) === 1 ? "" : Math.abs(p)}y'${a * b > 0 ? "+" : "-"}${Math.abs(a * b) === 1 ? "" : Math.abs(a * b)}y=0`;
      return {
        ask: `다음 함수가 모든 실수 $x$에 대하여 $${text}$을 만족시킬 때, 상수 $a$의 값을 모두 구하시오.`,
        body: (t) => (t ? "y=e^{ax}" : "y=e^(ax)"),
        answer: () => ROOTS.write(a, b),
        check(answer) {
          const v = ROOTS.read(answer)?.map((e) => value(e));
          return (
            v !== undefined &&
            v.length === 2 &&
            v[0] < v[1] &&
            v.every((r) => {
              const f = (x: number) => Math.exp(r * x);
              return [-0.2, 0, 0.3].every(
                (x) =>
                  Math.abs(differ2(f, x) + p * differ(f, x) + a * b * f(x)) <
                  1e-4,
              );
            })
          );
        },
      };
    }
    return {
      ask: "함수 $f(x)=(ax+b)e^{x}$이 다음을 만족시킬 때, 상수 $a$, $b$의 값을 구하시오.",
      body: (t) => listed([`f'(0)=${a + b}`, `f''(0)=${2 * a + b}`], t),
      answer: () => AB.write(a, b),
      check(answer) {
        const v = AB.read(answer)?.map((e) => value(e));
        if (!v) return false;
        const f = (x: number) => (v[0] * x + v[1]) * Math.exp(x);
        return (
          nearly(differ(f, 0), a + b, 1e-7) &&
          nearly(differ2(f, 0), 2 * a + b, 1e-6)
        );
      },
    };
  },
);

const byDefinition = method(
  "calc2-derivative-definition-limit",
  "미분계수의 정의를 이용한 극한값",
  "극한을 미분계수로 고친 뒤 도함수의 값을 구합니다.",
  () =>
    [0, 1, 2, 3, 4].flatMap((mode) =>
      [1, 2, 3, 4].flatMap((a) =>
        [1, 2, 3, -1, -2].flatMap((m) =>
          [0, 1, 2]
            .filter(
              (k) =>
                (mode === 1 || mode === 4 ? k > 0 : true) &&
                !(mode === 2 && k > 0) &&
                thin(2, mode, a, m, k),
            )
            .map((k) => [mode, a, m, k]),
        ),
      ),
    ),
  ([mode, a, m, k]) => {
    // f 와 f'(k)
    const [f, slope]: readonly [E, E] =
      mode === 0
        ? [exp(mul(a, X)), mul(a, exp(a * k))]
        : mode === 1
          ? [ln(add(X, a)), num(1, k + a)]
          : mode === 2
            ? [add(sin(mul(a, X)), cos(X)), num(a)]
            : mode === 3
              ? [mul(line(1, a), exp(X)), mul(k + a + 1, exp(k))]
              : [mul(a, X, ln(X)), add(mul(a, ln(k)), a)];
    const step = `${Math.abs(m) === 1 ? "" : Math.abs(m)}h`;
    const inside =
      k === 0
        ? `${m < 0 ? "-" : ""}${step}`
        : `${k} ${m > 0 ? "+" : "-"} ${step}`;
    return {
      ask: `함수 $f(x)=${show(f, true)}$에 대하여 다음 극한값을 구하시오.`,
      body: (t) =>
        limit("0", fractionOf(`f(${inside}) - f(${k})`, "h", t), t, "h"),
      answer: () => valueAnswer(spread(m, slope)),
      check: (answer) =>
        nearly(
          amount(answer),
          differ((h) => value(f, k + m * h), 0),
          1e-6,
        ),
    };
  },
);

export const HIGH_DIFFERENTIATION_DEFINITIONS: readonly ArithmeticV2Definition[] =
  [
    quotientLinear,
    quotientQuadratic,
    reciprocal,
    quotientMixed,
    negativePower,
    sixTrig,
    trigTimes,
    chainPower,
    chainReciprocal,
    chainExponential,
    chainTrig,
    chainLog,
    chainRadical,
    rationalPower,
    chainProduct,
    chainQuotient,
    chainGiven,
    parametricValue,
    parametricExpression,
    implicitExpression,
    implicitValue,
    inverseSlope,
    inverseGiven,
    inYAnswer,
    logarithmic,
    second,
    secondValue,
    secondConstants,
    byDefinition,
  ];
