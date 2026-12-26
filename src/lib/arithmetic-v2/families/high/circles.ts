import type { ArithmeticV2Definition } from "../../types";
import { frac, isSurd, listed, shown, surdValue } from "./algebraShared";
import { thin } from "./calculusShared";
import {
  bare,
  circleAnswer,
  circleText,
  coprime,
  gapSquared,
  generalAnswer,
  generalText,
  integerCircle,
  labelledSurds,
  oneValue,
  planeAnswer,
  planeEquation,
  planeText,
  q,
  readCircles,
  readGeneral,
  readPlanes,
  rootOf,
  rowsOf,
  same,
  spot,
  surd,
  surdOf,
  tail,
  valuesAnswer,
  view,
  withWa,
  type Plane,
} from "./common2Shared";
import { nonzero, range, once } from "./core";
import { typesOf } from "./expression";
import {
  agreesOnLine,
  rangeAnswer,
  readDistinctRoots,
  rootsAnswer,
  type End,
  type Piece,
} from "./solutions";

const circle = typesOf("공통수학2", "도형의 방정식", "원의 방정식");
const r = (n: number) => range(-n, n);
const far = (a: number, b: number, c: number, d: number) =>
  Math.hypot(a - c, b - d);
/** 반지름의 제곱 — 제곱수를 먼저 두고 무리수가 되는 것을 섞는다. */
const SQUARES = [1, 4, 9, 16, 25, 36, 2, 5, 8, 10, 12, 18, 20];
const S = range(0, SQUARES.length - 1);
/** x² + y² + Ax + By + C = 0 */
const general = (a: number, b: number, r2: number) =>
  [-2 * a, -2 * b, a * a + b * b - r2] as const;
const generalEquation = (v: readonly number[], t: boolean) =>
  `${generalText(v[0], v[1], v[2], t)}=0`;
const askCircle = (words: string) => `${words} 원의 방정식을 구하시오.`;

const centerRadius = circle(
  "h2-circle-center-radius",
  "중심과 반지름의 길이로 원의 방정식 구하기",
  "중심이 (a, b)이고 반지름의 길이가 r인 원은 (x-a)²+(y-b)²=r²입니다.",
  () => rowsOf([r(6), r(6), S], ([a, b, i]) => thin(3, a, b, i)),
  ([a, b, i]) =>
    view(
      askCircle("중심의 좌표와 반지름의 길이가 다음과 같은"),
      (t) => {
        const size = surdOf(rootOf(SQUARES[i]), t);
        return t
          ? `{\\text{중심: }${bare(a, b, t)}},\\quad\\allowbreak {\\text{반지름의 길이: }{${size}}}`
          : `중심: ${bare(a, b, t)}, 반지름의 길이: ${size}`;
      },
      () => integerCircle(a, b, SQUARES[i]),
      (answer) => {
        const [c] = readCircles(answer);
        const s = Math.sqrt(SQUARES[i]);
        return [
          [s, 0],
          [-s, 0],
          [0, s],
          [0, -s],
        ].every(([x, y]) => same(c.at(a + x, b + y), 0));
      },
    ),
);

/** 정규형: [중심의 x 분자, 분모, y 분자, 분모, 반지름의 길이 (n + k√r)/d 의 넷]. */
const centerForm = shown(
  "expression",
  (v, t) => {
    const at = bare(frac(v[0], v[1], t), frac(v[2], v[3], t), t);
    const size = surdOf(v.slice(4) as unknown as End, t);
    return t
      ? `{\\text{중심: }${at}},\\ \\allowbreak {\\text{반지름의 길이: }{${size}}}`
      : `중심: ${at}, 반지름의 길이: ${size}`;
  },
  (v) =>
    v.length === 8 &&
    [0, 2].every((i) => v[i + 1] > 0 && coprime(v[i], v[i + 1])) &&
    isSurd(v.slice(4)),
);
const readCenter = (answer: Parameters<typeof centerForm.read>[0]) => {
  const v = centerForm.read(answer);
  return v && { x: v[0] / v[1], y: v[2] / v[3], r: surdValue(v.slice(4)) };
};
const ASK_CENTER = "다음 원의 중심의 좌표와 반지름의 길이를 구하시오.";
const readStandard = circle(
  "h2-circle-read-standard",
  "원의 방정식에서 중심과 반지름의 길이 읽기",
  "(x-a)²+(y-b)²=r² 꼴에서 괄호 안이 0이 되는 수가 중심의 좌표입니다.",
  () => rowsOf([r(7), r(7), S], ([a, b, i]) => thin(3, i, b, a)),
  ([a, b, i]) =>
    view(
      ASK_CENTER,
      (t) => circleText(a, b, SQUARES[i], t),
      () => centerForm.write(a, 1, b, 1, ...rootOf(SQUARES[i])),
      (answer) => {
        const c = readCenter(answer);
        return (
          c !== null &&
          [0, 1, 2, 3].every((n) => {
            const [x, y] = [
              c.x + c.r * Math.cos(n + 0.3),
              c.y + c.r * Math.sin(n + 0.3),
            ];
            return same((x - a) ** 2 + (y - b) ** 2, SQUARES[i]);
          })
        );
      },
    ),
);
const readGeneralForm = circle(
  "h2-circle-read-general",
  "이차방정식으로 주어진 원의 중심과 반지름의 길이",
  "x와 y에 대한 완전제곱식을 각각 만들어 고칩니다.",
  // 중심의 좌표의 두 배 (a, b)
  () =>
    rowsOf([r(12), r(12), nonzero(24)], ([a, b, c]) => {
      const n = a * a + b * b - 4 * c;
      if (n <= 0 || (!a && !b)) return false;
      const whole = a % 2 === 0 && b % 2 === 0;
      const square = Number.isInteger(Math.sqrt(n));
      // 중심이나 반지름의 길이 가운데 하나만 지저분한 것까지.
      return (whole || square) && thin(whole ? (square ? 1 : 12) : 8, a, b, c);
    }),
  ([a, b, c]) =>
    view(
      ASK_CENTER,
      (t) => generalEquation([a, b, c], t),
      () =>
        centerForm.write(
          ...q(-a, 2),
          ...q(-b, 2),
          ...surd(0, 1, a * a + b * b - 4 * c, 2),
        ),
      (answer) => {
        const v = readCenter(answer);
        return (
          v !== null &&
          [0, 1, 2, 3].every((n) => {
            const [x, y] = [
              v.x + v.r * Math.cos(n + 0.3),
              v.y + v.r * Math.sin(n + 0.3),
            ];
            return same(x * x + y * y + a * x + b * y + c, 0, 1e-6);
          })
        );
      },
    ),
);

const centerPoint = circle(
  "h2-circle-center-point",
  "중심과 원 위의 한 점으로 원의 방정식 구하기",
  "중심과 원 위의 점 사이의 거리가 반지름의 길이입니다.",
  () =>
    rowsOf(
      [r(5), r(5), r(5), r(5)],
      ([a, b, c, d]) =>
        (a !== c || b !== d) && thin(a === c || b === d ? 30 : 7, a, b, c, d),
    ),
  ([a, b, c, d]) =>
    view(
      askCircle(`중심의 좌표가 $${bare(a, b, true)}$이고 다음 점을 지나는`),
      (t) => bare(c, d, t),
      () => integerCircle(a, b, (a - c) ** 2 + (b - d) ** 2),
      // 중심에 대하여 대칭인 점과 90°씩 돌린 점도 원 위에 있다.
      (answer) => {
        const [o] = readCircles(answer);
        const [x, y] = [c - a, d - b];
        return [
          [x, y],
          [-x, -y],
          [-y, x],
        ].every(([u, v]) => same(o.at(a + u, b + v), 0));
      },
    ),
);
const diameter = circle(
  "h2-circle-diameter",
  "지름의 양 끝점으로 원의 방정식 구하기",
  "두 점의 중점이 중심이고, 두 점 사이의 거리의 반이 반지름의 길이입니다.",
  () =>
    rowsOf(
      [r(6), r(6), r(6), r(6)],
      ([a, b, c, d]) =>
        a < c &&
        b !== d &&
        (a + c) % 2 === 0 &&
        (b + d) % 2 === 0 &&
        thin(3, a, b, c, d),
    ),
  ([a, b, c, d]) =>
    view(
      askCircle("다음 두 점을 지름의 양 끝점으로 하는"),
      (t) => listed([spot("A", a, b, t), spot("B", c, d, t)], t),
      () =>
        circleAnswer([
          q(a + c, 2),
          q(b + d, 2),
          q((a - c) ** 2 + (b - d) ** 2, 4),
        ]),
      // 지름에 대한 원주각은 직각이다: (x−a)(x−c) + (y−b)(y−d) = 0 과 같은 식인가.
      (answer) => {
        const [o] = readCircles(answer);
        return [
          [0, 0],
          [1, 0],
          [0, 1],
          [3, -2],
        ].every(([x, y]) =>
          same(o.at(x, y), (x - a) * (x - c) + (y - b) * (y - d)),
        );
      },
    ),
);

const RINGS = once(() =>
  [5, 10, 13, 17, 25].map((n) =>
    rowsOf([r(5), r(5)], ([x, y]) => x * x + y * y === n),
  ),
);
const threePoints = circle(
  "h2-circle-three-points",
  "세 점을 지나는 원의 방정식",
  "구하는 식을 x²+y²+Ax+By+C=0으로 놓고 세 점의 좌표를 대입합니다.",
  // 고리 k 의 점 i, j, l. m = 1 이면 첫 점이 원점이 되게 옮긴다.
  () =>
    rowsOf(
      [
        [0, 1],
        r(2),
        r(2),
        range(0, 4),
        range(0, 11),
        range(0, 11),
        range(0, 11),
      ],
      ([m, a, b, k, i, j, l]) => {
        const ring = RINGS()[k];
        if (Math.max(i, j, l) >= ring.length || j >= l || i === j || i === l)
          return false;
        if (m ? a !== 0 || b !== 0 : i > j) return false;
        if (new Set([i, j, l].map((n) => ring[n][0])).size < 3) return false;
        // 원점을 지나는 것은 m = 1 이 맡는다.
        if (!m && [i, j, l].some((n) => ring[n][0] === -a && ring[n][1] === -b))
          return false;
        return thin(m ? 2 : 16, m, a, b, k, i, j, l);
      },
    ),
  ([m, a, b, k, i, j, l]) => {
    const ring = RINGS()[k];
    const [u, v] = m ? [-ring[i][0], -ring[i][1]] : [a, b];
    const at = [i, j, l].map((n) => [u + ring[n][0], v + ring[n][1]] as const);
    const r2 = ring[0][0] ** 2 + ring[0][1] ** 2;
    return view(
      askCircle("다음 세 점을 지나는"),
      (t) =>
        listed(
          at.map(([x, y], n) => spot("ABC"[n], x + 0, y + 0, t)),
          t,
        ),
      () => integerCircle(u + 0, v + 0, r2),
      (answer) => {
        const c = readCircles(answer);
        return c.length === 1 && at.every(([x, y]) => same(c[0].at(x, y), 0));
      },
    );
  },
);

const tangentAxis = circle(
  "h2-circle-tangent-axis",
  "좌표축에 접하는 원의 방정식",
  "x축에 접하면 반지름의 길이는 중심의 y좌표의 절댓값, y축에 접하면 x좌표의 절댓값입니다.",
  () =>
    rowsOf(
      [[0, 1], nonzero(8), nonzero(8)],
      ([m, a, b]) => Math.abs(a) !== Math.abs(b) || thin(4, m, a, b),
    ),
  ([m, a, b]) =>
    view(
      askCircle(`중심의 좌표가 다음과 같고 $${m ? "y" : "x"}$축에 접하는`),
      (t) => bare(a, b, t),
      () => integerCircle(a, b, m ? a * a : b * b),
      // 축과 한 점에서만 만난다: 축 위의 세 점에서 식의 값이 거리의 제곱이다.
      (answer) => {
        const [c] = readCircles(answer);
        return [0, 1, 3].every(
          (s) =>
            same(m ? c.at(0, b + s) : c.at(a + s, 0), s * s) &&
            c.x === a &&
            c.y === b,
        );
      },
    ),
);
const tangentBoth = circle(
  "h2-circle-tangent-both-axes",
  "두 좌표축에 모두 접하는 원의 방정식",
  "중심의 두 좌표의 절댓값이 반지름의 길이와 같다고 놓고 점의 좌표를 대입합니다.",
  // 반지름의 길이 (p + q) ± √(2pq), 사분면 s
  () =>
    rowsOf([range(1, 18), range(1, 18), range(0, 3)], ([p, s]) => {
      const n = Math.sqrt(2 * p * s);
      return Number.isInteger(n) && p + s + n <= 30;
    }),
  ([p, s, k]) => {
    const [x, y] = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ][k];
    const radii = [p + s - Math.sqrt(2 * p * s), p + s + Math.sqrt(2 * p * s)];
    return view(
      "다음 점을 지나고 $x$축과 $y$축에 모두 접하는 원의 방정식을 모두 구하시오.",
      (t) => bare(x * p, y * s, t),
      () =>
        circleAnswer(
          ...radii.map(
            (n) =>
              [
                [x * n, 1],
                [y * n, 1],
                [n * n, 1],
              ] as const,
          ),
        ),
      (answer) => {
        const c = readCircles(answer);
        return (
          c.length === 2 &&
          c[0].r2 !== c[1].r2 &&
          c.every(
            (o) =>
              o.x ** 2 === o.r2 &&
              o.y ** 2 === o.r2 &&
              same(o.at(x * p, y * s), 0),
          )
        );
      },
    );
  },
);
/** 거리가 깔끔한 법선. */
const CLEAN = [
  [1, 1],
  [1, -1],
  [1, 2],
  [2, -1],
  [2, 1],
  [1, -2],
  [1, 3],
  [3, -1],
  [3, 4],
  [4, -3],
  [3, -4],
  [4, 3],
];
const C = range(0, CLEAN.length - 1);
const tangentLine = circle(
  "h2-circle-tangent-to-line",
  "직선에 접하는 원의 방정식",
  "중심과 직선 사이의 거리가 반지름의 길이입니다.",
  () =>
    rowsOf([C, r(4), r(4), r(12)], ([i, a, b, c]) => {
      const [n, d] = gapSquared([CLEAN[i][0], CLEAN[i][1], c], a, b);
      return n > 0 && d <= 5 && thin(d > 1 ? 40 : 3, i, a, b, c);
    }),
  ([i, a, b, c]) => {
    const [m, n] = CLEAN[i];
    return view(
      askCircle(`중심의 좌표가 $${bare(a, b, true)}$이고 다음 직선에 접하는`),
      () => planeEquation(m, n, c),
      () => circleAnswer([[a, 1], [b, 1], gapSquared([m, n, c], a, b)]),
      // 직선 위에서 식의 값이 0 이 되는 곳이 하나뿐이다.
      (answer) => {
        const [o] = readCircles(answer);
        const f = (s: number) => o.at(s * n, -(c + m * s * n) / n);
        const [u, v, w] = [f(-1), f(0), f(1)];
        const [A, B] = [(u + w) / 2 - v, (w - u) / 2];
        return o.x === a && o.y === b && same(B * B, 4 * A * v, 1e-6);
      },
    );
  },
);

const condition = circle(
  "h2-circle-condition",
  "원이 되기 위한 상수의 범위",
  "완전제곱식으로 고친 식의 우변이 양수이어야 합니다.",
  () => [
    // x² + y² + 2ax + 2by + ck + d = 0
    ...rowsOf(
      [[0], r(5), r(5), [1, -1, 2, 5], r(4)],
      ([, a, b, c, d]) =>
        (a !== 0 || b !== 0) &&
        (a * a + b * b - d) % c === 0 &&
        Math.abs((a * a + b * b - d) / c) < 39 &&
        thin(3, a, b, c, d),
    ),
    // x² + y² + 2kx + 2by + 2k² + ck + d = 0 : 두 끝 u, v
    ...rowsOf(
      [[1], nonzero(4), r(5), r(5), [0, 1]],
      ([, , u, v]) => u < v && v - u < 9,
    ),
  ],
  ([mode, a, b, c, d]) => {
    // [k², k, 1] 의 계수로 적은 상수항
    const last = mode ? [2, -(b + c), b * c + a * a] : [0, c, d];
    const head = (t: boolean) => {
      const sq = t ? "^{2}" : "^2";
      if (!mode) {
        return `${generalText(2 * a, 2 * b, 0, t)} ${c < 0 ? "-" : "+"} ${Math.abs(c) === 1 ? "" : Math.abs(c)}k${tail(d)}=0`;
      }
      const s = d ? "-" : "+";
      const linear = last[1]
        ? ` ${last[1] < 0 ? "-" : "+"} ${Math.abs(last[1]) === 1 ? "" : Math.abs(last[1])}k`
        : "";
      return `x${sq} + y${sq} ${s} 2kx ${a < 0 ? "-" : "+"} ${2 * Math.abs(a)}y + 2k${sq}${linear}${tail(last[2])}=0`;
    };
    const edge = (n: number, m = 1): End => {
      const [x, y] = q(n, m);
      return [x, 0, 1, y];
    };
    const n = a * a + b * b - d;
    const piece: Piece = mode
      ? [edge(b), false, edge(c), false]
      : c > 0
        ? [null, false, edge(n, c), false]
        : [edge(n, c), false, null, false];
    return view(
      "다음 방정식이 원을 나타낼 때, 상수 $k$의 값의 범위를 구하시오.",
      head,
      () => rangeAnswer([piece], "k"),
      (answer) =>
        agreesOnLine(
          answer,
          (k, m) => {
            const x = k / m;
            const [A, B] = mode ? [(d ? -2 : 2) * x, 2 * a] : [2 * a, 2 * b];
            const D = last[0] * x * x + last[1] * x + last[2];
            return A * A + B * B - 4 * D > 1e-9;
          },
          { name: "k" },
        ),
    );
  },
);

// ───────────────────────── 원과 직선 ─────────────────────────

/** 원 (a, b), r² 과 직선 mx + ny + k = 0. 중심이 원점인 것을 절반 둔다. */
const LINED = once(() =>
  rowsOf([[0, 1, 2], [0, -1, 2], range(0, 12), C], ([a, b, i, j]) =>
    a === 0 ? b === 0 : b !== 0 && thin(3, a, b, i, j),
  ),
);
const lineFamily = (m: number, n: number) => `${planeText(m, n, 0)} + k=0`;
const ends = ([a, b, i, j]: readonly number[]): [End, End] => {
  const [m, n] = CLEAN[j];
  const w = SQUARES[i] * (m * m + n * n);
  const c = -m * a - n * b;
  return [surd(c, -1, w, 1), surd(c, 1, w, 1)];
};
const position = circle(
  "h2-circle-line-position-range",
  "원과 직선의 위치 관계로 상수의 범위 구하기",
  "원의 중심과 직선 사이의 거리를 반지름의 길이와 비교합니다.",
  () =>
    LINED()
      .filter((v) => ends(v).every((e) => Math.abs(surdValue(e)) < 39))
      .flatMap((v) =>
        [0, 1].filter((m) => thin(m ? 2 : 1, ...v)).map((m) => [m, ...v]),
      ),
  ([mode, ...v]) => {
    const [a, b, i, j] = v;
    const [m, n] = CLEAN[j];
    const [low, high] = ends(v);
    const w = SQUARES[i] * (m * m + n * n);
    const c = m * a + n * b;
    return view(
      `다음 원과 직선이 ${mode ? "만나지 않을" : "서로 다른 두 점에서 만날"} 때, 상수 $k$의 값의 범위를 구하시오.`,
      (t) => listed([circleText(a, b, SQUARES[i], t), lineFamily(m, n)], t),
      () =>
        rangeAnswer(
          mode
            ? [
                [null, false, low, false],
                [high, false, null, false],
              ]
            : [[low, false, high, false]],
          "k",
        ),
      // 직선의 식에서 y 를 없앤 이차방정식의 판별식.
      (answer) =>
        agreesOnLine(
          answer,
          (k, s) => {
            const K = k / s;
            // (x − a)² + (−(mx + K)/n − b)² = r²
            const [p, u] = [-m / n, -K / n - b];
            const D =
              (p * u - a) ** 2 - (1 + p * p) * (a * a + u * u - SQUARES[i]);
            return mode ? D < -1e-9 : D > 1e-9;
          },
          { name: "k", edge: [1, 2 * c, c * c - w] },
        ),
    );
  },
);
const tangentConstant = circle(
  "h2-circle-line-tangent-constant",
  "원과 직선이 접할 때 상수 구하기",
  "원의 중심과 직선 사이의 거리가 반지름의 길이와 같다고 놓습니다.",
  LINED,
  (v) => {
    const [a, b, i, j] = v;
    const [m, n] = CLEAN[j];
    const w = SQUARES[i] * (m * m + n * n);
    const c = m * a + n * b;
    const s = Math.sqrt(w);
    return view(
      "다음 원과 직선이 접할 때, 상수 $k$의 값을 모두 구하시오.",
      (t) => listed([circleText(a, b, SQUARES[i], t), lineFamily(m, n)], t),
      () => {
        const [, high] = ends(v);
        return Number.isInteger(s)
          ? rootsAnswer(
              [
                [-c - s, 0, 1, 1],
                [-c + s, 0, 1, 1],
              ],
              "k",
            )
          : rootsAnswer([[high[0], high[1], high[2], high[3]]], "k");
      },
      (answer) => {
        const roots = readDistinctRoots(answer, "k");
        if (!roots) return false;
        const values = roots.flatMap(([x, y, z, d]) =>
          y
            ? [(x + y * Math.sqrt(z)) / d, (x - y * Math.sqrt(z)) / d]
            : [x / d],
        );
        return (
          values.length === 2 &&
          !same(values[0], values[1]) &&
          values.every((k) => {
            const [p, u] = [-m / n, -k / n - b];
            const D =
              (p * u - a) ** 2 - (1 + p * p) * (a * a + u * u - SQUARES[i]);
            return Math.abs(D) < 1e-7;
          })
        );
      },
    );
  },
);

/** y = mx + c ± k√r. 기울기 번호 m = 9 는 √3, −9 는 −√3. */
const slopeForm = shown(
  "expression",
  ([m, c, k, s], t) => {
    const root = t ? `\\sqrt{${s}}` : `√${s}`;
    const x =
      Math.abs(m) === 9
        ? `${m < 0 ? "-" : ""}${t ? "\\sqrt{3}" : "√3"}x`
        : planeText(m, 0, 0);
    return `y=${x}${tail(c)} ${t ? "\\pm " : "±"}${s === 1 ? k : k === 1 ? root : `${k}${root}`}`;
  },
  (v) =>
    v.length === 4 &&
    v[2] > 0 &&
    v[3] > 0 &&
    isSurd(v[3] === 1 ? [v[2], 0, 1, 1] : [0, v[2], v[3], 1]),
);
const tangentSlope = circle(
  "h2-circle-tangent-slope",
  "기울기가 주어진 원의 접선의 방정식",
  "접선을 y=mx+n으로 놓고, 원의 중심과 접선 사이의 거리가 반지름의 길이와 같음을 이용합니다.",
  () => [
    ...rowsOf([[0], [0], S, [1, -1, 2, -2, 3, -3]]),
    ...rowsOf([nonzero(3), nonzero(3), S, [1, -1, 2, -2, 3, -3]], (v) =>
      thin(6, ...v),
    ),
    ...rowsOf([[0], [0], range(0, 5), [9, -9]]),
  ],
  ([a, b, i, m]) => {
    const slope = Math.abs(m) === 9 ? Math.sign(m) * Math.sqrt(3) : m;
    const n = Math.abs(m) === 9 ? 4 : m * m + 1;
    return view(
      `다음 원에 접하고 기울기가 $${Math.abs(m) === 9 ? `${m < 0 ? "-" : ""}\\sqrt{3}` : m}$인 직선의 방정식을 모두 구하시오.`,
      (t) => circleText(a, b, SQUARES[i], t),
      () => {
        const [x, k, s] = surd(0, 1, SQUARES[i] * n, 1);
        return slopeForm.write(m, Math.abs(m) === 9 ? 0 : b - m * a, k || x, s);
      },
      (answer) => {
        const v = slopeForm.read(answer);
        return (
          v?.[0] === m &&
          [1, -1].every((sign) => {
            const c = v[1] + sign * v[2] * Math.sqrt(v[3]);
            const u = c - b;
            return same(
              (slope * u - a) ** 2,
              (1 + slope ** 2) * (a * a + u * u - SQUARES[i]),
              1e-6,
            );
          })
        );
      },
    );
  },
);

/** 중심에서 접점으로 가는 벡터들. */
const TOUCH = once(() =>
  [2, 5, 8, 10, 13, 17, 18, 20, 25].flatMap((n) =>
    rowsOf([r(5), r(5)], ([x, y]) => x * x + y * y === n && x !== 0 && y !== 0),
  ),
);
const tangentAt = circle(
  "h2-circle-tangent-at-point",
  "원 위의 점에서의 접선의 방정식",
  "접선은 중심과 접점을 지나는 직선에 수직입니다.",
  () =>
    rowsOf([r(3), r(3), range(0, TOUCH().length - 1)], ([a, b, i]) =>
      a === 0 && b === 0 ? true : a !== 0 && b !== 0 && thin(6, a, b, i),
    ),
  ([a, b, i]) => {
    const [u, v] = TOUCH()[i];
    const [p, s] = [a + u, b + v];
    return view(
      `다음 원 위의 점 $${bare(p, s, true)}$에서의 접선의 방정식을 구하시오.`,
      (t) => circleText(a, b, u * u + v * v, t),
      () => planeAnswer([u, v, -u * p - v * s]),
      (answer) => {
        const [l] = readPlanes(answer);
        // 접점을 지나고, 중심까지의 거리가 반지름의 길이다.
        const [n, d] = gapSquared(l, a, b);
        return l[0] * p + l[1] * s + l[2] === 0 && n === (u * u + v * v) * d;
      },
    );
  },
);

/** 점 (p, q)를 지나고 원점까지의 거리의 제곱이 w 인 두 직선. */
const tangentsFrom = (p: number, s: number, w: number): Plane[] => {
  const D = Math.sqrt(w * (p * p + s * s - w));
  const [A, B, Z] = [p * p - w, p * s, s * s - w];
  // A·m² + 2B·mn + Z·n² = 0 의 m : n
  const pairs: [number, number][] = A
    ? [
        [-B + D, A],
        [-B - D, A],
      ]
    : [
        [1, 0],
        [-Z, 2 * B],
      ];
  return pairs.map(([m, n]) => [m, n, -m * p - n * s] as const);
};
const tangentOutside = circle(
  "h2-circle-tangent-outside-point",
  "원 밖의 한 점에서 그은 접선의 방정식",
  "접점을 (a, b)로 놓거나, 기울기를 m으로 놓고 원의 중심과 접선 사이의 거리를 이용합니다.",
  // 원점을 중심으로 하는 원을 (a, b)만큼 옮긴다.
  () =>
    rowsOf(
      [[0, 1, -2], [0, 2, -1], range(0, 12), r(9), r(9)],
      ([a, b, i, p, s]) => {
        const w = SQUARES[i];
        if ((a === 0) !== (b === 0) || p * p + s * s <= w) return false;
        if (!Number.isInteger(Math.sqrt(w * (p * p + s * s - w)))) return false;
        if (
          tangentsFrom(p, s, w).some((l) => {
            const v = readPlanes(planeAnswer(l))[0];
            return Math.max(Math.abs(v[0]), Math.abs(v[1])) > 12;
          })
        )
          return false;
        return a === 0 || thin(4, a, b, i, p, s);
      },
    ),
  ([a, b, i, p, s]) => {
    const w = SQUARES[i];
    const [x, y] = [p + a, s + b];
    return view(
      `점 $${bare(x, y, true)}$에서 다음 원에 그은 접선의 방정식을 모두 구하시오.`,
      (t) => circleText(a, b, w, t),
      () =>
        planeAnswer(
          ...tangentsFrom(p, s, w).map(([m, n]): Plane => [
            m,
            n,
            -m * x - n * y,
          ]),
        ),
      (answer) => {
        const l = readPlanes(answer);
        return (
          l.length === 2 &&
          l[0].join() !== l[1].join() &&
          l.every((v) => {
            const [n, d] = gapSquared(v, a, b);
            return v[0] * x + v[1] * y + v[2] === 0 && n === w * d;
          })
        );
      },
    );
  },
);

const chord = circle(
  "h2-circle-chord-length",
  "원과 직선이 만나서 생기는 현의 길이",
  "중심에서 직선까지의 거리와 반지름의 길이로 직각삼각형을 만듭니다.",
  () =>
    rowsOf([r(3), r(3), S, C, r(10)], ([a, b, i, j, c]) => {
      const [n, d] = gapSquared([CLEAN[j][0], CLEAN[j][1], c], a, b);
      if (d !== 1 || n >= SQUARES[i] || !n) return false;
      return thin(
        Number.isInteger(Math.sqrt(SQUARES[i] - n)) ? 2 : 6,
        a,
        b,
        i,
        j,
        c,
      );
    }),
  ([a, b, i, j, c]) => {
    const [m, n] = CLEAN[j];
    const w = SQUARES[i];
    return view(
      "다음 원과 직선이 만나서 생기는 현의 길이를 구하시오.",
      (t) => listed([circleText(a, b, w, t), planeEquation(m, n, c)], t),
      () => valuesAnswer(rootOf(4 * (w - gapSquared([m, n, c], a, b)[0]))),
      // 두 교점의 좌표를 구해 거리를 잰다.
      (answer) => {
        const [p, u] = [-m / n, -c / n - b];
        const [A, B, Z] = [1 + p * p, p * u - a, a * a + u * u - w];
        const D = Math.sqrt(B * B - A * Z);
        const [x1, x2] = [(-B - D) / A, (-B + D) / A];
        return oneValue(answer, far(x1, p * x1, x2, p * x2));
      },
    );
  },
);
const tangentLength = circle(
  "h2-circle-tangent-length",
  "원 밖의 점에서 그은 접선의 길이",
  "중심과 점 사이의 거리의 제곱에서 반지름의 길이의 제곱을 뺀 값의 양의 제곱근입니다.",
  // m = 1 이면 이차방정식 꼴로 준다.
  () =>
    rowsOf([[0, 1], r(3), r(3), S, r(6), r(6)], ([m, a, b, i, p, s]) => {
      const n = (p - a) ** 2 + (s - b) ** 2 - SQUARES[i];
      if (n <= 0 || (m && !a && !b)) return false;
      return thin(Number.isInteger(Math.sqrt(n)) ? 8 : 60, m, a, b, i, p, s);
    }),
  ([m, a, b, i, p, s]) => {
    const w = SQUARES[i];
    return view(
      `점 $${bare(p, s, true)}$에서 다음 원에 그은 접선의 길이를 구하시오.`,
      (t) =>
        m ? generalEquation(general(a, b, w), t) : circleText(a, b, w, t),
      () => valuesAnswer(rootOf((p - a) ** 2 + (s - b) ** 2 - w)),
      // 접선의 길이의 제곱은 점의 좌표를 원의 식에 대입한 값이다.
      (answer) => {
        const [A, B, Z] = general(a, b, w);
        return oneValue(answer, Math.sqrt(p * p + s * s + A * p + B * s + Z));
      },
    );
  },
);

const EXTREMA = labelledSurds("최댓값", "최솟값");
const spread = (
  w: number,
  f: (x: number, y: number) => number,
  a: number,
  b: number,
) => {
  const v = range(0, 3599).map((n) => {
    const s = (n * Math.PI) / 1800;
    return f(a + Math.sqrt(w) * Math.cos(s), b + Math.sqrt(w) * Math.sin(s));
  });
  return [Math.max(...v), Math.min(...v)];
};
const WHOLE = range(0, 5);
const pointExtrema = circle(
  "h2-circle-point-distance-extrema",
  "한 점과 원 위의 점 사이의 거리의 최대와 최소",
  "점과 중심 사이의 거리에 반지름의 길이를 더하거나 뺍니다.",
  () =>
    rowsOf([r(4), r(4), WHOLE, r(6), r(6)], ([a, b, i, p, s]) => {
      const n = (p - a) ** 2 + (s - b) ** 2;
      if (n <= SQUARES[i] || p === a || s === b) return false;
      return thin(Number.isInteger(Math.sqrt(n)) ? 4 : 40, a, b, i, p, s);
    }),
  ([a, b, i, p, s]) => {
    const [n, w] = [(p - a) ** 2 + (s - b) ** 2, SQUARES[i]];
    const rad = Math.sqrt(w);
    return view(
      `점 $${bare(p, s, true)}$${withWa(s)} 다음 원 위의 점 사이의 거리의 최댓값과 최솟값을 구하시오.`,
      (t) => circleText(a, b, w, t),
      () => EXTREMA.write(surd(rad, 1, n, 1), surd(-rad, 1, n, 1)),
      (answer) => {
        const v = EXTREMA.read(answer);
        const [high, low] = spread(w, (x, y) => far(x, y, p, s), a, b);
        return v !== null && same(v[0], high, 1e-4) && same(v[1], low, 1e-4);
      },
    );
  },
);
const lineExtrema = circle(
  "h2-circle-line-distance-extrema",
  "원 위의 점과 직선 사이의 거리의 최대와 최소",
  "중심과 직선 사이의 거리에 반지름의 길이를 더하거나 뺍니다.",
  () =>
    rowsOf([r(3), r(3), range(0, 3), C, r(20)], ([a, b, i, j, c]) => {
      const [n, d] = gapSquared([CLEAN[j][0], CLEAN[j][1], c], a, b);
      if (d !== 1 || n <= SQUARES[i]) return false;
      return thin(Number.isInteger(Math.sqrt(n)) ? 3 : 12, a, b, i, j, c);
    }),
  ([a, b, i, j, c]) => {
    const [m, k] = CLEAN[j];
    const [n] = gapSquared([m, k, c], a, b);
    const [w, rad] = [SQUARES[i], Math.sqrt(SQUARES[i])];
    return view(
      "다음 원 위의 점과 직선 사이의 거리의 최댓값과 최솟값을 구하시오.",
      (t) => listed([circleText(a, b, w, t), planeEquation(m, k, c)], t),
      () => EXTREMA.write(surd(rad, 1, n, 1), surd(-rad, 1, n, 1)),
      (answer) => {
        const v = EXTREMA.read(answer);
        const [high, low] = spread(
          w,
          (x, y) => Math.abs(m * x + k * y + c) / Math.hypot(m, k),
          a,
          b,
        );
        return v !== null && same(v[0], high, 1e-4) && same(v[1], low, 1e-4);
      },
    );
  },
);

/** 두 점에서 만나는 두 원. */
const crossing = (
  [a, b, w]: readonly number[],
  [c, d, u]: readonly number[],
) => {
  const s = far(a, b, c, d);
  const [x, y] = [Math.sqrt(w), Math.sqrt(u)];
  return s < x + y - 1e-9 && s > Math.abs(x - y) + 1e-9;
};
/** 두 원의 교점. */
const meets = ([a, b, w]: readonly number[], [c, d, u]: readonly number[]) => {
  const s = far(a, b, c, d);
  const k = (s * s + w - u) / (2 * s);
  const h = Math.sqrt(w - k * k);
  const [x, y] = [(c - a) / s, (d - b) / s];
  return [1, -1].map(
    (e) => [a + k * x - e * h * y, b + k * y + e * h * x] as const,
  );
};
const PAIRS = once(() =>
  rowsOf(
    [r(2), r(2), [4, 5, 9, 10, 16], r(3), r(3), [5, 8, 9, 13, 16]],
    ([a, b, w, c, d, u]) =>
      (a !== c || b !== d) &&
      crossing([a, b, w], [c, d, u]) &&
      a * a + b * b !== w &&
      c * c + d * d !== u &&
      !(a === 0 && b === 0 && c === 0),
  ),
);
const commonChord = circle(
  "h2-circle-common-chord",
  "두 원의 교점을 지나는 직선의 방정식",
  "두 원의 방정식을 모두 우변이 0이 되도록 정리한 다음 변끼리 뺍니다.",
  () => PAIRS().filter((v) => thin(4, ...v)),
  (v) => {
    const [p, s] = [general(v[0], v[1], v[2]), general(v[3], v[4], v[5])];
    return view(
      "다음 두 원의 교점을 지나는 직선의 방정식을 구하시오.",
      (t) => listed([generalEquation(p, t), generalEquation(s, t)], t),
      () => planeAnswer([p[0] - s[0], p[1] - s[1], p[2] - s[2]]),
      (answer) => {
        const [l] = readPlanes(answer);
        return meets(v.slice(0, 3), v.slice(3)).every(([x, y]) =>
          same(l[0] * x + l[1] * y + l[2], 0, 1e-6),
        );
      },
    );
  },
);
const throughMeets = circle(
  "h2-circle-through-intersection",
  "두 원의 교점과 한 점을 지나는 원의 방정식",
  "한 원의 방정식에 다른 원의 방정식을 k배 하여 더한 식에 점의 좌표를 대입합니다.",
  // 점 (0, 0) · (1, 0) · (0, 1) · (1, 1)
  () =>
    PAIRS().flatMap((v) =>
      range(0, 3).flatMap((i) => {
        const [x, y] = [i % 2, i >> 1];
        const at = (c: readonly number[]) =>
          (x - c[0]) ** 2 + (y - c[1]) ** 2 - c[2];
        const [m, n] = [at(v), at(v.slice(3))];
        if (!m || !n || m === n) return [];
        // n·첫 식 − m·둘째 식을 n − m 으로 나눈다.
        const [p, s] = [general(v[0], v[1], v[2]), general(v[3], v[4], v[5])];
        const whole = p.every((c, k) => (n * c - m * s[k]) % (n - m) === 0);
        return whole && thin(5, i, ...v) ? [[i, ...v]] : [];
      }),
    ),
  ([i, ...v]) => {
    const [x, y] = [i % 2, i >> 1];
    const [p, s] = [general(v[0], v[1], v[2]), general(v[3], v[4], v[5])];
    const value = (c: readonly number[]) =>
      x * x + y * y + c[0] * x + c[1] * y + c[2];
    const [m, n] = [value(p), value(s)];
    return view(
      askCircle(
        `다음 두 원의 교점과 ${i ? `점 $${bare(x, y, true)}$을` : "원점을"} 지나는`,
      ),
      (t) => listed([generalEquation(p, t), generalEquation(s, t)], t),
      () => {
        const [a, b, c] = p.map((e, k) => (n * e - m * s[k]) / (n - m) || 0);
        return generalAnswer(a, b, c);
      },
      (answer) => {
        const f = readGeneral(answer);
        return (
          f !== null &&
          same(f(x, y), 0) &&
          meets(v.slice(0, 3), v.slice(3)).every(([a, b]) =>
            same(f(a, b), 0, 1e-6),
          )
        );
      },
    );
  },
);

export const HIGH_CIRCLE_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  centerRadius,
  readStandard,
  readGeneralForm,
  centerPoint,
  diameter,
  threePoints,
  tangentAxis,
  tangentBoth,
  tangentLine,
  condition,
  position,
  tangentConstant,
  tangentSlope,
  tangentAt,
  tangentOutside,
  chord,
  tangentLength,
  pointExtrema,
  lineExtrema,
  commonChord,
  throughMeets,
];
