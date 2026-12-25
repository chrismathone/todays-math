import type { ArithmeticV2Definition } from "../../types";
import { listed, numberAnswer, numberValue, shown } from "./algebraShared";
import { thin } from "./calculusShared";
import {
  bare,
  circleText,
  coprime,
  integerCircle,
  oneValue,
  planeEquation,
  pointAnswer,
  readCircles,
  readPoint,
  readZero,
  rootOf,
  rowsOf,
  same,
  segment,
  spot,
  tail,
  valuesAnswer,
  view,
  zeroAnswer,
  type Plane,
} from "./common2Shared";
import { nonzero, polyText, range, univariate, once } from "./core";
import { typesOf } from "./expression";

const move = typesOf("공통수학2", "도형의 방정식", "도형의 이동");
const r = (n: number) => range(-n, n);
const far = (a: number, b: number, c: number, d: number) =>
  Math.hypot(a - c, b - d);

/** x축의 방향으로 a만큼, y축의 방향으로 b만큼. 0 인 쪽은 적지 않는다. */
const shiftWords = (a: number, b: number) =>
  [
    a ? `$x$축의 방향으로 $${a}$만큼` : "",
    b ? `$y$축의 방향으로 $${b}$만큼` : "",
  ]
    .filter(Boolean)
    .join(", ");
const askShift = (a: number, b: number, what: string, last: string) =>
  `다음 ${what} ${shiftWords(a, b)} 평행이동한 ${last} 구하시오.`;
const arrow = (from: string, to: string, t: boolean) =>
  `${from} ${t ? "\\to" : "→"} ${to}`;

/** 대칭이동 0 ~ 3 = x축, y축, 원점, 직선 y = x */
const MIRRORS = ["$x$축", "$y$축", "원점", "직선 $y=x$"];
const mirror = (k: number, x: number, y: number): [number, number] =>
  k === 0 ? [x, -y] : k === 1 ? [-x, y] : k === 2 ? [-x, -y] : [y, x];
/** 두 점이 그 대칭의 짝인가: 중점이 축 위에 있고 이은 선분이 축에 수직이다. */
const mirrored = (
  k: number,
  [a, b]: readonly [number, number],
  [c, d]: readonly [number, number],
) =>
  k === 0
    ? a === c && b + d === 0
    : k === 1
      ? b === d && a + c === 0
      : k === 2
        ? a + c === 0 && b + d === 0
        : a + c === b + d && a - c === d - b;
const askMirror = (k: number, what: string, last: string) =>
  `다음 ${what} ${MIRRORS[k]}에 대하여 대칭이동한 ${last} 구하시오.`;
const pt = (x: number, y: number) =>
  pointAnswer([
    [x || 0, 1],
    [y || 0, 1],
  ]);

const translatePoint = move(
  "h2-translate-point",
  "점의 평행이동",
  "x좌표에는 x축의 방향으로 옮긴 만큼, y좌표에는 y축의 방향으로 옮긴 만큼 더합니다.",
  () =>
    rowsOf(
      [r(6), r(6), r(5), r(5)],
      ([x, y, a, b]) =>
        (a !== 0 || b !== 0) && thin(a && b ? 5 : 20, x, y, a, b),
    ),
  ([x, y, a, b]) =>
    view(
      askShift(a, b, "점을", "점의 좌표를"),
      (t) => bare(x, y, t),
      () => pt(x + a, y + b),
      (answer) => {
        const [p] = readPoint(answer);
        return p[0] - a === x && p[1] - b === y;
      },
    ),
);
const translateRule = move(
  "h2-translate-rule",
  "평행이동에 의하여 옮겨지는 점과 옮기기 전의 점",
  "옮겨지는 점은 옮긴 만큼 더하고, 옮기기 전의 점은 옮긴 만큼 뺍니다.",
  () =>
    rowsOf([[0, 1], r(5), r(5), nonzero(5), nonzero(5)], (v) =>
      thin(v[0] ? 6 : 12, ...v),
    ),
  ([m, x, y, a, b]) =>
    view(
      `평행이동 $${arrow(bare("x", "y", true), bare(`x${tail(a)}`, `y${tail(b)}`, true), true)}$에 의하여 다음 점${m ? "으로 옮겨지는" : "이 옮겨지는"} 점의 좌표를 구하시오.`,
      (t) => bare(x, y, t),
      () => (m ? pt(x - a, y - b) : pt(x + a, y + b)),
      (answer) => {
        const [p] = readPoint(answer);
        const [from, to] = m ? [p, [x, y]] : [[x, y], p];
        return to[0] - from[0] === a && to[1] - from[1] === b;
      },
    ),
);
const translateFind = move(
  "h2-translate-find",
  "한 점이 옮겨진 곳으로 다른 점의 평행이동 구하기",
  "두 점의 좌표의 차로 얼마나 옮겼는지 구합니다.",
  () =>
    rowsOf(
      [r(4), r(4), r(4), r(4), r(4), r(4)],
      (v) =>
        v[0] !== v[2] &&
        v[1] !== v[3] &&
        (v[0] !== v[4] || v[1] !== v[5]) &&
        (v[2] !== v[4] || v[3] !== v[5]) &&
        thin(150, ...v),
    ),
  ([a, b, c, d, x, y]) =>
    view(
      `점을 다음과 같이 옮기는 평행이동에 의하여 점 $${bare(x, y, true)}$${[0, 1, 3, 6, 7, 8].includes(Math.abs(y)) ? "이" : "가"} 옮겨지는 점의 좌표를 구하시오.`,
      (t) => arrow(bare(a, b, t), bare(c, d, t), t),
      () => pt(x + c - a, y + d - b),
      // 네 점은 평행사변형을 이룬다: 대각선의 중점이 같다.
      (answer) => {
        const [p] = readPoint(answer);
        return p[0] + a === x + c && p[1] + b === y + d;
      },
    ),
);

/** 도형의 식 검산: 원래 도형 위의 점을 옮기면 답의 식을 만족시킨다. */
const linePoints = ([a, b, c]: Plane): [number, number][] =>
  a && b
    ? [0, 1, -2].map((x) => [x, -(a * x + c) / b])
    : b
      ? [0, 1, -2].map((x) => [x, -c / b])
      : [0, 1, -2].map((y) => [-c / a, y]);
const carries = (
  answer: Parameters<typeof readZero>[0],
  from: Plane,
  to: (x: number, y: number) => readonly [number, number],
) => {
  const f = readZero(answer);
  return f !== null && linePoints(from).every((p) => same(f(...to(...p)), 0));
};
const NORMALS = once(() =>
  rowsOf([range(1, 5), nonzero(5)], ([a, b]) => coprime(a, b)),
);
const N = range(0, NORMALS().length - 1);
const translateLine = move(
  "h2-translate-line",
  "직선의 평행이동",
  "x축의 방향으로 a만큼, y축의 방향으로 b만큼 옮기면 x 대신 x-a, y 대신 y-b를 대입합니다.",
  () =>
    rowsOf([N, r(6), r(4), r(4)], ([i, c, a, b]) => {
      const [m, n] = NORMALS()[i];
      return (
        (a !== 0 || b !== 0) &&
        m * a + n * b !== 0 &&
        thin(a && b ? 5 : 16, i, c, a, b)
      );
    }),
  ([i, c, a, b]) => {
    const [m, n] = NORMALS()[i];
    return view(
      askShift(a, b, "직선을", "직선의 방정식을"),
      () => planeEquation(m, n, c),
      () => zeroAnswer([m, n, c - m * a - n * b]),
      (answer) => carries(answer, [m, n, c], (x, y) => [x + a, y + b]),
    );
  },
);
/** 원 위의 네 점을 옮겨 답의 식에 대입한다. */
const carriesCircle = (
  answer: Parameters<typeof readCircles>[0],
  [a, b, w]: readonly number[],
  to: (x: number, y: number) => readonly [number, number],
) => {
  const c = readCircles(answer);
  return (
    c.length === 1 &&
    [0.2, 1.7, 3.1, 4.9].every((s) =>
      same(
        c[0].at(
          ...to(a + Math.sqrt(w) * Math.cos(s), b + Math.sqrt(w) * Math.sin(s)),
        ),
        0,
      ),
    )
  );
};
const RADII = [1, 4, 9, 16, 25, 2, 5, 7];
const translateCircle = move(
  "h2-translate-circle",
  "원의 평행이동",
  "중심만 옮기고 반지름의 길이는 그대로 둡니다.",
  () =>
    rowsOf(
      [r(4), r(4), range(0, 7), r(4), r(4)],
      ([p, s, i, a, b]) =>
        (a !== 0 || b !== 0) && thin(a && b ? 30 : 90, p, s, i, a, b),
    ),
  ([p, s, i, a, b]) =>
    view(
      askShift(a, b, "원을", "원의 방정식을"),
      (t) => circleText(p, s, RADII[i], t),
      () => integerCircle(p + a, s + b, RADII[i]),
      (answer) =>
        carriesCircle(answer, [p, s, RADII[i]], (x, y) => [x + a, y + b]),
    ),
);

/** y = a(x − p)² + q */
const vertexText = ([a, p, s]: readonly number[], t: boolean) => {
  const k = Math.abs(a) === 1 ? (a < 0 ? "-" : "") : String(a);
  const base = p ? `(x ${p < 0 ? "+" : "-"} ${Math.abs(p)})` : "x";
  return `y=${k}${base}${t ? "^{2}" : "^2"}${tail(s)}`;
};
const vertexForm = shown(
  "expression",
  vertexText,
  (v) => v.length === 3 && v[0] !== 0,
);
const translateParabola = move(
  "h2-translate-parabola",
  "이차함수의 그래프의 평행이동",
  "x축의 방향으로 a만큼, y축의 방향으로 b만큼 옮기면 x 대신 x-a, y 대신 y-b를 대입합니다.",
  () =>
    rowsOf(
      [[1, -1, 2, -2, 3], r(3), r(5), r(4), r(4)],
      ([k, p, s, a, b]) =>
        (a !== 0 || b !== 0) && thin(a && b ? 12 : 40, k, p, s, a, b),
    ),
  ([k, p, s, a, b]) =>
    view(
      `다음 이차함수의 그래프를 ${shiftWords(a, b)} 평행이동한 그래프의 식을 $y=a(x-p)^{2}+q$ 꼴로 나타내시오.`,
      (t) => vertexText([k, p, s], t),
      () => vertexForm.write(k, p + a, s + b),
      (answer) => {
        const v = vertexForm.read(answer);
        return (
          v !== null &&
          [-2, 0, 1, 3].every(
            (x) =>
              v[0] * (x + a - v[1]) ** 2 + v[2] === k * (x - p) ** 2 + s + b,
          )
        );
      },
    ),
);
const translateConstant = move(
  "h2-translate-line-constant",
  "평행이동한 직선이 지나는 점으로 상수 구하기",
  "평행이동한 직선의 방정식에 점의 좌표를 대입합니다.",
  // m = 0 이면 x축의 방향으로 k, y축의 방향으로 b
  () =>
    rowsOf([[0, 1], N, r(5), nonzero(4), r(4), r(4)], ([m, i, c, b, x, y]) => {
      const [u, v] = NORMALS()[i];
      const n = m ? u * (x - b) + v * y + c : u * x + v * (y - b) + c;
      const d = m ? v : u;
      return (
        n % d === 0 &&
        Math.abs(n / d) <= 12 &&
        n !== 0 &&
        thin(Math.abs(d) === 1 ? 160 : 24, m, i, c, b, x, y)
      );
    }),
  ([m, i, c, b, x, y]) => {
    const [u, v] = NORMALS()[i];
    const words = m
      ? `$x$축의 방향으로 $${b}$만큼, $y$축의 방향으로 $k$만큼`
      : `$x$축의 방향으로 $k$만큼, $y$축의 방향으로 $${b}$만큼`;
    return view(
      `다음 직선을 ${words} 평행이동한 직선이 점 $${bare(x, y, true)}$${[0, 1, 3, 6, 7, 8].includes(Math.abs(y)) ? "을" : "를"} 지날 때, 상수 $k$의 값을 구하시오.`,
      () => planeEquation(u, v, c),
      () =>
        numberAnswer(
          m ? (u * (x - b) + v * y + c) / v : (u * x + v * (y - b) + c) / u,
        ),
      // 점을 거꾸로 옮기면 처음 직선 위에 있다.
      (answer) => {
        const k = numberValue(answer);
        const [p, s] = m ? [x - b, y - k] : [x - k, y - b];
        return same(u * p + v * s + c, 0);
      },
    );
  },
);

const mirrorPoint = move(
  "h2-reflect-point",
  "점의 대칭이동",
  "x축은 y좌표의 부호를, y축은 x좌표의 부호를, 원점은 두 좌표의 부호를 바꾸고, 직선 y=x는 두 좌표를 서로 바꿉니다.",
  () =>
    rowsOf([range(0, 3), r(7), r(7)], ([k, x, y]) => {
      const [u, v] = mirror(k, x, y);
      return (u !== x || v !== y) && x !== 0 && y !== 0;
    }),
  ([k, x, y]) =>
    view(
      askMirror(k, "점을", "점의 좌표를"),
      (t) => bare(x, y, t),
      () => pt(...mirror(k, x, y)),
      (answer) => mirrored(k, [x, y], readPoint(answer)[0]),
    ),
);
const mirrorLine = move(
  "h2-reflect-line",
  "직선의 대칭이동",
  "x축은 y 대신 -y를, y축은 x 대신 -x를, 원점은 둘 다를, 직선 y=x는 x와 y를 서로 바꾸어 대입합니다.",
  () =>
    rowsOf(
      [range(0, 3), N, nonzero(8)],
      ([k, i]) => k < 3 || NORMALS()[i][0] !== NORMALS()[i][1],
    ),
  ([k, i, c]) => {
    const [a, b] = NORMALS()[i];
    return view(
      askMirror(k, "직선을", "직선의 방정식을"),
      () => planeEquation(a, b, c),
      () => zeroAnswer([...mirror(k, a, b), c]),
      (answer) => carries(answer, [a, b, c], (x, y) => mirror(k, x, y)),
    );
  },
);
const mirrorCircle = move(
  "h2-reflect-circle",
  "원의 대칭이동",
  "중심만 대칭이동하고 반지름의 길이는 그대로 둡니다.",
  () =>
    rowsOf(
      [range(0, 3), nonzero(5), nonzero(5), range(0, 7)],
      ([k, a, b, i]) => (k < 3 || a !== b) && thin(2, k, a, b, i),
    ),
  ([k, a, b, i]) =>
    view(
      askMirror(k, "원을", "원의 방정식을"),
      (t) => circleText(a, b, RADII[i], t),
      () => integerCircle(...mirror(k, a, b), RADII[i]),
      (answer) =>
        carriesCircle(answer, [a, b, RADII[i]], (x, y) => mirror(k, x, y)),
    ),
);
const quadratic = shown(
  "expression",
  (v, t) => `y=${polyText(univariate(v), t)}`,
  (v) => v.length === 3 && v[0] !== 0,
);
const mirrorParabola = move(
  "h2-reflect-parabola",
  "이차함수의 그래프의 대칭이동",
  "x축은 y 대신 -y를, y축은 x 대신 -x를, 원점은 둘 다를 대입합니다.",
  () =>
    rowsOf([range(0, 2), [1, -1, 2, -2, 3], nonzero(6), r(6)], (v) =>
      thin(v[3] ? 1 : 3, ...v),
    ),
  ([k, a, b, c]) =>
    view(
      askMirror(k, "이차함수의 그래프를", "그래프의 식을"),
      (t) => `y=${polyText(univariate([a, b, c]), t)}`,
      () =>
        quadratic.write(
          ...(k === 0 ? [-a, -b, -c] : k === 1 ? [a, -b, c] : [-a, b, -c]).map(
            (n) => n || 0,
          ),
        ),
      (answer) => {
        const v = quadratic.read(answer);
        return (
          v !== null &&
          [-2, 0, 1, 3].every((x) => {
            const [p, s] = mirror(k, x, a * x * x + b * x + c);
            return v[0] * p * p + v[1] * p + v[2] === (s || 0);
          })
        );
      },
    ),
);

const AXES = [
  [1, 1],
  [1, -1],
  [1, 2],
  [1, -2],
  [2, 1],
  [2, -1],
  [1, 3],
  [3, -1],
  [3, 1],
  [1, -3],
];
/** 직선 (a, b, c)에 대한 대칭점. */
const across = ([a, b, c]: Plane, x: number, y: number): [number, number] => {
  const k = (-2 * (a * x + b * y + c)) / (a * a + b * b);
  return [x + k * a, y + k * b];
};
const isAcross = (l: Plane, p: readonly number[], s: readonly number[]) =>
  same((l[0] * (p[0] + s[0])) / 2 + (l[1] * (p[1] + s[1])) / 2 + l[2], 0) &&
  same((p[0] - s[0]) * l[1] - (p[1] - s[1]) * l[0], 0);
const mirrorAcross = move(
  "h2-reflect-point-across-line",
  "직선에 대한 점의 대칭이동",
  "두 점의 중점이 직선 위에 있고, 두 점을 지나는 직선이 그 직선에 수직임을 씁니다.",
  () =>
    rowsOf([range(0, AXES.length - 1), r(7), r(5), r(5)], ([i, c, x, y]) => {
      const l = [AXES[i][0], AXES[i][1], c] as const;
      const [u, v] = across(l, x, y);
      if ((u === x && v === y) || !Number.isInteger(u) || !Number.isInteger(v))
        return false;
      return (
        Math.abs(u) < 10 && Math.abs(v) < 10 && thin(i < 2 ? 6 : 1, i, c, x, y)
      );
    }),
  ([i, c, x, y]) => {
    const l: Plane = [AXES[i][0], AXES[i][1], c];
    return view(
      `점 $${bare(x, y, true)}$${[0, 1, 3, 6, 7, 8].includes(Math.abs(y)) ? "을" : "를"} 다음 직선에 대하여 대칭이동한 점의 좌표를 구하시오.`,
      () => planeEquation(...l),
      () => pt(...across(l, x, y)),
      (answer) => isAcross(l, [x, y], readPoint(answer)[0]),
    );
  },
);
const mirrorCircleAcross = move(
  "h2-reflect-circle-across-line",
  "직선에 대한 원의 대칭이동",
  "원의 중심을 직선에 대하여 대칭이동합니다.",
  () =>
    rowsOf(
      [range(0, AXES.length - 1), r(6), r(4), r(4), range(0, 4)],
      ([i, c, x, y, k]) => {
        const l = [AXES[i][0], AXES[i][1], c] as const;
        const [u, v] = across(l, x, y);
        if (
          (u === x && v === y) ||
          !Number.isInteger(u) ||
          !Number.isInteger(v)
        )
          return false;
        return (
          Math.abs(u) < 10 &&
          Math.abs(v) < 10 &&
          thin(i < 2 ? 25 : 4, i, c, x, y, k)
        );
      },
    ),
  ([i, c, x, y, k]) => {
    const l: Plane = [AXES[i][0], AXES[i][1], c];
    return view(
      `다음 원을 직선 $${planeEquation(...l)}$에 대하여 대칭이동한 원의 방정식을 구하시오.`,
      (t) => circleText(x, y, RADII[k], t),
      () => integerCircle(...across(l, x, y), RADII[k]),
      (answer) => {
        const o = readCircles(answer);
        return (
          o.length === 1 &&
          o[0].r2 === RADII[k] &&
          isAcross(l, [x, y], [o[0].x, o[0].y])
        );
      },
    );
  },
);
const aboutPoint = move(
  "h2-reflect-point-about-point",
  "점에 대한 점의 대칭이동",
  "대칭의 중심이 두 점의 중점입니다.",
  () =>
    rowsOf(
      [r(5), r(5), r(4), r(4)],
      ([x, y, a, b]) =>
        x !== a && y !== b && (a !== 0 || b !== 0) && thin(4, x, y, a, b),
    ),
  ([x, y, a, b]) =>
    view(
      `다음 점을 점 $${bare(a, b, true)}$에 대하여 대칭이동한 점의 좌표를 구하시오.`,
      (t) => bare(x, y, t),
      () => pt(2 * a - x, 2 * b - y),
      (answer) => {
        const [p] = readPoint(answer);
        return (p[0] + x) / 2 === a && (p[1] + y) / 2 === b;
      },
    ),
);
const lineAboutPoint = move(
  "h2-reflect-line-about-point",
  "점에 대한 직선의 대칭이동",
  "점 (a, b)에 대하여 대칭이동하면 x 대신 2a-x, y 대신 2b-y를 대입합니다.",
  () =>
    rowsOf([N, r(6), r(3), r(3)], ([i, c, a, b]) => {
      const [m, n] = NORMALS()[i];
      return (
        (a !== 0 || b !== 0) && m * a + n * b + c !== 0 && thin(4, i, c, a, b)
      );
    }),
  ([i, c, a, b]) => {
    const [m, n] = NORMALS()[i];
    return view(
      `다음 직선을 점 $${bare(a, b, true)}$에 대하여 대칭이동한 직선의 방정식을 구하시오.`,
      () => planeEquation(m, n, c),
      () => zeroAnswer([m, n, -(2 * m * a + 2 * n * b + c)]),
      (answer) => carries(answer, [m, n, c], (x, y) => [2 * a - x, 2 * b - y]),
    );
  },
);

const combined = (k: number, a: number, b: number, first: number) =>
  first
    ? `다음 □ ${MIRRORS[k]}에 대하여 대칭이동한 후 ${shiftWords(a, b)} 평행이동한`
    : `다음 □ ${shiftWords(a, b)} 평행이동한 후 ${MIRRORS[k]}에 대하여 대칭이동한`;
const act =
  (k: number, a: number, b: number, first: number) =>
  (x: number, y: number): [number, number] => {
    if (!first) return mirror(k, x + a, y + b);
    const [u, v] = mirror(k, x, y);
    return [u + a, v + b];
  };
const combinedPoint = move(
  "h2-move-point-combined",
  "점의 평행이동과 대칭이동",
  "적힌 차례대로 좌표를 바꿉니다.",
  () =>
    rowsOf(
      [[0, 1], range(0, 3), nonzero(4), nonzero(4), nonzero(5), nonzero(5)],
      (v) => thin(20, ...v),
    ),
  ([f, k, a, b, x, y]) =>
    view(
      `${combined(k, a, b, f).replace("□", "점을")} 점의 좌표를 구하시오.`,
      (t) => bare(x, y, t),
      () => pt(...act(k, a, b, f)(x, y)),
      // 답에서 거꾸로 돌아가면 처음 점이다.
      (answer) => {
        const [p] = readPoint(answer);
        return f
          ? mirrored(k, [x, y], [p[0] - a, p[1] - b])
          : mirrored(k, [x + a, y + b], p);
      },
    ),
);
const combinedLine = move(
  "h2-move-line-combined",
  "직선의 평행이동과 대칭이동",
  "적힌 차례대로 식을 바꾸어 정리합니다.",
  () =>
    rowsOf(
      [[0, 1], range(0, 3), nonzero(3), nonzero(3), N, r(5)],
      ([f, k, a, b, i, c]) => thin(24, f, k, a, b, i, c),
    ),
  ([f, k, a, b, i, c]) => {
    const [m, n] = NORMALS()[i];
    return view(
      `${combined(k, a, b, f).replace("□", "직선을")} 직선의 방정식을 구하시오.`,
      () => planeEquation(m, n, c),
      () => {
        if (!f) return zeroAnswer([...mirror(k, m, n), c - m * a - n * b]);
        const [u, v] = mirror(k, m, n);
        return zeroAnswer([u, v, c - u * a - v * b]);
      },
      (answer) => carries(answer, [m, n, c], act(k, a, b, f)),
    );
  },
);
const combinedCircle = move(
  "h2-move-circle-combined",
  "원의 평행이동과 대칭이동",
  "적힌 차례대로 중심을 옮깁니다.",
  () =>
    rowsOf(
      [
        [0, 1],
        range(0, 3),
        nonzero(3),
        nonzero(3),
        nonzero(4),
        nonzero(4),
        range(0, 4),
      ],
      (v) => thin(60, ...v),
    ),
  ([f, k, a, b, x, y, i]) =>
    view(
      `${combined(k, a, b, f).replace("□", "원을")} 원의 방정식을 구하시오.`,
      (t) => circleText(x, y, RADII[i], t),
      () => integerCircle(...act(k, a, b, f)(x, y), RADII[i]),
      (answer) => carriesCircle(answer, [x, y, RADII[i]], act(k, a, b, f)),
    ),
);

const shortest = move(
  "h2-shortest-path",
  "거리의 합의 최솟값",
  "한 점을 축이나 직선에 대하여 대칭이동하여 꺾인 길을 곧게 폅니다.",
  // k = 0 x축, 1 y축, 3 직선 y = x. 두 점은 같은 쪽에 있다.
  () =>
    rowsOf([[0, 1, 3], r(6), r(6), r(6), r(6)], ([k, a, b, c, d]) => {
      const side = k === 0 ? b * d : k === 1 ? a * c : (a - b) * (c - d);
      if (side <= 0 || a > c || (a === c && b >= d)) return false;
      if (k === 0 ? a === c : k === 1 ? b === d : a + b === c + d) return false;
      const [u, v] = mirror(k, c, d);
      return thin(Number.isInteger(far(a, b, u, v)) ? 4 : 24, k, a, b, c, d);
    }),
  ([k, a, b, c, d]) =>
    view(
      `다음 두 점 $\\mathrm{A}$, $\\mathrm{B}$와 ${MIRRORS[k]} 위의 점 $\\mathrm{P}$에 대하여 $${segment("AP", true)}+${segment("BP", true)}$의 최솟값을 구하시오.`,
      (t) => listed([spot("A", a, b, t), spot("B", c, d, t)], t),
      () => {
        const [u, v] = mirror(k, c, d);
        return valuesAnswer(rootOf((a - u) ** 2 + (b - v) ** 2));
      },
      // 점 P 를 움직여 합의 최솟값을 직접 찾는다.
      (answer) => {
        const f = (s: number) => {
          const [x, y] = k === 0 ? [s, 0] : k === 1 ? [0, s] : [s, s];
          return far(x, y, a, b) + far(x, y, c, d);
        };
        let [low, high] = [-20, 20];
        for (let n = 0; n < 100; n++) {
          const [m, w] = [low + (high - low) / 3, high - (high - low) / 3];
          if (f(m) < f(w)) high = w;
          else low = m;
        }
        return oneValue(answer, f(low));
      },
    ),
);

export const HIGH_TRANSFORM_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  translatePoint,
  translateRule,
  translateFind,
  translateLine,
  translateCircle,
  translateParabola,
  translateConstant,
  mirrorPoint,
  mirrorLine,
  mirrorCircle,
  mirrorParabola,
  aboutPoint,
  lineAboutPoint,
  mirrorAcross,
  mirrorCircleAcross,
  combinedPoint,
  combinedLine,
  combinedCircle,
  shortest,
];
