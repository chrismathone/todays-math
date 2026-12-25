import type { ArithmeticV2Answer, ArithmeticV2Definition } from "../../types";
import { coprime, listed } from "./algebraShared";
import { thin } from "./calculusShared";
import { nonzero, range, once } from "./core";
import { IMPLICIT_ROWS, implicitCurve, implicitSlope } from "./differentiation";
import {
  LINE,
  PI,
  POINTS,
  T,
  X,
  add,
  amount,
  cos,
  differ,
  differ2,
  exp,
  form,
  labels,
  ln,
  mul,
  named,
  nearly,
  num,
  ordered,
  over,
  pi,
  polynomial,
  pow,
  root,
  show,
  sin,
  sub,
  surdOf,
  tan,
  typesOf,
  value,
  valueAnswer,
  type E,
  type View,
} from "./expression";
import { agreesOnLine, point, rangeAnswer, type Piece } from "./solutions";

const tangent = typesOf("미적분2", "미분", "접선의 방정식");
const extreme = typesOf("미적분2", "미분", "함수의 극대와 극소");
const equation = typesOf("미적분2", "미분", "방정식과 부등식에의 활용");
const motion = typesOf("미적분2", "미분", "속도와 가속도");

const line = (a: number, b: number, x: E = X) => polynomial([a, b], x);
const quad = (a: number, b: number, c: number, x: E = X) =>
  polynomial([a, b, c], x);
const of = (f: E) => (x: number) => value(f, x);

// ───────────────────────── 수치 검산 ─────────────────────────

type Peak = { x: number; y: number };
/** 열린 구간에서 극값을 모두 찾는다. 끊긴 자리는 기울기가 0 이 아니라 걸러진다. */
function peaks(
  f: (x: number) => number,
  low: number,
  high: number,
  cells = 1500,
): { max: Peak[]; min: Peak[] } {
  const found = { max: [] as Peak[], min: [] as Peak[] };
  // 눈금이 유리수 자리를 밟지 않게 조금 비킨다.
  const h = (high - low) / (cells + 0.317);
  const x = (i: number) => low + h * (i + 0.159);
  let [a, b] = [f(x(0)), f(x(1))];
  for (let i = 1; i < cells; i++) {
    const c = f(x(i + 1));
    const sign = b > a && b >= c ? 1 : b < a && b <= c ? -1 : 0;
    if (sign) {
      let [l, r] = [x(i - 1), x(i + 1)];
      for (let k = 0; k < 90; k++) {
        const [m, n] = [l + (r - l) / 3, r - (r - l) / 3];
        if (sign * f(m) < sign * f(n)) l = m;
        else r = n;
      }
      const at = (l + r) / 2;
      if (
        Math.abs(f(at)) < 1e6 &&
        Math.abs(differ(f, at, Math.min(1e-4, h))) <
          1e-3 * Math.max(1, Math.abs(f(at)))
      )
        found[sign > 0 ? "max" : "min"].push({ x: at, y: f(at) });
    }
    [a, b] = [b, c];
  }
  return found;
}
const sameList = (a: readonly number[], b: readonly number[], e = 1e-6) =>
  a.length === b.length && a.every((v, i) => nearly(v, b[i], e));
/** 닫힌 구간의 최대 또는 최소. */
function best(
  f: (x: number) => number,
  low: number,
  high: number,
  sign: 1 | -1,
) {
  const { max, min } = peaks(f, low, high);
  const list = [
    f(low + 1e-12 * (high - low)),
    f(high - 1e-12 * (high - low)),
    ...(sign > 0 ? max : min).map((p) => p.y),
  ].filter((v) => !Number.isNaN(v));
  return sign * Math.max(...list.map((v) => sign * v));
}

// ───────────────────────── 접선의 방정식 ─────────────────────────

/** 직선 y = mx + b 의 답. */
const lineAnswer = (m: E | number, b: E | number) =>
  LINE.write(add(mul(m, X), b));
const line2 = (m: E, b: E) => add(mul(m, X), b);
const readLine = (answer: ArithmeticV2Answer) => {
  const v = LINE.read(answer);
  if (!v) return null;
  const f = of(v[0]);
  const [b, m] = [f(0), f(1) - f(0)];
  return nearly(f(-2.7), b - 2.7 * m, 1e-9) ? { m, b, f } : null;
};
/** 볼록한 쪽(+1 아래로, −1 위로)이 정해진 곡선에 직선이 접하는가. */
const touches = (
  f: (x: number) => number,
  g: (x: number) => number,
  low: number,
  high: number,
  convex: 1 | -1,
) => {
  const gap = (x: number) => convex * (f(x) - g(x));
  return Math.abs(best(gap, low, high, -1)) < 1e-6;
};

type Touch = readonly [f: E, x: E, y: E, slope: E, intercept: E];
const touchAt = ([mode, a, b, k]: readonly number[]): Touch => {
  switch (mode) {
    case 0: {
      const m = mul(a, exp(k));
      return [
        add(mul(a, exp(X)), b),
        num(k),
        add(m, b),
        m,
        add(mul(a * (1 - k), exp(k)), b),
      ];
    }
    case 1:
      return [
        add(mul(a, ln(X)), b),
        exp(k),
        num(a * k + b),
        mul(a, exp(-k)),
        num(a * (k - 1) + b),
      ];
    case 2: {
      const s = k + b;
      return [
        over(a, line(1, b)),
        num(k),
        num(a, s),
        num(-a, s * s),
        num(a * s + a * k, s * s),
      ];
    }
    case 3: {
      const s = Math.round(Math.sqrt(k + b));
      return [
        mul(a, root(line(1, b))),
        num(k),
        num(a * s),
        num(a, 2 * s),
        num(2 * a * s * s - a * k, 2 * s),
      ];
    }
    case 4: // a sin x, x = 0 · π (k = 0 · 1)
      return [
        mul(a, sin(X)),
        k ? PI : num(0),
        num(0),
        num(k ? -a : a),
        k ? mul(a, PI) : num(0),
      ];
    case 5: // a cos x, x = π/2 · 3π/2
      return [
        mul(a, cos(X)),
        pi(k, 2),
        num(0),
        num(k === 1 ? -a : a),
        mul(k === 1 ? a : -a, pi(k, 2)),
      ];
    case 6: // a tan x, x = π/4
      return [mul(a, tan(X)), pi(1, 4), num(a), num(2 * a), sub(a, pi(a, 2))];
    case 7: // a x eˣ
      return [
        mul(a, X, exp(X)),
        num(k),
        mul(a * k, exp(k)),
        mul(a * (k + 1), exp(k)),
        mul(-a * k * k, exp(k)),
      ];
    case 9: // a sin x, x = π/6
      return [
        mul(a, sin(X)),
        pi(1, 6),
        num(a, 2),
        mul(num(a, 2), root(3)),
        add(mul(num(-a, 12), root(3), PI), num(a, 2)),
      ];
    case 10: // a cos x, x = π/3
      return [
        mul(a, cos(X)),
        pi(1, 3),
        num(a, 2),
        mul(num(-a, 2), root(3)),
        add(mul(num(a, 6), root(3), PI), num(a, 2)),
      ];
    default: // a x ln x, x = eᵏ
      return [
        mul(a, X, ln(X)),
        exp(k),
        mul(a * k, exp(k)),
        num(a * (k + 1)),
        mul(-a, exp(k)),
      ];
  }
};
const tangentAt = tangent(
  "calc2-tangent-at-point",
  "곡선 위의 점에서의 접선의 방정식",
  "미분계수를 기울기로 하고 주어진 점을 지나는 직선을 구합니다.",
  () =>
    [
      ...[1, 2, 3, -1].flatMap((a) =>
        [-1, 0, 1, 3].flatMap((b) => [0, 1].map((k) => [0, a, b, k])),
      ),
      ...[1, 2, 3, -1, -2].flatMap((a) =>
        [0, 1, 2, -1].flatMap((b) => [0, 1].map((k) => [1, a, b, k])),
      ),
      ...nonzero(6).flatMap((a) =>
        [-2, -1, 1, 2, 3].flatMap((b) =>
          [0, 1, 2, 3]
            .filter((k) => k + b !== 0 && thin(3, 2, a, b, k))
            .map((k) => [2, a, b, k]),
        ),
      ),
      ...[1, 2, 3, 4, -2].flatMap((a) =>
        [0, 1, 2, 3, 4, 5].flatMap((b) =>
          [1, 4, 9]
            .map((s) => s - b)
            .filter((k) => k >= -3 && thin(2, 3, a, b, k))
            .map((k) => [3, a, b, k]),
        ),
      ),
      ...[1, 2, 3, 4, -1, -2, -3].flatMap((a) => [
        [4, a, 0, 0],
        [4, a, 0, 1],
        [5, a, 0, 1],
        [5, a, 0, 3],
        [6, a, 0, 1],
      ]),
      ...[1, 2, 3, -1, -2].flatMap((a) =>
        [1, 2].flatMap((k) => [
          [7, a, 0, k],
          [8, a, 0, k],
          [8, a, 0, k - 1],
        ]),
      ),
      ...[1, 2, 4, -2].flatMap((a) => [
        [9, a, 0, 1],
        [10, a, 0, 1],
      ]),
    ].filter((v, i, all) => all.findIndex((w) => w.join() === v.join()) === i),
  (v) => {
    const [f, x, y, m, b] = touchAt(v);
    return {
      ask: `다음 곡선 위의 점 $${pointText(show(x, true), show(y, true), true)}$에서의 접선의 방정식을 구하시오.`,
      body: (t) => `y=${show(f, t)}`,
      answer: () => lineAnswer(m, b),
      check(answer) {
        const l = readLine(answer);
        const at = value(x);
        return (
          l !== null &&
          nearly(value(f, at), value(y), 1e-9) &&
          nearly(l.f(at), value(y), 1e-9) &&
          nearly(l.m, differ(of(f), at), 1e-7)
        );
      },
    };
  },
);
function pointText(x: string, y: string, t: boolean) {
  return t && /frac|\^/.test(x + y)
    ? `\\left(${x},\\ ${y}\\right)`
    : `(${x}, ${y})`;
}

/** [곡선, 접점을 포함하는 넓은 구간, 볼록한 쪽] */
const bySlope = tangent(
  "calc2-tangent-slope",
  "기울기가 주어진 접선의 방정식",
  "도함수의 값이 기울기와 같아지는 접점을 구합니다.",
  () => [
    ...[1, 2, 3].flatMap((a) =>
      [1, 2, 3, 4, 5, 6].flatMap((p) =>
        [0, 1, -2].filter((b) => thin(1, a, p, b)).map((b) => [0, a, b, a * p]),
      ),
    ),
    ...[1, 2, 3, 4].flatMap((a) =>
      [1, 2, 3, 4, 6].flatMap((m) =>
        [0, 1, 3].filter((b) => thin(2, 1, a, m, b)).map((b) => [1, a, b, m]),
      ),
    ),
    ...[1, 2, 3, 4, 6].flatMap((a) =>
      [1, 2, 3].flatMap((s) =>
        [0, 1, -1, 3]
          .filter((b) => thin(2, 2, a, s, b))
          .map((b) => [2, a, b, s]),
      ),
    ),
    ...[1, 2, 3].flatMap((a) =>
      [1, 2, 3].flatMap((k) => [0, 1].map((b) => [3, a, b, k])),
    ),
  ],
  ([mode, a, b, m]) => {
    // 0: a eˣ + b, 1: a ln x + b, 2: a√(x + b) 의 접점에서 √ = m, 3: ln (ax) 꼴 대신 e^(ax) + b 의 기울기 a eᵏ
    const [f, slope, c, low, high, convex]: readonly [
      E,
      E,
      () => E,
      number,
      number,
      1 | -1,
    ] =
      mode === 0
        ? [
            add(mul(a, exp(X)), b),
            num(m),
            () => add(m, mul(-m, ln(num(m, a))), b),
            -6,
            6,
            1,
          ]
        : mode === 1
          ? [
              add(mul(a, ln(X)), b),
              num(m),
              () => add(mul(a, ln(num(a, m))), b - a),
              1e-4,
              12,
              -1,
            ]
          : mode === 2
            ? [
                mul(a, root(line(1, b))),
                num(a, 2 * m),
                () => num(a * (m * m + b), 2 * m),
                -b,
                30,
                -1,
              ]
            : [
                add(exp(mul(a, X)), b),
                mul(a, exp(m)),
                () => add(mul(1 - m, exp(m)), b),
                -3,
                5,
                1,
              ];
    return {
      ask: `다음 곡선에 접하고 기울기가 $${show(slope, true)}$인 직선의 방정식을 구하시오.`,
      body: (t) => `y=${show(f, t)}`,
      answer: () => lineAnswer(slope, c()),
      check(answer) {
        const l = readLine(answer);
        return (
          l !== null &&
          nearly(l.m, value(slope), 1e-9) &&
          touches(of(f), l.f, low, high, convex)
        );
      },
    };
  },
);

const fromOutside = tangent(
  "calc2-tangent-outside-point",
  "곡선 밖의 점에서 그은 접선의 방정식",
  "접점의 좌표를 문자로 놓고 접선이 주어진 점을 지나게 합니다.",
  () => [
    ...[1, 2, 3].flatMap((a) => [-1, 0, 1, 2].map((p) => [0, a, p, 0])),
    ...[2, 3, 4].map((a) => [1, a, 0, 0]),
    ...[1, 2, 3, 4].flatMap((a) => [-1, 0, 1, 2].map((c) => [2, a, c, 0])),
    ...[1, 2, 3].flatMap((s) => [1, 2, 4, 6].map((a) => [3, a, s, 0])),
    ...nonzero(6).flatMap((a) =>
      nonzero(4)
        .filter((p) => thin(1, 4, a, p))
        .map((p) => [4, a, p, 0]),
    ),
    ...[1, 2, 3].flatMap((a) => [1, 2, 3, 4, 5].map((q) => [5, a, q, 0])),
  ],
  ([mode, a, p]) => {
    const rows: readonly [
      f: E,
      x: number,
      y: number,
      m: () => E,
      b: () => E,
      low: number,
      high: number,
      convex: 1 | -1,
    ] =
      mode === 0 // a eˣ, (p, 0)
        ? [
            mul(a, exp(X)),
            p,
            0,
            () => mul(a, exp(p + 1)),
            () => mul(-a * p, exp(p + 1)),
            p - 6,
            p + 5,
            1,
          ]
        : mode === 1 // e^(ax), (0, 0)
          ? [exp(mul(a, X)), 0, 0, () => mul(a, exp(1)), () => num(0), -3, 2, 1]
          : mode === 2 // a ln x, (0, a(p − 1)): 접점 eᵖ
            ? [
                mul(a, ln(X)),
                0,
                a * (p - 1),
                () => mul(a, exp(-p)),
                () => num(a * (p - 1)),
                1e-4,
                40,
                -1,
              ]
            : mode === 3 // a√(x − s²), (0, 0)
              ? [
                  mul(a, root(line(1, -p * p))),
                  0,
                  0,
                  () => num(a, 2 * p),
                  () => num(0),
                  p * p,
                  50,
                  -1,
                ]
              : mode === 4 // a/x, (p, 0)
                ? [
                    over(a, X),
                    p,
                    0,
                    () => num(-4 * a, p * p),
                    () => num(4 * a, p),
                    p > 0 ? 1e-3 : -12,
                    p > 0 ? 12 : -1e-3,
                    a * p > 0 ? 1 : -1,
                  ]
                : // a x ln x, (0, −aq)
                  [
                    mul(a, X, ln(X)),
                    0,
                    -a * p,
                    () => add(mul(a, ln(p)), a),
                    () => num(-a * p),
                    1e-4,
                    30,
                    1,
                  ];
    const [f, x, y, m, b, low, high, convex] = rows;
    return {
      ask: `점 $(${x}, ${y})$에서 다음 곡선에 그은 접선의 방정식을 구하시오.`,
      body: (t) => `y=${show(f, t)}`,
      answer: () => lineAnswer(m(), b()),
      check(answer) {
        const l = readLine(answer);
        return (
          l !== null &&
          nearly(l.f(x), y, 1e-9) &&
          touches(of(f), l.f, low, high, convex)
        );
      },
    };
  },
);

/** (b/a)·cot, b/sin 을 분모를 유리화해 적는다. */
const COTANGENT: Record<number, E> = {
  30: root(3),
  45: num(1),
  60: surdOf(0, 1, 3, 3),
  120: surdOf(0, -1, 3, 3),
};
const COSECANT: Record<number, E> = {
  30: num(2),
  45: root(2),
  60: surdOf(0, 2, 3, 3),
  120: surdOf(0, 2, 3, 3),
};
const LINES = form(2, (parts, t) =>
  parts
    .map((s) => (t ? `{y=${s}}` : `y=${s}`))
    .join(t ? ",\\ \\allowbreak " : ", "),
);
const pairOfTangents = tangent(
  "calc2-tangent-two",
  "접선이 두 개인 경우의 접선의 방정식",
  "접점이 두 개이면 접선도 두 개를 모두 구합니다.",
  () => [
    // [0, a, p, q] 곡선 a/x 와 점 (p, q). 접점은 qt² − 2at + ap = 0
    ...nonzero(6).flatMap((a) =>
      nonzero(6).flatMap((p) =>
        nonzero(6)
          .filter((q) => {
            const d = Math.sqrt(a * a - a * p * q);
            return (
              Number.isInteger(d) &&
              d > 0 &&
              [a + d, a - d].every((n) => n !== 0 && n % q === 0) &&
              thin(2, a, p, q)
            );
          })
          .map((q) => [0, a, p, q]),
      ),
    ),
    // [1, s, m, 0] 곡선 ms²/x, 기울기 −m
    ...[1, 2, 3, 4].flatMap((s) =>
      [1, 2, 3, 4, -1, -2]
        .filter((m) => Math.abs(m) * s * s < 40)
        .map((m) => [1, s, m, 0]),
    ),
    // [2, s, m, 0] 곡선 x + (1 − m)s²/x, 기울기 m
    ...[1, 2, 3].flatMap((s) => [-1, -2, -3, 2, 3].map((m) => [2, s, m, 0])),
  ],
  ([mode, a, p, q]) => {
    const [c, k] =
      mode === 0 ? [0, a] : mode === 1 ? [0, p * a * a] : [1, (1 - p) * a * a];
    const f = add(mul(c, X), over(k, X));
    const slope = mode === 1 ? -p : p;
    return {
      ask:
        mode === 0
          ? `점 $(${p}, ${q})$에서 다음 곡선에 그은 접선의 방정식을 모두 구하시오.`
          : `다음 곡선에 접하고 기울기가 $${slope}$인 직선의 방정식을 모두 구하시오.`,
      body: (t) => `y=${show(f, t)}`,
      answer() {
        const d = Math.sqrt(a * a - a * p * q);
        const touch = mode === 0 ? [(a + d) / q, (a - d) / q] : [a, -a];
        // 접점 t 에서 y = (c − k/t²)x + 2k/t
        return LINES.write(
          ...touch.map((x) => line2(num(c * x * x - k, x * x), num(2 * k, x))),
        );
      },
      check(answer) {
        const v = LINES.read(answer);
        if (!v) return false;
        const lines = v.map((e) => {
          const g = of(e);
          return { m: g(1) - g(0), b: g(0), g };
        });
        return (
          Math.abs(lines[0].b - lines[1].b) > 1e-9 &&
          lines.every(
            ({ m, b, g }) =>
              // (m − c)x² + bx − k = 0 이 중근을 갖는다.
              nearly(b * b, -4 * k * (m - c), 1e-9) &&
              (mode === 0 ? nearly(g(p), q, 1e-9) : nearly(m, slope, 1e-9)),
          )
        );
      },
    };
  },
);

const byParameter = tangent(
  "calc2-tangent-parametric",
  "매개변수로 나타낸 곡선의 접선의 방정식",
  "매개변수의 값에 대응하는 점의 좌표와 접선의 기울기를 구합니다.",
  () => [
    ...[1, 2, -1].flatMap((a) =>
      [-3, 0, 1, 2].flatMap((b) =>
        [1, 2].flatMap((c) =>
          [-3, -1, 0, 1].flatMap((d) =>
            [-1, 1, 2]
              .filter(
                (k) =>
                  2 * a * k + b !== 0 &&
                  3 * c * k * k + d !== 0 &&
                  thin(4, 9, a, b, c, d, k),
              )
              .map((k) => [0, a, b, c, d, k]),
          ),
        ),
      ),
    ),
    ...[1, 2, 3, 4].flatMap((a) =>
      [1, 2, 3, 4].flatMap((b) =>
        [30, 45, 60, 120]
          .filter((k) => a !== b && thin(2, 8, a, b, k))
          .map((k) => [1, a, b, 0, 0, k]),
      ),
    ),
    ...[1, 2, 3].flatMap((a) =>
      [1, 2, 3, -1, -2].flatMap((b) =>
        [1, 2, -1]
          .filter((c) => c !== b && !(c === 1 && a === b))
          .map((c) => [2, a, b, c, 0, 0]),
      ),
    ),
  ],
  ([mode, a, b, c, d, k]) => {
    const [x, y] =
      mode === 0
        ? [quad(a, b, 0, T), polynomial([c, 0, d, 0], T)]
        : mode === 1
          ? [mul(a, cos(T)), mul(b, sin(T))]
          : [add(exp(T), mul(a, T)), add(mul(c, exp(T)), mul(b, T))];
    const place = mode === 1 ? pi(k, 180) : num(k);
    const g = (e: E) => (s: number) => value(e, [NaN, NaN, s]);
    return {
      ask: `매개변수 $t$로 나타낸 다음 곡선에 대하여 $t=${show(place, true)}$에 대응하는 점에서의 접선의 방정식을 구하시오.`,
      body: (t) => listed([`x=${show(x, t)}`, `y=${show(y, t)}`], t),
      answer() {
        if (mode === 1)
          return lineAnswer(mul(num(-b, a), COTANGENT[k]), mul(b, COSECANT[k]));
        // t = k 에서의 기울기 n/m 과 점
        const [m, n] =
          mode === 0 ? [2 * a * k + b, 3 * c * k * k + d] : [1 + a, c + b];
        const [px, py] =
          mode === 0 ? [a * k * k + b * k, c * k ** 3 + d * k] : [1, c];
        return lineAnswer(num(n, m), num(py * m - n * px, m));
      },
      check(answer) {
        const l = readLine(answer);
        const s = value(place);
        return (
          l !== null &&
          nearly(l.f(g(x)(s)), g(y)(s), 1e-9) &&
          nearly(l.m, differ(g(y), s) / differ(g(x), s), 1e-6)
        );
      },
    };
  },
);

const byImplicit = tangent(
  "calc2-tangent-implicit",
  "음함수로 나타낸 곡선의 접선의 방정식",
  "음함수의 미분법으로 기울기를 구합니다.",
  () => IMPLICIT_ROWS.filter((v) => thin(1, 3, ...v)),
  (v) => {
    const { left, right, slope } = implicitCurve(v);
    const [, p, q] = v;
    const [n, d] = slope;
    return {
      ask: `다음 곡선 위의 점 $(${p}, ${q})$에서의 접선의 방정식을 구하시오.`,
      body: (t) => `${show(left, t)}=${right}`,
      answer: () => lineAnswer(num(n, d), num(q * d - n * p, d)),
      check(answer) {
        const l = readLine(answer);
        return (
          l !== null &&
          value(left, [p, q]) === right &&
          nearly(l.f(p), q, 1e-9) &&
          nearly(l.m, implicitSlope(left, p, q), 1e-7)
        );
      },
    };
  },
);

const byInverse = tangent(
  "calc2-tangent-inverse",
  "역함수의 그래프의 접선의 방정식",
  "역함수의 미분계수를 기울기로 합니다.",
  () => [
    ...[1, 2].flatMap((a) =>
      [1, 2, 3, 4].flatMap((b) =>
        range(-3, 4).flatMap((c) =>
          [-1, 0, 1, 2]
            .filter((k) => thin(4, 7, a, b, c, k))
            .map((k) => [0, a, b, c, k]),
        ),
      ),
    ),
    ...[1, 2, 3].flatMap((a) =>
      [1, 2, 3].flatMap((b) =>
        [-2, -1, 0, 1, 2]
          .filter((c) => thin(2, 6, a, b, c))
          .map((c) => [1, a, b, c, 0]),
      ),
    ),
  ],
  ([mode, a, b, c, k]) => {
    const f =
      mode === 0 ? polynomial([a, 0, b, c]) : add(mul(a, exp(X)), mul(b, X), c);
    const y = Math.round(value(f, k));
    return {
      ask: `함수 $f(x)$의 역함수를 $g(x)$라 할 때, 곡선 $y=g(x)$ 위의 $x$좌표가 $${y}$인 점에서의 접선의 방정식을 구하시오.`,
      body: (t) => `f(x)=${show(f, t)}`,
      answer() {
        const m = mode === 0 ? 3 * a * k * k + b : a + b;
        return lineAnswer(num(1, m), num(k * m - y, m));
      },
      // 직선 y = x 에 대칭이동하면 f 의 접선이 된다.
      check(answer) {
        const l = readLine(answer);
        if (!l) return false;
        const at = l.f(y);
        return (
          nearly(value(f, at), y, 1e-8) &&
          nearly(l.m * differ(of(f), at), 1, 1e-7)
        );
      },
    };
  },
);

const constantK = tangent(
  "calc2-tangent-constant",
  "곡선에 접할 조건으로 미지수 구하기",
  "접점에서 함숫값과 미분계수가 각각 같습니다.",
  () => [
    ...[1, 2, 3, 4].flatMap((a) =>
      [1, 2, 3, 4, 5, 6]
        .filter((m) => thin(1, a, m))
        .flatMap((m) => [
          [0, a, m],
          [1, a, m],
        ]),
    ),
    ...[1, 2, 3].flatMap((a) => [1, 2, 3, 4, 5, 6].map((m) => [2, a, m])),
    ...[1, 2, 3, 4, 5, 6].flatMap((a) => [
      [3, a, 1],
      [4, a, 1],
    ]),
  ],
  ([mode, a, m]) => {
    const e = exp(X);
    // [왼쪽 곡선(k 를 a 글자로), 오른쪽, 답, k 를 넣은 차, 구간]
    const rows: readonly [
      left: (t: boolean) => string,
      right: E,
      answer: () => E,
      gap: (k: number, x: number) => number,
      low: number,
      high: number,
    ] =
      mode === 0
        ? [
            (t) => `${show(mul(a, e), t)} + k`,
            mul(m, X),
            () => sub(mul(m, ln(num(m, a))), m),
            (k, x) => a * Math.exp(x) + k - m * x,
            -8,
            6,
          ]
        : mode === 1
          ? [
              (t) => `${show(mul(a, ln(X)), t)} + k`,
              mul(m, X),
              () => add(a, mul(-a, ln(num(a, m)))),
              (k, x) => m * x - a * Math.log(x) - k,
              1e-4,
              20,
            ]
          : mode === 2
            ? [
                (t) => `k${show(exp(mul(a, X)), t)}`,
                mul(m, X),
                () => over(num(m, a), exp(1)),
                (k, x) => k * Math.exp(a * x) - m * x,
                -4,
                4,
              ]
            : mode === 3
              ? [
                  (t) => (t ? "k\\ln{x}" : "k ln x"),
                  mul(a, pow(X, 2)),
                  () => mul(2 * a, exp(1)),
                  (k, x) => a * x * x - k * Math.log(x),
                  1e-3,
                  12,
                ]
              : [
                  (t) => (t ? "\\ln{x} + k" : "ln x + k"),
                  mul(a, pow(X, 2)),
                  () => over(add(1, ln(2 * a)), 2),
                  (k, x) => a * x * x - Math.log(x) - k,
                  1e-3,
                  12,
                ];
    const [left, right, answer, gap, low, high] = rows;
    return {
      ask:
        mode < 3
          ? "다음 곡선과 직선이 접할 때, 상수 $k$의 값을 구하시오."
          : "다음 두 곡선이 접할 때, 상수 $k$의 값을 구하시오.",
      body: (t) => listed([`y=${left(t)}`, `y=${show(right, t)}`], t),
      answer: () =>
        valueAnswer(mode === 2 ? mul(num(m, a), exp(-1)) : answer()),
      check(reply) {
        const k = amount(reply);
        return (
          Number.isFinite(k) &&
          Math.abs(best((x) => gap(k, x), low, high, -1)) < 1e-6
        );
      },
    };
  },
);

// ───────────────────────── 극대와 극소 ─────────────────────────

const BOTH = labels("극댓값", "극솟값");
const LEAST = labels("극솟값");
const MOST = labels("극댓값");
type Peaked = {
  f: E;
  max: () => readonly E[];
  min: () => readonly E[];
  low: number;
  high: number;
  /** 지시문에 적을 정의역. */
  domain?: string;
};
const peakView = ({ f, max, min, low, high, domain }: Peaked): View => ({
  ask: `${domain ? `${domain}에서 정의된 ` : ""}다음 함수의 극값을 구하시오.`,
  body: (t) => `f(x)=${show(f, t)}`,
  answer() {
    const [a, b] = [max(), min()];
    return a.length && b.length
      ? BOTH.write(...a, ...b)
      : a.length
        ? MOST.write(...a)
        : LEAST.write(...b);
  },
  check(answer) {
    const found = peaks(of(f), low, high);
    const read = BOTH.read(answer) ?? [];
    const [a, b] = read.length
      ? [[read[0]], [read[1]]]
      : [MOST.read(answer) ?? [], LEAST.read(answer) ?? []];
    return (
      a.length + b.length > 0 &&
      sameList(
        a.map((e) => value(e)),
        found.max.map((p) => p.y),
      ) &&
      sameList(
        b.map((e) => value(e)),
        found.min.map((p) => p.y),
      )
    );
  },
});

const rationalPeaks = extreme(
  "calc2-extrema-rational",
  "유리함수의 극값",
  "몫의 미분법으로 도함수의 부호가 바뀌는 점을 찾습니다.",
  () => [
    ...range(-3, 3).flatMap((r) =>
      [1, 2, 3].flatMap((s) =>
        range(-3, 3)
          .filter((d) => thin(1, r, s, d) && s * s !== r * d)
          .map((d) => [0, r, s, d]),
      ),
    ),
    ...nonzero(8).flatMap((a) =>
      [1, 2, 3].flatMap((s) =>
        [0, 1, -2].filter((d) => thin(2, 1, a, s, d)).map((d) => [1, a, s, d]),
      ),
    ),
  ],
  ([mode, a, s, d]) => {
    if (mode === 0) {
      // x + d + s²/(x − r)
      const r = a;
      return peakView({
        f: over(quad(1, d - r, s * s - r * d), line(1, -r)),
        max: () => [num(r + d - 2 * s)],
        min: () => [num(r + d + 2 * s)],
        low: -14,
        high: 14,
      });
    }
    // a x/(x² + s²) + d
    const [u, v] = [num(a, 2 * s), num(-a, 2 * s)];
    return peakView({
      f: add(over(mul(a, X), quad(1, 0, s * s)), d),
      max: () => [add(a > 0 ? u : v, d)],
      min: () => [add(a > 0 ? v : u, d)],
      low: -20,
      high: 20,
    });
  },
);

const exponentialPeaks = extreme(
  "calc2-extrema-exponential",
  "지수함수가 있는 함수의 극값",
  "밑이 e인 거듭제곱은 항상 양수이므로 도함수의 나머지 인수의 부호만 살핍니다.",
  () => [
    ...[1, 2, -1].flatMap((a) => range(-4, 3).map((b) => [0, a, b])),
    ...[1, 2, -1].flatMap((a) => range(-3, 3).map((b) => [1, a, b])),
    ...range(-3, 2).flatMap((u) =>
      range(u + 1, 3).flatMap((v) => [
        [2, u, v],
        [3, u, v],
      ]),
    ),
    ...[1, 2, 3, 4, 5, 6].flatMap((a) => [1, 2, 3].map((b) => [4, a, b])),
  ],
  ([mode, a, b]) => {
    if (mode === 0) {
      // a(x + b)eˣ
      const v = mul(-a, exp(-b - 1));
      return peakView({
        f: mul(line(a, a * b), exp(X)),
        max: () => (a < 0 ? [v] : []),
        min: () => (a > 0 ? [v] : []),
        low: -14,
        high: 6,
      });
    }
    if (mode === 1) {
      // a(x + b)e⁻ˣ
      const v = mul(a, exp(b - 1));
      return peakView({
        f: mul(line(a, a * b), exp(mul(-1, X))),
        max: () => (a > 0 ? [v] : []),
        min: () => (a < 0 ? [v] : []),
        low: -6,
        high: 14,
      });
    }
    if (mode === 4) {
      // a eˣ + b e⁻ˣ 꼴 대신 bx 를 뺀 a eˣ − bx
      return peakView({
        f: sub(mul(a, exp(X)), mul(b, X)),
        max: () => [],
        min: () => [sub(b, mul(b, ln(num(b, a))))],
        low: -8,
        high: 5,
      });
    }
    const [u, v] = [a, b];
    if (mode === 2) {
      // f' = (x − u)(x − v)eˣ
      const p = -(u + v) - 2;
      return peakView({
        f: mul(quad(1, p, u * v - p), exp(X)),
        max: () => [mul(v - u + 2, exp(u))],
        min: () => [mul(u - v + 2, exp(v))],
        low: -14,
        high: 6,
      });
    }
    // f' = −(x − u)(x − v)e⁻ˣ
    const p = 2 - u - v;
    return peakView({
      f: mul(quad(1, p, u * v + p), exp(mul(-1, X))),
      max: () => [mul(v - u + 2, exp(-v))],
      min: () => [mul(u - v + 2, exp(-u))],
      low: -6,
      high: 14,
    });
  },
);

const logPeaks = extreme(
  "calc2-extrema-logarithm",
  "로그함수가 있는 함수의 극값",
  "진수가 양수인 범위를 먼저 확인합니다.",
  () => [
    ...[1, 2, 3, -1, -2].flatMap((a) => [1, 2, 3].map((n) => [0, a, n])),
    ...[1, 2, 3, 4, -1, -2].flatMap((a) => [1, 2].map((n) => [1, a, n])),
    ...[1, 2, 3].flatMap((a) => [1, 2, 3, 4, 5, 6].map((b) => [2, a, b])),
    ...[1, 2, 3].flatMap((s) => [1, 2, 3].map((k) => [3, s, k])),
    ...[1, 2, 3].flatMap((u) =>
      [2, 3, 4, 5].filter((v) => v > u).map((v) => [4, u, v]),
    ),
    ...[1, 2, 3].map((a) => [5, a, 0]),
  ],
  ([mode, a, b]) => {
    const one = (v: E, up: boolean) => ({
      max: () => (up ? [v] : []),
      min: () => (up ? [] : [v]),
    });
    if (mode === 0)
      // a xⁿ ln x, x = e^(−1/n)
      return peakView({
        f: mul(a, pow(X, b), ln(X)),
        ...one(mul(num(-a, b), exp(-1)), a < 0),
        low: 0,
        high: 4,
      });
    if (mode === 1)
      return peakView({
        f: over(mul(a, ln(X)), pow(X, b)),
        ...one(mul(num(a, b), exp(-1)), a > 0),
        low: 0,
        high: 12,
      });
    if (mode === 2)
      // ax − b ln x
      return peakView({
        f: sub(mul(a, X), mul(b, ln(X))),
        ...one(sub(b, mul(b, ln(num(b, a)))), false),
        low: 0,
        high: 12,
      });
    if (mode === 3)
      // k(x² − 2s² ln x)
      return peakView({
        f: sub(mul(b, pow(X, 2)), mul(2 * b * a * a, ln(X))),
        ...one(sub(b * a * a, mul(2 * b * a * a, ln(a))), false),
        low: 0,
        high: 9,
      });
    if (mode === 4) {
      // x² − 2(u + v)x + 2uv ln x
      const [u, v] = [a, b];
      const at = (w: number) =>
        add(w * w - 2 * (u + v) * w, mul(2 * u * v, ln(w)));
      return peakView({
        f: add(pow(X, 2), mul(-2 * (u + v), X), mul(2 * u * v, ln(X))),
        max: () => [at(u)],
        min: () => [at(v)],
        low: 0,
        high: 12,
      });
    }
    return peakView({
      f: mul(a, X, pow(ln(X), 2)),
      max: () => [mul(4 * a, exp(-2))],
      min: () => [num(0)],
      low: 0,
      high: 4,
    });
  },
);

const TURN = "$0 \\lt x \\lt 2\\pi$";
const trigPeaks = extreme(
  "calc2-extrema-trig",
  "삼각함수가 있는 함수의 극값",
  "도함수가 0이 되는 x의 값을 모두 찾아 부호가 바뀌는지 살핍니다.",
  () => range(0, 10).flatMap((mode) => [1, 2, 3, 4].map((k) => [mode, k])),
  ([mode, k]) => {
    const [S, K] = [sin(X), cos(X)];
    const [s2, s3] = [root(2), root(3)];
    const at = (n: number, d: number, tail: E) =>
      add(pi(k * n, d), mul(k, tail));
    const two = (f: E, max: E, min: E) =>
      peakView({
        f,
        max: () => [max],
        min: () => [min],
        low: 0,
        high: 2 * Math.PI,
        domain: TURN,
      });
    const x = mul(k, X);
    switch (mode) {
      case 0:
        return two(sub(x, mul(2 * k, S)), at(5, 3, s3), at(1, 3, mul(-1, s3)));
      case 1:
        return two(add(x, mul(2 * k, S)), at(2, 3, s3), at(4, 3, mul(-1, s3)));
      case 2:
        return two(add(x, mul(2 * k, K)), at(1, 6, s3), at(5, 6, mul(-1, s3)));
      case 3:
        return two(sub(x, mul(2 * k, K)), at(7, 6, s3), at(11, 6, mul(-1, s3)));
      case 4:
        return two(add(x, mul(k, s2, S)), at(3, 4, num(1)), at(5, 4, num(-1)));
      case 5:
        return two(add(x, mul(k, s2, K)), at(1, 4, num(1)), at(3, 4, num(-1)));
      case 6:
        return two(add(mul(k, S), mul(k, K)), mul(k, s2), mul(-k, s2));
      case 7:
        return two(sub(mul(k, S), mul(k, K)), mul(k, s2), mul(-k, s2));
      case 8:
        return two(add(mul(k, s3, S), mul(k, K)), num(2 * k), num(-2 * k));
      case 9:
        return two(
          mul(k, exp(X), S),
          mul(num(k, 2), s2, exp(pi(3, 4))),
          mul(num(-k, 2), s2, exp(pi(7, 4))),
        );
      default:
        return two(
          mul(k, S, add(1, K)),
          mul(num(3 * k, 4), s3),
          mul(num(-3 * k, 4), s3),
        );
    }
  },
);

const AB = named("a", "b");
const peakConstants = extreme(
  "calc2-extrema-constants",
  "극값으로 미지수 구하기",
  "극값을 갖는 점에서 미분계수가 0이고 함숫값이 극값과 같습니다.",
  () => [
    ...[1, 2, 3, -1, -2].flatMap((p) =>
      nonzero(6)
        .map((h) => 2 * h)
        .filter((q) => q % p === 0 && thin(1, 0, p, q))
        .map((q) => [0, p, q]),
    ),
    ...range(-6, 6)
      // -1 이면 로그 항이 사라진다.
      .filter((q) => q !== -3 && q !== -1)
      .map((q) => [1, 1, q]),
    ...range(-2, 3).flatMap((p) =>
      nonzero(5)
        .filter((q) => q !== 2 && thin(1, 2, p, q))
        .map((q) => [2, p, q]),
    ),
    ...nonzero(3).flatMap((p) => nonzero(3).map((q) => [3, p, q])),
  ],
  ([mode, p, q]) => {
    const text = (t: boolean) =>
      mode === 0
        ? t
          ? "f(x)=ax + \\frac{b}{x}"
          : "f(x)=ax + b/x"
        : mode === 1
          ? t
            ? "f(x)=a\\ln{x} + x^{2} + bx"
            : "f(x)=a ln x + x^2 + bx"
          : mode === 2
            ? t
              ? "f(x)=\\left(x^{2} + ax + b\\right)e^{x}"
              : "f(x)=(x^2 + ax + b)e^x"
            : t
              ? "f(x)=\\frac{ax + b}{x^{2} + 1}"
              : "f(x)=(ax + b)/(x^2 + 1)";
    const f = (a: number, b: number) => (x: number) =>
      mode === 0
        ? a * x + b / x
        : mode === 1
          ? a * Math.log(x) + x * x + b * x
          : mode === 2
            ? (x * x + a * x + b) * Math.exp(x)
            : (a * x + b) / (x * x + 1);
    const given = mode === 2 ? mul(q, exp(p)) : num(q);
    return {
      ask: `함수 $f(x)$가 $x=${p}$에서 극값 $${show(given, true)}$${particle(q, given)} 가질 때, 상수 $a$, $b$의 값을 구하시오.`,
      body: text,
      answer() {
        if (mode === 0) return AB.write(num(q, 2 * p), num(p * q, 2));
        if (mode === 1) return AB.write(-2 - (q - 1), q - 1);
        if (mode === 2) {
          const a = -q - 2 * p;
          return AB.write(a, q - p * p - a * p);
        }
        return AB.write(2 * p * q, q * (1 - p * p));
      },
      check(answer) {
        const v = AB.read(answer)?.map((e) => value(e));
        if (!v) return false;
        const g = f(v[0], v[1]);
        return (
          nearly(g(p), value(given), 1e-9) &&
          Math.abs(differ(g, p)) < 1e-6 * Math.max(1, Math.abs(value(given))) &&
          Math.abs(differ2(g, p)) > 1e-4
        );
      },
    };
  },
);
/** «값»을 숨은 목적어로 읽어 조사를 맞춘다: 2를 · 3을 · e를. */
function particle(n: number, e: E): string {
  const s = show(e, false);
  // 이의 제곱 · 이
  if (/\^\d+$/.test(s)) return "을";
  if (s.endsWith("e")) return "를";
  return [0, 1, 3, 6, 7, 8].includes(Math.abs(n) % 10) ? "을" : "를";
}

const closed = (low: number, high: number, d = 1): Piece => [
  point(low, d),
  true,
  point(high, d),
  true,
];
const open = (low: number, high: number): Piece => [
  point(low),
  false,
  point(high),
  false,
];
const below = (n: number, inside: boolean): Piece => [
  null,
  false,
  point(n),
  inside,
];
const above = (n: number, inside: boolean): Piece => [
  point(n),
  inside,
  null,
  false,
];
const peakCondition = extreme(
  "calc2-extrema-condition",
  "극값이나 증가·감소의 조건으로 상수의 범위 구하기",
  "도함수의 부호가 바뀌는지, 항상 일정한지 살핍니다.",
  () => [
    ...[1, 2, 3, 4].flatMap((s) => [0, 1].map((has) => [0, s, has])),
    ...[1, 2, 3, 4, 5, 6, 7].flatMap((k) =>
      [0, 1, 2, 3].map((has) => [1, k, has]),
    ),
    ...[1, 2, 3, 4].flatMap((s) => [0, 1].map((has) => [2, s, has])),
    ...[1, 2, 3, 4, 6].flatMap((s) => [2, 3].map((has) => [3, s, has])),
    ...[1, 2, 3, 4, 5, 6].flatMap((k) => [2, 3].map((has) => [4, k, has])),
  ],
  // has 0: 갖지 않는다 · 1: 갖는다 · 2: 실수 전체에서 증가 · 3: 감소
  ([mode, s, has]) => {
    const body = (t: boolean) =>
      mode === 0
        ? `f(x)=${t ? `\\left(x^{2} + ax + ${1 + s * s}\\right)e^{x}` : `(x^2 + ax + ${1 + s * s})e^x`}`
        : mode === 1
          ? `f(x)=ax + ${show(mul(s, sin(X)), t)}`
          : mode === 2
            ? `f(x)=${t ? "x^{2}" : "x^2"} + ax + ${show(mul(2 * s * s, ln(X)), t)}`
            : mode === 3
              ? `f(x)=ax + ${show(ln(quad(1, 0, s * s)), t)}`
              : `f(x)=ax + ${show(mul(s, cos(X)), t)}`;
    const pieces = (): Piece[] => {
      if (mode === 0)
        return has
          ? [below(-2 * s, false), above(2 * s, false)]
          : [closed(-2 * s, 2 * s)];
      if (mode === 2)
        return has ? [below(-4 * s, false)] : [above(-4 * s, true)];
      if (mode === 3)
        return has === 2
          ? [[point(1, s), true, null, false]]
          : [[null, false, point(-1, s), true]];
      if (has === 1) return [open(-s, s)];
      if (has === 2) return [above(s, true)];
      if (has === 3) return [below(-s, true)];
      return [below(-s, true), above(s, true)];
    };
    return {
      ask:
        has === 0
          ? "다음 함수가 극값을 갖지 않도록 하는 실수 $a$의 값의 범위를 구하시오."
          : has === 1
            ? "다음 함수가 극값을 갖도록 하는 실수 $a$의 값의 범위를 구하시오."
            : `다음 함수가 실수 전체의 집합에서 ${has === 2 ? "증가" : "감소"}하도록 하는 실수 $a$의 값의 범위를 구하시오.`,
      body,
      answer: () => rangeAnswer(pieces(), "a"),
      check: (answer) =>
        agreesOnLine(
          answer,
          (n, m) => {
            const a = n / m;
            // 도함수를 촘촘히 훑어 부호가 바뀌는지 본다.
            let [up, down] = [false, false];
            const see = (v: number) => {
              if (v > 1e-9) up = true;
              if (v < -1e-9) down = true;
            };
            if (mode === 0) {
              // x² + (a + 2)x + a + 1 + s² 의 최솟값은 꼭짓점에 있다.
              const x = -(a + 2) / 2;
              see(x * x + (a + 2) * x + a + 1 + s * s);
              see(1);
            } else if (mode === 2) {
              for (const x of [s, 1e-3, 1e3]) see(2 * x + a + (2 * s * s) / x);
              if (a < 0) see(-a / 2 + a + (8 * s * s) / -a);
            } else if (mode === 3) {
              for (const x of [s, -s, 0, 1, -1, 1e6])
                see(a + (2 * x) / (x * x + s * s));
            } else {
              for (let k = 0; k < 8; k++)
                see(
                  a +
                    s *
                      (mode === 1
                        ? Math.cos((k * Math.PI) / 4)
                        : -Math.sin((k * Math.PI) / 4)),
                );
            }
            const changes = up && down;
            return has === 0
              ? !changes
              : has === 1
                ? changes
                : has === 2
                  ? !down
                  : !up;
          },
          { name: "a" },
        ),
    };
  },
);

const signView = (
  ask: string,
  f: E,
  pieces: () => Piece[],
  truth: (x: number) => boolean | null,
  domain: "all" | "positive" = "all",
): View => ({
  ask,
  body: (t) => `f(x)=${show(f, t)}`,
  answer: () => rangeAnswer(pieces()),
  check: (answer) =>
    agreesOnLine(answer, (n, m) => {
      const x = n / m;
      if (domain === "positive" && x <= 0) return false;
      return truth(x) ?? false;
    }),
});
const monotone = extreme(
  "calc2-monotone-interval",
  "증가 또는 감소하는 구간",
  "도함수의 부호를 조사합니다. 답에는 양 끝점을 포함했고, 빼고 적어도 맞습니다.",
  () =>
    [
      ...[1, 2, 3, 4, 5].flatMap((s) =>
        [1, 2, 3, -1, -2].map((a) => [0, a, s]),
      ),
      ...range(-4, 3).flatMap((u) =>
        range(u + 1, 4)
          .filter((v) => thin(1, u, v))
          .flatMap((v) => [
            [1, u, v],
            [2, u, v],
          ]),
      ),
      ...[1, 2, 3, 4].flatMap((u) =>
        [2, 3, 4, 5, 6].filter((v) => v > u).map((v) => [3, u, v]),
      ),
    ]
      // 두 수 사이인 구간과 그 바깥인 구간을 반씩 묻는다.
      .flatMap((v) => [0, 1].map((out) => [...v, out]))
      .filter((v) => thin(2, ...v)),
  ([mode, u, v, out]) => {
    const [f, piece, inner]: readonly [E, Piece, boolean] =
      mode === 0
        ? [over(mul(u, X), quad(1, 0, v * v)), closed(-v, v), u > 0]
        : mode === 1
          ? [
              mul(quad(1, -(u + v) - 2, u * v + u + v + 2), exp(X)),
              closed(u, v),
              false,
            ]
          : mode === 2
            ? [
                mul(quad(1, 2 - u - v, u * v + 2 - u - v), exp(mul(-1, X))),
                closed(u, v),
                true,
              ]
            : [
                add(pow(X, 2), mul(-2 * (u + v), X), mul(2 * u * v, ln(X))),
                closed(u, v),
                false,
              ];
    const grows = inner !== (out === 1);
    const s = mode === 0 ? v : 0;
    const pieces = (): Piece[] =>
      !out
        ? [piece]
        : mode === 3
          ? [[point(0), false, point(u), true], above(v, true)]
          : outside(mode === 0 ? -s : u, v, true);
    return signView(
      `함수 $f(x)$가 ${grows ? "증가" : "감소"}하는 구간을 $x$의 값의 범위로 나타내시오.`,
      f,
      pieces,
      (x) => {
        // 지수가 큰 자리에서도 부호를 잃지 않게 e^x 를 걷어 낸 크기로 본다.
        const scale = mode === 1 ? Math.exp(-x) : mode === 2 ? Math.exp(x) : 1;
        const d = differ(of(f), x, 1e-4) * scale * (grows ? 1 : -1);
        return d > -1e-7;
      },
      mode === 3 ? "positive" : "all",
    );
  },
);

const inflection = extreme(
  "calc2-inflection-point",
  "변곡점의 좌표",
  "이계도함수의 부호가 바뀌는 점을 찾습니다.",
  () => [
    ...[1, 2, 3, -1, -2].flatMap((a) => [1, -1, 2, -2].map((b) => [0, a, b])),
    ...[1, 2, 3, 4].map((s) => [1, 1, s]),
    ...[1, 2, 3, 4].flatMap((a) => [1, 2, 3].map((s) => [2, 4 * a, s])),
    ...[1, 2].flatMap((s) => [-3, 0, 2, 5].map((c) => [3, s, c])),
    ...[1, 2, 3, -1].flatMap((a) => [
      [4, a, 0],
      [5, a, 0],
      [6, a, 0],
      [7, a, 0],
    ]),
    ...[1, 2, 3].map((s) => [8, s, 0]),
  ],
  ([mode, a, s]) => {
    const [f, points, low, high, domain]: readonly [
      E,
      () => (E | number)[],
      number,
      number,
      string?,
    ] =
      mode === 0 // a x e^(sx)
        ? [
            mul(a, X, exp(mul(s, X))),
            () => [num(-2, s), mul(num(-2 * a, s), exp(-2))],
            -6,
            6,
          ]
        : mode === 1 // ln(x² + s²)
          ? [
              ln(quad(1, 0, s * s)),
              () => [-s, ln(2 * s * s), s, ln(2 * s * s)],
              -15,
              15,
            ]
          : mode === 2 // a/(x² + 3s²)
            ? [
                over(a, quad(1, 0, 3 * s * s)),
                () => [-s, num(a, 4 * s * s), s, num(a, 4 * s * s)],
                -15,
                15,
              ]
            : mode === 3 // x⁴ − 6a²x² + s
              ? [
                  polynomial([1, 0, -6 * a * a, 0, s]),
                  () => [-a, s - 5 * a ** 4, a, s - 5 * a ** 4],
                  -6,
                  6,
                ]
              : mode === 4 // a x² ln x
                ? [
                    mul(a, pow(X, 2), ln(X)),
                    () => [exp(num(-3, 2)), mul(num(-3 * a, 2), exp(-3))],
                    0.02,
                    3,
                  ]
                : mode === 5 // a ln x/x
                  ? [
                      over(mul(a, ln(X)), X),
                      () => [
                        exp(num(3, 2)),
                        mul(num(3 * a, 2), exp(num(-3, 2))),
                      ],
                      0.3,
                      15,
                    ]
                  : mode === 6 // ax + sin x
                    ? [
                        add(mul(a, X), sin(X)),
                        () => [PI, mul(a, PI)],
                        0.01,
                        6.27,
                        TURN,
                      ]
                    : mode === 7 // a(ln x)²
                      ? [mul(a, pow(ln(X), 2)), () => [exp(1), a], 0.3, 12]
                      : // e^(−2s²x²)
                        [
                          exp(mul(-2 * a * a, pow(X, 2))),
                          () => [
                            num(-1, 2 * a),
                            exp(num(-1, 2)),
                            num(1, 2 * a),
                            exp(num(-1, 2)),
                          ],
                          -3,
                          3,
                        ];
    return {
      ask: `${domain ? `${domain}에서 ` : ""}다음 곡선의 변곡점의 좌표를 모두 구하시오.`,
      body: (t) => `y=${show(f, t)}`,
      answer: () => POINTS.write(...points()),
      check(answer) {
        const read = POINTS.read(answer)?.map((e) => value(e));
        if (!read || read.length % 2) return false;
        // 이계도함수의 부호가 바뀌는 자리를 이분법으로 찾는다.
        const g = (x: number) => differ2(of(f), x, 1e-3);
        const found: number[] = [];
        const h = (high - low) / 400.7;
        for (let i = 0; i < 400; i++) {
          let [l, r] = [low + h * i, low + h * (i + 1)];
          if (g(l) * g(r) >= 0 || Math.abs(g(l)) + Math.abs(g(r)) < 1e-7)
            continue;
          for (let k = 0; k < 40; k++) {
            const m = (l + r) / 2;
            if (g(l) * g(m) <= 0) r = m;
            else l = m;
          }
          found.push(l, value(f, l));
        }
        return sameList(read, found, 1e-5);
      },
    };
  },
);

/** 두 수 사이, 또는 그 바깥. */
const outside = (u: number, v: number, out: boolean): Piece[] =>
  out ? [below(u, true), above(v, true)] : [closed(u, v)];
const concave = extreme(
  "calc2-concavity-interval",
  "곡선이 위로 볼록하거나 아래로 볼록한 구간",
  "이계도함수의 부호를 조사합니다. 답에는 양 끝점을 포함했고, 빼고 적어도 맞습니다.",
  () => [
    ...[1, 2, 3, 4, 5].flatMap((s) => [0, 1].map((side) => [0, s, 0, side])),
    ...range(-4, 3).flatMap((u) =>
      range(u + 1, 4)
        .flatMap((v) => [0, 1].map((side) => [1, u, v, side]))
        .filter((v) => thin(2, ...v)),
    ),
    ...range(-3, 3).flatMap((u) =>
      range(u + 2, 4)
        .flatMap((v) => [0, 1].map((side) => [2, u, v, side]))
        .filter((v) => thin(2, ...v)),
    ),
    ...[1, 2, 3, 4, 5].flatMap((s) =>
      [1, 2].flatMap((a) => [0, 1].map((side) => [3, s, a, side])),
    ),
  ],
  // side 0: 아래로 볼록 · 1: 위로 볼록
  ([mode, u, v, side]) => {
    // 0: ln(x² + s²), 1: f'' = (x − u)(x − v)eˣ, 2: f'' = 12(x − u)(x − v), 3: a/(x² + 3s²)
    const q = -(u + v) - 4;
    const f =
      mode === 0
        ? ln(quad(1, 0, u * u))
        : mode === 1
          ? mul(quad(1, q, u * v - 2 * q - 2), exp(X))
          : mode === 2
            ? polynomial([1, -2 * (u + v), 6 * u * v, 0, 0])
            : over(v, quad(1, 0, 3 * u * u));
    const pieces = (): Piece[] =>
      mode === 0
        ? side
          ? [below(-u, true), above(u, true)]
          : [closed(-u, u)]
        : outside(mode === 3 ? -u : u, mode === 3 ? u : v, side === 0);
    return signView(
      `곡선 $y=f(x)$가 ${side ? "위로" : "아래로"} 볼록한 구간을 $x$의 값의 범위로 나타내시오.`,
      f,
      pieces,
      (x) => {
        const scale =
          mode === 1
            ? Math.exp(-x)
            : mode === 3
              ? (x * x + 3 * u * u) ** 3
              : mode === 0
                ? (x * x + u * u) ** 2
                : 1;
        const d = differ2(of(f), x, mode === 3 ? 2e-2 : 1e-2) * scale;
        const near = mode === 3 ? 2e-3 * v * u ** 2 : mode === 1 ? 1e-4 : 1e-3;
        return side ? d < near : d > -near;
      },
    );
  },
);

const inflectionConstants = extreme(
  "calc2-inflection-constants",
  "변곡점으로 미지수 구하기",
  "변곡점에서 이계도함수의 값이 0이고 곡선이 그 점을 지납니다.",
  () => [
    ...[1, 2, 3, -1, -2].flatMap((p) =>
      range(-6, 6)
        .filter((k) => thin(2, 0, p, k))
        .map((k) => [0, p, k * p]),
    ),
    ...nonzero(6).map((q) => [1, 1, q]),
    ...range(-3, 3).flatMap((p) => nonzero(3).map((a) => [2, p, a])),
  ],
  ([mode, p, q]) => {
    const text = (t: boolean) =>
      mode === 0
        ? t
          ? "y=x^{3} + ax^{2} + bx"
          : "y=x^3 + ax^2 + bx"
        : mode === 1
          ? t
            ? "y=ax^{2} + b\\ln{x}"
            : "y=ax^2 + b ln x"
          : t
            ? "y=(ax + b)e^{x}"
            : "y=(ax + b)e^x";
    const y = mode === 2 ? mul(-2 * q, exp(p)) : num(q);
    const f = (a: number, b: number) => (x: number) =>
      mode === 0
        ? x ** 3 + a * x * x + b * x
        : mode === 1
          ? a * x * x + b * Math.log(x)
          : (a * x + b) * Math.exp(x);
    return {
      ask: `다음 곡선의 변곡점의 좌표가 $${pointText(String(p), show(y, true), true)}$일 때, 상수 $a$, $b$의 값을 구하시오.`,
      body: text,
      answer: () =>
        mode === 0
          ? AB.write(-3 * p, num(q - p ** 3 + 3 * p ** 3, p))
          : mode === 1
            ? AB.write(q, 2 * q)
            : AB.write(q, -q * (p + 2)),
      check(answer) {
        const v = AB.read(answer)?.map((e) => value(e));
        if (!v) return false;
        const g = f(v[0], v[1]);
        const d = (x: number) => differ2(g, x, 2e-3);
        return (
          nearly(g(p), value(y), 1e-9) &&
          Math.abs(d(p)) < 1e-5 * Math.max(1, Math.abs(value(y))) &&
          d(p - 0.1) * d(p + 0.1) < 0
        );
      },
    };
  },
);

const RANGE_ENDS = labels("최댓값", "최솟값");
const largest = extreme(
  "calc2-maximum-minimum",
  "닫힌구간에서의 최댓값과 최솟값",
  "극값과 양 끝의 함숫값을 비교합니다.",
  () => [
    ...[1, 2, 3].flatMap((a) =>
      [
        [0, 2],
        [0, 3],
        [-1, 1],
        [-1, 2],
        [0, 1],
      ].map(([l, h]) => [0, a, l, h]),
    ),
    ...[1, 2, 3].flatMap((a) =>
      [
        [-2, 0],
        [-2, 1],
        [-3, 0],
        [-1, 1],
        [-3, 1],
      ].map(([l, h]) => [1, a, l, h]),
    ),
    ...[1, 2, 3, 4, 5, 6].flatMap((r) => [1, 2].map((a) => [2, a, r, 0])),
    ...[1, 2, 3].flatMap((s) =>
      [
        [1, 4],
        [1, 6],
        [2, 6],
        [1, 9],
        [2, 4],
        [2, 9],
        [1, 3],
      ]
        .filter(([l, h]) => l < s && s < h)
        .flatMap(([l, h]) => [1, 2, 3].map((a) => [3, a * 10 + s, l, h])),
    ),
    ...[1, 2, 3, 4].flatMap((a) =>
      [
        [0, 2],
        [0, 3],
        [-1, 2],
      ].map(([l, h]) => [4, a, l, h]),
    ),
    ...[1, 2, 3].flatMap((a) =>
      [
        [0, 1],
        [0, 2],
        [1, 2],
      ].map(([l, h]) => [5, a, l, h]),
    ),
    ...[1, 2, 3].flatMap((a) => [
      [6, a, 0, 1],
      [7, a, 0, 1],
      [8, a, 0, 1],
      [9, a, 0, 1],
    ]),
  ],
  ([mode, a, l, h]) => {
    const s = a % 10;
    const m = Math.floor(a / 10);
    const [f, low, high, list]: readonly [E, E, E, () => E[]] =
      mode === 0 // a x e⁻ˣ
        ? [
            mul(a, X, exp(mul(-1, X))),
            num(l),
            num(h),
            () =>
              [1, l, h].filter((x) => x <= h).map((x) => mul(a * x, exp(-x))),
          ]
        : mode === 1 // a x eˣ
          ? [
              mul(a, X, exp(X)),
              num(l),
              num(h),
              () => [-1, l, h].map((x) => mul(a * x, exp(x))),
            ]
          : mode === 2 // a x√(r² − x²)
            ? [
                mul(a, X, root(ordered(l * l, mul(-1, pow(X, 2))))),
                num(-l),
                num(l),
                () => [num(a * l * l, 2), num(-a * l * l, 2)],
              ]
            : mode === 3 // m(x + s²/x)
              ? [
                  add(mul(m, X), over(m * s * s, X)),
                  num(l),
                  num(h),
                  () => [s, l, h].map((x) => num(m * (x * x + s * s), x)),
                ]
              : mode === 4 // eˣ − ... a(eˣ − x)
                ? [
                    sub(mul(a, exp(X)), mul(a, X)),
                    num(l),
                    num(h),
                    () => [0, l, h].map((x) => sub(mul(a, exp(x)), a * x)),
                  ]
                : mode === 5 // a ln x/x
                  ? [
                      over(mul(a, ln(X)), X),
                      exp(l),
                      exp(h),
                      () => [1, l, h].map((x) => mul(a * x, exp(-x))),
                    ]
                  : mode === 6 // a(x + 2 cos x), [0, π]
                    ? [
                        add(mul(a, X), mul(2 * a, cos(X))),
                        num(0),
                        PI,
                        () => [
                          num(2 * a),
                          add(pi(a), -2 * a),
                          add(pi(a, 6), mul(a, root(3))),
                          sub(pi(5 * a, 6), mul(a, root(3))),
                        ],
                      ]
                    : mode === 7 // a(x − 2 sin x), [0, π]
                      ? [
                          sub(mul(a, X), mul(2 * a, sin(X))),
                          num(0),
                          PI,
                          () => [num(0), pi(a), sub(pi(a, 3), mul(a, root(3)))],
                        ]
                      : mode === 8 // a(sin x + cos x), [0, π]
                        ? [
                            add(mul(a, sin(X)), mul(a, cos(X))),
                            num(0),
                            PI,
                            () => [num(a), num(-a), mul(a, root(2))],
                          ]
                        : [
                            mul(a, sin(X), add(1, cos(X))),
                            num(0),
                            mul(2, PI),
                            () => [
                              num(0),
                              mul(num(3 * a, 4), root(3)),
                              mul(num(-3 * a, 4), root(3)),
                            ],
                          ];
    return {
      ask: `닫힌구간 $${
        mode > 4 && mode !== 5
          ? `\\left[${show(low, true)},\\ ${show(high, true)}\\right]`
          : `[${show(low, true)}, ${show(high, true)}]`
      }$에서 함수 $f(x)$의 최댓값과 최솟값을 구하시오.`,
      body: (t) => `f(x)=${show(f, t)}`,
      answer() {
        const sorted = list()
          .map((e) => [value(e), e] as const)
          .sort((p, r) => p[0] - r[0]);
        return RANGE_ENDS.write(sorted.at(-1)![1], sorted[0][1]);
      },
      check(answer) {
        const v = RANGE_ENDS.read(answer)?.map((e) => value(e));
        const [p, r] = [value(low), value(high)];
        return (
          v !== undefined &&
          Math.abs(v[0] - best(of(f), p, r, 1)) < 1e-5 &&
          Math.abs(v[1] - best(of(f), p, r, -1)) < 1e-5
        );
      },
    };
  },
);

// ───────────────────────── 방정식과 부등식 ─────────────────────────

const GREATER = form(1, ([s], t) => `k ${t ? "\\gt" : "＞"} ${s}`);
const LESS = form(1, ([s], t) => `k ${t ? "\\lt" : "＜"} ${s}`);
const BETWEEN = form(2, ([a, b], t) =>
  t ? `${a} \\lt k \\lt ${b}` : `${a} ＜ k ＜ ${b}`,
);
type Roots = {
  f: E;
  count: number;
  low: E | null;
  high: E | null;
  /** 근을 셀 자리들. */
  places: readonly number[];
};
const grid = (low: number, high: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => low + ((high - low) * i) / n);
const WIDE = grid(-60, 12, 3001);
const WIDE_BACK = grid(-12, 60, 3001);
const LOGGED = once(() => grid(-14, 14, 3001).map((x) => Math.exp(x)));
const rootsOf = ([mode, a, b]: readonly number[]): Roots => {
  const e = exp(X);
  switch (mode) {
    case 0: // a eˣ − bx = k
      return {
        f: sub(mul(a, e), mul(b, X)),
        count: 2,
        low: sub(b, mul(b, ln(num(b, a)))),
        high: null,
        places: WIDE,
      };
    case 1: // a ln x − bx = k
      return {
        f: sub(mul(a, ln(X)), mul(b, X)),
        count: 2,
        low: null,
        high: sub(mul(a, ln(num(a, b))), a),
        places: LOGGED(),
      };
    case 2: // a ln x/xⁿ = k
      return {
        f: over(mul(a, ln(X)), pow(X, b)),
        count: 2,
        low: num(0),
        high: mul(num(a, b), exp(-1)),
        places: LOGGED(),
      };
    case 3: // a(x + b)eˣ = k
      return {
        f: mul(line(a, a * b), e),
        count: 2,
        low: mul(-a, exp(-b - 1)),
        high: num(0),
        places: WIDE,
      };
    case 4: // a x²e⁻ˣ = k
      return {
        f: mul(a, pow(X, 2), exp(mul(-1, X))),
        count: 3,
        low: num(0),
        high: mul(4 * a, exp(-2)),
        places: WIDE_BACK,
      };
    case 5: {
      // f' = (x − u)(x − v)eˣ, 극솟값이 0 이하
      const p = -(a + b) - 2;
      return {
        f: mul(quad(1, p, a * b - p), e),
        count: 3,
        low: num(0),
        high: mul(b - a + 2, exp(a)),
        places: WIDE,
      };
    }
    default: // a xⁿ ln x = k
      return {
        f: mul(a, pow(X, b), ln(X)),
        count: 2,
        low: mul(num(-a, b), exp(-1)),
        high: num(0),
        places: LOGGED(),
      };
  }
};
/** 그래프의 끝을 아는 데 필요한 극한. */
const hintOf = ([mode, , b]: readonly number[]): string => {
  const e = exp(X);
  const given: Readonly<Record<number, readonly [string, E]>> = {
    2: ["\\infty", over(ln(X), pow(X, b))],
    3: ["-\\infty", mul(X, e)],
    4: ["\\infty", mul(pow(X, 2), exp(mul(-1, X)))],
    5: ["-\\infty", mul(pow(X, 2), e)],
    6: ["0+", mul(pow(X, b), ln(X))],
  };
  const row = given[mode];
  return row
    ? ` (단, $\\lim_{x \\to ${row[0]}}{${show(row[1], true)}}=0$)`
    : "";
};
const crossings = (values: readonly number[], k: number) =>
  values.filter((y, i) => i > 0 && values[i - 1] < k !== y < k).length;
/** 그래프와 직선 y = k 가 만나는 점의 개수. 극값과 같은 k 는 넣지 않는다. */
const meetings = (v: readonly number[], k: number): number => {
  const { low, high, count } = rootsOf(v);
  const [a, b] = [low ? value(low) : -Infinity, high ? value(high) : Infinity];
  if (v[0] === 4) return k < 0 ? 0 : k < b ? 3 : 1;
  if (k > a && k < b) return count;
  // 0 에 가까워지는 쪽 너머에는 한 번 만난다.
  const beyond =
    v[0] === 2 ? k <= a : v[0] === 3 || v[0] === 6 ? k >= b : false;
  return beyond ? 1 : 0;
};
const COUNT_ROWS: () => number[][] = once(() =>
  [
    ...[1, 2, 3].flatMap((a) => [1, 2, 3, 4, 5].map((b) => [0, a, b])),
    ...[1, 2, 3, 4].flatMap((a) => [1, 2, 3].map((b) => [1, a, b])),
    ...[1, 3, 6].flatMap((a) => [1, 2].map((b) => [2, a, b])),
    ...[1, 2, 3].flatMap((a) => [-3, -2, -1, 0].map((b) => [3, a, b])),
    ...[1, 2, 4, 6].map((a) => [4, a, 0]),
    ...[1, 3, 6].flatMap((a) => [1, 2].map((n) => [6, a, n])),
  ].flatMap((v) =>
    range(-4, 6)
      .filter((k) => {
        const { low, high } = rootsOf(v);
        const ends = [low, high].filter((e) => e !== null).map((e) => value(e));
        return (
          // 극값이 k 에 너무 가까우면 견주기 어렵다.
          ends.every((y) => Math.abs(y - k) > 0.08 || (k === 0 && y === 0)) &&
          !(v[0] === 4 && k === 0) &&
          thin([5, 5, 2, 2][meetings(v, k)], ...v, k)
        );
      })
      .map((k) => [...v, k]),
  ),
);
const rootNumber = equation(
  "calc2-equation-root-number",
  "방정식의 서로 다른 실근의 개수",
  "증가와 감소를 조사해 그래프를 그리고 직선과 만나는 점의 개수를 셉니다.",
  COUNT_ROWS,
  (v) => {
    const { f, places } = rootsOf(v);
    const k = v[3];
    return {
      ask: `다음 방정식의 서로 다른 실근의 개수를 구하시오.${hintOf(v)}`,
      body: (t) => `${show(f, t)}=${k}`,
      answer: () => valueAnswer(meetings(v, k)),
      check: (answer) => amount(answer) === crossings(places.map(of(f)), k),
    };
  },
);
const rootCount = equation(
  "calc2-equation-root-count",
  "실근의 개수로 상수의 범위 구하기",
  "그래프와 x축에 평행한 직선이 만나는 점의 개수를 살핍니다.",
  () => [
    ...[1, 2, 3].flatMap((a) => [1, 2, 3, 4, 5].map((b) => [0, a, b])),
    ...[1, 2, 3, 4].flatMap((a) => [1, 2, 3].map((b) => [1, a, b])),
    ...[1, 2, 3, 4].flatMap((a) => [1, 2].map((b) => [2, a, b])),
    ...[1, 2, 3].flatMap((a) => [-3, -2, -1, 0, 1, 2].map((b) => [3, a, b])),
    ...[1, 2, 3, 4, 5].map((a) => [4, a, 0]),
    ...range(-2, 1).flatMap((u) => range(u + 2, 3).map((v) => [5, u, v])),
    ...[1, 2, 3, 4].flatMap((a) => [1, 2, 3].map((n) => [6, a, n])),
  ],
  (v) => {
    const { f, count, low, high, places } = rootsOf(v);
    return {
      ask: `다음 방정식이 서로 다른 ${count === 2 ? "두" : "세"} 실근을 갖도록 하는 실수 $k$의 값의 범위를 구하시오.${hintOf(v)}`,
      body: (t) => `${show(f, t)}=k`,
      answer: () =>
        low && high
          ? BETWEEN.write(low, high)
          : low
            ? GREATER.write(low)
            : LESS.write(high!),
      check(answer) {
        const both = BETWEEN.read(answer)?.map((e) => value(e));
        const from =
          both?.[0] ?? (GREATER.read(answer) ?? []).map((e) => value(e))[0];
        const to =
          both?.[1] ?? (LESS.read(answer) ?? []).map((e) => value(e))[0];
        if (from === undefined && to === undefined) return false;
        const values = places.map(of(f));
        const width = from !== undefined && to !== undefined ? to - from : 1;
        const inside = [0.02, 0.3, 0.6, 0.97].map((r) =>
          from !== undefined ? from + r * width : to! - r * width,
        );
        const beyond = [
          ...(from !== undefined
            ? [from - 0.02 * width, from - 0.8 * width]
            : []),
          ...(to !== undefined ? [to + 0.02 * width, to + 0.8 * width] : []),
        ];
        return (
          width > 0 &&
          inside.every((k) => crossings(values, k) === count) &&
          beyond.every((k) => crossings(values, k) !== count)
        );
      },
    };
  },
);

const inequality = equation(
  "calc2-inequality-constant",
  "부등식이 항상 성립할 조건",
  "함수의 최솟값이나 최댓값과 상수를 비교합니다.",
  () => [
    ...[1, 2, 3].flatMap((a) => [1, 2, 3, 4, 5].map((b) => [0, a, b])),
    ...[1, 2, 3].flatMap((a) => [1, 2, 3, 4, 5].map((b) => [1, a, b])),
    ...[1, 2, 3, 4].flatMap((a) => [1, 2, 3].map((n) => [2, a, n])),
    ...[1, 2, 3, 4].flatMap((a) => [1, 2, 3].map((n) => [3, a, n])),
    ...[1, 2, 3, 4].flatMap((a) => [1, 2, 3].map((n) => [4, a, n])),
    ...[1, 2, 3, 4].flatMap((a) => [1, 2, 3].map((n) => [5, a, n])),
  ],
  ([mode, a, n]) => {
    const [L, xn] = [ln(X), pow(X, n)];
    // [왼쪽, 오른쪽, k 의 경계, 최대(1) · 최소(−1), 차 ≥ 0]
    const rows: readonly [
      left: (t: boolean) => string,
      right: (t: boolean) => string,
      k: () => E,
      kind: 1 | -1,
      gap: (k: number, x: number) => number,
      real: boolean,
    ] =
      mode === 0
        ? [
            (t) => show(sub(mul(a, exp(X)), mul(n, X)), t),
            () => "k",
            () => sub(n, mul(n, ln(num(n, a)))),
            1,
            (k, x) => a * Math.exp(x) - n * x - k,
            true,
          ]
        : mode === 1
          ? [
              (t) => show(sub(mul(a, X), mul(n, L)), t),
              () => "k",
              () => sub(n, mul(n, ln(num(n, a)))),
              1,
              (k, x) => a * x - n * Math.log(x) - k,
              false,
            ]
          : mode === 2
            ? [
                (t) => show(mul(a, xn), t),
                (t) => (t ? "k\\ln{x}" : "k ln x"),
                () => mul(a * n, exp(1)),
                1,
                (k, x) => a * x ** n - k * Math.log(x),
                false,
              ]
            : mode === 3
              ? [
                  (t) => show(mul(a, exp(X)), t),
                  (t) => `k${show(xn, t)}`,
                  () => mul(num(a, n ** n), exp(n)),
                  1,
                  (k, x) => a * Math.exp(x) - k * x ** n,
                  false,
                ]
              : mode === 4
                ? [
                    (t) => `k${show(xn, t)}`,
                    (t) => show(mul(a, L), t),
                    () => mul(num(a, n), exp(-1)),
                    -1,
                    (k, x) => k * x ** n - a * Math.log(x),
                    false,
                  ]
                : [
                    (t) => show(mul(a, xn, L), t),
                    () => "k",
                    () => mul(num(-a, n), exp(-1)),
                    1,
                    (k, x) => a * x ** n * Math.log(x) - k,
                    false,
                  ];
    const [left, right, k, kind, gap, real] = rows;
    return {
      ask: `${real ? "모든 실수 $x$" : "$x \\gt 0$인 모든 실수 $x$"}에 대하여 다음 부등식이 성립하도록 하는 실수 $k$의 ${kind > 0 ? "최댓값" : "최솟값"}을 구하시오.`,
      body: (t) => `${left(t)} ${t ? "\\ge" : "≥"} ${right(t)}`,
      answer: () => valueAnswer(k()),
      check(answer) {
        const v = amount(answer);
        if (!Number.isFinite(v)) return false;
        const places = real ? grid(-20, 8, 4001) : LOGGED();
        const holds = (k: number) => places.every((x) => gap(k, x) >= -1e-12);
        const step = Math.max(1e-3, Math.abs(v) * 1e-3);
        return holds(v - kind * step) && !holds(v + kind * step);
      },
    };
  },
);

// ───────────────────────── 속도와 가속도 ─────────────────────────

const atT = (e: E) => (s: number) => value(e, [NaN, NaN, s]);
const PAIR = labels("속도", "가속도");
const straight = motion(
  "calc2-motion-line",
  "수직선 위를 움직이는 점의 속도와 가속도",
  "위치를 한 번 미분하면 속도, 두 번 미분하면 가속도입니다.",
  () => [
    ...[1, 2, 3].flatMap((a) =>
      [1, 2, -1].flatMap((b) =>
        [0, 1, 2]
          .filter((k) => thin(1, 0, a, b, k))
          .map((k) => [0, a, b, 3 - a, k]),
      ),
    ),
    ...[2, 3, 4, 6].flatMap((a) =>
      [1, 2, 3].flatMap((b) =>
        [1, 2, 3, 5]
          .filter((k) => thin(2, 1, a, b, k))
          .map((k) => [1, a, b, 0, k]),
      ),
    ),
    ...[1, 2, 3, 4].flatMap((a) =>
      [1, 2].flatMap((n) => [6, 4, 3, 2, 1].map((d) => [2, a, n, 0, d])),
    ),
    ...[1, 2, 3, 4].flatMap((a) =>
      [1, 2].flatMap((n) =>
        [6, 4, 3, 2, 1]
          .filter((d) => thin(2, 3, a, n, d))
          .map((d) => [3, a, n, 0, d]),
      ),
    ),
  ],
  ([mode, a, b, c, k]) => {
    // 0: a e^(bt) + ct, 1: a ln(t + b) , 2: a sin(bt), 3: a cos(bt)
    const x =
      mode === 0
        ? add(mul(a, exp(mul(b, T))), mul(c, T))
        : mode === 1
          ? mul(a, ln(line(1, b, T)))
          : mode === 2
            ? mul(a, sin(mul(b, T)))
            : mul(a, cos(mul(b, T)));
    // 삼각함수에서는 bt = π/k
    const place = mode < 2 ? num(k) : pi(1, b * k);
    const [S, K] = [ANGLE[k]?.[0] ?? num(0), ANGLE[k]?.[1] ?? num(0)];
    return {
      ask: `수직선 위를 움직이는 점 $\\mathrm{P}$의 시각 $t$에서의 위치 $x$가 다음과 같을 때, 시각 $t=${show(place, true)}$에서의 속도와 가속도를 구하시오.`,
      body: (t) => `x=${show(x, t)}`,
      answer: () =>
        mode === 0
          ? PAIR.write(
              add(mul(a * b, exp(b * k)), c),
              mul(a * b * b, exp(b * k)),
            )
          : mode === 1
            ? PAIR.write(num(a, k + b), num(-a, (k + b) ** 2))
            : mode === 2
              ? PAIR.write(mul(a * b, K), mul(-a * b * b, S))
              : PAIR.write(mul(-a * b, S), mul(-a * b * b, K)),
      check(answer) {
        const v = PAIR.read(answer)?.map((e) => value(e));
        const s = value(place);
        return (
          v !== undefined &&
          nearly(v[0], differ(atT(x), s), 1e-7) &&
          nearly(v[1], differ2(atT(x), s), 1e-5)
        );
      },
    };
  },
);
/** π/k 의 사인과 코사인. */
const ANGLE: Record<number, readonly [E, E]> = {
  6: [num(1, 2), surdOf(0, 1, 3, 2)],
  4: [surdOf(0, 1, 2, 2), surdOf(0, 1, 2, 2)],
  3: [surdOf(0, 1, 3, 2), num(1, 2)],
  2: [num(1), num(0)],
  1: [num(0), num(-1)],
};

const TIMES = form(null, (parts, t) =>
  parts
    .map((s) => (t ? `{t=${s}}` : `t=${s}`))
    .join(t ? ",\\ \\allowbreak " : ", "),
);
const turning = motion(
  "calc2-motion-turning",
  "운동 방향을 바꾸는 시각",
  "속도가 0이 되면서 부호가 바뀌는 시각을 구합니다.",
  () => [
    ...[1, 2, 3].flatMap((a) =>
      [2, 3, 4, 5, 6, 7, 8, 9]
        .filter((b) => b > a && thin(1, 0, a, b))
        .map((b) => [0, a, b]),
    ),
    ...[1, 2, 3].flatMap((a) =>
      [2, 3, 4, 5, 6, 8].filter((b) => b > a).map((b) => [1, a, b]),
    ),
    ...[1, 2, 3, 4].flatMap((u) =>
      [2, 3, 4, 5, 6].filter((v) => v > u).map((v) => [2, u, v]),
    ),
    ...[1, 2, 3, 4].flatMap((u) =>
      [2, 3, 4, 5, 6].filter((v) => v > u).map((v) => [3, u, v]),
    ),
  ],
  ([mode, a, b]) => {
    // 0: a eᵗ − bt, 1: at − b ln(t + 1), 2: 속도 −(t − u)(t − v)e⁻ᵗ, 3: 속도 (t − u)(t − v)eᵗ
    const p = 2 - a - b;
    const r = -(a + b) - 2;
    const x =
      mode === 0
        ? sub(mul(a, exp(T)), mul(b, T))
        : mode === 1
          ? sub(mul(a, T), mul(b, ln(line(1, 1, T))))
          : mode === 2
            ? mul(quad(1, p, a * b + p, T), exp(mul(-1, T)))
            : mul(quad(1, r, a * b - r, T), exp(T));
    return {
      ask: "수직선 위를 움직이는 점 $\\mathrm{P}$의 시각 $t$에서의 위치 $x$가 다음과 같을 때, $t \\gt 0$에서 점 $\\mathrm{P}$가 운동 방향을 바꾸는 시각을 모두 구하시오.",
      body: (t) => `x=${show(x, t)}`,
      answer: () =>
        mode === 0
          ? TIMES.write(ln(num(b, a)))
          : mode === 1
            ? TIMES.write(num(b - a, a))
            : TIMES.write(a, b),
      check(answer) {
        const v = TIMES.read(answer)?.map((e) => value(e));
        const { max, min } = peaks(atT(x), 0, 14);
        const found = [...max, ...min].map((q) => q.x).sort((s, q) => s - q);
        return v !== undefined && sameList(v, found, 1e-4);
      },
    };
  },
);

/** 평면 위의 움직임: [x, y, 시각, 속력, 가속도의 크기] */
type Path = readonly [E, E, E, () => E, () => E];
const pathOf = ([mode, a, b, c, d, k]: readonly number[]): Path => {
  const size = (u: number, v: number) => root(u * u + v * v);
  switch (mode) {
    case 0: {
      // x = at² + bt, y = ct³ + dt
      return [
        quad(a, b, 0, T),
        polynomial([c, 0, d, 0], T),
        num(k),
        () => size(2 * a * k + b, 3 * c * k * k + d),
        () => size(2 * a, 6 * c * k),
      ];
    }
    case 1: {
      // x = a cos t, y = b sin t, t = π/k
      const [S, K] = ANGLE[k];
      const square = (e: E) => {
        const v = value(e) ** 2 * 4;
        return Math.round(v);
      };
      const [s, q] = [square(S), square(K)];
      return [
        mul(a, cos(T)),
        mul(b, sin(T)),
        pi(1, k),
        () => root(num(a * a * s + b * b * q, 4)),
        () => root(num(a * a * q + b * b * s, 4)),
      ];
    }
    case 2: {
      // x = a(t − sin t), y = a(1 − cos t), t = π/k: 속력 2a sin(t/2), 가속도 a
      const speed: Record<number, E> = {
        3: num(a),
        2: mul(a, root(2)),
        1: num(2 * a),
      };
      return [
        sub(mul(a, T), mul(a, sin(T))),
        sub(a, mul(a, cos(T))),
        pi(1, k),
        () => speed[k],
        () => num(a),
      ];
    }
    case 3: // a eᵗcos t, a eᵗ sin t
      return [
        mul(a, exp(T), cos(T)),
        mul(a, exp(T), sin(T)),
        num(k),
        () => mul(a, root(2), exp(k)),
        () => mul(2 * a, exp(k)),
      ];
    default: // x = a ln t, y = bt², t = k
      return [
        mul(a, ln(T)),
        mul(b, pow(T, 2)),
        num(k),
        () => root(num(a * a + 4 * b * b * k ** 4, k * k)),
        () => root(num(a * a + 4 * b * b * k ** 4, k ** 4)),
      ];
  }
};
const PATHS: number[][] = [
  ...[1, 2, -1].flatMap((a) =>
    [-2, 0, 1, 3].flatMap((b) =>
      [1, 2, 0].flatMap((c) =>
        [-3, -1, 1, 2, 4].flatMap((d) =>
          [1, 2]
            .filter(
              (k) =>
                (c !== 0 || d !== 0) &&
                2 * a * k + b !== 0 &&
                3 * c * k * k + d !== 0 &&
                thin(4, a, b, c, d, k),
            )
            .map((k) => [0, a, b, c, d, k]),
        ),
      ),
    ),
  ),
  ...[1, 2, 3, 4, 5].flatMap((a) =>
    [1, 2, 3, 4, 5].flatMap((b) =>
      [6, 4, 3]
        .filter((k) => a !== b && coprime(a, b) && thin(2, 1, a, b, k))
        .map((k) => [1, a, b, 0, 0, k]),
    ),
  ),
  ...[1, 2, 3, 4, 5].flatMap((a) => [3, 2, 1].map((k) => [2, a, 0, 0, 0, k])),
  ...[1, 2, 3].flatMap((a) => [1, 2, 3].map((k) => [3, a, 0, 0, 0, k])),
  ...[1, 2, 3, 4].flatMap((a) =>
    [1, 2, 3].flatMap((b) => [1, 2].map((k) => [4, a, b, 0, 0, k])),
  ),
];
const planeView = (v: readonly number[], accelerate: boolean): View => {
  const [x, y, place, speed, force] = pathOf(v);
  return {
    ask: `좌표평면 위를 움직이는 점 $\\mathrm{P}$의 시각 $t$에서의 위치 $(x, y)$가 다음과 같을 때, 시각 $t=${show(place, true)}$에서의 ${accelerate ? "가속도의 크기를" : "속력을"} 구하시오.`,
    body: (t) => listed([`x=${show(x, t)}`, `y=${show(y, t)}`], t),
    answer: () => valueAnswer(accelerate ? force() : speed()),
    check(answer) {
      const s = value(place);
      const d = accelerate ? differ2 : differ;
      return nearly(
        amount(answer),
        Math.hypot(d(atT(x), s), d(atT(y), s)),
        accelerate ? 1e-5 : 1e-7,
      );
    },
  };
};
const planeSpeed = motion(
  "calc2-motion-plane-speed",
  "평면 위를 움직이는 점의 속력",
  "두 방향의 속도의 제곱의 합에 제곱근을 취합니다.",
  PATHS,
  (v) => planeView(v, false),
);
const planeAcceleration = motion(
  "calc2-motion-plane-acceleration",
  "평면 위를 움직이는 점의 가속도의 크기",
  "두 방향의 가속도의 제곱의 합에 제곱근을 취합니다.",
  // 가속도의 크기가 시각과 상관없이 같은 것, 일차항만 다른 것은 하나씩만 둔다.
  () =>
    PATHS.filter(
      (v, i) =>
        (v[0] !== 2 || v[5] === 3) &&
        (v[0] !== 0 ||
          (v[3] !== 0 &&
            PATHS.findIndex(
              (w) =>
                w[0] === 0 && w[1] === v[1] && w[3] === v[3] && w[5] === v[5],
            ) === i)),
    ),
  (v) => planeView(v, true),
);

export const HIGH_DERIVATIVE_USE_DEFINITIONS: readonly ArithmeticV2Definition[] =
  [
    tangentAt,
    bySlope,
    fromOutside,
    pairOfTangents,
    byParameter,
    byImplicit,
    byInverse,
    constantK,
    monotone,
    rationalPeaks,
    exponentialPeaks,
    logPeaks,
    trigPeaks,
    peakConstants,
    peakCondition,
    inflection,
    concave,
    inflectionConstants,
    largest,
    rootCount,
    rootNumber,
    inequality,
    straight,
    turning,
    planeSpeed,
    planeAcceleration,
  ];
