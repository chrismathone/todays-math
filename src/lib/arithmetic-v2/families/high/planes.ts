import type { ArithmeticV2Definition } from "../../types";
import { coprime, listed } from "./algebraShared";
import { thin } from "./calculusShared";
import {
  eul,
  integerCircle,
  planeEquation,
  readCircles,
  readZero,
  rowsOf,
  view,
  zeroAnswer,
} from "./common2Shared";
import { nonzero, range, once } from "./core";
import { typesOf } from "./expression";
import {
  answerOf,
  distance,
  dot,
  isOne,
  isWhole,
  near,
  NUMBER,
  ONE,
  onSphere,
  reduced,
  root,
  size,
  SPACE_PLANE,
  spaceEquation,
  spaceText,
  SPHERE,
  sphereText,
  spotOf,
  tuple,
  vec,
  whole,
} from "./geometryShared";
import { readDistinctRoots, rootsAnswer } from "./solutions";

const plane = typesOf("기하", "벡터", "직선과 평면의 방정식");
const r = (n: number) => range(-n, n);
const m = (body: string) => `$\\mathrm{${body}}$`;
const equal = (name: string, v: readonly (number | string)[], t: boolean) =>
  `${vec(name, t)}=${tuple(v, t)}`;
const minus = (a: readonly number[], b: readonly number[]) =>
  a.map((x, i) => x - b[i]);

// ───────────────────────── 평면 위의 직선과 원 ─────────────────────────

/** 두 유형의 숫자가 겹치지 않게 갈래마다 다르게 솎는다. */
const lineRows = (kind: number) =>
  rowsOf(
    [nonzero(5), r(5), nonzero(5), nonzero(5)],
    ([a, b, u, w]) => coprime(u, w) && thin(7, kind, a, b, u, w),
  );
const lineDirection = plane(
  "geo-line-direction-vector",
  "한 점과 방향벡터로 직선의 방정식 구하기",
  "방향벡터가 (a, b)이면 직선의 기울기는 b/a입니다.",
  () => lineRows(1),
  ([a, b, u, w]) =>
    view(
      `점 $${tuple([a, b], true)}$${eul(b)} 지나고 방향벡터가 다음과 같은 직선의 방정식을 구하시오.`,
      (t) => equal("u", [u, w], t),
      () => zeroAnswer([w, -u, u * b - w * a]),
      (answer) => {
        const at = readZero(answer);
        return (
          at !== null && [0, 1, -3].every((s) => at(a + s * u, b + s * w) === 0)
        );
      },
    ),
);
const lineNormal = plane(
  "geo-line-normal-vector",
  "한 점과 법선벡터로 직선의 방정식 구하기",
  "직선 위의 점과 주어진 점을 잇는 벡터가 법선벡터에 수직입니다.",
  () => lineRows(2),
  ([a, b, u, w]) =>
    view(
      `점 $${tuple([a, b], true)}$${eul(b)} 지나고 법선벡터가 다음과 같은 직선의 방정식을 구하시오.`,
      (t) => equal("n", [u, w], t),
      () => zeroAnswer([u, w, -u * a - w * b]),
      (answer) => {
        const at = readZero(answer);
        return (
          at !== null && [0, 1, -3].every((s) => at(a - s * w, b + s * u) === 0)
        );
      },
    ),
);
/** 직선 · 평면의 식: 맨 앞의 계수를 양수로. */
const lineOf = ([a, b, c]: readonly number[]) =>
  a < 0 || (!a && b < 0)
    ? planeEquation(-a, -b, -c || 0)
    : planeEquation(a, b, c);
const cosineOf = (a: readonly number[], b: readonly number[]) =>
  root(dot(a, b) ** 2, dot(a, a) * dot(b, b));
/** 두 법선벡터가 이루는 각의 코사인의 절댓값을 외적(사인)으로. */
const cosineBySine = (a: readonly number[], b: readonly number[]) => {
  const [x, y] = [a, b].map((v) => [...v, 0].slice(0, 3));
  const c = [0, 1, 2].map(
    (i) => x[(i + 1) % 3] * y[(i + 2) % 3] - x[(i + 2) % 3] * y[(i + 1) % 3],
  );
  return Math.sqrt(1 - dot(c, c) / (dot(a, a) * dot(b, b)));
};
const lineAngle = plane(
  "geo-line-angle",
  "두 직선이 이루는 각의 코사인 값",
  "두 직선의 법선벡터 또는 방향벡터가 이루는 각의 코사인 값의 절댓값입니다.",
  () =>
    rowsOf(
      [range(1, 5), nonzero(5), range(1, 5), nonzero(5)],
      ([a, b, c, d]) => {
        const w = (a * a + b * b) * (c * c + d * d);
        const e = a * c + b * d;
        return (
          coprime(a, b) &&
          coprime(c, d) &&
          e !== 0 &&
          a * d !== b * c &&
          (isWhole(w) || (w <= 100 && thin(2, a, b, c, d)))
        );
      },
    ),
  ([a, b, c, d]) => {
    const [p, s] = [((a * 3 + d) % 7) - 3 || 4, ((c * 5 + b) % 9) - 4 || 2];
    return view(
      "다음 두 직선이 이루는 예각의 크기를 $\\theta$라 할 때, $\\cos\\theta$의 값을 구하시오.",
      (t) => listed([lineOf([a, b, p]), lineOf([c, d, s])], t),
      () => ONE.write(cosineOf([a, b], [c, d])),
      (answer) => isOne(answer, cosineBySine([a, b], [c, d])),
    );
  },
);
const circleVector = plane(
  "geo-circle-vector",
  "벡터로 나타낸 원의 방정식",
  "위치벡터의 차의 크기는 두 점 사이의 거리입니다.",
  () =>
    rowsOf(
      [r(6), r(6), [1, 4, 9, 16, 25, 36, 2, 3, 5, 8]],
      ([a, b, w]) => (a !== 0 || b !== 0) && thin(isWhole(w) ? 2 : 6, a, b, w),
    ),
  ([a, b, w]) =>
    view(
      `좌표평면에서 점 ${m("A")}의 위치벡터가 $${equal("a", [a, b], true)}$일 때, 다음을 만족시키는 점 ${m("P")}가 나타내는 도형의 방정식을 구하시오. (단, $${vec("p", true)}$는 점 ${m("P")}의 위치벡터이다.)`,
      (t) =>
        `${size(`${vec("p", t)} - ${vec("a", t)}`, t)}=${NUMBER.text(root(w), t)}`,
      () => integerCircle(a, b, w),
      (answer) => {
        const [c] = readCircles(answer);
        const s = Math.sqrt(w);
        return [0.4, 1.9, 3.3].every((x) =>
          near(c.at(a + s * Math.cos(x), b + s * Math.sin(x)), 0),
        );
      },
    ),
);

// ───────────────────────── 평면의 방정식 ─────────────────────────

const PLANE = answerOf(SPACE_PLANE);
/** 답의 평면이 주어진 점을 모두 지나는가. 한 직선 위에 있지 않은 세 점이면 평면이 정해진다. */
const holds = (
  answer: ReturnType<typeof PLANE.write>,
  points: readonly (readonly number[])[],
) => {
  const v = PLANE.read(answer);
  return (
    v !== null && points.every((p) => near(dot(v.slice(0, 3), p) + v[3], 0))
  );
};
/** 법선벡터 n 에 수직인, 서로 평행하지 않은 두 벡터. */
const across = ([a, b, c]: readonly number[]) =>
  c
    ? [
        [c, 0, -a],
        [0, c, -b],
      ]
    : b
      ? [
          [b, -a, 0],
          [0, 0, 1],
        ]
      : [
          [0, 1, 0],
          [0, 0, 1],
        ];
const planeAt = (n: readonly number[], p: readonly number[]) =>
  reduced([...n, -dot(n, p)]);
const threeOn = (n: readonly number[], p: readonly number[]) => [
  p,
  ...across(n).map((d) => p.map((x, i) => x + d[i])),
];
const cross = (a: readonly number[], b: readonly number[]) =>
  [0, 1, 2].map(
    (i) => a[(i + 1) % 3] * b[(i + 2) % 3] - a[(i + 2) % 3] * b[(i + 1) % 3],
  );
/** 법선벡터. 0 인 성분은 하나까지. */
const NORMALS = once(() =>
  rowsOf(
    [r(4), r(4), r(4)],
    (v) => v.filter((x) => !x).length < 2 && coprime(...v),
  ),
);
/** 맨 앞의 0 이 아닌 성분이 양수인 것. */
const FRONT = once(() => NORMALS().filter((v) => v.find((x) => x)! > 0));
const SPOTS = once(() =>
  rowsOf([r(4), r(4), r(4)], (v) => v.filter((x) => !x).length < 2),
);
const pick = (
  list: readonly number[][],
  other: readonly number[][],
  n: number,
) =>
  list.flatMap((a) =>
    other.filter((b) => thin(n, ...a, ...b)).map((b) => [...a, ...b]),
  );
const planeNormal = plane(
  "geo-plane-normal-vector",
  "한 점과 법선벡터로 평면의 방정식 구하기",
  "법선벡터가 (a, b, c)인 평면의 방정식은 ax+by+cz+d=0 꼴입니다.",
  () => pick(NORMALS(), SPOTS(), 200),
  (v) => {
    const [n, p] = [v.slice(0, 3), v.slice(3)];
    return view(
      `점 $${tuple(p, true)}$${eul(p[2])} 지나고 법선벡터가 다음과 같은 평면의 방정식을 구하시오.`,
      (t) => equal("n", n, t),
      () => PLANE.write(planeAt(n, p)),
      (answer) => holds(answer, threeOn(n, p)),
    );
  },
);
const planeParallel = plane(
  "geo-plane-parallel-through-point",
  "한 점을 지나고 한 평면에 평행한 평면의 방정식",
  "평행한 두 평면은 같은 법선벡터로 나타낼 수 있습니다.",
  () => pick(FRONT(), SPOTS(), 100),
  (v) => {
    const [n, p] = [v.slice(0, 3), v.slice(3)];
    const d = -dot(n, p);
    // 주어진 평면은 구하는 평면과 다르다.
    const [first] = constants(v);
    return view(
      `점 $${tuple(p, true)}$${eul(p[2])} 지나고 다음 평면에 평행한 평면의 방정식을 구하시오.`,
      () => spaceEquation([...n, first === d ? d + 1 : first]),
      () => PLANE.write(planeAt(n, p)),
      (answer) => holds(answer, threeOn(n, p)),
    );
  },
);
const planeSegment = plane(
  "geo-plane-perpendicular-segment",
  "선분에 수직인 평면의 방정식",
  "선분의 두 끝점을 잇는 벡터가 평면의 법선벡터입니다. 수직이등분하는 평면은 중점을 지납니다.",
  // [방식(0 = 점 A 를 지남, 1 = 중점을 지남), A, AB]
  () =>
    pick(SPOTS(), NORMALS(), 170).flatMap((v) =>
      [0, 1]
        .filter((k) => thin(2, k, ...v))
        .map((k) => [
          k,
          ...v.slice(0, 3),
          ...v.slice(3).map((x) => (k ? 2 * x : x)),
        ]),
    ),
  ([k, ...v]) => {
    const [a, d] = [v.slice(0, 3), v.slice(3)];
    const b = a.map((x, i) => x + d[i]);
    const p = k ? a.map((x, i) => x + d[i] / 2) : a;
    return view(
      `다음 두 점에 대하여 ${k ? `선분 ${m("AB")}를 수직이등분하는` : `점 ${m("A")}를 지나고 직선 ${m("AB")}에 수직인`} 평면의 방정식을 구하시오.`,
      (t) => listed([spotOf("A", a, t), spotOf("B", b, t)], t),
      () => PLANE.write(planeAt(d, p)),
      (answer) => {
        const c = PLANE.read(answer);
        if (!c) return false;
        if (!k) return holds(answer, threeOn(d, a));
        // 평면 위의 점은 두 점에서 같은 거리에 있다.
        const n = c.slice(0, 3);
        const o = n.map((x) => (-c[3] * x) / dot(n, n));
        return [o, ...across(n).map((u) => u.map((x, i) => x + o[i]))].every(
          (q) => near(distance(q, a), distance(q, b)),
        );
      },
    );
  },
);
const planeThree = plane(
  "geo-plane-three-points",
  "세 점을 지나는 평면의 방정식",
  "세 점으로 만든 두 벡터에 모두 수직인 벡터를 구하거나, ax+by+cz+d=0에 세 점의 좌표를 대입합니다.",
  () =>
    rowsOf([r(2), r(2), r(2), r(2), r(3), r(2), r(2), r(3), r(2)], (v) => {
      if (!thin(960, ...v)) return false;
      const [a, b, c] = [v.slice(0, 3), v.slice(3, 6), v.slice(6)];
      const n = cross(minus(b, a), minus(c, a));
      if (n.filter((x) => x).length < 2) return false;
      const e = planeAt(n, a);
      return (
        Math.max(...e.slice(0, 3).map(Math.abs)) <= 4 && Math.abs(e[3]) <= 9
      );
    }),
  (v) => {
    const spots = [v.slice(0, 3), v.slice(3, 6), v.slice(6)];
    return view(
      "다음 세 점을 지나는 평면의 방정식을 구하시오.",
      (t) =>
        listed(
          spots.map((p, i) => spotOf("ABC"[i], p, t)),
          t,
        ),
      () =>
        PLANE.write(
          planeAt(
            cross(minus(spots[1], spots[0]), minus(spots[2], spots[0])),
            spots[0],
          ),
        ),
      (answer) => holds(answer, spots),
    );
  },
);
const planeIntercepts = plane(
  "geo-plane-intercepts",
  "좌표축과 만나는 세 점으로 평면의 방정식 구하기",
  "x절편, y절편, z절편이 각각 a, b, c인 평면의 방정식은 x/a+y/b+z/c=1입니다.",
  () => rowsOf([nonzero(6), nonzero(6), nonzero(6)], (v) => thin(2, ...v)),
  (v) => {
    const spots = v.map((x, i) => [0, 1, 2].map((k) => (k === i ? x : 0)));
    return view(
      "다음 세 점을 지나는 평면의 방정식을 구하시오.",
      (t) =>
        listed(
          spots.map((p, i) => spotOf("ABC"[i], p, t)),
          t,
        ),
      () =>
        PLANE.write(
          reduced([v[1] * v[2], v[0] * v[2], v[0] * v[1], -v[0] * v[1] * v[2]]),
        ),
      (answer) => holds(answer, spots),
    );
  },
);
/** 법선벡터 둘 [n, k]. 서로 평행하지 않다. */
const NORMAL_PAIRS = once(() =>
  pick(FRONT(), FRONT(), 7).filter((v) =>
    cross(v.slice(0, 3), v.slice(3)).some((x) => x),
  ),
);
const constants = (v: readonly number[]) => {
  const h = v.reduce((s, x, i) => (s * 5 + (x + 5) * (i + 2)) % 997, 3);
  return [(h % 9) - 4, (Math.floor(h / 9) % 9) - 4];
};
const planeAngle = plane(
  "geo-plane-angle",
  "두 평면이 이루는 각의 코사인 값",
  "두 평면의 법선벡터가 이루는 각의 코사인 값의 절댓값입니다.",
  () =>
    NORMAL_PAIRS().filter((v) => {
      const [a, b] = [v.slice(0, 3), v.slice(3)];
      const w = dot(a, a) * dot(b, b);
      return dot(a, b) !== 0 && (isWhole(w) || (w <= 100 && thin(2, ...v)));
    }),
  (v) => {
    const [a, b] = [v.slice(0, 3), v.slice(3)];
    const [p, s] = constants(v);
    return view(
      "다음 두 평면이 이루는 예각의 크기를 $\\theta$라 할 때, $\\cos\\theta$의 값을 구하시오.",
      (t) => listed([spaceEquation([...a, p]), spaceEquation([...b, s])], t),
      () => ONE.write(cosineOf(a, b)),
      (answer) => isOne(answer, cosineBySine(a, b)),
    );
  },
);
/** ax + by + cz + d = 0 의 계수 하나가 k. */
const withK = (n: readonly number[], at: number, d: number) => {
  const names = ["x", "y", "z"];
  let out = "";
  n.forEach((x, i) => {
    if (i !== at && !x) return;
    const body =
      i === at
        ? `k${names[i]}`
        : `${Math.abs(x) === 1 ? "" : Math.abs(x)}${names[i]}`;
    const low = i !== at && x < 0;
    out += out ? ` ${low ? "-" : "+"} ${body}` : `${low ? "-" : ""}${body}`;
  });
  return `${out}${d ? ` ${d < 0 ? "-" : "+"} ${Math.abs(d)}` : ""}=0`;
};
const planeNormalUnknown = plane(
  "geo-plane-perpendicular-unknown",
  "두 평면이 수직일 때 상수 구하기",
  "두 법선벡터의 내적이 0입니다.",
  () =>
    pick(FRONT(), NORMALS(), 1)
      .filter((v) => dot(v.slice(0, 3), v.slice(3)) === 0)
      .flatMap((v) =>
        [0, 1, 2]
          .filter((i) => v[i] !== 0 && thin(9, i, ...v))
          .map((i) => [i, ...v]),
      ),
  ([i, ...v]) => {
    const [a, b] = [v.slice(0, 3), v.slice(3)];
    const [p, s] = constants(v);
    return view(
      "다음 두 평면이 서로 수직일 때, 상수 $k$의 값을 구하시오.",
      (t) => listed([spaceEquation([...a, p]), withK(b, i, s)], t),
      () => ONE.write(whole(b[i])),
      (answer) => {
        const k = ONE.read(answer)?.[0];
        if (k === undefined) return false;
        const n = b.map((x, at) => (at === i ? k : x));
        return near(cosineBySine(a, n), 0, 1e-6);
      },
    );
  },
);
/** 법선벡터의 길이가 정수인 것을 앞세운다. */
const clean = (n: readonly number[]) => isWhole(dot(n, n));
const pointDistance = plane(
  "geo-plane-point-distance",
  "점과 평면 사이의 거리",
  "평면의 방정식의 좌변에 점의 좌표를 대입한 값의 절댓값을 법선벡터의 크기로 나눕니다.",
  // [법선벡터, 상수항, 점]
  () =>
    FRONT().flatMap((n) =>
      rowsOf([r(9), r(4), r(4), r(4)], ([d, ...p]) => {
        const x = dot(n, p) + d;
        return (
          x !== 0 &&
          thin(
            clean(n) ? ((x * x) % dot(n, n) === 0 ? 40 : 160) : 6000,
            ...n,
            d,
            ...p,
          )
        );
      }).map((v) => [...n, ...v]),
    ),
  (v) => {
    const [e, p] = [v.slice(0, 4), v.slice(4)];
    const n = e.slice(0, 3);
    return view(
      `점 $${tuple(p, true)}$${eul(p[2]) === "을" ? "과" : "와"} 다음 평면 사이의 거리를 구하시오.`,
      () => spaceEquation(e),
      () => ONE.write(root((dot(n, p) + e[3]) ** 2, dot(n, n))),
      // 점을 지나 평면에 수직인 직선이 평면과 만나는 점까지 잰다.
      (answer) => {
        const s = -(dot(n, p) + e[3]) / dot(n, n);
        return isOne(
          answer,
          distance(
            p,
            p.map((x, i) => x + s * n[i]),
          ),
        );
      },
    );
  },
);
const planesDistance = plane(
  "geo-plane-parallel-distance",
  "평행한 두 평면 사이의 거리",
  "한 평면 위의 점 하나를 잡아 다른 평면까지의 거리를 구합니다.",
  () =>
    FRONT().flatMap((n) =>
      rowsOf([r(9), r(9)], ([a, b]) => {
        const x = a - b;
        return (
          x > 0 &&
          thin(
            clean(n) ? ((x * x) % dot(n, n) === 0 ? 6 : 14) : 160,
            ...n,
            a,
            b,
          )
        );
      }).map((v) => [...n, ...v]),
    ),
  (v) => {
    const n = v.slice(0, 3);
    return view(
      "서로 평행한 다음 두 평면 사이의 거리를 구하시오.",
      (t) =>
        listed([spaceEquation([...n, v[3]]), spaceEquation([...n, v[4]])], t),
      () => ONE.write(root((v[3] - v[4]) ** 2, dot(n, n))),
      // 원점을 지나고 두 평면에 수직인 직선이 만나는 두 점 사이.
      (answer) => {
        const [a, b] = [3, 4].map((i) => n.map((x) => (-v[i] * x) / dot(n, n)));
        return isOne(answer, distance(a, b));
      },
    );
  },
);

// ───────────────────────── 구와 평면 ─────────────────────────

const SPHERE_ANSWER = answerOf(SPHERE);
/** 법선벡터의 크기가 정수인 평면 [n, d] 와 중심 p: 거리가 자연수. */
const TOUCHING = once(() =>
  FRONT()
    .filter(clean)
    .flatMap((n) =>
      rowsOf([r(9), r(4), r(4), r(4)], ([d, ...p]) => {
        const [x, w] = [dot(n, p) + d, dot(n, n)];
        return x !== 0 && (x * x) % w === 0 && (x * x) / w <= 49;
      }).map((v) => [...n, ...v]),
    ),
);
const sphereTouch = plane(
  "geo-plane-tangent-sphere",
  "평면에 접하는 구의 방정식",
  "중심과 평면 사이의 거리가 반지름의 길이입니다.",
  () => TOUCHING().filter((v) => thin(40, ...v)),
  (v) => {
    const [e, p] = [v.slice(0, 4), v.slice(4)];
    const n = e.slice(0, 3);
    return view(
      `중심의 좌표가 $${tuple(p, true)}$이고 다음 평면에 접하는 구의 방정식을 구하시오.`,
      () => spaceEquation(e),
      () => SPHERE_ANSWER.write(...p, (dot(n, p) + e[3]) ** 2 / dot(n, n)),
      (answer) => {
        const c = SPHERE_ANSWER.read(answer);
        // 구 위의 점은 모두 평면의 한쪽에 있고, 수선의 발만 평면 위에 있다.
        const s = -(dot(n, p) + e[3]) / dot(n, n);
        const h = p.map((x, i) => x + s * n[i]);
        return (
          c !== null &&
          minus(c.slice(0, 3), p).every((x) => x === 0) &&
          near(distance(h, p) ** 2, c[3])
        );
      },
    );
  },
);
const tangentPlane = plane(
  "geo-sphere-tangent-plane",
  "구 위의 점에서 접하는 평면의 방정식",
  "중심과 접점을 잇는 벡터가 평면의 법선벡터입니다.",
  // [중심, 중심에서 접점으로 가는 벡터]
  () =>
    rowsOf([r(3), r(3), r(3), r(4), r(4), r(4)], (v) => {
      const d = v.slice(3);
      return d.filter((x) => !x).length < 2 && thin(clean(d) ? 20 : 180, ...v);
    }),
  (v) => {
    const [c, d] = [v.slice(0, 3), v.slice(3)];
    const p = c.map((x, i) => x + d[i]);
    return view(
      `다음 구 위의 점 $${tuple(p, true)}$에서 구에 접하는 평면의 방정식을 구하시오.`,
      (t) => sphereText([...c, dot(d, d)], t),
      () => PLANE.write(planeAt(d, p)),
      // 접점을 지나고, 중심에서 가장 가까운 점이 접점이다.
      (answer) => {
        const e = PLANE.read(answer);
        if (!e) return false;
        const n = e.slice(0, 3);
        return (
          near(dot(n, p) + e[3], 0) &&
          near((dot(n, c) + e[3]) ** 2, dot(d, d) * dot(n, n))
        );
      },
    );
  },
);
const section = plane(
  "geo-plane-sphere-section",
  "구와 평면이 만나서 생기는 원의 반지름의 길이",
  "중심과 평면 사이의 거리로 직각삼각형을 만듭니다.",
  () =>
    TOUCHING().flatMap((v) => {
      const n = v.slice(0, 3);
      const w = (dot(n, v.slice(4)) + v[3]) ** 2 / dot(n, n);
      return [9, 16, 25, 36, 49, 10, 20, 29]
        .filter((s) => s > w && thin(isWhole(s - w) ? 24 : 260, s, ...v))
        .map((s) => [...v, s]);
    }),
  (v) => {
    const [e, p, w] = [v.slice(0, 4), v.slice(4, 7), v[7]];
    const n = e.slice(0, 3);
    return view(
      "다음 구와 평면이 만나서 생기는 원의 반지름의 길이를 구하시오.",
      (t) => listed([sphereText([...p, w], t), spaceEquation(e)], t),
      () => ONE.write(root(w - (dot(n, p) + e[3]) ** 2 / dot(n, n))),
      // 평면 위에서 수선의 발로부터 그만큼 떨어진 점은 구 위에 있다.
      (answer) => {
        const x = ONE.read(answer)?.[0];
        if (x === undefined || x <= 0) return false;
        const s = -(dot(n, p) + e[3]) / dot(n, n);
        const u = across(n)[0];
        const far = Math.hypot(...u);
        const q = p.map((y, i) => y + s * n[i] + (x * u[i]) / far);
        return (
          near(dot(n, q) + e[3], 0, 1e-6) && near(distance(p, q) ** 2, w, 1e-6)
        );
      },
    );
  },
);
const tangentUnknown = plane(
  "geo-plane-tangent-unknown",
  "구와 평면이 접할 때 상수 구하기",
  "중심과 평면 사이의 거리가 반지름의 길이와 같다고 놓습니다.",
  () =>
    FRONT()
      .filter(clean)
      .flatMap((n) =>
        rowsOf([r(3), r(3), r(3), range(1, 6)], (v) =>
          thin(28, ...n, ...v),
        ).map((v) => [...n, ...v]),
      ),
  (v) => {
    const [n, p, s] = [v.slice(0, 3), v.slice(3, 6), v[6]];
    const w = s * Math.sqrt(dot(n, n));
    const c = -dot(n, p);
    return view(
      "다음 구와 평면이 접할 때, 상수 $k$의 값을 모두 구하시오.",
      (t) =>
        listed(
          [sphereText([...p, s * s], t), `${spaceText([...n, 0])} + k=0`],
          t,
        ),
      () =>
        rootsAnswer(
          [
            [c - w, 0, 1, 1],
            [c + w, 0, 1, 1],
          ],
          "k",
        ),
      (answer) => {
        const k = readDistinctRoots(answer, "k");
        return (
          k?.length === 2 &&
          k.every(([x, y, , d]) => {
            // 중심에서 평면에 내린 수선의 발이 구 위에 있다.
            const u = -(dot(n, p) + x / d) / dot(n, n);
            const h = p.map((q, i) => q + u * n[i]);
            return y === 0 && near(distance(h, p), s);
          })
        );
      },
    );
  },
);
const sphereVector = plane(
  "geo-sphere-vector",
  "벡터로 나타낸 구의 방정식",
  "크기로 나타낸 식에서는 중심과 반지름의 길이를, 내적이 0인 식에서는 지름의 양 끝점을 읽습니다.",
  // [방식, a, b 또는 반지름의 길이]
  () => [
    ...rowsOf([[0], r(4), r(4), r(4), range(1, 7)], (v) => thin(8, ...v)).map(
      (v) => [...v, 0, 0],
    ),
    ...rowsOf([[1], r(3), r(3), r(3), r(3), r(3), r(3)], (v) => {
      const d = minus(v.slice(1, 4), v.slice(4));
      return (
        d.every((x) => x % 2 === 0) &&
        d.filter((x) => x).length > 1 &&
        thin(40, ...v)
      );
    }),
  ],
  ([k, ...v]) => {
    const [a, b] = [v.slice(0, 3), v.slice(3)];
    const [p$, a$, b$] = ["p", "a", "b"].map((n) => (t: boolean) => vec(n, t));
    return view(
      `좌표공간에서 ${k ? `두 점 ${m("A")}, ${m("B")}의 위치벡터가 $${equal("a", a, true)}$, $${equal("b", b, true)}$` : `점 ${m("A")}의 위치벡터가 $${equal("a", a, true)}$`}일 때, 다음을 만족시키는 점 ${m("P")}가 나타내는 도형의 방정식을 구하시오. (단, $${vec("p", true)}$는 점 ${m("P")}의 위치벡터이다.)`,
      (t) =>
        k
          ? `(${p$(t)} - ${a$(t)})${t ? " \\cdot " : "·"}(${p$(t)} - ${b$(t)})=0`
          : `${size(`${p$(t)} - ${a$(t)}`, t)}=${b[0]}`,
      () =>
        SPHERE_ANSWER.write(
          ...(k
            ? [
                ...a.map((x, i) => (x + b[i]) / 2),
                a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0) / 4,
              ]
            : [...a, b[0] ** 2]),
        ),
      (answer) => {
        const c = SPHERE_ANSWER.read(answer);
        return (
          c !== null &&
          onSphere(c).every((q) =>
            k
              ? near(dot(minus(q, a), minus(q, b)), 0, 1e-6)
              : near(distance(q, a), b[0]),
          )
        );
      },
    );
  },
);

export const HIGH_PLANE_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  lineDirection,
  lineNormal,
  lineAngle,
  circleVector,
  planeNormal,
  planeParallel,
  planeSegment,
  planeThree,
  planeIntercepts,
  planeAngle,
  planeNormalUnknown,
  pointDistance,
  planesDistance,
  sphereVector,
  sphereTouch,
  tangentPlane,
  section,
  tangentUnknown,
];
