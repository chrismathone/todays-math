import type { ArithmeticV2Definition } from "../../types";
import {
  frac,
  listed,
  numberAnswer,
  numberValue,
  shown,
  withEul,
} from "./algebraShared";
import { thin } from "./calculusShared";
import {
  bare,
  coprime,
  gapSquared,
  joining,
  lineAnswer,
  oneValue,
  passes,
  planeEquation,
  pointAnswer,
  q,
  readLines,
  readPoint,
  rootOf,
  rowsOf,
  same,
  segment,
  spot,
  spotLine,
  surdOf,
  valuesAnswer,
  view,
  withWa,
  type Plane,
} from "./common2Shared";
import { namedAnswer, nonzero, range, rational, readNamed, once } from "./core";
import { typesOf } from "./expression";
import { readDistinctRoots, rootsAnswer } from "./solutions";

const plane = typesOf("공통수학2", "도형의 방정식", "평면좌표");
const line = typesOf("공통수학2", "도형의 방정식", "직선의 방정식");

const r = (n: number) => range(-n, n);
const root = (n: number): [number, number, number, number] => [n, 0, 1, 1];
/** 차례만 바꾼 두 문항 가운데 하나만 남긴다. */
const oneOrder = (a: readonly number[], b: readonly number[]) => {
  const [x, y] = [a.join(), b.join()];
  if (x === y) return false;
  const [low, high] =
    a.reduce((s, v, i) => s || v - b[i], 0) < 0 ? [a, b] : [b, a];
  return (low === a) === thin(2, ...low, ...high);
};
const two = (v: readonly number[], t: boolean) =>
  listed([spot("A", v[0], v[1], t), spot("B", v[2], v[3], t)], t);
const three = (v: readonly number[], t: boolean) =>
  listed(
    [
      spot("A", v[0], v[1], t),
      spot("B", v[2], v[3], t),
      spot("C", v[4], v[5], t),
    ],
    t,
  );
const AB = "$\\mathrm{AB}$";
const cross = (v: readonly number[]) =>
  (v[2] - v[0]) * (v[5] - v[1]) - (v[4] - v[0]) * (v[3] - v[1]);
const far = (a: number, b: number, c: number, d: number) =>
  Math.hypot(a - c, b - d);

// ───────────────────────── 평면좌표 ─────────────────────────

const distanceLine = plane(
  "h2-distance-number-line",
  "수직선 위의 두 점 사이의 거리",
  "두 좌표의 차의 절댓값을 구합니다.",
  () => rowsOf([r(9), r(9)], ([a, b]) => oneOrder([a], [b])),
  ([a, b]) =>
    view(
      "수직선 위의 다음 두 점 사이의 거리를 구하시오.",
      (t) => listed([spotLine("A", a, t), spotLine("B", b, t)], t),
      () => numberAnswer(Math.abs(a - b)),
      (answer) => {
        const v = numberValue(answer);
        return v > 0 && (a + v === b || b + v === a);
      },
    ),
);

const distancePlane = plane(
  "h2-distance-plane",
  "좌표평면 위의 두 점 사이의 거리",
  "x좌표의 차의 제곱과 y좌표의 차의 제곱을 더한 값의 양의 제곱근입니다.",
  () =>
    rowsOf(
      [r(6), r(6), r(6), r(6)],
      ([a, b, c, d]) =>
        oneOrder([a, b], [c, d]) &&
        thin(a === c || b === d ? 30 : 6, a, b, c, d),
    ),
  ([a, b, c, d]) =>
    view(
      "다음 두 점 사이의 거리를 구하시오.",
      (t) => two([a, b, c, d], t),
      () => valuesAnswer(rootOf((a - c) ** 2 + (b - d) ** 2)),
      (answer) => oneValue(answer, far(a, b, c, d)),
    ),
);

const distanceUnknown = plane(
  "h2-distance-unknown-coordinate",
  "두 점 사이의 거리가 주어질 때 좌표 구하기",
  "거리의 제곱으로 a에 대한 이차방정식을 세웁니다.",
  // a 가 x좌표(0) 또는 y좌표(1). 나머지 좌표의 차 v, a 쪽의 차 h
  () =>
    rowsOf(
      [[0, 1], r(4), r(4), r(4), range(1, 6)],
      ([m, p, s, u, h]) => p !== u && thin(3, m, p, s, u, h),
    ),
  ([m, p, s, u, h]) => {
    const [first, second] = m
      ? [
          (t: boolean) => spot("A", p, "a", t),
          (t: boolean) => spot("B", u, s, t),
        ]
      : [
          (t: boolean) => spot("A", "a", p, t),
          (t: boolean) => spot("B", s, u, t),
        ];
    const length = rootOf(h * h + (p - u) ** 2);
    return view(
      `다음 두 점 사이의 거리가 $${surdOf(length, true)}$일 때, $a$의 값을 모두 구하시오.`,
      (t) => listed([first(t), second(t)], t),
      () => rootsAnswer([root(s - h), root(s + h)], "a"),
      (answer) => {
        const v = readDistinctRoots(answer, "a");
        return (
          v?.length === 2 &&
          v.every(
            (x) =>
              x[1] === 0 &&
              (x[0] / x[3] - s) ** 2 + (p - u) ** 2 === h * h + (p - u) ** 2,
          )
        );
      },
    );
  },
);

const equidistantAxis = plane(
  "h2-equidistant-point-on-axis",
  "두 점에서 같은 거리에 있는 좌표축 위의 점",
  "x축 위의 점은 (p, 0), y축 위의 점은 (0, p)로 놓고 두 거리가 같다고 놓습니다.",
  // m = 0 이면 x축, 1 이면 y축
  () =>
    rowsOf([[0, 1], r(5), r(5), r(5), r(5)], ([m, a, b, c, d]) => {
      const [n, k] = [c * c + d * d - a * a - b * b, 2 * (m ? d - b : c - a)];
      if (!k || n % k || !(m ? a - c : b - d)) return false;
      return (
        Math.abs(n / k) <= 9 &&
        oneOrder([a, b], [c, d]) &&
        thin(2, m, a, b, c, d)
      );
    }),
  ([m, a, b, c, d]) =>
    view(
      `다음 두 점에서 같은 거리에 있는 $${m ? "y" : "x"}$축 위의 점의 좌표를 구하시오.`,
      (t) => two([a, b, c, d], t),
      () => {
        const p = q(c * c + d * d - a * a - b * b, 2 * (m ? d - b : c - a));
        return m ? pointAnswer([[0, 1], p]) : pointAnswer([p, [0, 1]]);
      },
      (answer) => {
        const [p] = readPoint(answer);
        return p[1 - m] === 0 && same(far(...p, a, b), far(...p, c, d));
      },
    ),
);

/** 길이의 제곱이 같은 격자 벡터들. */
const RINGS = once(() =>
  [5, 10, 13, 17, 25].map((n) =>
    rowsOf([r(5), r(5)], ([x, y]) => x * x + y * y === n),
  ),
);
const circumcenter = plane(
  "h2-equidistant-three-points",
  "세 점에서 같은 거리에 있는 점",
  "구하는 점을 (x, y)로 놓고, 두 점씩 같은 거리에 있다는 식 두 개를 연립합니다.",
  () =>
    rowsOf(
      [r(3), r(3), range(0, 4), range(0, 11), range(0, 11), range(0, 11)],
      ([p, s, k, i, j, l]) => {
        const ring = RINGS()[k];
        return (
          i < j &&
          j < l &&
          l < ring.length &&
          thin(10, p, s, k, i, j, l) &&
          // 축에 나란한 두 점이 둘이면 셈이 싱겁다.
          new Set([i, j, l].map((n) => ring[n][0])).size === 3
        );
      },
    ),
  ([p, s, k, i, j, l]) => {
    const at = [i, j, l].flatMap((n) => [
      p + RINGS()[k][n][0],
      s + RINGS()[k][n][1],
    ]);
    return view(
      "다음 세 점에서 같은 거리에 있는 점의 좌표를 구하시오.",
      (t) => three(at, t),
      () =>
        pointAnswer([
          [p, 1],
          [s, 1],
        ]),
      (answer) => {
        const [o] = readPoint(answer);
        const d = [0, 2, 4].map((n) => far(...o, at[n], at[n + 1]));
        return same(d[0], d[1]) && same(d[1], d[2]);
      },
    );
  },
);

/** 비 «$1:3$으로 · $2:1$로». */
const ro = (n: number) => (n === 3 ? "으로" : "로");
const RATIOS = [
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
  [1, 4],
  [3, 4],
];
/** P 가 A 와 B 사이에 있고 AP : PB = m : n 인가. */
const divides = (
  p: readonly [number, number],
  [a, b, c, d]: readonly number[],
  m: number,
  n: number,
) =>
  same(n * (p[0] - a), m * (c - p[0])) && same(n * (p[1] - b), m * (d - p[1]));
const divideLine = plane(
  "h2-divide-number-line",
  "수직선 위의 선분의 내분점",
  "비를 엇갈려 곱해 더한 것을 비의 합으로 나눕니다.",
  () =>
    rowsOf([r(9), r(9), range(0, 7)], ([a, b, i]) => {
      const [m, n] = RATIOS[i];
      if (Math.abs(a - b) < 3) return false;
      return (m * b + n * a) % (m + n) === 0 || thin(30, a, b, i);
    }),
  ([a, b, i]) => {
    const [m, n] = RATIOS[i];
    return view(
      `수직선 위의 다음 두 점을 이은 선분 ${AB}를 $${m}:${n}$${ro(n)} 내분하는 점의 좌표를 구하시오.`,
      (t) => listed([spotLine("A", a, t), spotLine("B", b, t)], t),
      () => numberAnswer(m * b + n * a, m + n),
      (answer) => divides([numberValue(answer), 0], [a, 0, b, 0], m, n),
    );
  },
);
const dividePlane = plane(
  "h2-divide-plane",
  "좌표평면 위의 선분의 내분점",
  "x좌표와 y좌표에 대하여 각각 비를 엇갈려 곱해 더하고 비의 합으로 나눕니다.",
  () =>
    rowsOf([r(6), r(6), r(6), r(6), range(0, 7)], ([a, b, c, d, i]) => {
      const [m, n] = RATIOS[i];
      if (a === c || b === d) return false;
      const whole =
        !((m * c + n * a) % (m + n)) && !((m * d + n * b) % (m + n));
      return thin(whole ? 2 : 400, a, b, c, d, i);
    }),
  ([a, b, c, d, i]) => {
    const [m, n] = RATIOS[i];
    return view(
      `다음 두 점을 이은 선분 ${AB}를 $${m}:${n}$${ro(n)} 내분하는 점의 좌표를 구하시오.`,
      (t) => two([a, b, c, d], t),
      () => pointAnswer([q(m * c + n * a, m + n), q(m * d + n * b, m + n)]),
      (answer) => {
        const p = readPoint(answer);
        return p.length === 1 && divides(p[0], [a, b, c, d], m, n);
      },
    );
  },
);
const midpoint = plane(
  "h2-midpoint",
  "선분의 중점",
  "두 점의 x좌표와 y좌표의 평균을 각각 구합니다.",
  () =>
    rowsOf([r(7), r(7), r(7), r(7)], ([a, b, c, d]) => {
      if (a === c || b === d || !oneOrder([a, b], [c, d])) return false;
      return thin((a + c) % 2 || (b + d) % 2 ? 30 : 5, a, b, c, d);
    }),
  ([a, b, c, d]) =>
    view(
      `다음 두 점을 이은 선분 ${AB}의 중점의 좌표를 구하시오.`,
      (t) => two([a, b, c, d], t),
      () => pointAnswer([q(a + c, 2), q(b + d, 2)]),
      (answer) => {
        const p = readPoint(answer);
        return p.length === 1 && divides(p[0], [a, b, c, d], 1, 1);
      },
    ),
);

const divideUnknown = plane(
  "h2-divide-unknown",
  "내분점이 주어질 때 두 점의 좌표 구하기",
  "내분점의 x좌표와 y좌표를 a, b의 식으로 나타내어 주어진 좌표와 같다고 놓습니다.",
  // A(a, s), B(u, b), 내분점 (p, w)
  () =>
    rowsOf([range(0, 5), r(5), r(5), r(4), r(4)], ([i, s, u, p, w]) => {
      const [m, n] = RATIOS[i];
      const [a, b] = [(m + n) * p - m * u, (m + n) * w - n * s];
      return (
        !(a % n) &&
        !(b % m) &&
        Math.abs(a / n) <= 9 &&
        Math.abs(b / m) <= 9 &&
        a / n !== u &&
        b / m !== s &&
        thin(2, i, s, u, p, w)
      );
    }),
  ([i, s, u, p, w]) => {
    const [m, n] = RATIOS[i];
    return view(
      `다음 두 점을 이은 선분 ${AB}를 $${m}:${n}$${ro(n)} 내분하는 점의 좌표가 $${bare(p, w, true)}$일 때, $a$, $b$의 값을 구하시오.`,
      (t) => listed([spot("A", "a", s, t), spot("B", u, "b", t)], t),
      () =>
        namedAnswer(
          ["a", "b"],
          [rational((m + n) * p - m * u, n), rational((m + n) * w - n * s, m)],
        ),
      (answer) => {
        const v = readNamed(answer, ["a", "b"]);
        if (!v) return false;
        const [a, b] = v.map((x) => Number(x[0]) / Number(x[1]));
        return divides([p, w], [a, s, u, b], m, n);
      },
    );
  },
);

const centroid = plane(
  "h2-centroid",
  "삼각형의 무게중심",
  "세 꼭짓점의 x좌표와 y좌표의 평균을 각각 구합니다.",
  // 무게중심의 3배가 (g, h)
  () =>
    rowsOf(
      [r(6), r(6), r(6), r(6), range(-9, 9), range(-9, 9)].map((v, i) =>
        i < 4 ? v.filter((x) => x % 2 === i % 2 || x % 3 === 0) : v,
      ),
      ([a, b, c, d, g, h]) => {
        const [e, f] = [g - a - c, h - b - d];
        if (Math.abs(e) > 8 || Math.abs(f) > 8 || !cross([a, b, c, d, e, f]))
          return false;
        return thin(g % 3 || h % 3 ? 1500 : 90, a, b, c, d, g, h);
      },
    ),
  ([a, b, c, d, g, h]) => {
    const v = [a, b, c, d, g - a - c, h - b - d];
    return view(
      "다음 세 점을 꼭짓점으로 하는 삼각형의 무게중심의 좌표를 구하시오.",
      (t) => three(v, t),
      () => pointAnswer([q(g, 3), q(h, 3)]),
      // 무게중심에서 세 꼭짓점으로 가는 이동을 모두 더하면 제자리다.
      (answer) => {
        const [p] = readPoint(answer);
        return (
          same(
            [0, 2, 4].reduce((s, i) => s + v[i] - p[0], 0),
            0,
          ) &&
          same(
            [1, 3, 5].reduce((s, i) => s + v[i] - p[1], 0),
            0,
          )
        );
      },
    );
  },
);
const centroidUnknown = plane(
  "h2-centroid-unknown",
  "무게중심이 주어질 때 꼭짓점의 좌표 구하기",
  "세 x좌표의 합과 세 y좌표의 합이 각각 무게중심의 x좌표와 y좌표의 3배입니다.",
  // A(a, s), B(u, b), C(c, d), 무게중심 (p, w)
  () =>
    rowsOf([r(4), r(4), r(5), r(5), r(3), r(3)], ([s, u, c, d, p, w]) => {
      const [a, b] = [3 * p - u - c, 3 * w - s - d];
      return (
        Math.abs(a) <= 8 &&
        Math.abs(b) <= 8 &&
        cross([a, s, u, b, c, d]) !== 0 &&
        thin(120, s, u, c, d, p, w)
      );
    }),
  ([s, u, c, d, p, w]) =>
    view(
      `다음 세 점을 꼭짓점으로 하는 삼각형의 무게중심의 좌표가 $${bare(p, w, true)}$일 때, $a$, $b$의 값을 구하시오.`,
      (t) =>
        listed(
          [spot("A", "a", s, t), spot("B", u, "b", t), spot("C", c, d, t)],
          t,
        ),
      () =>
        namedAnswer(
          ["a", "b"],
          [rational(3 * p - u - c), rational(3 * w - s - d)],
        ),
      (answer) => {
        const v = readNamed(answer, ["a", "b"]);
        return (
          v !== null &&
          same((Number(v[0][0]) + u + c) / 3, p) &&
          same((Number(v[1][0]) + s + d) / 3, w) &&
          v.every((x) => Number(x[1]) === 1)
        );
      },
    ),
);
const parallelogram = plane(
  "h2-parallelogram-vertex",
  "평행사변형의 나머지 꼭짓점",
  "평행사변형의 두 대각선의 중점이 서로 같음을 이용합니다.",
  () =>
    rowsOf(
      [r(4), r(4), r(4), r(4), r(4), r(4)],
      (v) => cross(v) !== 0 && thin(200, ...v),
    ),
  (v) =>
    view(
      "다음 세 점 $\\mathrm{A}$, $\\mathrm{B}$, $\\mathrm{C}$에 대하여 사각형 $\\mathrm{ABCD}$가 평행사변형일 때, 꼭짓점 $\\mathrm{D}$의 좌표를 구하시오.",
      (t) => three(v, t),
      () =>
        pointAnswer([
          [v[0] + v[4] - v[2], 1],
          [v[1] + v[5] - v[3], 1],
        ]),
      // AB 와 DC 는 방향과 길이가 같다.
      (answer) => {
        const [p] = readPoint(answer);
        return v[2] - v[0] === v[4] - p[0] && v[3] - v[1] === v[5] - p[1];
      },
    ),
);
const squareSum = plane(
  "h2-distance-square-sum-minimum",
  "두 거리의 제곱의 합의 최솟값",
  "좌표축 위의 점의 좌표를 문자로 놓고 이차식의 최솟값을 구합니다.",
  () =>
    rowsOf([[0, 1], r(5), r(5), r(5), r(5)], ([m, a, b, c, d]) => {
      if (a === c || b === d || !oneOrder([a, b], [c, d])) return false;
      return (m ? b + d : a + c) % 2 === 0 && thin(6, m, a, b, c, d);
    }),
  ([m, a, b, c, d]) =>
    view(
      `다음 두 점 $\\mathrm{A}$, $\\mathrm{B}$와 $${m ? "y" : "x"}$축 위의 점 $\\mathrm{P}$에 대하여 $${segment("PA", true)}^{2}+${segment("PB", true)}^{2}$의 최솟값을 구하시오.`,
      (t) => two([a, b, c, d], t),
      () =>
        numberAnswer(
          m
            ? a * a + c * c + (b - d) ** 2 / 2
            : b * b + d * d + (a - c) ** 2 / 2,
        ),
      (answer) => {
        const f = (p: number) =>
          m
            ? far(0, p, a, b) ** 2 + far(0, p, c, d) ** 2
            : far(p, 0, a, b) ** 2 + far(p, 0, c, d) ** 2;
        return same(
          Math.min(...range(-40, 40).map((k) => f(k / 4))),
          numberValue(answer),
        );
      },
    ),
);

// ───────────────────────── 직선의 방정식 ─────────────────────────

const slopesOf = (n: number, d: number) => frac(n, d, true);
const pointSlope = line(
  "h2-line-point-slope",
  "한 점과 기울기로 직선의 방정식 구하기",
  "점 (a, b)를 지나고 기울기가 m인 직선은 y-b=m(x-a)입니다.",
  () =>
    rowsOf(
      [nonzero(5), [1, 2, 3], r(6), r(6)],
      ([m, d, a, b]) =>
        coprime(m, d) &&
        a !== 0 &&
        thin(d === 1 ? 1 : a % d ? 8 : 2, m, d, a, b),
    ),
  ([m, d, a, b]) =>
    view(
      `다음 점을 지나고 기울기가 $${slopesOf(m, d)}$인 직선의 방정식을 구하시오.`,
      (t) => bare(a, b, t),
      () => lineAnswer([m, -d, d * b - m * a]),
      (answer) =>
        passes(answer, [a, b]) && same(readLines(answer)[0].slope, m / d),
    ),
);

/** 기울기가 ±1, √3, √3/3 인 직선 y = kx + n. */
const ANGLES = [
  [45, 1, 1],
  [135, -1, 1],
  [60, 1, 3],
  [30, 1, 3],
];
const angleLine = shown(
  "expression",
  ([k, n], t) => {
    const x = [
      "x",
      "-x",
      t ? "\\sqrt{3}x" : "√3x",
      t ? "\\frac{\\sqrt{3}}{3}x" : "(√3/3)x",
    ][k];
    return `y=${x}${n ? ` ${n < 0 ? "-" : "+"} ${Math.abs(n)}` : ""}`;
  },
  (v) => v.length === 2 && v[0] >= 0 && v[0] <= 3,
);
const lineAngle = line(
  "h2-line-angle",
  "직선이 x축과 이루는 각으로 직선의 방정식 구하기",
  "x축의 양의 방향과 이루는 각의 크기가 정해지면 그 각의 탄젠트의 값이 기울기입니다.",
  // 점 (s√r, b)
  // 둔각의 탄젠트는 «대수»에서 배운다.
  () =>
    rowsOf([[0, 2, 3], r(5), r(6)], ([k, s, b]) =>
      k > 1 ? Math.abs(s) <= 3 : s !== 0 && thin(2, k, s, b),
    ),
  ([k, s, b]) => {
    const [angle, , w] = ANGLES[k];
    const x = (t: boolean) =>
      surdOf(w === 1 || !s ? [s, 0, 1, 1] : [0, s, 3, 1], t);
    return view(
      `다음 점을 지나고 $x$축의 양의 방향과 이루는 각의 크기가 $${angle}^{\\circ}$인 직선의 방정식을 구하시오.`,
      (t) => bare(x(t), b, t),
      () => angleLine.write(k, b - [s, -s, 3 * s, s][k]),
      (answer) => {
        const v = angleLine.read(answer);
        return (
          v?.[0] === k &&
          same(Math.tan((angle * Math.PI) / 180) * s * Math.sqrt(w) + v[1], b)
        );
      },
    );
  },
);

const twoPoints = line(
  "h2-line-two-points",
  "두 점을 지나는 직선의 방정식",
  "두 점으로 기울기를 구한 뒤 한 점의 좌표를 대입합니다.",
  () =>
    rowsOf([r(6), r(6), r(6), r(6)], ([a, b, c, d]) => {
      if (!oneOrder([a, b], [c, d])) return false;
      if (a === c || b === d) return thin(16, a, b, c, d);
      return thin((d - b) % (c - a) ? 28 : 3, a, b, c, d);
    }),
  ([a, b, c, d]) =>
    view(
      "다음 두 점을 지나는 직선의 방정식을 구하시오.",
      (t) => two([a, b, c, d], t),
      () => lineAnswer(joining([a, b], [c, d])),
      (answer) => passes(answer, [a, b], [c, d]),
    ),
);
const intercepts = line(
  "h2-line-intercepts",
  "x절편과 y절편으로 직선의 방정식 구하기",
  "x절편이 a, y절편이 b이면 두 점 (a, 0), (0, b)를 지납니다.",
  () => rowsOf([nonzero(8), nonzero(8)]),
  ([a, b]) =>
    view(
      "$x$절편과 $y$절편이 다음과 같은 직선의 방정식을 구하시오.",
      (t) =>
        t
          ? `{x\\text{절편: }{${a}}},\\quad {y\\text{절편: }{${b}}}`
          : `x절편: ${a}, y절편: ${b}`,
      () => lineAnswer(joining([a, 0], [0, b])),
      (answer) => passes(answer, [a, 0], [0, b]),
    ),
);

const slopeIntercept = shown(
  "expression",
  ([a, b, c, d], t) =>
    t
      ? `{\\text{기울기: }{${frac(a, b, t)}}},\\ \\allowbreak {y\\text{절편: }{${frac(c, d, t)}}}`
      : `기울기: ${frac(a, b, t)}, y절편: ${frac(c, d, t)}`,
  ([a, b, c, d]) => b > 0 && d > 0 && coprime(a, b) && coprime(c, d),
);
const generalForm = line(
  "h2-line-general-form",
  "직선의 방정식에서 기울기와 y절편 구하기",
  "y에 대하여 풀어 y=mx+n 꼴로 고칩니다.",
  () =>
    rowsOf(
      [range(1, 6), nonzero(6), nonzero(12)],
      ([a, b, c]) => coprime(a, b, c) && thin(a % b || c % b ? 3 : 1, a, b, c),
    ),
  ([a, b, c]) =>
    view(
      "다음 직선의 기울기와 $y$절편을 구하시오.",
      () => planeEquation(a, b, c),
      () => slopeIntercept.write(...q(-a, b), ...q(-c, b)),
      (answer) => {
        const v = slopeIntercept.read(answer);
        if (!v) return false;
        const [m, n] = [v[0] / v[1], v[2] / v[3]];
        return [0, 1].every((x) => same(a * x + b * (m * x + n) + c, 0));
      },
    ),
);

const through = (a: number, b: number) =>
  `점 $${bare(a, b, true)}$${withEul(b)} 지나는`;
const NORMALS = once(() =>
  rowsOf([range(1, 5), nonzero(4)], ([a, b]) => coprime(a, b)),
);
const parallelThrough = line(
  "h2-line-parallel-through",
  "한 점을 지나고 주어진 직선에 평행한 직선",
  "평행한 두 직선은 기울기가 같습니다.",
  () =>
    rowsOf(
      [range(0, NORMALS().length - 1), nonzero(6), r(5), r(5)],
      ([i, c, p, s]) => {
        const [a, b] = NORMALS()[i];
        const k = a * p + b * s;
        return k + c !== 0 && thin(a % b || k % b ? 24 : 4, i, c, p, s);
      },
    ),
  ([i, c, p, s]) => {
    const [a, b] = NORMALS()[i];
    return view(
      `다음 직선에 평행하고 ${through(p, s)} 직선의 방정식을 구하시오.`,
      () => planeEquation(a, b, c),
      () => lineAnswer([a, b, -a * p - b * s]),
      (answer) => passes(answer, [p, s], [p + b, s - a]),
    );
  },
);
const perpendicularThrough = line(
  "h2-line-perpendicular-through",
  "한 점을 지나고 주어진 직선에 수직인 직선",
  "수직인 두 직선의 기울기의 곱은 -1입니다.",
  () =>
    rowsOf(
      [range(0, NORMALS().length - 1), nonzero(6), r(5), r(5)],
      ([i, c, p, s]) => {
        const [a, b] = NORMALS()[i];
        const k = a * s - b * p;
        return thin(b % a || k % a ? 24 : 4, i, c, p, s);
      },
    ),
  ([i, c, p, s]) => {
    const [a, b] = NORMALS()[i];
    return view(
      `다음 직선에 수직이고 ${through(p, s)} 직선의 방정식을 구하시오.`,
      () => planeEquation(a, b, c),
      () => lineAnswer([b, -a, a * s - b * p]),
      (answer) => passes(answer, [p, s], [p + a, s + b]),
    );
  },
);
const bisector = line(
  "h2-line-perpendicular-bisector",
  "선분의 수직이등분선의 방정식",
  "두 점을 이은 선분의 중점을 지나고 그 선분에 수직인 직선입니다.",
  () =>
    rowsOf([r(6), r(6), r(6), r(6)], ([a, b, c, d]) => {
      if (a === c || b === d || !oneOrder([a, b], [c, d])) return false;
      if ((a + c) % 2 || (b + d) % 2) return false;
      return thin((c - a) % (d - b) ? 8 : 2, a, b, c, d);
    }),
  ([a, b, c, d]) =>
    view(
      `다음 두 점을 이은 선분 ${AB}의 수직이등분선의 방정식을 구하시오.`,
      (t) => two([a, b, c, d], t),
      () =>
        lineAnswer([2 * (c - a), 2 * (d - b), a * a + b * b - c * c - d * d]),
      // 직선 위의 두 점이 A, B 에서 같은 거리에 있다.
      (answer) => {
        const l = readLines(answer);
        const at = (x: number) => -l[0].at(x, 0);
        return (
          l.length === 1 &&
          [0, 3].every((x) => same(far(x, at(x), a, b), far(x, at(x), c, d)))
        );
      },
    ),
);

/** (αk + β)x 처럼 k 가 든 항. */
const part = (alpha: number, beta: number, letter: string, first: boolean) => {
  if (!alpha && !beta) return "";
  const size = (n: number) => (Math.abs(n) === 1 ? "" : String(Math.abs(n)));
  const sign = (n: number) =>
    first ? (n < 0 ? "-" : "") : n < 0 ? " - " : " + ";
  if (!alpha)
    return `${sign(beta)}${letter ? size(beta) : Math.abs(beta)}${letter}`;
  if (!beta) return `${sign(alpha)}${size(alpha)}k${letter}`;
  // −3k + 1 은 −(3k − 1) 로 묶는다.
  if (letter) {
    const inner = alpha < 0 ? -beta : beta;
    return `${sign(alpha)}(${size(alpha)}k ${inner < 0 ? "-" : "+"} ${Math.abs(inner)})${letter}`;
  }
  return `${sign(alpha)}${size(alpha)}k ${beta < 0 ? "-" : "+"} ${Math.abs(beta)}`;
};
/** 계수마다 [α, β] = αk + β. */
type Family = readonly (readonly [number, number])[];
const familyText = (v: Family) =>
  `${v.reduce((s, [a, b], i) => s + part(a, b, ["x", "y", ""][i], !s), "")}=0`;
const at = (v: Family, k: number): Plane =>
  v.map(([a, b]) => a * k + b) as unknown as Plane;
const parallel = (a: Plane, b: Plane) => a[0] * b[1] === a[1] * b[0];
const sameLine = (a: Plane, b: Plane) =>
  parallel(a, b) && a[0] * b[2] === a[2] * b[0] && a[1] * b[2] === a[2] * b[1];
const real = (v: Plane) => v[0] !== 0 || v[1] !== 0;
/** −60 ~ 60 의 1/12 눈금에서 조건이 참이 되는 k 를 모두 찾아 답과 견준다. */
const solvesK = (
  answer: Parameters<typeof readDistinctRoots>[0],
  truth: (k: number) => boolean,
) => {
  const v = readDistinctRoots(answer, "k");
  if (!v?.length || v.some((x) => x[1] !== 0 || 12 % x[3])) return false;
  const marks = new Set(v.map((x) => (12 * x[0]) / x[3]));
  return (
    [...marks].every((k) => Math.abs(k) <= 720) &&
    range(-720, 720).every((k) => truth(k / 12) === marks.has(k))
  );
};
const twoFamilies = (a: Family, b: Family) => (t: boolean) =>
  listed([familyText(a), familyText(b)], t);
const isParallel = (a: Family, b: Family) => (k: number) => {
  const [m, n] = [at(a, k), at(b, k)];
  const e = (x: number, y: number) => Math.abs(x - y) < 1e-9;
  return (
    e(m[0] * n[1], m[1] * n[0]) &&
    !(e(m[0] * n[2], m[2] * n[0]) && e(m[1] * n[2], m[2] * n[1])) &&
    real(m) &&
    real(n)
  );
};
const isPerpendicular = (a: Family, b: Family) => (k: number) => {
  const [m, n] = [at(a, k), at(b, k)];
  return Math.abs(m[0] * n[0] + m[1] * n[1]) < 1e-9 && real(m) && real(n);
};
const parallelRow = ([mode, a, b, c, d, e]: readonly number[]): [
  Family,
  Family,
] =>
  mode
    ? // kx + ay + d = 0, bx + (k + c)y + e = 0
      [
        [
          [1, 0],
          [0, a],
          [0, d],
        ],
        [
          [0, b],
          [1, c],
          [0, e],
        ],
      ]
    : // ax + by + d = 0, cx + ky + e = 0
      [
        [
          [0, a],
          [0, b],
          [0, d],
        ],
        [
          [0, c],
          [1, 0],
          [0, e],
        ],
      ];
const parallelConstant = line(
  "h2-line-parallel-constant",
  "두 직선이 평행할 조건",
  "x의 계수의 비와 y의 계수의 비가 같고 상수항의 비와는 다르게 합니다.",
  () => [
    ...rowsOf(
      [[0], range(1, 5), nonzero(6), range(1, 6), [1, -2, 5], [-3, 4]],
      ([, a, b, c, d, e]) =>
        a !== c &&
        (b * c) % a === 0 &&
        !sameLine([a, b, d], [c, (b * c) / a, e]) &&
        thin(4, a, b, c, d, e),
    ),
    // k(k + c) = ab 의 두 근 u, v
    ...rowsOf(
      [r(4), r(6), [1, 2, 3, 4], [1, -2, 3], [-1, 2, 4]],
      ([u, v, a, d, e]) =>
        u < v &&
        u * v !== 0 &&
        u + v !== 0 &&
        (u * v) % a === 0 &&
        thin(3, u, v, a, d, e),
    ).map(([u, v, a, d, e]) => [1, a, (-u * v) / a, -u - v, d, e]),
  ],
  (p) => {
    const [a, b] = parallelRow(p);
    return view(
      "다음 두 직선이 평행할 때, 상수 $k$의 값을 모두 구하시오.",
      twoFamilies(a, b),
      () => {
        const [mode, m, n, c] = p;
        if (!mode) return rootsAnswer([root((n * c) / m)], "k");
        const s = Math.sqrt(c * c + 4 * m * n);
        return rootsAnswer(
          [(-c - s) / 2, (-c + s) / 2]
            .filter((k) => !sameLine(at(a, k), at(b, k)))
            .map(root),
          "k",
        );
      },
      (answer) => solvesK(answer, isParallel(a, b)),
    );
  },
);
const perpendicularRow = ([mode, a, b, c, d, e]: readonly number[]): [
  Family,
  Family,
] =>
  mode
    ? // kx + ay + d = 0, (k + c)x + by + e = 0
      [
        [
          [1, 0],
          [0, a],
          [0, d],
        ],
        [
          [1, c],
          [0, b],
          [0, e],
        ],
      ]
    : // kx + ay + d = 0, bx + (k + c)y + e = 0
      [
        [
          [1, 0],
          [0, a],
          [0, d],
        ],
        [
          [0, b],
          [1, c],
          [0, e],
        ],
      ];
const perpendicularConstant = line(
  "h2-line-perpendicular-constant",
  "두 직선이 수직일 조건",
  "x의 계수의 곱과 y의 계수의 곱의 합이 0입니다.",
  () => [
    ...rowsOf(
      [[0], nonzero(4), nonzero(5), nonzero(6), [1, -3], [-2, 5]],
      ([, a, b, c, d, e]) =>
        a + b !== 0 && (a * c) % (a + b) === 0 && thin(3, a, b, c, d, e),
    ),
    ...rowsOf(
      [r(4), r(6), [1, 2, 3, 4], [1, -2], [3, -4]],
      ([u, v, a, d, e]) =>
        u < v &&
        u * v !== 0 &&
        u + v !== 0 &&
        (u * v) % a === 0 &&
        thin(2, u, v, a, d, e),
    ).map(([u, v, a, d, e]) => [1, a, (u * v) / a, -u - v, d, e]),
  ],
  (p) => {
    const [a, b] = perpendicularRow(p);
    return view(
      "다음 두 직선이 수직일 때, 상수 $k$의 값을 모두 구하시오.",
      twoFamilies(a, b),
      () => {
        const [mode, m, n, c] = p;
        if (!mode) return rootsAnswer([root((-m * c) / (m + n))], "k");
        const s = Math.sqrt(c * c - 4 * m * n);
        return rootsAnswer([root((-c - s) / 2), root((-c + s) / 2)], "k");
      },
      (answer) => solvesK(answer, isPerpendicular(a, b)),
    );
  },
);

/** 점 (u, v)를 지나는 직선. */
const pencil = (i: number, u: number, v: number): Plane => {
  const [a, b] = NORMALS()[i];
  return [a, b, -a * u - b * v];
};
const N = range(0, NORMALS().length - 1);
const throughIntersection = line(
  "h2-line-through-intersection",
  "두 직선의 교점과 한 점을 지나는 직선",
  "교점을 구하거나, 한 식에 k배를 하여 더한 식에 점의 좌표를 대입합니다.",
  () =>
    rowsOf([N, N, r(3), r(3), r(4), r(4)], ([i, j, u, v, p, s]) => {
      if (i >= j || p === u || s === v || (u === 0 && v === 0)) return false;
      const [a, b] = [pencil(i, u, v), pencil(j, u, v)];
      if (Math.abs(a[2]) > 9 || Math.abs(b[2]) > 9 || !a[2] || !b[2])
        return false;
      if ([a, b].some(([x, y, c]) => x * p + y * s + c === 0)) return false;
      return thin((s - v) % (p - u) ? 200 : 32, i, j, u, v, p, s);
    }),
  ([i, j, u, v, p, s]) => {
    const [a, b] = [pencil(i, u, v), pencil(j, u, v)];
    return view(
      `다음 두 직선의 교점과 점 $${bare(p, s, true)}$${withEul(s)} 지나는 직선의 방정식을 구하시오.`,
      (t) => listed([planeEquation(...a), planeEquation(...b)], t),
      () => lineAnswer(joining([u, v], [p, s])),
      (answer) => {
        const d = a[0] * b[1] - a[1] * b[0];
        const x = (a[1] * b[2] - b[1] * a[2]) / d;
        const y = (a[2] * b[0] - a[0] * b[2]) / d;
        return passes(answer, [x, y], [p, s]);
      },
    );
  },
);
const fixedPoint = line(
  "h2-line-fixed-point",
  "직선이 항상 지나는 점",
  "k에 대하여 정리하여 k의 계수와 k가 없는 부분이 모두 0이 되는 x, y의 값을 구합니다.",
  () =>
    rowsOf([N, N, r(4), r(4)], ([i, j, u, v]) => {
      if (i === j || (!u && !v)) return false;
      const [a, b] = [pencil(i, u, v), pencil(j, u, v)];
      return (
        Math.abs(a[2]) < 10 &&
        Math.abs(b[2]) < 10 &&
        b[2] !== 0 &&
        a[2] !== 0 &&
        thin(4, i, j, u, v)
      );
    }),
  ([i, j, u, v]) => {
    const [a, b] = [pencil(i, u, v), pencil(j, u, v)];
    const f = a.map((x, n) => [b[n], x]) as unknown as Family;
    return view(
      "다음 직선이 실수 $k$의 값에 관계없이 항상 지나는 점의 좌표를 구하시오.",
      () => familyText(f),
      () =>
        pointAnswer([
          [u, 1],
          [v, 1],
        ]),
      (answer) => {
        const p = readPoint(answer);
        return (
          p.length === 1 &&
          [-3, 0, 2, 7].every((k) => {
            const [x, y, c] = at(f, k);
            return same(x * p[0][0] + y * p[0][1] + c, 0);
          })
        );
      },
    );
  },
);
const concurrent = line(
  "h2-line-concurrent",
  "세 직선이 한 점에서 만날 조건",
  "두 직선의 교점의 좌표를 나머지 직선의 방정식에 대입합니다.",
  // 셋째 직선: m = 0 이면 kx + ay + c = 0, 1 이면 ax + ky + c = 0
  () =>
    rowsOf(
      [N, N, r(3), r(3), [0, 1], nonzero(3), nonzero(5)],
      ([i, j, u, v, m, a, c]) => {
        if (i >= j) return false;
        const [e, f] = [pencil(i, u, v), pencil(j, u, v)];
        if (Math.abs(e[2]) > 9 || Math.abs(f[2]) > 9 || !e[2] || !f[2])
          return false;
        const [n, d] = m ? [-a * u - c, v] : [-a * v - c, u];
        if (!d || n % d || !n) return false;
        const third: Plane = m ? [a, n / d, c] : [n / d, a, c];
        return (
          !parallel(e, third) &&
          !parallel(f, third) &&
          thin(60, i, j, u, v, m, a, c)
        );
      },
    ),
  ([i, j, u, v, m, a, c]) => {
    const [e, f] = [pencil(i, u, v), pencil(j, u, v)];
    const third: Family = m
      ? [
          [0, a],
          [1, 0],
          [0, c],
        ]
      : [
          [1, 0],
          [0, a],
          [0, c],
        ];
    return view(
      "다음 세 직선이 한 점에서 만날 때, 상수 $k$의 값을 구하시오.",
      (t) =>
        listed(
          [planeEquation(...e), planeEquation(...f), familyText(third)],
          t,
        ),
      () => numberAnswer(m ? (-a * u - c) / v : (-a * v - c) / u),
      // 세 직선의 계수로 만든 행렬식이 0 이다.
      (answer) => {
        const [x, y, z] = at(third, numberValue(answer));
        const d =
          x * (e[1] * f[2] - f[1] * e[2]) -
          y * (e[0] * f[2] - f[0] * e[2]) +
          z * (e[0] * f[1] - f[0] * e[1]);
        return same(d, 0) && e[0] * f[1] !== e[1] * f[0];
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
  [5, 12],
  [12, -5],
  [2, 3],
  [3, -2],
];
const C = range(0, CLEAN.length - 1);
const pointDistance = line(
  "h2-point-line-distance",
  "점과 직선 사이의 거리",
  "직선의 방정식을 ax+by+c=0 꼴로 놓고 공식을 씁니다.",
  () =>
    rowsOf([C, r(4), r(4), range(-12, 12)], ([i, p, s, c]) => {
      const [a, b] = CLEAN[i];
      const n = a * p + b * s + c;
      if (!n || !c) return false;
      const [, d] = gapSquared([a, b, c], p, s);
      // 원점은 조금만, 유리화한 분모가 남는 것도 조금만 둔다.
      return thin((!p && !s ? 2 : 6) * (d > 1 ? 5 : 1), i, p, s, c);
    }),
  ([i, p, s, c]) => {
    const [a, b] = CLEAN[i];
    return view(
      `점 $${bare(p, s, true)}$${withWa(s)} 다음 직선 사이의 거리를 구하시오.`,
      () => planeEquation(a, b, c),
      () => valuesAnswer(rootOf(...gapSquared([a, b, c], p, s))),
      // 직선 위의 점 가운데 가장 가까운 점까지의 거리.
      (answer) => {
        const o: [number, number] = [0, -c / b];
        const k = ((p - o[0]) * b - (s - o[1]) * a) / (a * a + b * b);
        return oneValue(answer, far(p, s, o[0] + k * b, o[1] - k * a));
      },
    );
  },
);
const parallelDistance = line(
  "h2-parallel-lines-distance",
  "평행한 두 직선 사이의 거리",
  "한 직선 위의 점 하나를 잡아 다른 직선까지의 거리를 구합니다.",
  // 둘째 직선은 첫 직선의 계수에 m 배
  () =>
    rowsOf([C, r(12), r(12), [1, 2]], ([i, c, d, m]) => {
      const [a, b] = CLEAN[i];
      if (c === d || (c === 0 && d === 0) || (m > 1 && a + Math.abs(b) > 5))
        return false;
      const [, k] = q((c - d) ** 2, a * a + b * b);
      return thin((k > 1 ? 24 : 4) * (m > 1 ? 3 : 1), i, c, d, m);
    }),
  ([i, c, d, m]) => {
    const [a, b] = CLEAN[i];
    return view(
      "평행한 다음 두 직선 사이의 거리를 구하시오.",
      (t) =>
        listed([planeEquation(a, b, c), planeEquation(m * a, m * b, m * d)], t),
      () => valuesAnswer(rootOf(...q((c - d) ** 2, a * a + b * b))),
      (answer) => {
        // 첫 직선에서 수직인 방향으로 둘째 직선까지 간다.
        const y = -c / b;
        const k = -(m * b * y + m * d) / (m * a * a + m * b * b);
        return oneValue(answer, Math.hypot(k * a, k * b));
      },
    );
  },
);
const distanceConstant = line(
  "h2-point-line-distance-constant",
  "점과 직선 사이의 거리로 상수 구하기",
  "거리의 식에서 절댓값 안의 식이 양수인 경우와 음수인 경우로 나누어 구합니다.",
  // 거리 = h/√(a²+b²) — 5 · 13 의 배수이거나 √ 를 약분한 값
  () =>
    rowsOf([C, r(3), r(3), range(1, 3)], ([i, p, s, h]) => thin(2, i, p, s, h)),
  ([i, p, s, h]) => {
    const [a, b] = CLEAN[i];
    const n = a * a + b * b;
    // 거리 h√n / (n 이 제곱수면 √n), 곧 |ap + bs + k| = h·n 또는 h√n
    const w = Number.isInteger(Math.sqrt(n)) ? h * Math.sqrt(n) : h * n;
    const length = rootOf(w * w, n);
    return view(
      `점 $${bare(p, s, true)}$${withWa(s)} 다음 직선 사이의 거리가 $${surdOf(length, true)}$일 때, 상수 $k$의 값을 모두 구하시오.`,
      () =>
        familyText([
          [0, a],
          [0, b],
          [1, 0],
        ]),
      () =>
        rootsAnswer([root(-a * p - b * s - w), root(-a * p - b * s + w)], "k"),
      (answer) => {
        const v = readDistinctRoots(answer, "k");
        return (
          v?.length === 2 &&
          v.every(
            (k) =>
              k[1] === 0 &&
              k[3] === 1 &&
              same((a * p + b * s + k[0]) ** 2 / n, (w * w) / n),
          )
        );
      },
    );
  },
);
const triangleArea = line(
  "h2-triangle-area-coordinates",
  "세 점을 꼭짓점으로 하는 삼각형의 넓이",
  "한 변의 길이와, 나머지 꼭짓점에서 그 변을 포함하는 직선까지의 거리를 곱해 반으로 나눕니다.",
  () =>
    rowsOf([r(4), r(4), r(4), r(4), r(4), r(4)], (v) => {
      const k = Math.abs(cross(v));
      return k > 4 && k <= 40 && thin(k % 2 ? 900 : 300, ...v);
    }),
  (v) =>
    view(
      "다음 세 점을 꼭짓점으로 하는 삼각형의 넓이를 구하시오.",
      (t) => three(v, t),
      () => numberAnswer(Math.abs(cross(v)), 2),
      // 세 변의 길이만으로 구한 넓이.
      (answer) => {
        const [a, b, c] = [
          far(v[0], v[1], v[2], v[3]),
          far(v[2], v[3], v[4], v[5]),
          far(v[4], v[5], v[0], v[1]),
        ];
        const s = (a + b + c) / 2;
        return same(
          Math.sqrt(s * (s - a) * (s - b) * (s - c)),
          numberValue(answer),
          1e-6,
        );
      },
    ),
);
const foot = line(
  "h2-line-foot",
  "점에서 직선에 내린 수선의 발",
  "점을 지나고 직선에 수직인 직선을 구해 두 직선의 교점을 찾습니다.",
  // 발 (u, v)에서 법선 방향으로 h 배 간 점
  () =>
    rowsOf([range(0, 11), r(4), r(4), [-2, -1, 1, 2]], ([i, u, v, h]) => {
      const [a, b] = CLEAN[i];
      return (
        a * u + b * v !== 0 &&
        Math.abs(u + h * a) < 9 &&
        Math.abs(v + h * b) < 9 &&
        thin(3, i, u, v, h)
      );
    }),
  ([i, u, v, h]) => {
    const [a, b] = CLEAN[i];
    const [p, s] = [u + h * a, v + h * b];
    return view(
      `점 $${bare(p, s, true)}$에서 다음 직선에 내린 수선의 발의 좌표를 구하시오.`,
      () => planeEquation(a, b, -a * u - b * v),
      () =>
        pointAnswer([
          [u, 1],
          [v, 1],
        ]),
      (answer) => {
        const [o] = readPoint(answer);
        return (
          same(a * (o[0] - u) + b * (o[1] - v), 0) &&
          same((p - o[0]) * -b + (s - o[1]) * a, 0)
        );
      },
    );
  },
);

export const HIGH_COORDINATE_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  distanceLine,
  distancePlane,
  distanceUnknown,
  equidistantAxis,
  circumcenter,
  divideLine,
  dividePlane,
  midpoint,
  divideUnknown,
  centroid,
  centroidUnknown,
  parallelogram,
  squareSum,
  pointSlope,
  lineAngle,
  twoPoints,
  intercepts,
  generalForm,
  parallelThrough,
  perpendicularThrough,
  bisector,
  parallelConstant,
  perpendicularConstant,
  throughIntersection,
  fixedPoint,
  concurrent,
  pointDistance,
  parallelDistance,
  distanceConstant,
  triangleArea,
  foot,
];
