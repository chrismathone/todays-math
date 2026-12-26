import type { ArithmeticV2Definition } from "../../types";
import { coprime, listed } from "./algebraShared";
import { integral, thin } from "./calculusShared";
import { nonzero, range } from "./core";
import {
  C,
  FUNCTION_F,
  PI,
  X,
  abs,
  add,
  agree,
  based,
  cos,
  cot,
  csc,
  differ,
  exp,
  hasConstant,
  ln,
  mul,
  nearly,
  num,
  over,
  polynomial,
  pow,
  put,
  readValue,
  root,
  sec,
  show,
  sin,
  spread,
  sub,
  tan,
  typesOf,
  value,
  valueAnswer,
  type E,
  type View,
} from "./expression";

const method = typesOf("미적분2", "적분", "여러 가지 적분법");
const line = (a: number, b: number, x: E = X) => polynomial([a, b], x);
const quad = (a: number, b: number, c: number) => polynomial([a, b, c]);
const POSITIVE = [0.31, 0.52, 0.9, 1.3, 1.9, 2.6, 3.4];
const SMALL = [0.21, 0.43, 0.71, 1.02, 1.31, 1.9, 2.4];
const [S, K] = [sin(X), cos(X)];
const EX = exp(X);

/** 피적분함수와 부정적분(적분상수 없이). */
export type Pair = readonly [f: E, F: E];
/** 적분 기호 안에 놓는 글. 합이면 괄호를 두른다. */
export const body = (f: E, t: boolean) => {
  const s = show(f, t);
  return f.op === 3 ? (t ? `\\left(${s}\\right)` : `(${s})`) : s;
};
const primitiveView = ([f, F]: Pair, points?: readonly number[]): View => ({
  ask: "부정적분을 구하시오.",
  body: (t) => integral(body(f, t), t),
  answer: () => valueAnswer(add(F, C)),
  check(answer) {
    const e = readValue(answer);
    return (
      e !== null &&
      hasConstant(e) &&
      agree(
        (x) => {
          const d = (h: number) => differ((s) => value(e, s), x, h);
          return nearly(d(1e-3), d(4e-4), 1e-7) ? d(4e-4) : value(f, x);
        },
        (x) => value(f, x),
        points,
      )
    );
  },
});

/** a·x^(n/d) — 지수가 1보다 크면 x√x 처럼 적는다. */
const monomial = (a: number, n: number, d: number, k = 1): E => {
  if (n === 0) return num(a, k);
  const m = Math.abs(n);
  const whole = Math.floor(m / d);
  const r = m - whole * d;
  const g = r % d === 0 ? 1 : r;
  const x = mul(
    whole ? pow(X, whole) : 1,
    r ? root(g > 1 ? pow(X, g) : X, d) : 1,
  );
  return n > 0 ? mul(num(a, k), x) : over(a, mul(k, x));
};
const EXPONENTS = [
  [-1, 1],
  [-2, 1],
  [-3, 1],
  [1, 2],
  [-1, 2],
  [3, 2],
  [1, 3],
  [-1, 3],
  [2, 1],
  [1, 1],
  [2, 3],
];
const powerPrimitive = (a: number, i: number, positive: boolean): E => {
  const [n, d] = EXPONENTS[i];
  if (n === -1 && d === 1) return mul(a, ln(positive ? X : abs(X)));
  // a·x^(n/d + 1)·d/(n + d)
  const [p, k] = [a * d, n + d];
  const g = gcdOf(p, k);
  const sign = k < 0 ? -1 : 1;
  return monomial((sign * p) / g, n + d, d, (sign * k) / g);
};
const gcdOf = (a: number, b: number): number =>
  b === 0 ? Math.abs(a) : gcdOf(b, a % b);
const powers = method(
  "calc2-integral-power",
  "지수가 정수나 유리수인 함수의 부정적분",
  "근호와 분수를 거듭제곱으로 고쳐 적분합니다.",
  () =>
    range(0, 7).flatMap((i) =>
      range(i + 1, 10).flatMap((j) =>
        nonzero(4).flatMap((a) =>
          nonzero(4)
            .filter(
              (b) =>
                thin(8, i, j, a, b) &&
                // 분모가 다른 근호 둘은 함께 두지 않는다.
                !(
                  EXPONENTS[i][1] > 1 &&
                  EXPONENTS[j][1] > 1 &&
                  EXPONENTS[i][1] !== EXPONENTS[j][1]
                ),
            )
            .map((b) => [i, j, a, b]),
        ),
      ),
    ),
  ([i, j, a, b]) => {
    const positive = EXPONENTS[i][1] === 2 || EXPONENTS[j][1] === 2;
    return primitiveView(
      [
        add(monomial(b, ...pairOf(j)), monomial(a, ...pairOf(i))),
        add(powerPrimitive(b, j, positive), powerPrimitive(a, i, positive)),
      ],
      POSITIVE,
    );
  },
);
function pairOf(i: number): [number, number] {
  return [EXPONENTS[i][0], EXPONENTS[i][1]];
}

const expanded = method(
  "calc2-integral-expand",
  "식을 고쳐서 구하는 부정적분",
  "나누거나 전개해 항마다 적분할 수 있는 꼴로 만듭니다.",
  () => [
    ...range(-5, 5).flatMap((a) =>
      nonzero(4)
        .filter((b) => thin(1, 0, a, b))
        .map((b) => [0, a, b]),
    ),
    ...nonzero(5).map((a) => [1, a, 0]),
    ...nonzero(4).map((a) => [2, a, 0]),
    ...nonzero(4).map((a) => [3, a, 0]),
    ...[1, 2, 3, 4].map((a) => [4, a, 0]),
    ...nonzero(5).flatMap((a) => [1, 2, 3].map((b) => [5, a, b])),
  ],
  ([mode, a, b]) => {
    const r = root(X);
    const L = ln(abs(X));
    const pair: Pair =
      mode === 0 // (x² + ax + b)/x
        ? [
            over(quad(1, a, b), X),
            add(mul(num(1, 2), pow(X, 2)), mul(a, X), mul(b, L)),
          ]
        : mode === 1 // (x + a)²/x²
          ? [
              over(pow(line(1, a), 2), pow(X, 2)),
              add(X, mul(2 * a, L), over(-a * a, X)),
            ]
          : mode === 2 // (√x + a)²
            ? [
                pow(add(r, a), 2),
                add(
                  mul(num(1, 2), pow(X, 2)),
                  mul(num(4 * a, 3), X, r),
                  mul(a * a, X),
                ),
              ]
            : mode === 3 // (√x + a)²/x
              ? [
                  over(pow(add(r, a), 2), X),
                  add(X, mul(4 * a, r), mul(a * a, ln(X))),
                ]
              : mode === 4 // (x − a²)/(√x + a)
                ? [
                    over(line(1, -a * a), add(r, a)),
                    add(mul(num(2, 3), X, r), mul(-a, X)),
                  ]
                : // (bx + a)/√x
                  [
                    over(line(b, a), r),
                    add(mul(num(2 * b, 3), X, r), mul(2 * a, r)),
                  ];
    return primitiveView(pair, POSITIVE);
  },
);

const exponentials = method(
  "calc2-integral-exponential",
  "지수함수의 부정적분",
  "밑이 e가 아니면 밑의 자연로그로 나눕니다.",
  () => [
    ...nonzero(5).flatMap((a) =>
      nonzero(4).flatMap((b) =>
        [0, 1, 2].filter((n) => thin(3, 0, a, b, n)).map((n) => [0, a, b, n]),
      ),
    ),
    ...[2, 3, 5, 7, 10].flatMap((p) =>
      nonzero(3)
        .filter((a) => Math.abs(a) !== p)
        .flatMap((a) => [0, 1].map((k) => [1, p, a, k])),
    ),
    ...[1, 2, 3, 4].map((a) => [2, a, 0, 0]),
    ...[1, 2, 3].flatMap((a) => [2, 3, 5].map((p) => [3, a, p, 0])),
    ...nonzero(3).map((a) => [4, a, 0, 0]),
  ],
  ([mode, a, b, n]) => {
    const e2 = exp(mul(2, X));
    const pair: Pair =
      mode === 0
        ? n === 0
          ? [add(mul(a, EX), over(b, X)), add(mul(a, EX), mul(b, ln(abs(X))))]
          : [
              add(mul(a, EX), mul(b, pow(X, n))),
              add(mul(a, EX), mul(num(b, n + 1), pow(X, n + 1))),
            ]
        : mode === 1
          ? [
              add(mul(b, based(a, X)), n ? mul(2, X) : 0),
              add(over(mul(b, based(a, X)), ln(a)), n ? pow(X, 2) : 0),
            ]
          : mode === 2 // (e^(2x) − a²)/(eˣ + a)
            ? [over(add(e2, -a * a), add(EX, a)), sub(EX, mul(a, X))]
            : mode === 3 // a eˣ − pˣ
              ? [
                  sub(mul(a, EX), based(b, X)),
                  sub(mul(a, EX), over(based(b, X), ln(b))),
                ]
              : // eˣ(a + e⁻ˣ)
                [mul(EX, add(a, exp(mul(-1, X)))), add(mul(a, EX), X)];
    return primitiveView(pair, POSITIVE);
  },
);

const TRIG_PRIMITIVES: readonly Pair[] = [
  [S, mul(-1, K)],
  [K, S],
  [sec(X, 2), tan(X)],
  [csc(X, 2), mul(-1, cot(X))],
  [mul(sec(X), tan(X)), sec(X)],
  [mul(csc(X), cot(X)), mul(-1, csc(X))],
];
const trigBasic = method(
  "calc2-integral-trig",
  "삼각함수의 부정적분",
  "미분해서 그 삼각함수가 되는 것을 찾습니다.",
  () =>
    range(0, 5).flatMap((i) =>
      range(0, 5)
        .filter((j) => (i < 2 && j > 1) || (i === 0 && j === 1))
        .flatMap((j) =>
          nonzero(4).flatMap((a) =>
            nonzero(4)
              .filter((b) => thin(i === 0 && j === 1 ? 1 : 4, i, j, a, b))
              .map((b) => [i, j, a, b]),
          ),
        ),
    ),
  ([i, j, a, b]) =>
    primitiveView(
      [
        add(mul(a, TRIG_PRIMITIVES[i][0]), mul(b, TRIG_PRIMITIVES[j][0])),
        add(mul(a, TRIG_PRIMITIVES[i][1]), mul(b, TRIG_PRIMITIVES[j][1])),
      ],
      SMALL,
    ),
);

const trigIdentity = method(
  "calc2-integral-trig-identity",
  "삼각함수 사이의 관계를 이용한 부정적분",
  "삼각함수 사이의 관계나 덧셈정리로 적분할 수 있는 꼴을 만듭니다.",
  () => range(0, 10).flatMap((mode) => nonzero(3).map((k) => [mode, k])),
  ([mode, k]) => {
    const [S2, K2] = [sin(X, 2), cos(X, 2)];
    const twice = sin(mul(2, X));
    const list: readonly Pair[] = [
      [tan(X, 2), sub(tan(X), X)],
      [cot(X, 2), sub(mul(-1, cot(X)), X)],
      [over(S2, sub(1, K)), add(X, S)],
      [over(K2, add(1, S)), add(X, K)],
      [over(1, sub(1, S2)), tan(X)],
      [over(1, sub(1, K2)), mul(-1, cot(X))],
      [S2, sub(mul(num(1, 2), X), mul(num(1, 4), twice))],
      [K2, add(mul(num(1, 2), X), mul(num(1, 4), twice))],
      [pow(add(S, K), 2), sub(X, mul(num(1, 2), cos(mul(2, X))))],
      [over(sub(1, K2), K2), sub(tan(X), X)],
      [over(add(1, S), K2), add(tan(X), sec(X))],
    ];
    const [f, F] = list[mode];
    const top = f.op === 7 ? over(mul(k, f.c[0]), f.c[1]) : mul(k, f);
    return primitiveView([top, spread(k, F)], SMALL);
  },
);

// ───────────────────────── 치환적분법 ─────────────────────────

/** 일차식을 치환하는 꼴. */
export const linearPair = ([mode, a, b, n]: readonly number[]): Pair => {
  const u = line(a, b);
  switch (mode) {
    case 0:
      return [pow(u, n), mul(num(1, a * (n + 1)), pow(u, n + 1))];
    case 1:
      return [exp(u), mul(num(1, a), exp(u))];
    case 2:
      return [sin(u), mul(num(-1, a), cos(u))];
    case 3:
      return [cos(u), mul(num(1, a), sin(u))];
    case 4:
      return [over(n, u), mul(num(n, a), ln(abs(u)))];
    case 5:
      return [root(u), mul(num(2, 3 * a), u, root(u))];
    case 6:
      return [over(n, pow(u, 2)), over(-n, mul(a, u))];
    case 7:
      return [over(1, root(u)), mul(num(2, a), root(u))];
    default:
      return [sec(u, 2), mul(num(1, a), tan(u))];
  }
};
const linear = method(
  "calc2-integral-linear",
  "일차식을 치환하는 부정적분",
  "일차항의 계수로 나누는 것을 빠뜨리지 않습니다.",
  () => [
    ...[2, 3, 4, 5, -1, -2].flatMap((a) =>
      nonzero(3).flatMap((b) =>
        [3, 4, 5]
          .filter(
            (n) => coprime(a, b) && !(a < 0 && b < 0) && thin(3, 0, a, b, n),
          )
          .map((n) => [0, a, b, n]),
      ),
    ),
    ...[1, 2, 3, 8].flatMap((mode) =>
      [2, 3, 4, 5].flatMap((a) =>
        range(-2, 3)
          .filter((b) => thin(2, mode, a, b))
          .map((b) => [mode, a, b, 0]),
      ),
    ),
    ...[4, 6].flatMap((mode) =>
      [2, 3, 4, 5].flatMap((a) =>
        nonzero(3).flatMap((b) =>
          [1, 2, 3]
            .filter((n) => coprime(a, b) && thin(4, mode, a, b, n))
            .map((n) => [mode, a, b, n]),
        ),
      ),
    ),
    ...[5, 7].flatMap((mode) =>
      [2, 3, 4, 5].flatMap((a) =>
        [1, 2, 3].filter((b) => coprime(a, b)).map((b) => [mode, a, b, 0]),
      ),
    ),
  ],
  (v) =>
    primitiveView(linearPair(v), [0.11, 0.17, 0.23, 0.29, 0.37, 0.44, 0.7]),
);

/** 거듭제곱의 속을 치환하는 꼴. k 는 앞의 계수. */
export const powerPair = ([mode, k, c, n]: readonly number[]): Pair => {
  const u = quad(1, 0, c);
  const x = mul(k, X);
  switch (mode) {
    case 0:
      return [mul(x, pow(u, n)), mul(num(k, 2 * (n + 1)), pow(u, n + 1))];
    case 1:
      return [mul(x, root(u)), mul(num(k, 3), u, root(u))];
    case 2:
      return [over(x, root(u)), mul(k, root(u))];
    case 3:
      return [over(x, pow(u, 2)), over(-k, mul(2, u))];
    case 4: {
      const w = polynomial([1, 0, 0, c]);
      return [
        mul(k, pow(X, 2), pow(w, n)),
        mul(num(k, 3 * (n + 1)), pow(w, n + 1)),
      ];
    }
    default: {
      // (2x + k)(x² + kx + c)ⁿ
      const w = quad(1, k, c);
      return [mul(line(2, k), pow(w, n)), mul(num(1, n + 1), pow(w, n + 1))];
    }
  }
};
const byPower = method(
  "calc2-integral-substitution-power",
  "거듭제곱이나 근호 안의 식을 치환하는 부정적분",
  "치환할 식의 도함수가 곱해져 있는지 살핍니다.",
  () => [
    ...[1, 2, 3, 4, 6].flatMap((k) =>
      nonzero(3).flatMap((c) =>
        [2, 3, 4, 5]
          .filter((n) => thin(4, 0, k, c, n))
          .map((n) => [0, k, c, n]),
      ),
    ),
    ...[1, 2, 3].flatMap((mode) =>
      [1, 2, 3, 4, 6].flatMap((k) =>
        [1, 2, 3, 4]
          .filter((c) => thin(1, mode, k, c))
          .map((c) => [mode, k, c, 0]),
      ),
    ),
    ...[1, 2, 3, 6].flatMap((k) =>
      nonzero(3).flatMap((c) =>
        [2, 3, 4].filter((n) => thin(3, 4, k, c, n)).map((n) => [4, k, c, n]),
      ),
    ),
    ...nonzero(3).flatMap((k) =>
      nonzero(3).flatMap((c) =>
        [2, 3, 4]
          .filter((n) => k * k !== 4 * c && thin(3, 5, k, c, n))
          .map((n) => [5, k, c, n]),
      ),
    ),
  ],
  (v) => primitiveView(powerPair(v), POSITIVE),
);

/** 지수함수나 로그함수를 치환하는 꼴. */
export const expLogPair = ([mode, k, c]: readonly number[]): Pair => {
  const L = ln(X);
  switch (mode) {
    case 0: // k x e^(cx²)
      return [
        mul(k, X, exp(mul(c, pow(X, 2)))),
        mul(num(k, 2 * c), exp(mul(c, pow(X, 2)))),
      ];
    case 1: // k (ln x)ᶜ/x
      return [over(mul(k, pow(L, c)), X), mul(num(k, c + 1), pow(L, c + 1))];
    case 2: // eˣ(eˣ + c)ᵏ
      return [
        mul(EX, pow(add(EX, c), k)),
        mul(num(1, k + 1), pow(add(EX, c), k + 1)),
      ];
    case 3: // k eˣ/(eˣ + c)²
      return [over(mul(k, EX), pow(add(EX, c), 2)), over(-k, add(EX, c))];
    case 4: // k/(x (ln x)²)
      return [over(k, mul(X, pow(L, 2))), over(-k, L)];
    case 5: // (ln x + c)ᵏ/x
      return [
        over(pow(add(L, c), k), X),
        mul(num(1, k + 1), pow(add(L, c), k + 1)),
      ];
    default: // k eˣ√(eˣ + c)
      return [
        mul(k, EX, root(add(EX, c))),
        mul(num(2 * k, 3), add(EX, c), root(add(EX, c))),
      ];
  }
};
/** 속의 도함수가 곱해져 있지 않은 꼴: x 를 u − a 로 고친다. */
export const shiftPair = ([mode, k, a, n]: readonly number[]): Pair => {
  const u = line(1, a);
  switch (mode) {
    case 0: // k x√(x + a)
      return [
        mul(k, X, root(u)),
        sub(
          mul(num(2 * k, 5), pow(u, 2), root(u)),
          mul(num(2 * k * a, 3), u, root(u)),
        ),
      ];
    case 1: // k x/√(x + a)
      return [
        over(mul(k, X), root(u)),
        sub(mul(num(2 * k, 3), u, root(u)), mul(2 * k * a, root(u))),
      ];
    case 2: // k x(x + a)ⁿ
      return [
        mul(k, X, pow(u, n)),
        sub(
          mul(num(k, n + 2), pow(u, n + 2)),
          mul(num(k * a, n + 1), pow(u, n + 1)),
        ),
      ];
    default: // k x/(x + a)²
      return [
        over(mul(k, X), pow(u, 2)),
        add(mul(k, ln(abs(u))), over(k * a, u)),
      ];
  }
};
const byShift = method(
  "calc2-integral-substitution-shift",
  "남은 식까지 고쳐 쓰는 치환적분",
  "치환한 뒤 남은 문자도 새 문자로 고칩니다.",
  () => [
    ...[0, 1].flatMap((mode) =>
      [1, 2, 3, -1].flatMap((k) => [1, 2, 3, 4, 5].map((a) => [mode, k, a, 0])),
    ),
    ...[1, 2, 3].flatMap((k) =>
      nonzero(3).flatMap((a) =>
        [3, 4, 5].filter((n) => thin(2, 2, k, a, n)).map((n) => [2, k, a, n]),
      ),
    ),
    ...[1, 2, -1].flatMap((k) => nonzero(3).map((a) => [3, k, a, 0])),
  ],
  (v) =>
    primitiveView(
      shiftPair(v),
      POSITIVE.map((x) => x + 0.03),
    ),
);

const byExpLog = method(
  "calc2-integral-substitution-exp-log",
  "지수함수나 로그함수를 치환하는 부정적분",
  "치환할 식의 도함수가 곱해져 있는지 살핍니다.",
  () => [
    ...[1, 2, 3, 4].flatMap((k) =>
      [1, 2, 3, -1, -2].filter((c) => thin(1, 0, k, c)).map((c) => [0, k, c]),
    ),
    ...[1, 2, 3, 4].flatMap((k) => [1, 2, 3].map((c) => [1, k, c])),
    ...[2, 3, 4].flatMap((k) => [1, 2, 3, -1, -2].map((c) => [2, k, c])),
    ...[1, 2, 3].flatMap((k) => [1, 2, 3, 4].map((c) => [3, k, c])),
    ...nonzero(3).map((k) => [4, k, 0]),
    ...[2, 3, 4].flatMap((k) => [1, 2, -1].map((c) => [5, k, c])),
    ...[1, 2, 3].flatMap((k) => [1, 2, 3].map((c) => [6, k, c])),
  ],
  (v) => primitiveView(expLogPair(v), [0.31, 0.52, 1.3, 1.9, 2.3]),
);

/** 삼각함수를 치환하는 꼴. */
export const trigPair = ([mode, k, n]: readonly number[]): Pair => {
  switch (mode) {
    case 0:
      return [mul(k, sin(X, n), K), mul(num(k, n + 1), sin(X, n + 1))];
    case 1:
      return [mul(k, cos(X, n), S), mul(num(-k, n + 1), cos(X, n + 1))];
    case 2:
      return [mul(k, sin(X, 3)), add(mul(num(k, 3), cos(X, 3)), mul(-k, K))];
    case 3:
      return [mul(k, cos(X, 3)), sub(mul(k, S), mul(num(k, 3), sin(X, 3)))];
    case 4:
      return [mul(k, exp(S), K), mul(k, exp(S))];
    case 5:
      return [mul(k, exp(K), S), mul(-k, exp(K))];
    case 6:
      return [mul(k, tan(X, n), sec(X, 2)), mul(num(k, n + 1), tan(X, n + 1))];
    case 7: // k cos x (1 + sin x)ⁿ
      return [
        mul(k, K, pow(add(1, S), n)),
        mul(num(k, n + 1), pow(add(1, S), n + 1)),
      ];
    default: // k sin x/cos²x 를 치환으로
      return [over(mul(k, S), cos(X, n)), over(k, mul(n - 1, cos(X, n - 1)))];
  }
};
const byTrig = method(
  "calc2-integral-substitution-trig",
  "삼각함수를 치환하는 부정적분",
  "사인의 도함수는 코사인이고, 코사인의 도함수는 사인에 음의 부호를 붙인 것입니다.",
  () => [
    ...[0, 1, 6, 7].flatMap((mode) =>
      [1, 2, 3, 4, -1].flatMap((k) =>
        [2, 3, 4].filter((n) => thin(1, mode, k, n)).map((n) => [mode, k, n]),
      ),
    ),
    ...[2, 3, 4, 5].flatMap((mode) => nonzero(3).map((k) => [mode, k, 0])),
    ...[1, 2, 3, -1].flatMap((k) => [2, 3].map((n) => [8, k, n])),
  ],
  (v) => primitiveView(trigPair(v), SMALL),
);

/** 분모의 도함수가 분자에 있는 꼴. */
export const quotientPair = ([mode, k, b, c]: readonly number[]): Pair => {
  switch (mode) {
    case 0: {
      // k(2x + b)/(x² + bx + c), 판별식이 음수
      const u = quad(1, b, c);
      const top = b === 0 ? mul(k, X) : line(2 * k, k * b);
      return [over(top, u), mul(b === 0 ? num(k, 2) : k, ln(u))];
    }
    case 1:
      return [over(mul(k, EX), add(EX, b)), mul(k, ln(add(EX, b)))];
    case 2:
      return [mul(k, tan(X)), mul(-k, ln(abs(K)))];
    case 3:
      return [mul(k, cot(X)), mul(k, ln(abs(S)))];
    case 4:
      return [over(mul(k, K), add(b, S)), mul(k, ln(add(b, S)))];
    case 5:
      return [over(mul(k, S), add(b, K)), mul(-k, ln(add(b, K)))];
    case 6:
      return [over(k, mul(X, ln(X))), mul(k, ln(abs(ln(X))))];
    default: {
      // k x²/(x³ + b)
      const u = polynomial([1, 0, 0, b]);
      return [over(mul(k, pow(X, 2)), u), mul(num(k, 3), ln(abs(u)))];
    }
  }
};
const byQuotient = method(
  "calc2-integral-log-derivative",
  "분자가 분모의 도함수인 부정적분",
  "분모의 절댓값을 진수로 하는 자연로그가 됩니다.",
  () => [
    ...[1, 2, 3, -1].flatMap((k) =>
      range(-3, 3).flatMap((b) =>
        [1, 2, 3, 4, 5]
          .filter((c) => b * b < 4 * c && thin(3, 0, k, b, c))
          .map((c) => [0, k, b, c]),
      ),
    ),
    ...[1, 2, 3, 4].flatMap((k) => [1, 2, 3, 5].map((b) => [1, k, b, 0])),
    ...[2, 3].flatMap((mode) => nonzero(4).map((k) => [mode, k, 0, 0])),
    ...[4, 5].flatMap((mode) =>
      [1, 2, 3].flatMap((k) => [2, 3, 4].map((b) => [mode, k, b, 0])),
    ),
    ...nonzero(3).map((k) => [6, k, 0, 0]),
    ...[1, 2, 3, 6].flatMap((k) => [1, 2, -1].map((b) => [7, k, b, 0])),
  ],
  (v) => primitiveView(quotientPair(v), [0.31, 0.52, 0.71, 1.3, 1.9, 2.3]),
);

/** 부분분수로 나누는 꼴: p/(x + a) + r/(x + b), 여기에 상수 w. */
export const partialPair = ([p, r, a, b, w]: readonly number[]): Pair => {
  const bottom =
    a * b === 0
      ? mul(X, line(1, a + b))
      : a === -b
        ? quad(1, 0, a * b)
        : mul(line(1, a), line(1, b));
  const top = quad(w, w * (a + b) + p + r, w * a * b + p * b + r * a);
  const [L, M] = [ln(abs(line(1, a))), ln(abs(line(1, b)))];
  const logs =
    w === 0 && p === -r
      ? // (p) ln |(x + a)/(x + b)|
        mul(
          Math.abs(p),
          ln(
            abs(
              p > 0
                ? over(line(1, a), line(1, b))
                : over(line(1, b), line(1, a)),
            ),
          ),
        )
      : add(mul(p, L), mul(r, M));
  return [over(top, bottom), add(mul(w, X), logs)];
};
const PARTIAL_ROWS: number[][] = [
  // 분자가 상수: p = −r
  ...range(-4, 4).flatMap((a) =>
    range(a + 1, 5)
      .filter((b) => thin(1, a, b))
      .flatMap((b) => [
        [1, -1, a, b, 0],
        [-2, 2, a, b, 0],
      ]),
  ),
  ...range(-3, 3).flatMap((a) =>
    range(a + 1, 4).flatMap((b) =>
      nonzero(3).flatMap((p) =>
        nonzero(3)
          .filter((r) => p !== -r && thin(6, a, b, p, r))
          .map((r) => [p, r, a, b, 0]),
      ),
    ),
  ),
  ...range(-3, 2).flatMap((a) =>
    range(a + 1, 3).flatMap((b) =>
      nonzero(2).flatMap((p) =>
        nonzero(2)
          .filter((r) => thin(6, 1, a, b, p, r))
          .map((r) => [p, r, a, b, 1]),
      ),
    ),
  ),
];
const byPartial = method(
  "calc2-integral-partial-fraction",
  "부분분수로 나누는 부정적분",
  "분모를 인수분해해 두 분수의 합이나 차로 나타냅니다.",
  PARTIAL_ROWS,
  (v) => primitiveView(partialPair(v)),
);

// ───────────────────────── 부분적분법 ─────────────────────────

export const partsPair = ([mode, a, b]: readonly number[]): Pair => {
  const L = ln(X);
  switch (mode) {
    case 0: {
      // (x + b) e^(ax) → ((ax + ab − 1)/a²) e^(ax)
      const e = exp(mul(a, X));
      return [mul(line(1, b), e), mul(num(1, a * a), line(a, a * b - 1), e)];
    }
    case 1: {
      // (x + b) sin ax
      const u = mul(a, X);
      return [
        mul(line(1, b), sin(u)),
        b === 0
          ? add(mul(num(-1, a), X, cos(u)), mul(num(1, a * a), sin(u)))
          : add(
              mul(num(-1, a), line(1, b), cos(u)),
              mul(num(1, a * a), sin(u)),
            ),
      ];
    }
    case 2: {
      const u = mul(a, X);
      return [
        mul(line(1, b), cos(u)),
        add(mul(num(1, a), line(1, b), sin(u)), mul(num(1, a * a), cos(u))),
      ];
    }
    case 3: {
      // a xᵇ ln x (b 는 −1 이 아니다)
      const p = b + 1;
      if (b === -2)
        return [
          over(mul(a, L), pow(X, 2)),
          sub(over(mul(-a, L), X), over(a, X)),
        ];
      return [
        mul(a, b ? pow(X, b) : 1, L),
        sub(mul(num(a, p), pow(X, p), L), mul(num(a, p * p), pow(X, p))),
      ];
    }
    case 4: // a(x + b) eˣ
      return [mul(line(a, b), EX), mul(line(a, b - a), EX)];
    case 6: {
      // a ln (x + b)
      const u = line(1, b);
      return [mul(a, ln(u)), sub(mul(a, u, ln(u)), mul(a, X))];
    }
    default: // ax sec²x
      return [mul(a, X, sec(X, 2)), add(mul(a, X, tan(X)), mul(a, ln(abs(K))))];
  }
};
const byParts = method(
  "calc2-integral-parts",
  "부분적분법으로 구하는 부정적분",
  "미분하면 간단해지는 쪽을 먼저 정합니다.",
  () => [
    ...[2, 3, -1, -2, 4].flatMap((a) => range(-2, 3).map((b) => [0, a, b])),
    ...[1, 2].flatMap((mode) =>
      [1, 2, 3, 4].flatMap((a) => range(-2, 2).map((b) => [mode, a, b])),
    ),
    ...[1, 2, 3, 4, -1, 6].flatMap((a) =>
      [0, 1, 2, 3, -2].map((b) => [3, a, b]),
    ),
    ...[1, 2, 3, -1].flatMap((a) =>
      range(-4, 4)
        .filter((b) => coprime(a, b) && b !== a && thin(1, 4, a, b))
        .map((b) => [4, a, b]),
    ),
    ...nonzero(3).map((a) => [5, a, 0]),
    ...[1, 2, 3].flatMap((a) => [1, 2, 3].map((b) => [6, a, b])),
  ],
  (v) => primitiveView(partsPair(v), SMALL),
);

export const twicePair = ([mode, a, b]: readonly number[]): Pair => {
  const L = ln(X);
  switch (mode) {
    case 0: // (ax² + bx)eˣ
      return [mul(quad(a, b, 0), EX), mul(quad(a, b - 2 * a, 2 * a - b), EX)];
    case 1:
      return [
        mul(a, pow(X, 2), S),
        add(mul(-a, pow(X, 2), K), mul(2 * a, X, S), mul(2 * a, K)),
      ];
    case 2:
      return [
        mul(a, pow(X, 2), K),
        add(mul(a, pow(X, 2), S), mul(2 * a, X, K), mul(-2 * a, S)),
      ];
    case 3:
      return [mul(a, EX, S), mul(num(a, 2), EX, sub(S, K))];
    case 4:
      return [mul(a, EX, K), mul(num(a, 2), EX, add(S, K))];
    case 5:
      return [
        mul(a, pow(L, 2)),
        add(mul(a, X, pow(L, 2)), mul(-2 * a, X, L), mul(2 * a, X)),
      ];
    case 7: // a x²e^(2x)
      return [
        mul(a, pow(X, 2), exp(mul(2, X))),
        mul(num(a, 4), quad(2, -2, 1), exp(mul(2, X))),
      ];
    default: // a x²e⁻ˣ
      return [
        mul(a, pow(X, 2), exp(mul(-1, X))),
        mul(quad(-a, -2 * a, -2 * a), exp(mul(-1, X))),
      ];
  }
};
const byPartsTwice = method(
  "calc2-integral-parts-twice",
  "부분적분법을 두 번 쓰는 부정적분",
  "한 번 쓴 뒤 남은 적분에 다시 부분적분법을 씁니다.",
  () => [
    ...[1, 2, 3, -1].flatMap((a) =>
      range(-3, 4)
        .filter((b) => coprime(a, b) && b !== 2 * a && thin(1, a, b))
        .map((b) => [0, a, b]),
    ),
    ...[1, 2, 3, 4, 5, 6, 7].flatMap((mode) =>
      [1, 2, 3, 4, -1, -2].map((a) => [mode, a, 0]),
    ),
  ],
  (v) => primitiveView(twicePair(v), SMALL),
);

const fromDerivative = method(
  "calc2-integral-condition",
  "도함수와 함숫값으로 함수 구하기",
  "부정적분을 구한 뒤 주어진 함숫값으로 적분상수를 정합니다.",
  () => [
    ...[1, 2, 3, -1, -2].flatMap((a) =>
      [1, 2, -1, -3].flatMap((b) =>
        [0, 1, 2, 5]
          .filter((v) => thin(2, 0, a, b, v))
          .map((v) => [0, a, b, v]),
      ),
    ),
    ...[1, 2, 3, -1, -2].flatMap((a) =>
      [1, 2, -1, -3].flatMap((b) =>
        [0, 1, 3].filter((v) => thin(2, 1, a, b, v)).map((v) => [1, a, b, v]),
      ),
    ),
    ...[1, 2, 3, -1].flatMap((a) =>
      [1, 2, -2].flatMap((b) =>
        [0, 1, 4].filter((v) => thin(2, 2, a, b, v)).map((v) => [2, a, b, v]),
      ),
    ),
    ...[2, 3, -1, -2].flatMap((a) => [0, 1, 3].map((v) => [3, a, 0, v])),
    ...[1, 2, 3, 4].flatMap((a) => [0, 1, 2].map((v) => [4, a, 0, v])),
  ],
  ([mode, a, b, v]) => {
    // [f', 부정적분, 주어진 자리]
    const [f, F, at]: readonly [E, E, E] =
      mode === 0
        ? [
            add(mul(a, EX), mul(2 * b, X)),
            add(mul(a, EX), mul(b, pow(X, 2))),
            num(0),
          ]
        : mode === 1
          ? [
              add(over(a, X), mul(2 * b, X)),
              add(mul(a, ln(X)), mul(b, pow(X, 2))),
              num(1),
            ]
          : mode === 2
            ? [
                add(mul(a, S), mul(b, K)),
                add(mul(-a, K), mul(b, S)),
                v % 2 ? num(0) : PI,
              ]
            : mode === 3
              ? [exp(mul(a, X)), mul(num(1, a), exp(mul(a, X))), num(0)]
              : [mul(a, ln(X)), sub(mul(a, X, ln(X)), mul(a, X)), num(1)];
    const domain = mode === 1 || mode === 4 ? "$x \\gt 0$에서 정의된 " : "";
    const place = show(at, true);
    return {
      ask: `${domain}함수 $f(x)$가 다음을 만족시킬 때, $f(x)$를 구하시오.`,
      body: (t) =>
        listed(
          [`f'(x)=${show(f, t)}`, `f(${t ? place : show(at, false)})=${v}`],
          t,
        ),
      answer: () => FUNCTION_F.write(add(F, sub(v, put(F, at)))),
      check(answer) {
        const e = FUNCTION_F.read(answer)?.[0];
        return (
          e !== undefined &&
          !hasConstant(e) &&
          nearly(value(e, value(at)), v, 1e-9) &&
          agree(
            (x) => differ((s) => value(e, s), x),
            (x) => value(f, x),
            POSITIVE,
          )
        );
      },
    };
  },
);

export const HIGH_ANTIDERIVATIVE_DEFINITIONS: readonly ArithmeticV2Definition[] =
  [
    powers,
    expanded,
    exponentials,
    trigBasic,
    trigIdentity,
    linear,
    byPower,
    byShift,
    byExpLog,
    byTrig,
    byQuotient,
    byPartial,
    byParts,
    byPartsTwice,
    fromDerivative,
  ];
