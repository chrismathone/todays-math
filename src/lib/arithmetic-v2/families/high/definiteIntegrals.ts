import type { ArithmeticV2Definition } from "../../types";
import {
  body,
  expLogPair,
  linearPair,
  partialPair,
  partsPair,
  powerPair,
  quotientPair,
  shiftPair,
  trigPair,
  twicePair,
  type Pair,
} from "./antiderivatives";
import { listed } from "./algebraShared";
import { integral, joined, limit, thin } from "./calculusShared";
import { nonzero, range } from "./core";
import {
  K as INDEX,
  FUNCTION_F,
  N,
  PI,
  T,
  X,
  abs,
  add,
  amount,
  based,
  cos,
  differ,
  exp,
  form,
  gather,
  labels,
  ln,
  mul,
  nearly,
  num,
  ordered,
  over,
  pi,
  polynomial,
  pow,
  product,
  put,
  quadrature,
  root,
  sec,
  settle,
  show,
  sin,
  smoothArea,
  spread,
  sub,
  surdOf,
  tan,
  typesOf,
  value,
  valueAnswer,
  weight,
  written,
  type E,
  type View,
} from "./expression";

const definite = typesOf("미적분2", "적분", "정적분");
const uses = typesOf("미적분2", "적분", "정적분의 활용");

const line = (a: number, b: number, x: E = X) => polynomial([a, b], x);
const quad = (a: number, b: number, c: number, x: E = X) =>
  polynomial([a, b, c], x);
const [S, K, EX, L] = [sin(X), cos(X), exp(X), ln(X)];
const of = (f: E) => (x: number) => value(f, x);
const VALUE = "정적분의 값을 구하시오.";

/** 부정적분에 두 끝을 넣은 값. */
const between = (F: E, a: E, b: E) => gather(sub(put(F, b), put(F, a)));
const plainIntegral = (f: E, a: E, b: E, t: boolean, name = "x") =>
  integral(body(f, t), t, [show(a, t), show(b, t)], name);
const area = (f: E, a: E, b: E) => quadrature(of(f), value(a), value(b), 48);

const definiteView = (
  f: E,
  a: E,
  b: E,
  answer: () => E,
  steep = false,
): View => ({
  ask: VALUE,
  body: (t) => plainIntegral(f, a, b, t),
  answer: () => valueAnswer(answer()),
  check: (reply) =>
    nearly(
      amount(reply),
      steep ? smoothArea(of(f), value(a), value(b)) : area(f, a, b),
      1e-8,
    ),
});
/** 끝 번호: 0 이상은 [종류, n, d] 로 적은 수 · 각 · e 의 거듭제곱 · 자연로그. */
const endOf = (kind: number, n: number, d = 1): E =>
  kind === 0 ? num(n, d) : kind === 1 ? pi(n, d) : kind === 2 ? exp(n) : ln(n);
type Ends = readonly (readonly number[])[];
const NUMBERS: Ends = [
  [0, 0, 1, 0, 1, 1],
  [0, 0, 1, 0, 2, 1],
  [0, 1, 1, 0, 2, 1],
  [0, -1, 1, 0, 1, 1],
  [0, 1, 1, 0, 3, 1],
  [0, -1, 1, 0, 0, 1],
  [0, 0, 1, 0, 3, 1],
  [0, 1, 1, 0, 4, 1],
];
const ANGLES: Ends = [
  [0, 0, 1, 1, 1, 2],
  [0, 0, 1, 1, 1, 3],
  [0, 0, 1, 1, 1, 4],
  [0, 0, 1, 1, 1, 6],
  [0, 0, 1, 1, 1, 1],
  [1, 1, 6, 1, 1, 2],
  [1, 1, 4, 1, 1, 2],
  [1, 1, 6, 1, 1, 3],
  [1, 1, 3, 1, 1, 2],
];
const POWERS_OF_E: Ends = [
  [0, 1, 1, 2, 1, 1],
  [0, 1, 1, 2, 2, 1],
  [2, 1, 1, 2, 2, 1],
  [2, 1, 1, 2, 3, 1],
  [0, 1, 1, 2, 3, 1],
];
const LOGS: Ends = [
  [0, 0, 1, 3, 2, 1],
  [0, 0, 1, 3, 3, 1],
  [3, 2, 1, 3, 3, 1],
  [3, 2, 1, 3, 4, 1],
  [0, 0, 1, 0, 1, 1],
];
/**
 * [꼴 번호, 매개, 끝] 줄에서 값이 유한하고 답이 지면 칸에 드는 것만 남긴다.
 * 끝을 넣은 답이 0 이거나 너무 긴 것은 뺀다.
 */
const usable = (
  make: (v: readonly number[]) => Pair,
  rows: readonly number[][],
  ends: Ends,
  every: number,
  longest = 11,
): number[][] =>
  rows.flatMap((v) =>
    ends
      .map((e) => [...v, ...e])
      .filter((w) => {
        if (!thin(every, ...w)) return false;
        const [a, b] = endsOf(w);
        const [f, F] = make(w);
        const [p, r] = [value(a), value(b)];
        // 피적분함수가 구간 전체에서 정의되는가.
        let before = 0;
        for (let i = 0; i <= 400; i++) {
          const y = value(f, p + ((r - p) * i) / 400);
          if (!Number.isFinite(y) || Math.abs(y) > 2e3) return false;
          // 부호가 바뀌며 크게 뛰면 그 사이에 끊긴 자리가 있다.
          if (y * before < 0 && Math.abs(y - before) > 20) return false;
          before = y;
        }
        const answer = between(F, a, b);
        return (
          Math.abs(value(answer)) > 1e-9 &&
          weight(answer) <= longest &&
          largest(answer) <= 999
        );
      }),
  );
const largest = (e: E): number =>
  Math.max(...(e.op === 1 ? e.a.map(Math.abs) : [0]), ...e.c.map(largest));
const endsOf = (w: readonly number[]): readonly [E, E] => {
  const [k, n, d, k2, n2, d2] = w.slice(-6);
  return [endOf(k, n, d), endOf(k2, n2, d2)];
};
const pairView =
  (make: (v: readonly number[]) => Pair) =>
  (w: readonly number[]): View => {
    const [f, F] = make(w);
    const [a, b] = endsOf(w);
    // √(x² − 1) 처럼 끝에서 가파른 함수도 있다.
    return definiteView(f, a, b, () => between(F, a, b), true);
  };

// ───────────────────────── 정적분 ─────────────────────────

const basicPair = ([mode, a, b]: readonly number[]): Pair => {
  switch (mode) {
    case 0:
      return [
        add(mul(a, EX), mul(2 * b, X)),
        add(mul(a, EX), mul(b, pow(X, 2))),
      ];
    case 1:
      return [
        add(over(a, X), mul(2 * b, X)),
        add(mul(a, L), mul(b, pow(X, 2))),
      ];
    case 2:
      return [over(a, pow(X, 2)), over(-a, X)];
    case 3:
      return [mul(a, root(X)), mul(num(2 * a, 3), X, root(X))];
    case 4:
      return [over(a, root(X)), mul(2 * a, root(X))];
    case 5:
      return [add(mul(a, S), mul(b, K)), add(mul(-a, K), mul(b, S))];
    case 6:
      return [mul(a, sec(X, 2)), mul(a, tan(X))];
    case 7:
      return [mul(b, based(a, X)), over(mul(b, based(a, X)), ln(a))];
    case 8: // a sin²x
      return [
        mul(a, sin(X, 2)),
        sub(mul(num(a, 2), X), mul(num(a, 4), sin(mul(2, X)))),
      ];
    case 10:
      return [
        mul(a, cos(X, 2)),
        add(mul(num(a, 2), X), mul(num(a, 4), sin(mul(2, X)))),
      ];
    case 11:
      return [mul(a, tan(X, 2)), sub(mul(a, tan(X)), mul(a, X))];
    default:
      return [over(add(X, a), pow(X, 2)), add(L, over(-a, X))];
  }
};
const basic = definite(
  "calc2-definite-basic",
  "여러 가지 함수의 정적분",
  "부정적분에 위끝을 대입한 값에서 아래끝을 대입한 값을 뺍니다.",
  () => [
    ...usable(
      basicPair,
      [1, 2, 3, -1].flatMap((a) => [1, -1, 2].map((b) => [0, a, b])),
      [...NUMBERS.slice(0, 4), ...LOGS.slice(0, 2)],
      3,
    ),
    ...usable(
      basicPair,
      [1, 2, 3].flatMap((a) => [1, -1].map((b) => [1, a, b])),
      [NUMBERS[2], NUMBERS[4], POWERS_OF_E[0]],
      1,
    ),
    ...usable(
      basicPair,
      [1, 2, 3, 6].map((a) => [2, a, 0]),
      [NUMBERS[2], NUMBERS[4], NUMBERS[7]],
      1,
    ),
    ...usable(
      basicPair,
      [1, 2, 3, 6].flatMap((a) => [
        [3, a, 0],
        [4, a, 0],
      ]),
      [NUMBERS[7], [0, 4, 1, 0, 9, 1], [0, 1, 1, 0, 9, 1]],
      1,
    ),
    ...usable(
      basicPair,
      [1, 2, 3].flatMap((a) => [1, -1, 2, 3].map((b) => [5, a, b])),
      ANGLES,
      3,
    ),
    ...usable(
      basicPair,
      [1, 2, 3].map((a) => [6, a, 0]),
      [ANGLES[1], ANGLES[2], ANGLES[3], ANGLES[7]],
      1,
    ),
    ...usable(
      basicPair,
      [2, 3, 5].flatMap((a) =>
        [1, 2].filter((b) => a !== b).map((b) => [7, a, b]),
      ),
      [NUMBERS[0], NUMBERS[1], NUMBERS[2]],
      1,
    ),
    ...usable(
      basicPair,
      [1, 2, 3, -1].map((a) => [9, a, 0]),
      [NUMBERS[2], NUMBERS[4], POWERS_OF_E[0]],
      1,
    ),
    ...usable(
      basicPair,
      [1, 2, 4].flatMap((a) => [8, 10, 11].map((mode) => [mode, a, 0])),
      ANGLES,
      2,
    ),
  ],
  pairView(basicPair),
);

const absolute = definite(
  "calc2-definite-absolute",
  "절댓값이 있는 함수의 정적분",
  "절댓값 안의 부호가 바뀌는 곳에서 구간을 나눕니다.",
  () => [
    ...[2, 3, 4, 5].flatMap((p) =>
      [
        [0, 1],
        [0, 2],
        [-1, 1],
        [-1, 2],
      ]
        .filter(([l, h]) => Math.log(p) > l && Math.log(p) < h)
        .flatMap(([l, h]) => [1, 2].map((a) => [0, a, p, l, h])),
    ),
    ...[1, 2, 3].flatMap((a) =>
      [
        [-1, 1],
        [-1, 2],
        [-2, 1],
        [-2, 2],
      ].flatMap(([l, h]) => [
        [1, a, 0, l, h],
        [2, a, 0, l, h],
      ]),
    ),
    ...[1, 2, 3, 4].flatMap((a) => [
      [3, a, 0, 0, 1],
      [4, a, 0, 0, 1],
      [5, a, 0, 0, 1],
      [6, a, 0, 0, 1],
      [7, a, 0, 0, 1],
    ]),
  ],
  ([mode, a, p, l, h]) => {
    // [피적분함수, 절댓값을 벗긴 것의 부정적분, 부호가 바뀌는 자리, 끝, 끝]
    const [f, F, zero, low, high]: readonly [E, E, E, E, E] =
      mode === 0 // a|eˣ − p|
        ? [
            mul(a, abs(sub(EX, p))),
            sub(mul(a, EX), mul(a * p, X)),
            ln(p),
            num(l),
            num(h),
          ]
        : mode === 1 // a|eˣ − 1|
          ? [
              mul(a, abs(sub(EX, 1))),
              sub(mul(a, EX), mul(a, X)),
              num(0),
              num(l),
              num(h),
            ]
          : mode === 2 // e^|x|
            ? [mul(a, exp(abs(X))), EX, num(0), num(l), num(h)]
            : mode === 3
              ? [mul(a, abs(K)), mul(a, S), pi(1, 2), num(0), PI]
              : mode === 4
                ? [mul(a, abs(S)), mul(a, K), PI, num(0), mul(2, PI)]
                : mode === 5 // a|sin x − cos x|, [0, π]
                  ? [
                      mul(a, abs(sub(S, K))),
                      add(mul(a, K), mul(a, S)),
                      pi(1, 4),
                      num(0),
                      PI,
                    ]
                  : mode === 6 // a|ln x|, [1/e, e]
                    ? [
                        mul(a, abs(L)),
                        sub(mul(a, X, L), mul(a, X)),
                        num(1),
                        exp(-1),
                        exp(1),
                      ]
                    : // a|sin 2x|, [0, π]
                      [
                        mul(a, abs(sin(mul(2, X)))),
                        mul(num(a, 2), cos(mul(2, X))),
                        pi(1, 2),
                        num(0),
                        PI,
                      ];
    return {
      ask: VALUE,
      body: (t) => plainIntegral(f, low, high, t),
      answer() {
        if (mode === 2)
          return valueAnswer(add(mul(a, exp(-l)), mul(a, exp(h)), -2 * a));
        const [u, m, v] = [put(F, low), put(F, zero), put(F, high)];
        // 부호가 한 번 바뀌므로 크기는 |F(가운데) − 끝| 의 합이다.
        const sign = value(m) > value(u) ? 1 : -1;
        return valueAnswer(spread(sign, sub(mul(2, m), add(u, v))));
      },
      // 꺾인 자리에서 구간을 갈라 구적한다.
      check(answer) {
        const g = of(f);
        const [x, y, z] = [value(low), value(zero), value(high)];
        return nearly(
          amount(answer),
          quadrature(g, x, y, 32) + quadrature(g, y, z, 32),
          1e-8,
        );
      },
    };
  },
);

const substitutionPair = (v: readonly number[]): Pair => {
  const rest = v.slice(1);
  switch (v[0]) {
    case 0:
      return linearPair(rest);
    case 1:
      return powerPair(rest);
    case 2:
      return expLogPair(rest);
    case 3:
      return trigPair(rest);
    default:
      return quotientPair(rest);
  }
};
const lead = (k: number, rows: readonly number[][]) =>
  rows.map((v) => [k, ...v]);
const substitution = definite(
  "calc2-definite-substitution",
  "치환적분법으로 구하는 정적분",
  "치환하면 위끝과 아래끝도 함께 바꿉니다.",
  () => [
    ...usable(
      substitutionPair,
      lead(
        0,
        [2, 3].flatMap((a) =>
          [-1, 1].flatMap((b) => [
            [0, a, b, 3],
            [1, a, b, 0],
            [4, a, b, 1],
            [5, a, b, 0],
            [6, a, b, 1],
            [7, a, b, 0],
          ]),
        ),
      ),
      NUMBERS,
      2,
    ),
    ...usable(
      substitutionPair,
      lead(
        1,
        [1, 2, 3, 4].flatMap((k) =>
          [1, -1, 3].flatMap((c) => [
            [0, k, c, 2],
            [0, k, c, 3],
            [1, k, c, 0],
            [2, k, c, 0],
            [3, k, c, 0],
            [4, k, c, 2],
          ]),
        ),
      ),
      [...NUMBERS.slice(0, 3), NUMBERS[5]],
      5,
    ),
    ...usable(
      substitutionPair,
      lead(2, [
        ...[1, 2].flatMap((k) => [1, 2, 3, 4].map((c) => [3, k, c])),
        ...[2, 3].flatMap((k) => [1, -1].map((c) => [2, k, c])),
      ]),
      [NUMBERS[0], NUMBERS[1], LOGS[0], LOGS[1]],
      2,
    ),
    ...usable(
      substitutionPair,
      lead(
        2,
        [1, 2, 4].flatMap((k) => [1, -1, 2].map((c) => [0, k, c])),
      ),
      [NUMBERS[0], NUMBERS[1], NUMBERS[2]],
      1,
    ),
    ...usable(
      substitutionPair,
      lead(2, [
        ...[1, 2, 3, 4].flatMap((k) => [1, 2, 3].map((c) => [1, k, c])),
        ...[1, 2].map((k) => [4, k, 0]),
        ...[2, 3].flatMap((k) => [1, 2].map((c) => [5, k, c])),
      ]),
      POWERS_OF_E,
      2,
    ),
    ...usable(
      substitutionPair,
      lead(3, [
        ...[0, 1, 6, 7].flatMap((mode) =>
          [1, 2, 3, 4].flatMap((k) => [2, 3].map((n) => [mode, k, n])),
        ),
        ...[2, 3, 4, 5].flatMap((mode) => [1, 2, 3].map((k) => [mode, k, 0])),
      ]),
      ANGLES,
      6,
    ),
  ],
  pairView(substitutionPair),
);

const SHIFT_ENDS: Ends = [
  [0, 0, 1, 0, 1, 1],
  [0, 0, 1, 0, 3, 1],
  [0, 3, 1, 0, 8, 1],
  [0, -1, 1, 0, 0, 1],
  [0, 0, 1, 0, 5, 1],
  [0, 0, 1, 0, 2, 1],
  [0, -1, 1, 0, 3, 1],
  [0, 1, 1, 0, 2, 1],
];
const shifted = definite(
  "calc2-definite-substitution-shift",
  "치환한 뒤 남은 식까지 고쳐 쓰는 정적분",
  "치환한 뒤 남은 문자와 위끝, 아래끝을 모두 고칩니다.",
  () =>
    usable(
      shiftPair,
      [
        ...[0, 1].flatMap((mode) =>
          [1, 2, 3].flatMap((k) => [1, 2, 4].map((a) => [mode, k, a, 0])),
        ),
        ...[1, 2].flatMap((k) =>
          nonzero(2).flatMap((a) => [3, 4].map((n) => [2, k, a, n])),
        ),
        ...[1, 2, 3].flatMap((k) => [1, 2, 3].map((a) => [3, k, a, 0])),
      ],
      SHIFT_ENDS,
      2,
    ),
  pairView(shiftPair),
);

const logForm = definite(
  "calc2-definite-logarithm",
  "분자가 분모의 도함수 꼴인 정적분",
  "분자가 분모의 도함수의 꼴인지 살핍니다.",
  () => [
    ...usable(
      substitutionPair,
      lead(
        4,
        [1, 2, 3, 4].flatMap((k) => [
          ...[
            [0, 1],
            [0, 3],
            [0, 2],
            [1, 1],
            [2, 2],
            [2, 5],
            [-2, 2],
          ].map(([b, c]) => [0, k, b, c]),
          [7, k, 1, 0],
          [7, k, 2, 0],
        ]),
      ),
      [...NUMBERS.slice(0, 3), NUMBERS[6]],
      3,
    ),
    ...usable(
      substitutionPair,
      lead(
        4,
        [1, 2, 3].flatMap((k) => [1, 2, 3].map((b) => [1, k, b, 0])),
      ),
      [NUMBERS[0], ...LOGS.slice(0, 4)],
      2,
    ),
    ...usable(
      substitutionPair,
      lead(
        4,
        [1, 2, 3].flatMap((k) => [
          [2, k, 0, 0],
          [3, k, 0, 0],
          [4, k, 1, 0],
          [4, k, 2, 0],
          [5, k, 1, 0],
          [5, k, 2, 0],
        ]),
      ),
      ANGLES,
      2,
    ),
    ...usable(
      substitutionPair,
      lead(
        4,
        [1, 2, 3].map((k) => [6, k, 0, 0]),
      ),
      POWERS_OF_E,
      1,
    ),
  ],
  pairView(substitutionPair),
);

const partial = definite(
  "calc2-definite-partial-fraction",
  "부분분수로 나누는 정적분",
  "두 분수의 합이나 차로 나타내어 적분하고 하나의 로그로 정리합니다.",
  () =>
    usable(
      partialPair,
      [
        ...range(-4, 5).flatMap((a) =>
          range(a + 1, 5).flatMap((b) => [
            [1, -1, a, b, 0],
            [-2, 2, a, b, 0],
          ]),
        ),
        ...range(0, 3).flatMap((a) =>
          range(a + 1, 4).flatMap((b) =>
            [1, 2, 3, -1].flatMap((p) =>
              [1, 2, 3, -1].filter((r) => p !== -r).map((r) => [p, r, a, b, 0]),
            ),
          ),
        ),
      ],
      [
        ...NUMBERS.slice(0, 3),
        NUMBERS[4],
        [0, 2, 1, 0, 3, 1],
        [0, 3, 1, 0, 4, 1],
      ],
      2,
      9,
    ),
  pairView(partialPair),
);

const trigSubstitution = definite(
  "calc2-definite-trig-substitution",
  "삼각함수로 치환하는 정적분",
  "삼각함수 사이의 관계를 써서 근호나 분모를 정리합니다.",
  () =>
    [0, 1, 2].flatMap((mode) =>
      [1, 2, 3, 4, 5, 6].flatMap((a) =>
        [0, 1, 2, 3].flatMap((e) =>
          [1, 2, 3]
            .filter((k) => thin(mode === 2 ? 1 : 2, mode, a, e, k))
            .map((k) => [mode, a, e, k]),
        ),
      ),
    ),
  // 0: k√(a² − x²), 1: k/√(a² − x²), 2: k/(x² + a²)
  ([mode, a, e, k]) => {
    const inside = ordered(a * a, mul(-1, pow(X, 2)));
    const f =
      mode === 0
        ? mul(k, root(inside))
        : mode === 1
          ? over(k, root(inside))
          : over(k, quad(1, 0, a * a));
    if (mode === 2) {
      // x = a tan θ
      const [low, high, turn]: readonly [E, E, readonly [number, number]] = [
        [num(0), num(a), [1, 4]] as const,
        [num(0), mul(a, root(3)), [1, 3]] as const,
        [num(-a), num(a), [1, 2]] as const,
        [num(a), mul(a, root(3)), [1, 12]] as const,
      ][e];
      return definiteView(f, low, high, () =>
        mul(num(k * turn[0], a * turn[1]), PI),
      );
    }
    // x = a sin θ
    const [high, turn, tail]: readonly [E, readonly [number, number], E] = [
      [num(a), [1, 2], num(0)] as const,
      [num(a, 2), [1, 6], surdOf(0, 1, 3, 8)] as const,
      [surdOf(0, a, 2, 2), [1, 4], num(1, 4)] as const,
      [surdOf(0, a, 3, 2), [1, 3], surdOf(0, 1, 3, 8)] as const,
    ][e];
    if (mode === 1) {
      // 위끝이 a 이면 정적분이 아니므로 음수 쪽 끝을 쓴다.
      const [l, h, r] =
        e === 0 ? [num(-a, 2), num(a, 2), [1, 3]] : [num(0), high, turn];
      return definiteView(f, l as E, h as E, () =>
        mul(num(k * (r as number[])[0], (r as number[])[1]), PI),
      );
    }
    return definiteView(
      f,
      num(0),
      high,
      () =>
        add(
          mul(num(k * a * a * turn[0], 2 * turn[1]), PI),
          mul(k * a * a, tail),
        ),
      true,
    );
  },
);

const parts = definite(
  "calc2-definite-parts",
  "부분적분법으로 구하는 정적분",
  "적분 기호 밖으로 나온 곱에도 위끝과 아래끝을 대입합니다.",
  () => [
    ...usable(
      partsPair,
      [
        ...[2, 3, -1, -2].flatMap((a) => [0, 1, -1].map((b) => [0, a, b])),
        ...[1, 2, 3].flatMap((a) => range(-3, 3).map((b) => [4, a, b])),
      ],
      NUMBERS.slice(0, 4),
      2,
    ),
    ...usable(
      partsPair,
      [1, 2].flatMap((mode) =>
        [1, 2].flatMap((a) => [0, 1, -1, 2].map((b) => [mode, a, b])),
      ),
      ANGLES.slice(0, 5),
      1,
    ),
    ...usable(
      partsPair,
      [1, 2, 3, 4, 9].flatMap((a) => [0, 1, 2, 3, -2].map((b) => [3, a, b])),
      [...POWERS_OF_E.slice(0, 3), NUMBERS[2]],
      2,
    ),
    ...usable(
      partsPair,
      [1, 2, 3].map((a) => [5, a, 0]),
      ANGLES.slice(1, 4),
      1,
      14,
    ),
  ],
  pairView(partsPair),
);

const partsTwice = definite(
  "calc2-definite-parts-twice",
  "부분적분법을 두 번 쓰는 정적분",
  "남은 적분에 부분적분법을 한 번 더 쓰고, 같은 적분이 나오면 이항하여 풉니다.",
  () => [
    ...usable(
      twicePair,
      [
        ...[1, 2, 3].flatMap((a) => range(-3, 3).map((b) => [0, a, b])),
        ...[1, 2, 3, 4].map((a) => [6, a, 0]),
      ],
      NUMBERS.slice(0, 4),
      1,
    ),
    ...usable(
      twicePair,
      [1, 2].flatMap((mode) => [1, 2, 3, 4].map((a) => [mode, a, 0])),
      [ANGLES[0], ANGLES[4]],
      1,
    ),
    ...usable(
      twicePair,
      [3, 4].flatMap((mode) => [1, 2, 3, 4].map((a) => [mode, a, 0])),
      [ANGLES[0], ANGLES[2], ANGLES[4]],
      1,
      13,
    ),
    ...usable(
      twicePair,
      [1, 2, 3, 4].map((a) => [5, a, 0]),
      POWERS_OF_E.slice(0, 3),
      1,
    ),
  ],
  pairView(twicePair),
);

const parity = definite(
  "calc2-definite-parity",
  "그래프의 대칭을 이용하는 정적분",
  "원점에 대하여 대칭인 구간에서 그래프가 원점에 대하여 대칭인 함수의 정적분은 0입니다.",
  () =>
    [
      ...[0, 1, 2, 3, 4].flatMap((odd) =>
        [1, 2, 3].flatMap((a) => [2, 3, 4, 6].map((d) => [0, odd, a, d])),
      ),
      ...[0, 1, 3, 4].flatMap((odd) =>
        [1, 2, 3].flatMap((a) => [1, 2].map((h) => [1, odd, a, h])),
      ),
      ...[0, 1, 2, 3].flatMap((odd) =>
        [1, 2, 3].flatMap((a) => [3, 4, 6].map((d) => [2, odd, a, d])),
      ),
    ].filter((v) => thin(1, ...v)),
  ([mode, odd, a, d]) => {
    const o = [
      mul(pow(X, 2), S),
      mul(X, K),
      pow(X, 3),
      mul(X, exp(pow(X, 2))),
      sin(X, 3),
    ][odd];
    const [even, F, high]: readonly [E, E, E] =
      mode === 0
        ? [mul(a, K), mul(a, S), pi(1, d)]
        : mode === 1
          ? [
              add(mul(a, EX), mul(a, exp(mul(-1, X)))),
              sub(mul(a, EX), mul(a, exp(mul(-1, X)))),
              num(d),
            ]
          : [mul(a, sec(X, 2)), mul(a, tan(X)), pi(1, d)];
    return definiteView(add(o, even), mul(-1, high), high, () =>
      spread(2, put(F, high)),
    );
  },
);

const F_AND_A = form(2, ([f, a], t) =>
  t ? `{f(x)=${f}},\\ \\allowbreak {a=${a}}` : `f(x)=${f}, a=${a}`,
);
const defined = definite(
  "calc2-definite-differentiate",
  "정적분으로 정의된 함수의 미분",
  "양변을 미분해 함수를 구하고, 위끝과 아래끝이 같아지는 값을 대입해 상수를 구합니다.",
  () => [
    ...[1, 2, 3].flatMap((p) =>
      [1, 2, 3, 4, 5, 6].flatMap((r) =>
        [1, 2].filter((b) => thin(1, 0, p, r, b)).map((b) => [0, p, r, b]),
      ),
    ),
    ...nonzero(3).flatMap((p) => [1, 2, 3, -1].map((b) => [1, p, b, 0])),
    ...nonzero(3).flatMap((p) =>
      [1, 2, 3].flatMap((b) => [
        [2, p, b, 0],
        [3, p, b, 0],
      ]),
    ),
  ],
  ([mode, p, r, b]) => {
    // [왼쪽 적분의 아래끝, 오른쪽 식(a 없이)과 a 의 자리, f, a]
    const [low, right, a0, f, a]: readonly [string, E, string, E, E] =
      mode === 0 // ∫_a^x f = p e^(bx) − r
        ? [
            "a",
            sub(mul(p, exp(mul(b, X))), r),
            "",
            mul(p * b, exp(mul(b, X))),
            mul(num(1, b), ln(num(r, p))),
          ]
        : mode === 1 // ∫_1^x f = p x² ln x + r x + a
          ? [
              "1",
              add(mul(p, pow(X, 2), L), mul(r, X)),
              " + a",
              add(mul(2 * p, X, L), mul(p, X), r),
              num(-r),
            ]
          : mode === 2 // ∫_0^x f = p sin rx + a cos x 꼴 대신 p cos rx + a
            ? [
                "0",
                mul(p, cos(mul(r, X))),
                " + a",
                mul(-p * r, sin(mul(r, X))),
                num(-p),
              ]
            : // ∫_0^x f = (px + r)eˣ + a
              [
                "0",
                mul(line(p, r), EX),
                " + a",
                mul(line(p, p + r), EX),
                num(-r),
              ];
    const domain = mode === 1 ? "$x \\gt 0$인 모든 실수 $x$" : "모든 실수 $x$";
    return {
      ask: `연속함수 $f(x)$가 ${domain}에 대하여 다음 등식을 만족시킬 때, $f(x)$와 상수 $a$의 값을 구하시오.`,
      body: (t) =>
        `${integral("f(t)", t, [low, "x"], "t")}=${show(right, t)}${a0}`,
      answer: () => F_AND_A.write(f, a),
      check(answer) {
        const v = F_AND_A.read(answer);
        if (!v) return false;
        const c = value(v[1]);
        const [start, extra] = mode === 0 ? [c, 0] : [mode === 1 ? 1 : 0, c];
        return [0.4, 1.3, 2.1].every((x) =>
          nearly(
            quadrature(of(v[0]), start, x, 24),
            value(right, x) + extra,
            1e-8,
          ),
        );
      },
    };
  },
);

const DERIVED = form(1, ([s]) => `f'(x)=${s}`);
const movingEnds = definite(
  "calc2-definite-moving-ends",
  "위끝과 아래끝이 모두 변하는 정적분의 도함수",
  "부정적분의 차로 나타낸 뒤 미분합니다.",
  () => [
    ...[1, 2, 3].flatMap((k) => [1, 2, -1].map((a) => [0, k, a])),
    ...[1, 2, 3].flatMap((k) => [1, 2, 3].map((a) => [1, k, a])),
    ...[1, 2, 3].flatMap((k) => [1, 2, 3, -1].map((a) => [2, k, a])),
    ...[1, 2, 3, 4].map((k) => [3, k, 1]),
    ...[1, 2, 3, 4].map((k) => [4, k, 1]),
    ...[1, 2, 3].flatMap((k) => [1, 2].map((a) => [5, k, a])),
  ],
  ([mode, k, a]) => {
    // [피적분함수, 위끝 − 아래끝, 도함수]
    const [g, step, d]: readonly [E, E, E] = [
      [mul(k, EX), num(a), mul(k, sub(exp(a), 1), EX)] as const,
      [mul(k, L), num(a), sub(mul(k, ln(line(1, a))), mul(k, L))] as const,
      [mul(k, pow(X, 2)), num(a), polynomial([2 * k * a, k * a * a])] as const,
      [mul(k, S), PI, mul(-2 * k, S)] as const,
      [mul(k, K), PI, mul(-2 * k, K)] as const,
      [
        mul(k, root(X)),
        num(a),
        sub(mul(k, root(line(1, a))), mul(k, root(X))),
      ] as const,
    ][mode];
    return {
      ask:
        mode === 1 || mode === 5
          ? "$x \\gt 0$에서 정의된 함수 $f(x)$의 도함수 $f'(x)$를 구하시오."
          : "함수 $f(x)$의 도함수 $f'(x)$를 구하시오.",
      body: (t) =>
        `f(x)=${integral(body(put(g, T), t), t, ["x", show(add(X, step), t)], "t")}`,
      answer: () => DERIVED.write(d),
      check(answer) {
        const v = DERIVED.read(answer);
        if (!v) return false;
        const f = (x: number) => quadrature(of(g), x, x + value(step), 24);
        return [1.4, 2.2, 3.1].every((x) =>
          nearly(value(v[0], x), differ(f, x), 1e-6),
        );
      },
    };
  },
);

const withConstant = definite(
  "calc2-definite-constant-inside",
  "정적분이 들어 있는 등식으로 함수 구하기",
  "위끝과 아래끝이 상수인 정적분은 상수이므로 한 문자로 놓습니다.",
  () => [
    ...nonzero(4).flatMap((a) =>
      [-2, 0, 1, 3].filter((b) => a + b !== 0).map((b) => [0, a, b]),
    ),
    ...nonzero(4).flatMap((a) => [2, 3, -1].map((k) => [1, a, k])),
    ...nonzero(3).flatMap((a) => [1, 2, -1].map((k) => [2, a, k])),
    ...nonzero(4).map((a) => [3, 2 * a, 0]),
    ...nonzero(3).flatMap((a) => [2, 3, -1].map((k) => [4, a, k])),
  ],
  ([mode, a, b]) => {
    // f(x) = g(x) + k∫ f(t)w(t)dt = g(x) + c
    const [g, k, w, high, c]: readonly [E, number, E | null, E, E] =
      mode === 0 // a eˣ + bx + ∫₀¹ t f(t) dt : c = 2(a + b/3)
        ? [add(mul(a, EX), mul(3 * b, X)), 1, T, num(1), num(2 * a + 2 * b)]
        : mode === 1 // a eˣ + k∫₀¹ f : c = ka(e − 1)/(1 − k)
          ? [
              mul(a, EX),
              b,
              null,
              num(1),
              spread(num(b * a, 1 - b), sub(exp(1), 1)),
            ]
          : mode === 2 // a cos x + k∫₀^(π/2) f(t) sin t dt : c = k a/2/(1 − k)
            ? [
                mul(a, K),
                b === 1 ? 3 : b,
                sin(T),
                pi(1, 2),
                num(a * (b === 1 ? 3 : b), 2 * (1 - (b === 1 ? 3 : b))),
              ]
            : mode === 3 // a sin x + ∫₀^π f(t) sin t dt : c = −aπ/2
              ? [mul(a, S), 1, sin(T), PI, mul(num(-a, 2), PI)]
              : // a x eˣ + k∫₀¹ f : c = ka/(1 − k)
                [mul(a, X, EX), b, null, num(1), num(b * a, 1 - b)];
    const inside = (t: boolean) =>
      w
        ? w.op === 2
          ? "tf(t)"
          : t
            ? `f(t)${show(w, t)}`
            : `f(t) ${show(w, t)}`
        : "f(t)";
    return {
      ask: "다음을 만족시키는 연속함수 $f(x)$를 구하시오.",
      body: (t) =>
        `f(x)=${joined(
          show(g, t),
          Math.sign(k),
          `${Math.abs(k) === 1 ? "" : Math.abs(k)}${integral(
            inside(t),
            t,
            ["0", show(high, t)],
            "t",
          )}`,
          t,
        )}`,
      answer: () => FUNCTION_F.write(add(g, c)),
      check(answer) {
        const e = FUNCTION_F.read(answer)?.[0];
        if (!e) return false;
        const total =
          k *
          quadrature(
            (s) => value(e, s) * (w ? value(w, [NaN, NaN, s]) : 1),
            0,
            value(high),
            32,
          );
        return [0.3, 1.1, 1.9].every((x) =>
          nearly(value(e, x), value(g, x) + total, 1e-9),
        );
      },
    };
  },
);

const meanLimit = definite(
  "calc2-definite-limit",
  "정적분이 포함된 극한값",
  "부정적분의 미분계수로 고쳐 구합니다.",
  () =>
    [0, 1].flatMap((way) =>
      range(0, 6).flatMap((f) =>
        [1, 2, 3, 4].flatMap((a) =>
          [1, 2, 3, -1]
            .filter(
              (m) =>
                (way === 0 ? m === 1 : true) && thin(way ? 2 : 1, way, f, a, m),
            )
            .map((m) => [way, f, a, m]),
        ),
      ),
    ),
  ([way, i, a, m]) => {
    // [피적분함수, 다가가는 자리, 그 자리의 값]
    const [f, c, y]: readonly [E, E, E] = [
      [mul(a, EX), num(1), mul(a, exp(1))] as const,
      [add(EX, mul(a, K)), num(0), num(1 + a)] as const,
      [mul(a, X, L), exp(1), mul(a, exp(1))] as const,
      [mul(a, X, S), pi(1, 2), pi(a, 2)] as const,
      [add(mul(a, K), S), num(0), num(a)] as const,
      [root(add(pow(X, 2), a * (a + 2))), num(1), num(a + 1)] as const,
      [mul(a, pow(L, 2)), exp(2), num(4 * a)] as const,
    ][i];
    const at = (t: boolean) => show(c, t);
    const isZero = value(c) === 0;
    const inside = (t: boolean) => {
      const s = show(put(f, T), t);
      return f.op === 3 ? (t ? `\\left(${s}\\right)` : `(${s})`) : s;
    };
    return {
      ask: "극한값을 구하시오.",
      body(t) {
        const step = `${m === 1 ? "" : m === -1 ? "-" : m}h`;
        const top =
          way === 0
            ? "x"
            : isZero
              ? step
              : `${at(t)} ${m < 0 ? "-" : "+"} ${step.replace("-", "")}`;
        const front =
          way === 0
            ? isZero
              ? ["1", "x"]
              : ["1", `x - ${at(t)}`]
            : ["1", "h"];
        const s = integral(inside(t), t, [at(t), top], "t");
        return limit(
          way === 0 ? at(t) : "0",
          t
            ? `\\frac{${front[0]}}{${front[1]}}${s}`
            : `1/${front[1].length > 1 ? `(${front[1]})` : front[1]} ${s}`,
          t,
          way === 0 ? "x" : "h",
        );
      },
      answer: () => valueAnswer(mul(way === 0 ? 1 : m, y)),
      check: (answer) =>
        nearly(
          amount(answer),
          differ(
            (h) =>
              quadrature(
                of(f),
                value(c),
                value(c) + (way === 0 ? 1 : m) * h,
                4,
              ),
            0,
            1e-2,
          ),
          1e-6,
        ),
    };
  },
);

const convolution = definite(
  "calc2-definite-x-minus-t",
  "피적분함수에 두 문자가 있는 정적분의 등식",
  "피적분함수를 전개하여 x를 적분 기호 밖으로 꺼낸 뒤 두 번 미분합니다.",
  () => [
    ...nonzero(4).flatMap((a) => [1, 2, 3, -1, -2].map((b) => [0, a, b])),
    ...nonzero(4).flatMap((a) => [1, 2, 3].map((b) => [1, a, b])),
    ...nonzero(4).flatMap((a) => nonzero(3).map((b) => [2, a, b])),
    ...nonzero(4).map((a) => [3, a, 0]),
  ],
  ([mode, a, b]) => {
    const u = mul(b, X);
    const [g, f]: readonly [E, E] =
      mode === 0
        ? [add(mul(a, exp(u)), mul(-a * b, X), -a), mul(a * b * b, exp(u))]
        : mode === 1
          ? [sub(a, mul(a, cos(u))), mul(a * b * b, cos(u))]
          : mode === 2
            ? [
                add(mul(a, EX), mul(b, pow(X, 2)), mul(-a, X), -a),
                add(mul(a, EX), 2 * b),
              ]
            : [sub(mul(a, X), mul(a, S)), mul(a, S)];
    return {
      ask: "연속함수 $f(x)$가 모든 실수 $x$에 대하여 다음 등식을 만족시킬 때, $f(x)$를 구하시오.",
      body: (t) =>
        `${integral("(x - t)f(t)", t, ["0", "x"], "t")}=${show(g, t)}`,
      answer: () => FUNCTION_F.write(f),
      check(answer) {
        const e = FUNCTION_F.read(answer)?.[0];
        return (
          e !== undefined &&
          [0.6, 1.4, -0.9].every((x) =>
            nearly(
              quadrature((s) => (x - s) * value(e, s), 0, x, 16),
              value(g, x),
              1e-9,
            ),
          )
        );
      },
    };
  },
);

// ───────────────────────── 정적분의 활용 ─────────────────────────

/** 급수를 정적분으로: 항은 k 와 n 의 식, 답은 정적분의 값. */
const riemann = uses(
  "calc2-riemann-sum",
  "정적분을 이용한 급수의 합",
  "구간을 나눈 폭과 함숫값을 찾아 정적분으로 고칩니다.",
  () =>
    [
      ...[1, 2, 3].flatMap((c) =>
        [0, 1, 2].flatMap((a) =>
          [2, 3, 4]
            .filter(
              (p) =>
                (a > 0 || c > 1) &&
                thin(1, 0, c, a, p) &&
                (a + c) ** (p + 1) < 700,
            )
            .map((p) => [0, c, a, p]),
        ),
      ),
      ...[1, 2, 3, -1, -2].flatMap((c) => [1, 2, 3].map((m) => [1, c, m, 0])),
      ...[2, 3, 4, 6, 1].flatMap((d) =>
        [1, 2].flatMap((m) => [
          [2, d, m, 0],
          [3, d, m, 0],
        ]),
      ),
      ...[1, 2, 3, 4].flatMap((c) => [1, 2, 3].map((m) => [4, c, m, 0])),
      ...[3, 8].flatMap((c) => [1, 2, 3].map((m) => [5, c, m, 0])),
      ...[1, 2, 3, 4].flatMap((m) => [
        [6, 1, m, 0],
        [7, 1, m, 0],
      ]),
    ].filter((v) => !(v[0] === 3 && v[1] === 1)),
  ([mode, c, a, p]) => {
    const step = (n: number) => over(n, N);
    const [term, answer]: readonly [E, () => E] =
      mode === 0 // (c/n)(a + ck/n)^p
        ? [
            mul(
              step(c),
              pow(
                a ? ordered(a, over(mul(c, INDEX), N)) : over(mul(c, INDEX), N),
                p,
              ),
            ),
            () => num((a + c) ** (p + 1) - a ** (p + 1), p + 1),
          ]
        : mode === 1 // (m/n)e^(ck/n)
          ? [
              mul(step(a), exp(over(mul(c, INDEX), N))),
              () => spread(num(a, c), sub(exp(c), 1)),
            ]
          : mode === 2 // (mπ/n) sin(kπ/(dn))
            ? [
                mul(
                  over(mul(a, PI), N),
                  sin(written(product(INDEX, PI), mul(c, N))),
                ),
                () => sub(a * c, mul(a * c, put(K, pi(1, c)))),
              ]
            : mode === 3
              ? [
                  mul(
                    over(mul(a, PI), N),
                    cos(written(product(INDEX, PI), mul(c, N))),
                  ),
                  () => mul(a * c, put(S, pi(1, c))),
                ]
              : mode === 4 // m/(n + ck)
                ? [
                    over(a, ordered(N, mul(c, INDEX))),
                    () => mul(num(a, c), ln(1 + c)),
                  ]
                : mode === 5 // (m/n)√(1 + ck/n)
                  ? [
                      mul(step(a), root(ordered(1, over(mul(c, INDEX), N)))),
                      () =>
                        num(2 * a * (Math.round((1 + c) ** 1.5) - 1), 3 * c),
                    ]
                  : mode === 6 // mn/(n² + k²)
                    ? [
                        over(mul(a, N), ordered(pow(N, 2), pow(INDEX, 2))),
                        () => pi(a, 4),
                      ]
                    : [
                        over(mul(a, INDEX), ordered(pow(N, 2), pow(INDEX, 2))),
                        () => mul(num(a, 2), ln(2)),
                      ];
    return {
      ask: "정적분을 이용하여 극한값을 구하시오.",
      body: (t) =>
        limit(
          "∞",
          t
            ? `\\sum_{k=1}^{n}{${termText(term, t)}}`
            : `Σ_(k=1)^(n) ${termText(term, t)}`,
          t,
          "n",
        ),
      answer: () => valueAnswer(answer()),
      check: (reply) =>
        nearly(
          amount(reply),
          settle(
            (h) => {
              const n = Math.round(1 / h);
              let sum = 0;
              for (let k = 1; k <= n; k++) sum += value(term, [0, 0, 0, n, k]);
              return sum;
            },
            1 / 8,
            7,
          ),
          1e-7,
        ),
    };
  },
);
/** 구간의 폭을 앞에 두고 나머지를 뒤에 적는다. */
function termText(term: E, t: boolean): string {
  if (term.op !== 4) return show(term, t);
  const i = term.c.findIndex(
    (f) =>
      f.op === 7 && f.c[1].op === 2 && value(f.c[1], [0, 0, 0, 7, 0]) === 7,
  );
  const first = term.c.filter((f, j) => j === i || f.op === 1);
  const rest = term.c.filter((f) => !first.includes(f));
  if (i < 0 || !rest.length) return show(term, t);
  const front = show(
    over(
      mul(
        ...first.filter((f) => f.op === 1),
        first.find((f) => f.op === 7)!.c[0],
      ),
      N,
    ),
    t,
  );
  const r = mul(...rest);
  const s = show(r, t);
  return `${t ? front : front.includes("/") ? `(${front})` : front}${r.op === 7 ? (t ? `\\left(${s}\\right)` : `(${s})`) : t ? s : ` ${s}`}`;
}

/** 넓이: 함수, 부호가 바뀌는 자리들까지 넣은 마디, 부정적분. */
type Region = readonly [
  f: E,
  F: E,
  cuts: readonly E[],
  natural: "" | "none" | "low" | "high",
];
const regionOf = ([mode, a, b, c]: readonly number[]): Region => {
  switch (mode) {
    case 0: // a eˣ, x = b ~ c
      return [mul(a, EX), mul(a, EX), [num(b), num(c)], "none"];
    case 1: // a/x
      return [over(a, X), mul(a, L), [num(b), num(c)], "none"];
    case 2: // a ln x, 1/e ~ e
      return [
        mul(a, L),
        sub(mul(a, X, L), mul(a, X)),
        b === 0 ? [exp(-1), num(1), exp(1)] : [num(1), exp(b)],
        b === 0 ? "none" : "low",
      ];
    case 3: // a eˣ − ab
      return [
        sub(EX, b),
        sub(EX, mul(b, X)),
        c === 0 ? [num(0), ln(b)] : [num(0), ln(b), num(c)],
        c === 0 ? "high" : "none",
      ];
    case 4: // a sin x, 0 ~ bπ
      return [
        mul(a, S),
        mul(-a, K),
        b === 1
          ? [num(0), PI]
          : b === 2
            ? [num(0), PI, mul(2, PI)]
            : [pi(1, 2), PI, pi(3, 2)],
        b === 1 ? "" : "none",
      ];
    case 5: // a cos x
      return [
        mul(a, K),
        mul(a, S),
        b === 1 ? [num(0), pi(1, 2), PI] : [num(0), pi(1, 2)],
        b === 1 ? "none" : "low",
      ];
    case 6: // a√x
      return [
        mul(a, root(X)),
        mul(num(2 * a, 3), X, root(X)),
        [num(0), num(b)],
        "low",
      ];
    case 7: // a x e^(−x)? 는 넓이가 길어 a x eˣ
      return [
        mul(a, X, EX),
        mul(line(a, -a), EX),
        b < 0 ? [num(b), num(0), num(c)] : [num(0), num(c)],
        b < 0 ? "none" : "low",
      ];
    default: // a/(x + b) − c
      return [
        sub(over(a, line(1, b)), c),
        sub(mul(a, ln(line(1, b))), mul(c, X)),
        [num(0), num(a - b * c, c)],
        "low",
      ];
  }
};
const underCurve = uses(
  "calc2-area-axis",
  "곡선과 x축으로 둘러싸인 도형의 넓이",
  "구간에서 함숫값의 부호를 확인하고, x축 아래인 부분은 부호를 바꾸어 적분합니다.",
  () => [
    ...[1, 2, 3].flatMap((a) =>
      [
        [0, 1],
        [0, 2],
        [-1, 1],
        [1, 2],
      ].map(([b, c]) => [0, a, b, c]),
    ),
    ...[1, 2, 3, 4].flatMap((a) =>
      [
        [1, 2],
        [1, 3],
        [2, 6],
        [1, 4],
      ].map(([b, c]) => [1, a, b, c]),
    ),
    ...[1, 2, 3].flatMap((a) => [0, 1, 2].map((b) => [2, a, b, 0])),
    ...[2, 3, 4].flatMap((b) => [0, 2].map((c) => [3, 1, b, c])),
    ...[1, 2, 3, 4].flatMap((a) => [1, 2, 3].map((b) => [4, a, b, 0])),
    ...[1, 2, 3, 4].flatMap((a) => [1, 2].map((b) => [5, a, b, 0])),
    ...[1, 2, 3].flatMap((a) => [1, 4, 9].map((b) => [6, a, b, 0])),
    ...[1, 2, 3].flatMap((a) =>
      [
        [0, 1],
        [0, 2],
        [-1, 1],
      ].map(([b, c]) => [7, a, b, c]),
    ),
    ...[2, 3, 4, 6].map((a) => [8, a, 1, 1]),
  ],
  (v) => {
    const [f, F, cuts, natural] = regionOf(v);
    const [low, high] = [cuts[0], cuts[cuts.length - 1]];
    const lines =
      natural === "none"
        ? [low, high]
        : natural === "low"
          ? [high]
          : natural === "high"
            ? [low]
            : [];
    // «곡선과 x축 및 y축»: 직선 x = 0 은 y축으로 적는다.
    const axis = (e: E) => e.op === 1 && e.a[0] === 0;
    const straight = lines.filter((e) => !axis(e));
    const words = [
      ...(lines.some(axis) || v[0] === 8 ? ["$y$축"] : []),
      ...(straight.length === 2
        ? ["두 직선"]
        : straight.length === 1 && v[0] !== 8
          ? ["직선"]
          : []),
    ];
    const tail = (straight: readonly E[]) =>
      straight.map((e) => `$x=${show(e, true)}$`).join(", ");
    const shown = v[0] === 8 ? [] : straight;
    const range01 =
      v[0] === 4 && natural === ""
        ? "$0 \\le x \\le \\pi$에서 "
        : v[0] === 5 && natural === "low"
          ? "$0 \\le x \\le \\frac{\\pi}{2}$에서 "
          : "";
    const where =
      v[0] === 5 && natural === "low"
        ? "$x$축 및 $y$축으로"
        : words.length === 0
          ? "$x$축으로"
          : shown.length
            ? `$x$축${words.length > 1 ? ", $y$축" : ""} 및 ${words[words.length - 1]} ${tail(shown)}${particleFor(shown[shown.length - 1])}`
            : "$x$축 및 $y$축으로";
    return {
      ask: `${range01}다음 곡선과 ${where} 둘러싸인 도형의 넓이를 구하시오.`,
      body: (t) => `y=${show(f, t)}`,
      answer: () =>
        valueAnswer(
          gather(
            add(
              ...cuts.slice(1).map((b, i) => {
                const part = sub(put(F, b), put(F, cuts[i]));
                return value(part) < 0 ? spread(-1, part) : part;
              }),
            ),
          ),
        ),
      // 부호를 모르는 채 |f| 를 잘게 구적한다.
      check: (answer) => {
        const [p, r] = [value(low), value(high)];
        const g = (x: number) => Math.abs(value(f, x));
        return (
          Math.abs(
            amount(answer) -
              (v[0] === 6 ? smoothArea(g, p, r) : quadrature(g, p, r, 3000)),
          ) < 1e-5
        );
      },
    };
  },
);
/** «$x=2$로» · «$x=1$로» · «$x=3$으로» · «$x=\pi$로» — 끝 글자의 받침으로 고른다. */
function particleFor(e: E): string {
  // 이의 제곱으로
  if (/\^\d+$/.test(show(e, false))) return "으로";
  if (e.op === 1 && e.a[1] === 1)
    return [0, 3, 6].includes(Math.abs(e.a[0]) % 10) ? "으로" : "로";
  if (e.op === 8 && e.c[0].op === 1 && e.c[0].a[0] > 1)
    return [3, 6].includes(e.c[0].a[0] % 10) ? "으로" : "로";
  return "로";
}

const besideAxis = uses(
  "calc2-area-y-axis",
  "곡선과 y축으로 둘러싸인 도형의 넓이",
  "식을 x에 대하여 푼 뒤 y에 대하여 적분합니다.",
  () => [
    ...[0, 1, 2].flatMap((b) =>
      [
        [0, 1],
        [0, 2],
        [-1, 1],
        [1, 2],
      ].map(([l, h]) => [0, b, l, h]),
    ),
    ...[1, 2, 3].flatMap((a) =>
      [
        [1, 2],
        [1, 3],
        [2, 6],
        [1, 4],
      ].map(([l, h]) => [1, a, l, h]),
    ),
    ...[1, 2, 3].flatMap((b) =>
      [
        [0, 1],
        [0, 2],
        [1, 2],
        [1, 3],
      ].map(([l, h]) => [2, b, l, h]),
    ),
    ...[2, 3].flatMap((b) =>
      [
        [0, 1],
        [0, 2],
        [1, 2],
      ].map(([l, h]) => [3, b, l, h]),
    ),
  ],
  ([mode, b, l, h]) => {
    // 0: y = ln x + ... (ln(x + b)), 1: y = a/x, 2: y = √(x·…) → √x·b, 3: y = (ln x)/b
    const [f, F]: readonly [E, E] =
      mode === 0 // y = ln (x + b), x = eʸ − b
        ? [ln(line(1, b)), sub(EX, mul(b, X))]
        : mode === 1
          ? [over(b, X), mul(b, L)]
          : mode === 2 // y = √(x)·… : y = √(bx), x = y²/b
            ? [root(mul(b, X)), mul(num(1, 3 * b), pow(X, 3))]
            : // y = (1/b) ln x, x = e^(by)
              [mul(num(1, b), L), mul(num(1, b), exp(mul(b, X)))];
    // 곡선이 y축을 지나는 높이에서 나눈다.
    const cuts = [
      num(l),
      ...(mode === 0 && b > 0 && Math.log(b) > l && Math.log(b) < h
        ? [ln(b)]
        : []),
      num(h),
    ];
    return {
      ask: `다음 곡선과 $y$축 및 두 직선 $y=${l}$, $y=${h}$${particleFor(num(h))} 둘러싸인 도형의 넓이를 구하시오.`,
      body: (t) => `y=${show(f, t)}`,
      answer: () =>
        valueAnswer(
          gather(
            add(
              ...cuts.slice(1).map((c, i) => {
                const part = sub(put(F, c), put(F, cuts[i]));
                return value(part) < 0 ? spread(-1, part) : part;
              }),
            ),
          ),
        ),
      // 높이마다 곡선의 x 좌표를 이분법으로 찾아 더한다.
      check(answer) {
        const sign = mode === 1 ? -1 : 1;
        const xAt = (y: number) => {
          let [p, r] = [mode === 0 ? -b + 1e-12 : 1e-12, 500];
          for (let i = 0; i < 70; i++) {
            const m = (p + r) / 2;
            if (sign * (value(f, m) - y) < 0) p = m;
            else r = m;
          }
          return Math.abs(p);
        };
        return Math.abs(amount(answer) - quadrature(xAt, l, h, 60)) < 1e-3;
      },
    };
  },
);

const twoCurves = uses(
  "calc2-area-two-curves",
  "두 곡선으로 둘러싸인 도형의 넓이",
  "두 곡선의 위치 관계를 살펴 위쪽 식에서 아래쪽 식을 빼서 적분합니다.",
  () => [
    ...[1, 2, 3, 4].flatMap((a) => [
      [0, a, 0],
      [1, a, 0],
    ]),
    ...[1, 2, 3].flatMap((a) => [1, 2].map((k) => [2, a, k])),
    ...[1, 2, 3, 4].flatMap((a) => [
      [3, a, 0],
      [4, a, 0],
    ]),
    ...[1, 2, 3, 4].map((a) => [5, a, 0]),
    ...[2, 3, 4].flatMap((k) => [1, 2, 4].map((a) => [6, a, k])),
    ...[1, 2, 3, 4].map((a) => [7, a, 0]),
    ...[3, 4, 5, 6].map((a) => [8, a, 0]),
    ...[2, 3, 4].map((a) => [9, a, 0]),
  ],
  ([mode, a, k]) => {
    const e = exp(1);
    /** [위, 아래, 부정적분(위 − 아래), 마디, 지시문의 꼴] */
    const rows: readonly [E, E, E, readonly E[], string] =
      mode === 0 // y = a√x 와 y = x
        ? [
            mul(a, root(X)),
            X,
            sub(mul(num(2 * a, 3), X, root(X)), mul(num(1, 2), pow(X, 2))),
            [num(0), num(a * a)],
            "다음 곡선과 직선으로",
          ]
        : mode === 1 // y = √(ax) 와 y = x²/a
          ? [
              root(mul(a, X)),
              mul(num(1, a), pow(X, 2)),
              num(0),
              [num(0), num(a)],
              "다음 두 곡선으로",
            ]
          : mode === 2 // a eˣ, a e⁻ˣ, x = k
            ? [
                mul(a, EX),
                mul(a, exp(mul(-1, X))),
                add(mul(a, EX), mul(a, exp(mul(-1, X)))),
                [num(0), num(k)],
                `다음 두 곡선과 직선 $x=${k}$로`,
              ]
            : mode === 3 // a sin x, a cos x 사이 π/4 ~ 5π/4
              ? [
                  mul(a, S),
                  mul(a, K),
                  sub(mul(-a, K), mul(a, S)),
                  [pi(1, 4), pi(5, 4)],
                  "$\\frac{\\pi}{4} \\le x \\le \\frac{5}{4}\\pi$에서 다음 두 곡선으로",
                ]
              : mode === 4 // 0 ~ π, 두 곡선과 x = 0, x = π
                ? [
                    mul(a, S),
                    mul(a, K),
                    sub(mul(-a, K), mul(a, S)),
                    [num(0), pi(1, 4), PI],
                    "다음 두 곡선과 $y$축 및 직선 $x=\\pi$로",
                  ]
                : mode === 5 // e^x·a, 접선 aex, y축
                  ? [
                      mul(a, EX),
                      mul(a, e, X),
                      sub(mul(a, EX), mul(num(a, 2), e, pow(X, 2))),
                      [num(0), num(1)],
                      "다음 곡선과 직선 및 $y$축으로",
                    ]
                  : mode === 6 // ax, a/x, x = k
                    ? [
                        mul(a, X),
                        over(a, X),
                        sub(mul(num(a, 2), pow(X, 2)), mul(a, L)),
                        [num(1), num(k)],
                        `다음 두 함수의 그래프와 직선 $x=${k}$${particleFor(num(k))}`,
                      ]
                    : mode === 7 // a sin x, a sin 2x: 0 ~ π/3
                      ? [
                          mul(a, sin(mul(2, X))),
                          mul(a, S),
                          add(mul(num(-a, 2), cos(mul(2, X))), mul(a, K)),
                          [num(0), pi(1, 3)],
                          "$0 \\le x \\le \\frac{\\pi}{3}$에서 다음 두 곡선으로",
                        ]
                      : mode === 8 // y = a − x, y = (a − 1)/x
                        ? [
                            line(-1, a),
                            over(a - 1, X),
                            sub(
                              sub(mul(a, X), mul(num(1, 2), pow(X, 2))),
                              mul(a - 1, L),
                            ),
                            [num(1), num(a - 1)],
                            "다음 직선과 곡선으로",
                          ]
                        : // y = eˣ, y = e^(−x) 대신 y = eˣ, y = a, y축
                          [
                            num(a),
                            EX,
                            sub(mul(a, X), EX),
                            [num(0), ln(a)],
                            "다음 직선과 곡선 및 $y$축으로",
                          ];
    const [top, bottom, F, cuts, words] = rows;
    return {
      ask: `${words} 둘러싸인 도형의 넓이를 구하시오.`,
      body: (t) => listed([`y=${show(top, t)}`, `y=${show(bottom, t)}`], t),
      answer: () =>
        valueAnswer(
          mode === 1
            ? num(a * a, 3)
            : gather(
                add(
                  ...cuts.slice(1).map((b, i) => {
                    const part = sub(put(F, b), put(F, cuts[i]));
                    return value(part) < 0 ? spread(-1, part) : part;
                  }),
                ),
              ),
        ),
      check(answer) {
        const [p, r] = [value(cuts[0]), value(cuts[cuts.length - 1])];
        const gap = (x: number) => Math.abs(value(top, x) - value(bottom, x));
        // 두 곡선으로만 둘러싸였으면 양 끝에서 만난다.
        const meets = (x: number) => gap(x) < 1e-9;
        return (
          (![0, 1, 3, 7, 8].includes(mode) || (meets(p) && meets(r))) &&
          (![2, 6].includes(mode) || meets(p)) &&
          (![5, 9].includes(mode) || meets(r)) &&
          Math.abs(
            amount(answer) -
              (mode < 2 ? smoothArea(gap, p, r) : quadrature(gap, p, r, 2500)),
          ) < 1e-5
        );
      },
    };
  },
);

const SHAPES = ["정사각형", "정삼각형", "반원"];
const volume = uses(
  "calc2-volume-section",
  "단면의 넓이로 구하는 입체도형의 부피",
  "단면의 넓이를 구해 적분합니다.",
  () => [
    ...[1, 2, 3].flatMap((a) =>
      [1, 2, 3].flatMap((h) =>
        [0, 1, 2]
          .filter((kind) => thin(1, kind, a, h))
          .map((kind) => [0, kind, a, h]),
      ),
    ),
    ...range(1, 5).flatMap((curve) =>
      [0, 1, 2].flatMap((shape) =>
        [1, 2, 4].flatMap((a) => [0, 1].map((end) => [curve, shape, a, end])),
      ),
    ),
  ],
  ([mode, kind, a, h]) => {
    if (mode === 0) {
      // 높이 x 에서의 단면의 넓이가 주어진 꼴
      const [area0, F, top]: readonly [E, E, E] = [
        [mul(a, exp(X)), mul(a, EX), num(h)] as const,
        [over(a, line(1, 1)), mul(a, ln(line(1, 1))), num(h)] as const,
        [
          mul(a, root(line(1, 1))),
          mul(num(2 * a, 3), line(1, 1), root(line(1, 1))),
          num([3, 8, 15][h - 1]),
        ] as const,
      ][kind];
      return {
        ask: `높이가 $${show(top, true)}$인 입체도형을 밑면으로부터의 높이가 $x$인 지점에서 밑면에 평행한 평면으로 자른 단면의 넓이 $S(x)$가 다음과 같을 때, 이 입체도형의 부피를 구하시오.`,
        body: (t) => `S(x)=${show(area0, t)}`,
        answer: () => valueAnswer(between(F, num(0), top)),
        check: (answer) =>
          nearly(amount(answer), area(area0, num(0), top), 1e-9),
      };
    }
    // 밑면이 곡선 아래의 도형이고 x축에 수직인 단면이 정다각형 · 반원
    const [f, F, low, high]: readonly [E, E, E, E] = [
      [
        mul(a, exp(X)),
        mul(num(a * a, 2), exp(mul(2, X))),
        num(0),
        num(h + 1),
      ] as const,
      [
        mul(a, root(X)),
        mul(num(a * a, 2), pow(X, 2)),
        num(0),
        num(2 * h + 2),
      ] as const,
      [over(a, X), over(-a * a, X), num(1), num(h + 2)] as const,
      [mul(a, root(S)), mul(-a * a, K), num(0), h ? PI : pi(1, 2)] as const,
      [over(a, root(X)), mul(a * a, L), num(1), h ? exp(2) : exp(1)] as const,
    ][mode - 1];
    // 한 변(지름)이 y 인 도형의 넓이 ÷ y²
    const rate = [num(1), surdOf(0, 1, 3, 4), pi(1, 8)][kind];
    return {
      ask: `다음 곡선과 $x$축 및 두 직선 $x=${show(low, true)}$, $x=${show(high, true)}$${particleFor(high)} 둘러싸인 도형을 밑면으로 하는 입체도형을 $x$축에 수직인 평면으로 자른 단면이 모두 ${SHAPES[kind]}일 때, 이 입체도형의 부피를 구하시오.`.replace(
        "$x$축 및 두 직선 $x=0$, 직선",
        "$x$축 및 직선",
      ),
      body: (t) => `y=${show(f, t)}`,
      answer: () =>
        valueAnswer(
          mode === 1 && kind === 2
            ? // π(e² − 1) 로 묶어 적는다.
              mul(rate, num(a * a, 2), sub(exp(2 * h + 2), 1))
            : spread(rate, between(F, low, high)),
        ),
      check: (answer) =>
        nearly(
          amount(answer),
          quadrature(
            (x) => {
              const y = value(f, x);
              return kind === 0
                ? y * y
                : kind === 1
                  ? (y * y * Math.sin(Math.PI / 3)) / 2
                  : (Math.PI * (y / 2) ** 2) / 2;
            },
            value(low),
            value(high),
            64,
          ),
          1e-8,
        ),
    };
  },
);

const MOVED = labels("위치의 변화량", "움직인 거리");
const lineDistance = uses(
  "calc2-distance-line",
  "수직선 위에서의 위치의 변화량과 움직인 거리",
  "위치의 변화량은 속도를, 움직인 거리는 속도의 절댓값을 적분합니다.",
  () => [
    ...[1, 2, 3, 4].flatMap((a) =>
      [1, 2].flatMap((b) => [
        [0, a, b, 0],
        [1, a, b, 0],
      ]),
    ),
    ...[2, 3, 4, 5].flatMap((p) =>
      [2, 3].filter((k) => Math.log(p) < k).map((k) => [2, p, k, 0]),
    ),
    ...[2, 3].flatMap((a) => [1, 2].map((k) => [3, a, k, 0])),
    ...[1, 2, 3].flatMap((a) => [2, 3].map((k) => [4, a, k, 0])),
    ...[1, 2, 3, 4].map((a) => [5, a, 0, 0]),
  ],
  ([mode, a, b]) => {
    const u = mul(b, X);
    // [속도, 위치, 마디]
    const [v, F, cuts]: readonly [E, E, readonly E[]] =
      mode === 0 // a sin bt, 한 주기의 3/4
        ? [
            mul(a, sin(u)),
            mul(num(-a, b), cos(u)),
            [num(0), pi(1, b), pi(3, 2 * b)],
          ]
        : mode === 1 // a cos bt, 반 주기
          ? [
              mul(a, cos(u)),
              mul(num(a, b), sin(u)),
              [num(0), pi(1, 2 * b), pi(3, 2 * b)],
            ]
          : mode === 2 // eᵗ − p
            ? [sub(EX, a), sub(EX, mul(a, X)), [num(0), ln(a), num(b)]]
            : mode === 3 // a − eᵗ 꼴 대신 eᵗ(t − k)
              ? [
                  mul(line(1, -b), EX),
                  mul(line(1, -b - 1), EX),
                  [num(0), num(b), num(b + a - 1)],
                ]
              : mode === 4 // a(1 − t)e⁻ᵗ
                ? [
                    mul(line(-a, a), exp(mul(-1, X))),
                    mul(a, X, exp(mul(-1, X))),
                    [num(0), num(1), num(b)],
                  ]
                : // a(sin t + cos t), 0 ~ π
                  [
                    add(mul(a, S), mul(a, K)),
                    sub(mul(a, S), mul(a, K)),
                    [num(0), pi(3, 4), PI],
                  ];
    const high = cuts[cuts.length - 1];
    return {
      ask: `수직선 위를 움직이는 점 $\\mathrm{P}$의 시각 $t$에서의 속도 $v(t)$가 다음과 같을 때, 시각 $t=0$에서 $t=${show(high, true)}$까지 점 $\\mathrm{P}$의 위치의 변화량과 움직인 거리를 구하시오.`,
      body: (t) => `v(t)=${show(inTime(v), t)}`,
      answer: () =>
        MOVED.write(
          gather(sub(put(F, high), put(F, cuts[0]))),
          gather(
            add(
              ...cuts.slice(1).map((c, i) => {
                const part = sub(put(F, c), put(F, cuts[i]));
                return value(part) < 0 ? spread(-1, part) : part;
              }),
            ),
          ),
        ),
      check(answer) {
        const m = MOVED.read(answer)?.map((e) => value(e));
        const end = value(high);
        return (
          m !== undefined &&
          nearly(m[0], quadrature(of(v), 0, end, 48), 1e-8) &&
          Math.abs(
            m[1] - quadrature((s) => Math.abs(value(v, s)), 0, end, 3000),
          ) < 1e-5
        );
      },
    };
  },
);
/** x 로 적은 식을 t 로 옮긴다(셈을 하지 않고 글자만 바꾼다). */
function inTime(e: E): E {
  return e.op === 2 && e.a[0] === 0
    ? T
    : { op: e.op, a: e.a, c: e.c.map(inTime) };
}

const planeDistance = uses(
  "calc2-distance-plane",
  "평면 위를 움직인 거리",
  "속력을 구해 시각에 대하여 적분합니다.",
  () => [
    ...[1, 2, 3].flatMap((a) => [1, 2, 3].map((k) => [0, a, k])),
    ...[1, 2, 3].flatMap((a) => [1, 2, 3].map((k) => [1, a, k])),
    ...[1, 2, 3, 4].flatMap((a) => [1, 2, 3].map((k) => [2, a, k])),
    ...[2, 4, 6, 1, 3].map((a) => [3, a, 0]),
    ...[1, 2].flatMap((a) => [2, 3, 4].map((k) => [4, a, k])),
    ...[1, 2, 3].flatMap((a) => [1, 2].map((k) => [5, a, k])),
  ],
  ([mode, a, k]) => {
    const [x, y, high, low, answer]: readonly [E, E, E, E, () => E] =
      mode === 0 // a eᵗcos t, a eᵗ sin t
        ? [
            mul(a, exp(T), cos(T)),
            mul(a, exp(T), sin(T)),
            num(k),
            num(0),
            () => sub(mul(a, root(2), exp(k)), mul(a, root(2))),
          ]
        : mode === 1 // 3at², a(3t − t³): 속력 3a(1 + t²)
          ? [
              mul(3 * a, pow(T, 2)),
              polynomial([-a, 0, 3 * a, 0], T),
              num(k),
              num(0),
              () => num(a * k ** 3 + 3 * a * k),
            ]
          : mode === 2 // 사이클로이드: 4a(1 − cos(T/2))
            ? [
                sub(mul(a, T), mul(a, sin(T))),
                sub(a, mul(a, cos(T))),
                k === 1 ? PI : k === 2 ? mul(2, PI) : pi(2, 3),
                num(0),
                () => num(k === 1 ? 4 * a : k === 2 ? 8 * a : 2 * a),
              ]
            : mode === 3 // a cos³t, a sin³t, 0 ~ π/2
              ? [
                  mul(a, cos(T, 3)),
                  mul(a, sin(T, 3)),
                  pi(1, 2),
                  num(0),
                  () => num(3 * a, 2),
                ]
              : mode === 4 // a(t² − 2 ln t), 4at, 1 ~ k: 속력 2a(t + 1/t)
                ? [
                    sub(mul(a, pow(T, 2)), mul(2 * a, ln(T))),
                    mul(4 * a, T),
                    num(k),
                    num(1),
                    () => add(mul(2 * a, ln(k)), a * (k * k - 1)),
                  ]
                : // a(eᵗ − t)… : x = a(eᵗ − t), y = 4a e^(t/2): 속력 a(eᵗ + 1)
                  [
                    sub(mul(a, exp(T)), mul(a, T)),
                    mul(4 * a, exp(mul(num(1, 2), T))),
                    num(k),
                    num(0),
                    () => add(mul(a, exp(k)), a * k - a),
                  ];
    const g = (e: E) => (s: number) => value(e, [NaN, NaN, s]);
    return {
      ask: `좌표평면 위를 움직이는 점 $\\mathrm{P}$의 시각 $t$에서의 위치 $(x, y)$가 다음과 같을 때, 시각 $t=${show(low, true)}$에서 $t=${show(high, true)}$까지 점 $\\mathrm{P}$가 움직인 거리를 구하시오.`,
      body: (t) => listed([`x=${show(x, t)}`, `y=${show(y, t)}`], t),
      answer: () => valueAnswer(answer()),
      check: (reply) =>
        nearly(
          amount(reply),
          quadrature(
            (s) => Math.hypot(differ(g(x), s, 1e-4), differ(g(y), s, 1e-4)),
            value(low),
            value(high),
            80,
          ),
          1e-6,
        ),
    };
  },
);

const curveLength = uses(
  "calc2-curve-length",
  "곡선의 길이",
  "도함수를 곡선의 길이 공식에 대입하고, 근호 안을 정리해 적분합니다.",
  () =>
    [
      ...[1, 2, 3].flatMap((k) => [0, 1].map((side) => [0, k, side])),
      ...[1, 2, 4].flatMap((m) => [3, 8, 15, 24].map((k) => [1, m, k])),
      ...[2, 3, 4].flatMap((k) => [
        [2, k, 0],
        [3, k, 0],
      ]),
      [2, 100, 0],
      [3, 100, 0],
      ...[2, 3, 4].flatMap((k) => [
        [4, k, 0],
        [5, k, 0],
      ]),
      ...[1, 2, 3, 4, 6].map((k) => [6, k, 0]),
    ].filter((v) => v[0] !== 1 || (v[2] / v[1]) % 1 === 0 || v[1] === 1),
  ([mode, k, side]) => {
    const r = root(X);
    const last = k === 100 ? exp(1) : num(k);
    const [f, G, low, high]: readonly [E, E, E, E] =
      mode === 0 // (eˣ + e⁻ˣ)/2, 길이의 부정적분 (eˣ − e⁻ˣ)/2
        ? [
            mul(num(1, 2), add(EX, exp(mul(-1, X)))),
            sub(mul(num(1, 2), EX), mul(num(1, 2), exp(mul(-1, X)))),
            num(side ? -k : 0),
            num(k),
          ]
        : mode === 1 // (2/3)m x√x: 1 + m²x
          ? [
              mul(num(2 * k, 3), X, r),
              mul(num(2, 3 * k * k), line(k * k, 1), root(line(k * k, 1))),
              num(0),
              num(side, k * k),
            ]
          : mode === 2 // x²/4 − (ln x)/2
            ? [
                sub(mul(num(1, 4), pow(X, 2)), mul(num(1, 2), L)),
                add(mul(num(1, 4), pow(X, 2)), mul(num(1, 2), L)),
                num(1),
                last,
              ]
            : mode === 3 // x²/8 − ln x
              ? [
                  sub(mul(num(1, 8), pow(X, 2)), L),
                  add(mul(num(1, 8), pow(X, 2)), L),
                  num(1),
                  last,
                ]
              : mode === 4 // x³/6 + 1/(2x)
                ? [
                    add(mul(num(1, 6), pow(X, 3)), over(1, mul(2, X))),
                    sub(mul(num(1, 6), pow(X, 3)), over(1, mul(2, X))),
                    num(1),
                    last,
                  ]
                : mode === 5 // x³/3 + 1/(4x)
                  ? [
                      add(mul(num(1, 3), pow(X, 3)), over(1, mul(4, X))),
                      sub(mul(num(1, 3), pow(X, 3)), over(1, mul(4, X))),
                      num(1),
                      last,
                    ]
                  : // (1/3)(x² + 2)√(x² + 2)
                    [
                      mul(num(1, 3), quad(1, 0, 2), root(quad(1, 0, 2))),
                      add(mul(num(1, 3), pow(X, 3)), X),
                      num(0),
                      last,
                    ];
    return {
      ask: `$${show(low, true)} \\le x \\le ${show(high, true)}$에서 다음 곡선의 길이를 구하시오.`,
      body: (t) => `y=${show(f, t)}`,
      answer: () => valueAnswer(between(G, low, high)),
      check: (answer) =>
        nearly(
          amount(answer),
          smoothArea(
            (x) =>
              Math.hypot(
                1,
                differ(of(f), x, Math.min(1e-3, x > 0 ? x / 8 : 1e-3)),
              ),
            value(low),
            value(high),
            200,
          ),
          2e-5,
        ),
    };
  },
);

export const HIGH_DEFINITE_INTEGRAL_DEFINITIONS: readonly ArithmeticV2Definition[] =
  [
    basic,
    absolute,
    substitution,
    shifted,
    logForm,
    partial,
    trigSubstitution,
    parts,
    partsTwice,
    parity,
    defined,
    movingEnds,
    withConstant,
    meanLimit,
    convolution,
    riemann,
    underCurve,
    besideAxis,
    twoCurves,
    volume,
    lineDistance,
    planeDistance,
    curveLength,
  ];
