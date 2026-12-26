import type { ArithmeticV2Definition } from "../../types";
import { listed, surdText, surdValue } from "./algebraShared";
import { thin } from "./calculusShared";
import {
  lineAnswer,
  planeAnswer,
  planeEquation,
  readLines,
  readPlanes,
  rowsOf,
  slopeText,
  view,
  type Plane,
} from "./common2Shared";
import { nonzero, range, once } from "./core";
import { typesOf } from "./expression";
import {
  answerOf,
  conicText,
  distance,
  isOne,
  isWhole,
  near,
  NUMBER,
  ONE,
  parabolaText,
  root,
  spotField,
  tuple,
  whole,
  type Field,
} from "./geometryShared";
import { agreesOnLine, rangeAnswer, type End } from "./solutions";

const tangent = typesOf("기하", "이차곡선", "이차곡선과 직선");

/** 곡선: 종류 3 = 포물선 [3, 축, 4p], 0 · 1 · 2 = 타원 · 쌍곡선 [종류, A, B]. 모두 원점이 중심(꼭짓점)이다. */
type Curve = readonly number[];
const NAMES = ["타원", "쌍곡선", "쌍곡선", "포물선"];
const curveText = ([kind, a, b]: Curve, t: boolean) =>
  kind === 3 ? parabolaText([a, b, 0, 0], t) : conicText([kind, a, b, 0, 0], t);
const curveAt =
  ([kind, a, b]: Curve) =>
  (x: number, y: number) =>
    kind === 3
      ? a
        ? x * x - b * y
        : y * y - b * x
      : (kind === 2 ? -1 : 1) * ((x * x) / a + ((kind ? -1 : 1) * y * y) / b) -
        1;
/** 직선 ax + by + c = 0 위에서 곡선의 식은 이차식이다. 그 최고차항의 계수와 판별식. */
const meeting = (curve: Curve, [a, b, c]: readonly number[]) => {
  const w = a * a + b * b;
  const g = curveAt(curve);
  const on = (s: number) => g((-a * c) / w - b * s, (-b * c) / w + a * s);
  const [low, mid, high] = [on(-1), on(0), on(1)];
  const [A, B] = [(low + high) / 2 - mid, (high - low) / 2];
  return { A, D: B * B - 4 * A * mid };
};
const touches = (curve: Curve, line: readonly number[]) => {
  const { A, D } = meeting(curve, line);
  return Math.abs(A) > 1e-9 && Math.abs(D) < 1e-7 * (1 + Math.abs(A) * 100);
};
const slopeLine = (m: number, n: number): Plane => [m, -1, n];
const lineText = (m: number, n: number, t: boolean) =>
  slopeText([m, 1], [n, 1], t);
/** y = mx + k */
const family = (m: number) => `y=${m === 1 ? "" : m === -1 ? "-" : m}x + k`;

const PARABOLAS = once(() =>
  rowsOf([[3], [0, 1], nonzero(6).map((p) => 4 * p)]),
);
const SMALL = [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 16, 18, 20, 25];
const CLOSED = once(() => rowsOf([[0], SMALL, SMALL], ([, a, b]) => a !== b));
const OPEN = once(() => rowsOf([[1, 2], SMALL, SMALL]));
const SLOPES = nonzero(3);
/** 기울기 m 인 접선의 y절편의 제곱. 양수일 때만 접선이 있다. */
const square = ([kind, a, b]: Curve, m: number) =>
  kind === 0 ? a * m * m + b : kind === 1 ? a * m * m - b : b - a * m * m;
/** 포물선의 기울기 m 인 접선의 y절편을 [분자, 분모]로. */
const intercept = ([, axis, k]: Curve, m: number): [number, number] =>
  axis ? [-k * m * m, 4] : [k, 4 * m];

const count = tangent(
  "geo-line-meeting-count",
  "이차곡선과 직선의 교점의 개수",
  "두 식에서 한 문자를 없애 얻은 이차방정식의 판별식의 부호를 봅니다.",
  // [m, n, 곡선]
  () =>
    [...PARABOLAS(), ...CLOSED(), ...OPEN()].flatMap((c) =>
      rowsOf([SLOPES, range(-9, 9)], ([m, n]) => {
        const { A, D } = meeting(c, slopeLine(m, n));
        if (Math.abs(A) < 1e-9 || !n) return false;
        const touch = Math.abs(D) < 1e-9;
        return thin(
          touch ? (c[0] === 3 ? 1 : 3) : c[0] === 3 ? 12 : 60,
          m,
          n,
          ...c,
        );
      }).map((v) => [...v, ...c]),
    ),
  ([m, n, ...c]) =>
    view(
      `다음 ${NAMES[c[0]]}과 직선이 만나는 점의 개수를 구하시오.`,
      (t) => listed([curveText(c, t), lineText(m, n, t)], t),
      () => {
        const [kind, axis, k] = c;
        // 한 문자를 없앤 이차방정식의 판별식과 부호가 같은 식.
        const gap =
          kind === 3
            ? k * (axis ? k * m * m + 4 * n : k - 4 * m * n)
            : (kind ? 1 : -1) * (n * n - square(c, m));
        return ONE.write(whole(1 + Math.sign(gap)));
      },
      (answer) => {
        const { D } = meeting(c, slopeLine(m, n));
        return isOne(answer, Math.abs(D) < 1e-9 ? 1 : D > 0 ? 2 : 0);
      },
    ),
);

const RANGE = (words: string) => `다음 ${words}과 직선이 `;
const parabolaRange = tangent(
  "geo-parabola-line-range",
  "포물선과 직선의 위치 관계로 상수의 범위 구하기",
  "두 식에서 y를 없애 얻은 이차방정식의 판별식의 부호로 k의 값의 범위를 구합니다.",
  // [방식, m, 곡선]
  () =>
    PARABOLAS().flatMap((c) =>
      rowsOf([[0, 1], SLOPES], ([, m]) => {
        const [n, d] = intercept(c, m);
        return Math.abs(n / d) < 38;
      }).map((v) => [...v, ...c]),
    ),
  ([mode, m, ...c]) =>
    view(
      `${RANGE("포물선")}${mode ? "만나지 않을" : "서로 다른 두 점에서 만날"} 때, 상수 $k$의 값의 범위를 구하시오.`,
      (t) => listed([curveText(c, t), family(m)], t),
      () => {
        const [n, d] = intercept(c, m);
        // 축이 x축이면 p/m 의 부호, y축이면 p 의 부호가 방향을 정한다.
        const below = c[1] ? c[2] < 0 : c[2] * m > 0;
        const at = whole(n, d);
        return rangeAnswer(
          [
            below !== !!mode
              ? [null, false, at, false]
              : [at, false, null, false],
          ],
          "k",
        );
      },
      (answer) =>
        agreesOnLine(
          answer,
          (k, s) => {
            const { D } = meeting(c, slopeLine(m, k / s));
            return mode ? D < -1e-9 : D > 1e-9;
          },
          { name: "k" },
        ),
    ),
);
const conicRange = tangent(
  "geo-conic-line-range",
  "타원, 쌍곡선과 직선의 위치 관계로 상수의 범위 구하기",
  "두 식에서 y를 없애 얻은 이차방정식의 판별식의 부호로 k의 값의 범위를 구합니다.",
  () =>
    [...CLOSED(), ...OPEN()].flatMap((c) =>
      rowsOf([[0, 1], SLOPES], ([mode, m]) => {
        const w = square(c, m);
        return w > 0 && thin(isWhole(w) ? 1 : 10, mode, m, ...c);
      }).map((v) => [...v, ...c]),
    ),
  ([mode, m, ...c]) => {
    const w = square(c, m);
    const inside = (c[0] === 0) !== !!mode;
    const [low, high]: End[] = [
      root(w).map((n, i) => (i < 2 ? -n || 0 : n)) as unknown as End,
      root(w),
    ];
    return view(
      `${RANGE(NAMES[c[0]])}${mode ? "만나지 않을" : "서로 다른 두 점에서 만날"} 때, 상수 $k$의 값의 범위를 구하시오.`,
      (t) => listed([curveText(c, t), family(m)], t),
      () =>
        rangeAnswer(
          inside
            ? [[low, false, high, false]]
            : [
                [null, false, low, false],
                [high, false, null, false],
              ],
          "k",
        ),
      (answer) =>
        agreesOnLine(
          answer,
          (k, s) => {
            const { D } = meeting(c, slopeLine(m, k / s));
            return mode ? D < -1e-9 : D > 1e-9;
          },
          { name: "k", edge: [1, 0, -w] },
        ),
    );
  },
);

/** 접선 y = mx ± (n + k√r)/d */
const PAIR: Field = {
  size: 5,
  text: ([m, ...v], t) =>
    `y=${m === 1 ? "" : m === -1 ? "-" : m}x ${t ? "\\pm " : "±"}${surdText(v, t)}`,
  ok: ([m, ...v]) => m !== 0 && NUMBER.ok(v) && surdValue(v) > 0,
  values: ([m, ...v]) => [m, surdValue(v)],
};
const PAIRS = answerOf(PAIR);
const pairView = (
  ask: string,
  body: (t: boolean) => string,
  m: number,
  c: Curve,
) =>
  view(
    ask,
    body,
    () => PAIRS.write(m, root(square(c, m))),
    (answer) => {
      const v = PAIRS.read(answer);
      return (
        v !== null &&
        v[0] === m &&
        [1, -1].every((s) => touches(c, slopeLine(m, s * v[1])))
      );
    },
  );
const single = (
  ask: string,
  body: (t: boolean) => string,
  m: number,
  c: Curve,
) =>
  view(
    ask,
    body,
    () => {
      const [n, d] = intercept(c, m);
      return lineAnswer([m * d, -d, n]);
    },
    (answer) => {
      const l = readLines(answer);
      return (
        l.length === 1 &&
        l[0].slope === m &&
        touches(c, slopeLine(m, -l[0].at(0, 0)))
      );
    },
  );
const parabolaSlope = tangent(
  "geo-parabola-tangent-slope",
  "기울기가 주어진 포물선의 접선의 방정식",
  "포물선 y²=4px에 접하고 기울기가 m인 직선의 방정식은 y=mx+p/m입니다.",
  () => PARABOLAS().flatMap((c) => SLOPES.map((m) => [m, ...c])),
  ([m, ...c]) =>
    single(
      `다음 포물선에 접하고 기울기가 $${m}$인 직선의 방정식을 구하시오.`,
      (t) => curveText(c, t),
      m,
      c,
    ),
);
const slopeRows = (list: readonly number[][], n: number) =>
  list.flatMap((c) =>
    SLOPES.filter((m) => {
      const w = square(c, m);
      return w > 0 && thin(isWhole(w) ? 1 : n, m, ...c);
    }).map((m) => [m, ...c]),
  );
const conicSlope = (
  kind: number,
  id: string,
  how: string,
  rows: () => number[][],
) =>
  tangent(
    id,
    `기울기가 주어진 ${NAMES[kind]}의 접선의 방정식`,
    how,
    rows,
    ([m, ...c]) =>
      pairView(
        `다음 ${NAMES[kind]}에 접하고 기울기가 $${m}$인 직선의 방정식을 모두 구하시오.`,
        (t) => curveText(c, t),
        m,
        c,
      ),
  );
const ellipseSlope = conicSlope(
  0,
  "geo-ellipse-tangent-slope",
  "타원 x²/a²+y²/b²=1의 접선을 y=mx+n으로 놓으면 n²=a²m²+b²입니다.",
  () => slopeRows(CLOSED(), 4),
);
const hyperbolaSlope = conicSlope(
  1,
  "geo-hyperbola-tangent-slope",
  "쌍곡선 x²/a²-y²/b²=±1의 접선을 y=mx+n으로 놓습니다. 우변이 1이면 n²=a²m²-b², -1이면 n²=b²-a²m²입니다.",
  () => slopeRows(OPEN(), 5),
);

/** 평행 · 수직인 직선. [수직, m, c, 곡선] */
const parallel = tangent(
  "geo-tangent-parallel",
  "한 직선에 평행하거나 수직인 접선의 방정식",
  "주어진 직선에서 접선의 기울기를 먼저 구합니다.",
  () =>
    [...PARABOLAS(), ...CLOSED(), ...OPEN()].flatMap((c) =>
      rowsOf([[0, 1], SLOPES, nonzero(6)], ([s, m, n]) => {
        if (c[0] === 3) return thin(6, s, m, n, ...c);
        const w = square(c, m);
        return w > 0 && thin(isWhole(w) ? 16 : 120, s, m, n, ...c);
      }).map((v) => [...v, ...c]),
    ),
  ([s, m, n, ...c]) => {
    const body = () => {
      // 기울기가 m (평행) 또는 −1/m (수직)인 직선.
      const [a, b] = s ? [1, m] : [m, -1];
      return a < 0 ? planeEquation(-a, -b, n) : planeEquation(a, b, n);
    };
    const ask = `${NAMES[c[0]]} $${curveText(c, true)}$에 접하고 다음 직선에 ${s ? "수직인" : "평행한"} 직선의 방정식을 ${c[0] === 3 ? "" : "모두 "}구하시오.`;
    return (c[0] === 3 ? single : pairView)(ask, body, m, c);
  },
);

/** 곡선 위의 정수인 점. */
const pointsOf = (list: readonly number[][], reach = 12) =>
  list.flatMap((c) =>
    rowsOf([range(-reach, reach), range(-reach, reach)], ([x, y]) => {
      const [kind, a, b] = c;
      if (!x || !y) return false;
      if (kind === 3) return a ? x * x === b * y : y * y === b * x;
      const v = b * x * x + (kind ? -1 : 1) * a * y * y;
      return v === (kind === 2 ? -1 : 1) * a * b;
    }).map((p) => [...p, ...c]),
  );
const ANY = once(() => rowsOf([range(1, 60), range(1, 60)]));
const atView = (
  c: Curve,
  x: number,
  y: number,
  line: () => Plane,
  write: (l: Plane) => ReturnType<typeof lineAnswer>,
  read: (answer: ReturnType<typeof lineAnswer>) => readonly number[] | null,
) =>
  view(
    `다음 ${NAMES[c[0]]} 위의 점 $${tuple([x, y], true)}$에서의 접선의 방정식을 구하시오.`,
    (t) => curveText(c, t),
    () => write(line()),
    (answer) => {
      const l = read(answer);
      return (
        l !== null &&
        near(l[0] * x + l[1] * y + l[2], 0) &&
        near(curveAt(c)(x, y), 0) &&
        touches(c, l)
      );
    },
  );
const readOne = (answer: ReturnType<typeof lineAnswer>) => {
  const l = readLines(answer);
  return l.length === 1 && Number.isFinite(l[0].slope)
    ? slopeLine(l[0].slope, -l[0].at(0, 0))
    : null;
};
const readPlane = (answer: ReturnType<typeof lineAnswer>) => {
  const l = readPlanes(answer);
  return l.length === 1 ? l[0] : null;
};
const parabolaAt = tangent(
  "geo-parabola-tangent-at-point",
  "포물선 위의 점에서의 접선의 방정식",
  "y²=4px 위의 점 (a, b)에서의 접선은 by=2p(x+a)입니다.",
  () => pointsOf(rowsOf([[3], [0, 1], nonzero(16)])),
  ([x, y, ...c]) =>
    atView(
      c,
      x,
      y,
      () => (c[1] ? [2 * x, -c[2], -c[2] * y] : [c[2], -2 * y, c[2] * x]),
      lineAnswer,
      readOne,
    ),
);
const conicAt = (
  kind: number,
  id: string,
  how: string,
  rows: () => number[][],
) =>
  tangent(
    id,
    `${NAMES[kind]} 위의 점에서의 접선의 방정식`,
    how,
    rows,
    ([x, y, ...c]) =>
      atView(
        c,
        x,
        y,
        () => {
          const [k, a, b] = c;
          return [b * x, (k ? -1 : 1) * a * y, (k === 2 ? 1 : -1) * a * b];
        },
        planeAnswer,
        readPlane,
      ),
  );
const ellipseAt = conicAt(
  0,
  "geo-ellipse-tangent-at-point",
  "x² 대신 ax, y² 대신 by를 대입합니다. (a, b)는 접점의 좌표입니다.",
  () =>
    pointsOf(
      ANY()
        .filter(([a, b]) => a !== b)
        .map((v) => [0, ...v]),
    ),
);
const hyperbolaAt = conicAt(
  1,
  "geo-hyperbola-tangent-at-point",
  "x² 대신 ax, y² 대신 by를 대입합니다. (a, b)는 접점의 좌표입니다.",
  () => pointsOf(rowsOf([[1, 2], range(1, 30), range(1, 30)]), 9),
);
const area = tangent(
  "geo-tangent-axes-area",
  "접선과 좌표축으로 둘러싸인 삼각형의 넓이",
  "접선의 x절편과 y절편을 구합니다.",
  () =>
    [
      ...pointsOf(rowsOf([[3], [0, 1], nonzero(12)])),
      ...pointsOf(
        ANY()
          .filter(([a, b]) => a !== b)
          .map((v) => [0, ...v]),
      ),
      ...pointsOf(rowsOf([[1, 2], range(1, 20), range(1, 20)]), 9),
    ].filter(([x, y, ...c]) => {
      const s = areaOf(x, y, c);
      return Number.isInteger(2 * s) && s <= 60;
    }),
  ([x, y, ...c]) =>
    view(
      `다음 ${NAMES[c[0]]} 위의 점 $${tuple([x, y], true)}$에서의 접선과 $x$축, $y$축으로 둘러싸인 삼각형의 넓이를 구하시오.`,
      (t) => curveText(c, t),
      () => ONE.write(whole(Math.round(2 * areaOf(x, y, c)), 2)),
      // 접선의 기울기를 음함수의 차분으로 구해 절편을 잰다.
      (answer) => {
        const g = curveAt(c);
        const h = 1e-4;
        const [u, v] = [
          (g(x + h, y) - g(x - h, y)) / (2 * h),
          (g(x, y + h) - g(x, y - h)) / (2 * h),
        ];
        const w = u * x + v * y;
        const made = ONE.read(answer)?.[0];
        return (
          made !== undefined &&
          near(made, Math.abs((w * w) / (2 * u * v)), 1e-5)
        );
      },
    ),
);
function areaOf(x: number, y: number, [kind, a, b]: Curve) {
  return kind === 3 ? Math.abs(x * y) / 4 : Math.abs((a * b) / (2 * x * y));
}

/** 밖의 점에서 그은 두 접선. */
const outsideView = (c: Curve, x: number, y: number, lines: () => Plane[]) =>
  view(
    `점 $${tuple([x, y], true)}$에서 다음 ${NAMES[c[0]]}에 그은 접선의 방정식을 모두 구하시오.`,
    (t) => curveText(c, t),
    () => lineAnswer(...lines()),
    (answer) => {
      const l = readLines(answer);
      return (
        l.length === 2 &&
        l[0].slope !== l[1].slope &&
        l.every(
          (s) =>
            near(s.at(x, y), 0) &&
            touches(
              c,
              Number.isFinite(s.slope)
                ? slopeLine(s.slope, -s.at(0, 0))
                : [1, 0, s.at(0, 0)],
            ),
        )
      );
    },
  );
const parabolaOutside = tangent(
  "geo-parabola-tangent-outside",
  "포물선 밖의 점에서 그은 접선의 방정식",
  "접점을 (a, b)로 놓거나, 기울기가 m인 접선의 식에 점의 좌표를 대입합니다. y축에 평행한 접선이 있는지도 확인합니다.",
  // [축, p, s, t]: 접점이 (ps², 2ps), (pt², 2pt)
  () =>
    rowsOf(
      [[0, 1], nonzero(4), range(-4, 4), range(-4, 4)],
      ([, p, s, u]) => s > u && s * u !== 0 && Math.abs(p * s * u) <= 16,
    ),
  ([axis, p, s, u]) => {
    const [a, b] = [p * s * u, p * (s + u)];
    return outsideView([3, axis, 4 * p], axis ? b : a, axis ? a : b, () =>
      [s, u].map((w): Plane =>
        axis ? [w, -1, -p * w * w] : [1, -w, p * w * w],
      ),
    );
  },
);
/** 계수가 정수인 접선 [a, b, c]: y = mx + n 과 x = ±√A. */
const cleanTangents = (c: Curve): Plane[] => [
  ...range(-4, 4).flatMap((m) => {
    const w = square(c, m);
    return w > 0 && isWhole(w)
      ? [slopeLine(m, Math.sqrt(w)), slopeLine(m, -Math.sqrt(w))]
      : [];
  }),
  ...(c[0] < 2 && isWhole(c[1])
    ? [1, -1].map((s): Plane => [1, 0, s * Math.sqrt(c[1])])
    : []),
];
const outsideRows = (list: readonly number[][], n: number) =>
  list.flatMap((c) => {
    const lines = cleanTangents(c);
    return lines.flatMap((l, i) =>
      lines.slice(i + 1).flatMap((k, j) => {
        const D = l[0] * k[1] - k[0] * l[1];
        const x = (l[1] * k[2] - k[1] * l[2]) / D;
        const y = (l[2] * k[0] - k[2] * l[0]) / D;
        // 원점을 지나는 축 위의 대칭인 문항만 남지 않도록 솎는다.
        return D &&
          [x, y].every((v) => Number.isInteger(v) && Math.abs(v) <= 15) &&
          thin(x && y ? 1 : n, x, y, ...c)
          ? [[x || 0, y || 0, i, i + 1 + j, ...c]]
          : [];
      }),
    );
  });
const conicOutside = (kind: number, id: string, rows: () => number[][]) =>
  tangent(
    id,
    `${NAMES[kind]} 밖의 점에서 그은 접선의 방정식`,
    "접점을 (a, b)로 놓거나, 기울기가 m인 접선의 식에 점의 좌표를 대입합니다. y축에 평행한 접선이 있는지도 확인합니다.",
    rows,
    ([x, y, i, j, ...c]) =>
      outsideView(c, x, y, () => {
        const all = cleanTangents(c);
        return [all[i], all[j]];
      }),
  );
const ellipseOutside = conicOutside(0, "geo-ellipse-tangent-outside", () =>
  outsideRows(
    ANY()
      .filter(([a, b]) => a !== b && a <= 40 && b <= 40)
      .map((v) => [0, ...v]),
    3,
  ),
);
const hyperbolaOutside = conicOutside(1, "geo-hyperbola-tangent-outside", () =>
  outsideRows(rowsOf([[1, 2], range(1, 40), range(1, 40)]), 3),
);

/** 포물선 y² = 4px 와 직선의 두 교점. */
const CROSS = once(() =>
  rowsOf(
    [[0, 1], nonzero(3), nonzero(6), range(-12, 12), range(-12, 12)],
    // [축, m, p, 교점의 두 번째 좌표 둘] — 직선의 기울기와 절편이 정수가 되는 것만
    ([axis, m, p, s, u]) => {
      if (s >= u) return false;
      return axis
        ? s + u === 4 * p * m && (s * u) % (4 * p) === 0
        : (s + u) * m === 4 * p && (m * s * u) % (4 * p) === 0;
    },
  ),
);
const crossing = ([axis, m, p, s, u]: readonly number[]) => ({
  curve: [3, axis, 4 * p],
  n: (axis ? -s * u : m * s * u) / (4 * p) || 0,
});
/** 직선 y = mx + n 과 곡선의 두 교점을 근의 공식으로. */
const crossings = (c: Curve, m: number, n: number) => {
  const g = (x: number) => curveAt(c)(x, m * x + n);
  const [low, mid, high] = [g(-1), g(0), g(1)];
  const [A, B] = [(low + high) / 2 - mid, (high - low) / 2];
  const w = Math.sqrt(B * B - 4 * A * mid);
  return [-1, 1].map((s) => {
    const x = (-B + s * w) / (2 * A);
    return [x, m * x + n];
  });
};
const chord = tangent(
  "geo-parabola-chord-length",
  "포물선과 직선이 만나는 두 점 사이의 거리",
  "두 식을 연립하여 두 점의 좌표를 구합니다.",
  CROSS,
  (v) => {
    const { curve, n } = crossing(v);
    const [axis, m, , s, u] = v;
    return view(
      "다음 포물선과 직선이 만나는 두 점 사이의 거리를 구하시오.",
      (t) => listed([curveText(curve, t), lineText(m, n, t)], t),
      () => {
        // 축이 x축이면 s · u 가 y좌표의 값이라 x 의 차는 (u−s)/|m| 이다.
        const w = (u - s) ** 2 * (m * m + 1);
        return ONE.write(axis ? root(w) : root(w, m * m));
      },
      (answer) => {
        const [a, b] = crossings(curve, m, n);
        return isOne(answer, distance(a, b));
      },
    );
  },
);
const MIDDLE = answerOf(spotField(2));
const midpoint = tangent(
  "geo-conic-chord-midpoint",
  "이차곡선과 직선이 만나는 두 점을 이은 선분의 중점",
  "두 식을 연립한 이차방정식의 근과 계수의 관계를 이용합니다.",
  // [m, n, 곡선]
  () =>
    [...PARABOLAS(), ...CLOSED(), ...OPEN()].flatMap((c) =>
      rowsOf([[1, -1, 2, -2], nonzero(8)], ([m, n]) => {
        const { A, D } = meeting(c, slopeLine(m, n));
        if (Math.abs(A) < 1e-9 || D < 1e-9) return false;
        const x = halfSum(c, m, n);
        return x[0] % x[1] === 0 && thin(c[0] === 3 ? 2 : 5, m, n, ...c);
      }).map((v) => [...v, ...c]),
    ),
  ([m, n, ...c]) =>
    view(
      `다음 ${NAMES[c[0]]}과 직선이 만나는 두 점을 이은 선분의 중점의 좌표를 구하시오.`,
      (t) => listed([curveText(c, t), lineText(m, n, t)], t),
      () => {
        const [a, b] = halfSum(c, m, n);
        return MIDDLE.write(whole(a, b), whole(m * a + n * b, b));
      },
      (answer) => {
        const v = MIDDLE.read(answer);
        const [a, b] = crossings(c, m, n);
        return (
          v !== null &&
          near(2 * v[0], a[0] + b[0]) &&
          near(2 * v[1], a[1] + b[1])
        );
      },
    ),
);
/** 교점의 x좌표의 합의 반 [분자, 분모]. */
function halfSum([kind, a, b]: Curve, m: number, n: number): [number, number] {
  if (kind === 3) return a ? [b * m, 2] : [b - 2 * m * n, 2 * m * m];
  return kind ? [a * m * n, b - a * m * m] : [-a * m * n, b + a * m * m];
}
const unknown = tangent(
  "geo-parabola-tangent-unknown",
  "직선이 포물선에 접할 때 상수 구하기",
  "두 식에서 한 문자를 없애 얻은 이차방정식의 판별식이 0입니다.",
  // [축, m, n]: y² = ax (a = 4mn), x² = ay (a = −4n/m²)
  () =>
    rowsOf(
      [[0, 1], nonzero(4), nonzero(9)],
      ([axis, m, n]) => !axis || (4 * n) % (m * m) === 0,
    ),
  ([axis, m, n]) =>
    view(
      "다음 포물선과 직선이 접할 때, $0$이 아닌 상수 $a$의 값을 구하시오.",
      (t) =>
        listed(
          [
            axis ? `x${t ? "^{2}" : "^2"}=ay` : `y${t ? "^{2}" : "^2"}=ax`,
            lineText(m, n, t),
          ],
          t,
        ),
      () => ONE.write(whole(axis ? (-4 * n) / (m * m) : 4 * m * n)),
      (answer) => {
        const a = ONE.read(answer)?.[0];
        return !!a && touches([3, axis, a], slopeLine(m, n));
      },
    ),
);

export const HIGH_CONIC_LINE_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  count,
  parabolaRange,
  conicRange,
  unknown,
  parabolaSlope,
  ellipseSlope,
  hyperbolaSlope,
  parallel,
  parabolaAt,
  ellipseAt,
  hyperbolaAt,
  area,
  parabolaOutside,
  ellipseOutside,
  hyperbolaOutside,
  chord,
  midpoint,
];
