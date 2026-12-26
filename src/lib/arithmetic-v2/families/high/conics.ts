import type { ArithmeticV2Definition } from "../../types";
import { coprime, listed, surdText, surdValue, type Q } from "./algebraShared";
import { thin } from "./calculusShared";
import { lineAnswer, readLines, rowsOf, view } from "./common2Shared";
import { nonzero, range, once } from "./core";
import { typesOf } from "./expression";
import {
  answerOf,
  areFoci,
  CONIC,
  conicText,
  directrixOf,
  distance,
  facts,
  fociOf,
  focusOf,
  generalConic,
  GENERAL_PARABOLA,
  generalParabola,
  isOne,
  isWhole,
  lead,
  LEVEL,
  named,
  near,
  NUMBER,
  ONE,
  onConic,
  onParabola,
  PARABOLA,
  parabolaText,
  root,
  several,
  sorted,
  spotField,
  sumOf,
  tuple,
  whole,
  type Field,
} from "./geometryShared";

const r = (n: number) => range(-n, n);
const POINT = spotField(2);
const F = "$\\mathrm{F}$";
const F2 = "$\\mathrm{F'}$";
const P = "$\\mathrm{P}$";
const axisName = (axis: number) => (axis ? "$y$" : "$x$");

// ───────────────────────── 포물선 ─────────────────────────

const parabola = typesOf("기하", "이차곡선", "포물선");
const PARABOLA_ANSWER = answerOf(PARABOLA);
const levelText = (v: readonly number[], t: boolean) => LEVEL.text(v, t);
const pointText = (v: readonly (readonly number[])[], t: boolean) =>
  tuple(
    v.map((x) => surdText(x, t)),
    t,
  );
/** 곡선 위의 점마다 초점까지의 거리와 준선까지의 거리가 같은가. */
const sameDistance = (
  curve: readonly number[],
  focus: readonly number[],
  [axis, at]: readonly number[],
) =>
  onParabola(curve).every((p) =>
    near(distance(p, focus), Math.abs(p[axis] - at)),
  );
const focusLine = (v: readonly number[], t: boolean) =>
  facts(
    [
      ["초점", pointText(focusOf(v), t)],
      ["준선", levelText(directrixOf(v), t)],
    ],
    t,
  );
const givenFocus = (v: readonly number[]) =>
  view(
    "초점의 좌표와 준선의 방정식이 다음과 같은 포물선의 방정식을 구하시오.",
    (t) => focusLine(v, t),
    () => PARABOLA_ANSWER.write(v),
    (answer) => {
      const c = PARABOLA_ANSWER.read(answer);
      const [axis, k, p, q] = v;
      const focus = axis ? [p, q + k / 4] : [p + k / 4, q];
      return (
        c !== null && sameDistance(c, focus, [axis, (axis ? q : p) - k / 4])
      );
    },
  );

const parabolaFocus = parabola(
  "geo-parabola-from-focus",
  "초점과 준선으로 포물선의 방정식 구하기",
  "초점이 (p, 0)이고 준선이 x=-p인 포물선은 y²=4px입니다.",
  () => rowsOf([[0, 1], nonzero(48), [0], [0]], ([, k]) => k % 2 === 0),
  givenFocus,
);
const FOCUS_LINE = answerOf(named("초점", POINT), named("준선", LEVEL));
const parabolaRead = parabola(
  "geo-parabola-read",
  "포물선의 초점과 준선 구하기",
  "y²=4px 꼴로 보고 p의 값을 찾습니다.",
  () => rowsOf([[0, 1], nonzero(48), [0], [0]]),
  (v) =>
    view(
      "다음 포물선의 초점의 좌표와 준선의 방정식을 구하시오.",
      (t) => parabolaText(v, t),
      () => FOCUS_LINE.write(...focusOf(v), directrixOf(v)),
      (answer) => {
        const f = FOCUS_LINE.read(answer);
        return f !== null && sameDistance(v, f.slice(0, 2), f.slice(2));
      },
    ),
);
const parabolaPoint = parabola(
  "geo-parabola-through-point",
  "한 점을 지나는 포물선의 방정식",
  "축이 x축이면 y²=4px, 축이 y축이면 x²=4py로 놓고 점의 좌표를 대입합니다.",
  // [축, 축 쪽 좌표, 다른 좌표]
  () =>
    rowsOf([[0, 1], nonzero(12), nonzero(12)], ([, a, b]) => (b * b) % a === 0),
  ([axis, a, b]) =>
    view(
      `꼭짓점이 원점이고 축이 ${axisName(axis)}축이며 다음 점을 지나는 포물선의 방정식을 구하시오.`,
      (t) => tuple(axis ? [b, a] : [a, b], t),
      () => PARABOLA_ANSWER.write(axis, (b * b) / a, 0, 0),
      (answer) => {
        const c = PARABOLA_ANSWER.read(answer);
        return (
          c !== null &&
          c[0] === axis &&
          c[2] === 0 &&
          c[3] === 0 &&
          c[1] * a === b * b
        );
      },
    ),
);
const parabolaDistance = parabola(
  "geo-parabola-point-distance",
  "초점까지의 거리로 점의 좌표 구하기",
  "포물선 위의 점에서 초점까지의 거리는 준선까지의 거리와 같습니다.",
  // [축, 4p, 거리]
  () =>
    rowsOf(
      [[0, 1], nonzero(8), range(2, 20)],
      ([, p, d]) => d > Math.abs(p) && d - Math.abs(p) <= 12,
    ),
  ([axis, p, d]) =>
    view(
      `다음 포물선 위의 점 ${P}와 초점 사이의 거리가 $${d}$일 때, 점 ${P}의 ${axisName(axis)}좌표를 구하시오.`,
      (t) => parabolaText([axis, 4 * p, 0, 0], t),
      () => ONE.write(whole(p > 0 ? d - p : -d - p)),
      (answer) => {
        const x = ONE.read(answer)?.[0];
        return (
          x !== undefined &&
          x * p > 0 &&
          near(Math.hypot(x - p, Math.sqrt(4 * p * x)), d)
        );
      },
    ),
);
const parabolaChord = parabola(
  "geo-parabola-focal-chord",
  "초점을 지나는 현의 길이",
  "두 점에서 준선까지의 거리의 합이 현의 길이와 같습니다.",
  // [축, p, 좌표의 합]
  () =>
    rowsOf(
      [[0, 1], range(1, 9), range(2, 40)],
      ([axis, p, s]) => s > 2 * p && s <= 6 * p + 8 && thin(2, axis, p, s),
    ),
  ([axis, p, s]) =>
    view(
      `다음 포물선의 초점을 지나는 직선이 포물선과 만나는 두 점의 ${axisName(axis)}좌표의 합이 $${s}$일 때, 두 점 사이의 거리를 구하시오.`,
      (t) => parabolaText([axis, 4 * p, 0, 0], t),
      () => ONE.write(whole(s + 2 * p)),
      // 두 점의 좌표의 곱은 p² 이다. 실제 두 점을 구해 거리를 잰다.
      (answer) => {
        const w = Math.sqrt(s * s - 4 * p * p);
        const [a, b] = [(s - w) / 2, (s + w) / 2];
        return isOne(
          answer,
          Math.hypot(a - b, 2 * Math.sqrt(p * a) + 2 * Math.sqrt(p * b)),
        );
      },
    ),
);
/** 꼭짓점을 옮긴 포물선 [축, k, p, q]. */
const MOVED = (n: number) =>
  rowsOf(
    [[0, 1], nonzero(4).map((p) => 4 * p), r(5), r(5)],
    (v) => (v[2] !== 0 || v[3] !== 0) && thin(n, ...v),
  );
const parabolaVertexFocus = parabola(
  "geo-parabola-vertex-focus",
  "꼭짓점과 초점으로 포물선의 방정식 구하기",
  "꼭짓점과 초점 사이의 거리와 방향으로 p의 값을 구한 다음, 꼭짓점이 원점에서 옮겨진 만큼 평행이동합니다.",
  () => MOVED(3),
  (v) =>
    view(
      "꼭짓점과 초점의 좌표가 다음과 같은 포물선의 방정식을 구하시오.",
      (t) =>
        facts(
          [
            ["꼭짓점", tuple([v[2], v[3]], t)],
            ["초점", pointText(focusOf(v), t)],
          ],
          t,
        ),
      () => PARABOLA_ANSWER.write(v),
      (answer) => {
        const c = PARABOLA_ANSWER.read(answer);
        const f = focusOf(v).map(surdValue);
        // 준선은 꼭짓점에 대하여 초점과 대칭인 점을 지나고 축에 수직이다.
        return (
          c !== null &&
          sameDistance(c, f, [v[0], 2 * (v[0] ? v[3] : v[2]) - f[v[0]]])
        );
      },
    ),
);
const parabolaMovedFocus = parabola(
  "geo-parabola-moved-from-focus",
  "꼭짓점이 원점이 아닌 포물선의 방정식",
  "초점에서 준선에 수선의 발을 내리면, 초점과 수선의 발을 이은 선분의 중점이 꼭짓점입니다.",
  () => MOVED(3).filter((v) => v[v[0] ? 3 : 2] !== 0),
  givenFocus,
);
const PARTS = answerOf(
  named("꼭짓점", POINT),
  named("초점", POINT),
  named("준선", LEVEL),
);
const readParts =
  (body: (v: readonly number[], t: boolean) => string) =>
  (v: readonly number[]) =>
    view(
      "다음 포물선의 꼭짓점과 초점의 좌표, 준선의 방정식을 구하시오.",
      (t) => body(v, t),
      () =>
        PARTS.write(whole(v[2]), whole(v[3]), ...focusOf(v), directrixOf(v)),
      (answer) => {
        const f = PARTS.read(answer);
        if (!f || !sameDistance(v, f.slice(2, 4), f.slice(4))) return false;
        // 꼭짓점은 초점과 준선의 한가운데다.
        const [axis, at] = f.slice(4);
        const vertex = f.slice(2, 4);
        vertex[axis] = (vertex[axis] + at) / 2;
        return near(distance(vertex, f.slice(0, 2)), 0);
      },
    );
const parabolaReadMoved = parabola(
  "geo-parabola-read-moved",
  "평행이동한 포물선의 꼭짓점, 초점, 준선",
  "평행이동하기 전의 초점과 준선을 구한 다음 같은 만큼 옮깁니다.",
  () => MOVED(3),
  readParts(parabolaText),
);
/** (y−q)²=k(x−p) 를 편 꼴 [축, D, E, F]. */
const spread = ([axis, k, p, q]: readonly number[]) =>
  axis ? [axis, -2 * p, -k, p * p + k * q] : [axis, -k, -2 * q, q * q + k * p];
const parabolaReadGeneral = parabola(
  "geo-parabola-read-general",
  "이차방정식으로 주어진 포물선의 꼭짓점, 초점, 준선",
  "제곱이 있는 문자의 항을 모아 완전제곱식으로 고칩니다.",
  () => MOVED(3).filter((v) => v[v[0] ? 2 : 3] !== 0),
  readParts((v, t) => generalParabola(spread(v), t)),
);
const parabolaMove = parabola(
  "geo-parabola-translate",
  "포물선의 평행이동",
  "x축의 방향으로 a만큼, y축의 방향으로 b만큼 평행이동하면 x 대신 x-a, y 대신 y-b를 대입합니다.",
  // [축, k, a, b]
  () =>
    rowsOf([[0, 1], nonzero(12), nonzero(6), nonzero(6)], (v) => thin(6, ...v)),
  ([axis, k, a, b]) =>
    view(
      `다음 포물선을 $x$축의 방향으로 $${a}$만큼, $y$축의 방향으로 $${b}$만큼 평행이동한 포물선의 방정식을 구하시오.`,
      (t) => parabolaText([axis, k, 0, 0], t),
      () => PARABOLA_ANSWER.write(axis, k, a, b),
      (answer) => {
        const c = PARABOLA_ANSWER.read(answer);
        return (
          c !== null &&
          onParabola([axis, k, 0, 0]).every(([x, y]) => {
            const [u, w] = [x + a - c[2], y + b - c[3]];
            return c[0]
              ? near(u * u, c[1] * w, 1e-6)
              : near(w * w, c[1] * u, 1e-6);
          })
        );
      },
    ),
);
const GENERAL = answerOf(GENERAL_PARABOLA);
/** 세 점의 제곱 쪽 좌표. */
const THREE = [
  [0, 1, 2],
  [0, 1, -1],
  [0, 2, -2],
  [0, 1, 3],
  [0, -1, 2],
  [0, 2, 4],
  [1, 2, 3],
  [1, -1, 3],
];
const threeAt = ([axis, k, p, q, i]: readonly number[]) =>
  THREE[i].map((s) => {
    const w = p + (s - q) ** 2 / k;
    return axis ? [s, w] : [w, s];
  });
const parabolaThree = parabola(
  "geo-parabola-three-points",
  "세 점을 지나는 포물선의 방정식",
  "축이 x축에 평행하면 y²+Ax+By+C=0, y축에 평행하면 x²+Ax+By+C=0으로 놓고 세 점의 좌표를 대입합니다.",
  // [축, k, 축 쪽 꼭짓점, 다른 쪽 꼭짓점, 세 점의 번호]
  () =>
    rowsOf(
      [[0, 1], [1, -1, 2, -2, 4, -4], r(4), nonzero(3), range(0, 7)],
      (v) =>
        threeAt(v).every((p) =>
          p.every((x) => Number.isInteger(x) && Math.abs(x) < 13),
        ) && thin(3, ...v),
    ),
  (v) => {
    const [axis, k, p, q] = v;
    const points = threeAt(v);
    return view(
      `축이 ${axisName(axis)}축에 평행하고 다음 세 점을 지나는 포물선의 방정식을 구하시오.`,
      (t) =>
        listed(
          points.map((x) => tuple(x, t)),
          t,
        ),
      () => {
        const rest = q * q + k * p;
        return GENERAL.write(
          axis,
          ...(axis ? [-2 * q, -k, rest] : [-k, -2 * q, rest]),
        );
      },
      (answer) => {
        const c = GENERAL.read(answer);
        return (
          c !== null &&
          c[0] === axis &&
          points.every(
            ([x, y]) =>
              (axis ? x * x : y * y) + c[1] * x + c[2] * y + c[3] === 0,
          )
        );
      },
    );
  },
);

// ───────────────────────── 타원 ─────────────────────────

const ellipse = typesOf("기하", "이차곡선", "타원");
const CONIC_ANSWER = answerOf(CONIC);
const FOCI = answerOf(several(2, POINT));
const SQUARES = [1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 144, 169];
const UNDER = [...range(1, 36), 40, 45, 49, 50, 64, 81, 100];
const fociView = (
  ask: string,
  body: (t: boolean) => string,
  curve: readonly number[],
) =>
  view(
    ask,
    body,
    () => FOCI.write(...sorted(fociOf(curve))),
    (answer) => {
      const f = FOCI.read(answer);
      return f !== null && areFoci(curve, f.slice(0, 2), f.slice(2));
    },
  );
const fociText = (curve: readonly number[], t: boolean) =>
  fociOf(curve)
    .map((p) => pointText(p, t))
    .join(t ? ",\\ " : ", ");
/** 답의 곡선 위의 점마다 두 초점까지의 거리의 합 · 차가 `sum` 인가. */
const definedBy = (
  answer: Parameters<typeof CONIC_ANSWER.read>[0],
  kind: 0 | 1,
  foci: readonly (readonly (readonly number[])[])[],
  sum: number,
) => {
  const c = CONIC_ANSWER.read(answer);
  if (!c || c[0] > 0 !== kind > 0) return false;
  const [f, g] = foci.map((p) => p.map(surdValue));
  return onConic(c).every((p) => {
    const [a, b] = [distance(p, f), distance(p, g)];
    return near(kind ? Math.abs(a - b) : a + b, sum, 1e-6);
  });
};

const ellipseFoci = ellipse(
  "geo-ellipse-foci",
  "타원의 초점의 좌표",
  "분모가 큰 쪽의 축 위에 초점이 있고, 두 분모의 차가 초점까지의 거리의 제곱입니다.",
  () =>
    rowsOf(
      [UNDER, UNDER],
      ([a, b]) => a !== b && thin(isWhole(Math.abs(a - b)) ? 1 : 10, a, b),
    ),
  ([a, b]) =>
    fociView(
      "다음 타원의 초점의 좌표를 구하시오.",
      (t) => conicText([0, a, b, 0, 0], t),
      [0, a, b, 0, 0],
    ),
);
const AXES = answerOf(
  named("장축의 길이", NUMBER),
  named("단축의 길이", NUMBER),
);
const ellipseAxes = ellipse(
  "geo-ellipse-axes",
  "타원의 장축과 단축의 길이",
  "분모의 양의 제곱근의 두 배가 각 축의 길이입니다.",
  () =>
    rowsOf(
      [UNDER, UNDER],
      ([a, b]) =>
        a !== b &&
        (isWhole(a) && isWhole(b)
          ? true
          : thin(isWhole(a) || isWhole(b) ? 6 : 30, a, b)),
    ),
  ([a, b]) =>
    view(
      "다음 타원의 장축의 길이와 단축의 길이를 구하시오.",
      (t) => conicText([0, a, b, 0, 0], t),
      () => AXES.write(root(4 * Math.max(a, b)), root(4 * Math.min(a, b))),
      (answer) => {
        const v = AXES.read(answer);
        return (
          v !== null &&
          v[0] > v[1] &&
          near(v[0] ** 2, 4 * Math.max(a, b)) &&
          near(v[1] ** 2, 4 * Math.min(a, b))
        );
      },
    ),
);
const squares = (m: number, n: number, t: boolean) =>
  sumOf([
    [m, t ? "x^{2}" : "x^2"],
    [n, t ? "y^{2}" : "y^2"],
  ]);
const ellipseCoefficients = ellipse(
  "geo-ellipse-coefficient-foci",
  "우변이 1이 아닌 타원의 초점",
  "양변을 우변의 수로 나누어 우변을 1로 만듭니다.",
  // [m, n, N]: mx² + ny² = N
  () =>
    rowsOf(
      [range(1, 25), range(1, 25), range(2, 225)],
      ([m, n, N]) =>
        m !== n &&
        N % m === 0 &&
        N % n === 0 &&
        coprime(m, n) &&
        N / Math.min(m, n) <= 100 &&
        thin(isWhole(Math.abs(N / m - N / n)) ? 1 : 6, m, n, N),
    ),
  ([m, n, N]) =>
    fociView(
      "다음 타원의 초점의 좌표를 구하시오.",
      (t) => `${squares(m, n, t)}=${N}`,
      [0, N / m, N / n, 0, 0],
    ),
);
/** [방향, 초점까지의 거리의 제곱, 긴 반지름]. 방향 0 이면 초점이 x축 위에 있다. */
const FOCAL = once(() =>
  rowsOf(
    [[0, 1], range(1, 80), range(2, 10)],
    ([s, w, a]) => w < a * a && thin(isWhole(w) ? 1 : 4, s, w, a),
  ),
);
const ellipseOf = (s: number, w: number, a: number) =>
  s ? [0, a * a - w, a * a, 0, 0] : [0, a * a, a * a - w, 0, 0];
const ellipseSum = ellipse(
  "geo-ellipse-from-sum",
  "초점과 거리의 합으로 타원의 방정식 구하기",
  "거리의 합이 장축의 길이 2a이고, b²=a²-c²입니다.",
  FOCAL,
  ([s, w, a]) => {
    const curve = ellipseOf(s, w, a);
    return view(
      `두 초점의 좌표가 다음과 같고, 두 초점으로부터의 거리의 합이 $${2 * a}$인 타원의 방정식을 구하시오.`,
      (t) => fociText(curve, t),
      () => CONIC_ANSWER.write(curve),
      (answer) => definedBy(answer, 0, fociOf(curve), 2 * a),
    );
  },
);
const ellipseFromAxes = ellipse(
  "geo-ellipse-from-axes",
  "장축과 단축의 길이로 타원의 방정식 구하기",
  "a²과 b² 중에서 큰 쪽이 장축, 작은 쪽이 단축을 정합니다. 두 축의 길이는 2a, 2b입니다.",
  // [방향, 장축의 길이의 반, 단축의 길이의 반]
  () => rowsOf([[0, 1], range(2, 12), range(1, 11)], ([, a, b]) => a > b),
  ([s, a, b]) => {
    const [A, B] = [a * a, b * b];
    return view(
      `중심이 원점이고 장축이 ${axisName(s)}축 위에 있으며, 장축과 단축의 길이가 다음과 같은 타원의 방정식을 구하시오.`,
      (t) =>
        facts(
          [
            ["장축의 길이", String(2 * a)],
            ["단축의 길이", String(2 * b)],
          ],
          t,
        ),
      () => CONIC_ANSWER.write(0, ...(s ? [B, A] : [A, B]), 0, 0),
      (answer) => {
        const c = CONIC_ANSWER.read(answer);
        if (!c || c[0] || c[3] || c[4]) return false;
        // 꼭짓점 네 개가 곡선 위에 있다.
        return [
          [a, 0],
          [0, b],
        ]
          .map((p) => (s ? [p[1], p[0]] : p))
          .every(([x, y]) => near((x * x) / c[1] + (y * y) / c[2], 1));
      },
    );
  },
);
const ellipseFociAxis = ellipse(
  "geo-ellipse-foci-minor",
  "초점과 단축의 길이로 타원의 방정식 구하기",
  "단축의 길이는 2b이고, a²=b²+c²입니다.",
  // [방향, c², 짧은 반지름]
  () =>
    rowsOf([[0, 1], range(1, 64), range(1, 8)], ([s, w, b]) =>
      thin(isWhole(w) ? 1 : 6, s, w, b),
    ),
  ([s, w, b]) => {
    const [A, B] = [b * b + w, b * b];
    const curve = [0, ...(s ? [B, A] : [A, B]), 0, 0];
    return view(
      `두 초점의 좌표가 다음과 같고, 단축의 길이가 $${2 * b}$인 타원의 방정식을 구하시오.`,
      (t) => fociText(curve, t),
      () => CONIC_ANSWER.write(curve),
      // 단축의 끝점에서 두 초점까지의 거리는 서로 같다.
      (answer) =>
        definedBy(answer, 0, fociOf(curve), 2 * Math.hypot(b, Math.sqrt(w))),
    );
  },
);
/** 좌표가 정수인 점이 있는 타원 [방향, A, B, x, y]. A 가 크다. */
const ELLIPSE_POINTS = once(() =>
  rowsOf(
    [range(2, 100), range(1, 60), range(1, 9), range(1, 7)],
    ([A, B, x, y]) => A > B && B * x * x + A * y * y === A * B,
  ),
);
const ellipsePoint = ellipse(
  "geo-ellipse-foci-point",
  "초점과 지나는 점으로 타원의 방정식 구하기",
  "한 점에서 두 초점까지의 거리의 합이 장축의 길이입니다. 방정식을 세워 점의 좌표를 대입해도 됩니다.",
  () =>
    ELLIPSE_POINTS()
      .filter(([A, B]) => isWhole(A - B))
      .flatMap(([A, B, x, y]) =>
        rowsOf([
          [0, 1],
          [1, -1],
          [1, -1],
        ]).map(([s, u, w]) => [s, A, B, u * x, w * y]),
      ),
  ([s, A, B, x, y]) => {
    const curve = [0, ...(s ? [B, A] : [A, B]), 0, 0];
    const at = s ? [y, x] : [x, y];
    return view(
      `두 초점의 좌표가 다음과 같고, 점 $${tuple(at, true)}$${withEulOf(at[1])} 지나는 타원의 방정식을 구하시오.`,
      (t) => fociText(curve, t),
      () => CONIC_ANSWER.write(curve),
      (answer) => {
        const f = fociOf(curve);
        return definedBy(
          answer,
          0,
          f,
          f.reduce((sum, p) => sum + distance(at, p.map(surdValue)), 0),
        );
      },
    );
  },
);
const ellipseOther = ellipse(
  "geo-ellipse-other-distance",
  "타원 위의 점에서 다른 초점까지의 거리",
  "두 초점까지의 거리의 합은 장축의 길이와 같습니다.",
  // [방향, a, B, PF]
  () =>
    rowsOf(
      [[0, 1], range(2, 10), range(1, 99), range(1, 19)],
      ([s, a, B, d]) => {
        const c = Math.sqrt(a * a - B);
        return (
          B < a * a && d !== a && d > a - c && d < a + c && thin(12, s, a, B, d)
        );
      },
    ),
  ([s, a, B, d]) =>
    view(
      `다음 타원의 두 초점 ${F}, ${F2}과 타원 위의 점 ${P}에 대하여 $\\overline{\\mathrm{PF}}=${d}$일 때, $\\overline{\\mathrm{PF'}}$의 길이를 구하시오.`,
      (t) => conicText([0, ...(s ? [B, a * a] : [a * a, B]), 0, 0], t),
      () => ONE.write(whole(2 * a - d)),
      // 초점까지의 거리가 d 인 점의 좌표를 구해 잰다: PF = a − (c/a)x
      (answer) => {
        const c = Math.sqrt(a * a - B);
        const x = ((a - d) * a) / c;
        const y2 = B * (1 - (x * x) / (a * a));
        return isOne(answer, Math.sqrt((x + c) ** 2 + y2));
      },
    ),
);
const ellipsePerimeter = ellipse(
  "geo-ellipse-perimeter",
  "초점을 지나는 직선이 만드는 삼각형의 둘레",
  "두 점에서 각각 두 초점까지의 거리의 합을 더합니다.",
  () =>
    rowsOf(
      [[0, 1], range(2, 12), range(1, 143)],
      ([s, a, B]) => B < a * a && thin(5, s, a, B),
    ),
  ([s, a, B]) =>
    view(
      `다음 타원의 두 초점을 ${F}, ${F2}이라 하자. 초점 ${F}를 지나는 직선이 타원과 만나는 두 점을 $\\mathrm{A}$, $\\mathrm{B}$라 할 때, 삼각형 $\\mathrm{ABF'}$의 둘레의 길이를 구하시오.`,
      (t) => conicText([0, ...(s ? [B, a * a] : [a * a, B]), 0, 0], t),
      () => ONE.write(whole(4 * a)),
      // 축에 수직인 직선으로 재 본다.
      (answer) => {
        const c2 = a * a - B;
        const h = B / a;
        return isOne(answer, 2 * h + 2 * Math.sqrt(4 * c2 + h * h));
      },
    ),
);
const ANGLE = "$\\angle\\mathrm{FPF'}=90^{\\circ}$";
const ellipseRight = ellipse(
  "geo-ellipse-right-angle-area",
  "두 초점과 타원 위의 점이 만드는 직각삼각형의 넓이",
  "거리의 합과 피타고라스 정리로 두 거리의 곱을 구합니다.",
  () =>
    rowsOf(
      [[0, 1], UNDER, range(1, 50)],
      ([s, A, B]) => A > 2 * B && thin(isWhole(A) ? 2 : 6, s, A, B),
    ),
  ([s, A, B]) =>
    view(
      `다음 타원의 두 초점 ${F}, ${F2}과 타원 위의 점 ${P}에 대하여 ${ANGLE}일 때, 삼각형 $\\mathrm{PFF'}$의 넓이를 구하시오.`,
      (t) => conicText([0, ...(s ? [B, A] : [A, B]), 0, 0], t),
      () => ONE.write(whole(B)),
      // 점 P 는 두 초점을 지름의 양 끝점으로 하는 원 위에 있다.
      (answer) => {
        const c2 = A - B;
        const y = Math.sqrt((B * (A - c2)) / c2);
        return isOne(answer, Math.sqrt(c2) * y);
      },
    ),
);

// ───────────────────────── 평행이동 (타원 · 쌍곡선) ─────────────────────────

const NAMES = ["타원", "쌍곡선"];
const translateView = (kind: number, v: readonly number[]) => {
  const [k, A, B, a, b] = v;
  return view(
    `다음 ${NAMES[kind]}을 $x$축의 방향으로 $${a}$만큼, $y$축의 방향으로 $${b}$만큼 평행이동한 ${NAMES[kind]}의 방정식을 구하시오.`,
    (t) => conicText([k, A, B, 0, 0], t),
    () => CONIC_ANSWER.write(v),
    (answer) => {
      const c = CONIC_ANSWER.read(answer);
      return (
        c !== null &&
        onConic([k, A, B, 0, 0]).every(([x, y]) => {
          const [u, w] = [
            (x + a - c[3]) ** 2 / c[1],
            (y + b - c[4]) ** 2 / c[2],
          ];
          return near(c[0] ? u - w : u + w, c[0] === 2 ? -1 : 1, 1e-6);
        })
      );
    },
  );
};
const CENTER_FOCI = answerOf(
  named("중심", POINT),
  named("초점", several(2, POINT)),
);
const centerView = (
  kind: number,
  v: readonly number[],
  body: (t: boolean) => string,
) =>
  view(
    `다음 ${NAMES[kind]}의 중심과 초점의 좌표를 구하시오.`,
    body,
    () => CENTER_FOCI.write(whole(v[3]), whole(v[4]), ...sorted(fociOf(v))),
    (answer) => {
      const f = CENTER_FOCI.read(answer);
      return (
        f !== null &&
        areFoci(v, f.slice(2, 4), f.slice(4)) &&
        near(f[0], (f[2] + f[4]) / 2) &&
        near(f[1], (f[3] + f[5]) / 2)
      );
    },
  );
/** 초점까지의 거리가 자연수인 [A, B]. 쌍곡선은 A + B, 타원은 |A − B| 가 제곱수다. */
const cleanPairs = (kind: number) =>
  rowsOf(
    [range(1, 64), range(1, 64)],
    ([A, B]) =>
      A !== B &&
      isWhole(kind ? A + B : Math.abs(A - B)) &&
      (isWhole(A) || isWhole(B)),
  );
const shiftedRows = (kind: number, n: number) =>
  cleanPairs(kind).flatMap(([A, B]) =>
    rowsOf(
      [kind ? [1, 2] : [0], [A], [B], r(4), r(4)],
      (v) => (v[3] !== 0 || v[4] !== 0) && thin(n, ...v),
    ),
  );
/** 편 꼴의 계수. 분모를 없애고 서로소로 줄인다. 계수가 크면 null. */
const spreadConic = ([k, A, B, p, q]: readonly number[]) => {
  const L = lcm(A, B);
  const [m, n] = [L / A, ((k ? -1 : 1) * L) / B];
  return [
    m,
    n,
    -2 * m * p,
    -2 * n * q,
    m * p * p + n * q * q - (k === 2 ? -L : L),
  ];
};
const lcm = (a: number, b: number) => {
  let [x, y] = [a, b];
  while (y) [x, y] = [y, x % y];
  return (a * b) / x;
};
const generalRows = (kind: number, n: number) =>
  shiftedRows(kind, 1).filter((v) => {
    const c = spreadConic(v);
    return (
      Math.max(Math.abs(c[0]), Math.abs(c[1])) <= 25 &&
      Math.abs(c[4]) <= 200 &&
      thin(n, ...v)
    );
  });
const ellipseMove = ellipse(
  "geo-ellipse-translate",
  "타원의 평행이동",
  "x축의 방향으로 a만큼, y축의 방향으로 b만큼 평행이동하면 x 대신 x-a, y 대신 y-b를 대입합니다.",
  () =>
    rowsOf(
      [[0], SQUARES.slice(0, 7), range(1, 20), nonzero(5), nonzero(5)],
      (v) => v[1] !== v[2] && thin(16, ...v),
    ),
  (v) => translateView(0, v),
);
const ellipseReadMoved = ellipse(
  "geo-ellipse-read-moved",
  "평행이동한 타원의 중심과 초점",
  "평행이동하기 전의 초점을 구한 다음 같은 만큼 옮깁니다.",
  () => shiftedRows(0, 8),
  (v) => centerView(0, v, (t) => conicText(v, t)),
);
const ellipseReadGeneral = ellipse(
  "geo-ellipse-read-general",
  "이차방정식으로 주어진 타원의 중심과 초점",
  "x와 y에 대한 완전제곱식을 각각 만들어 우변을 1로 고칩니다.",
  () => generalRows(0, 2),
  (v) => centerView(0, v, (t) => generalConic(spreadConic(v), t)),
);

// ───────────────────────── 쌍곡선 ─────────────────────────

const hyperbola = typesOf("기하", "이차곡선", "쌍곡선");
const hyperbolaFoci = hyperbola(
  "geo-hyperbola-foci",
  "쌍곡선의 초점의 좌표",
  "두 분모의 합이 초점까지의 거리의 제곱입니다. 우변이 1이면 x축, -1이면 y축 위에 초점이 있습니다.",
  () =>
    rowsOf([[1, 2], UNDER, UNDER], ([k, a, b]) =>
      thin(isWhole(a + b) ? 1 : 16, k, a, b),
    ),
  ([k, a, b]) =>
    fociView(
      "다음 쌍곡선의 초점의 좌표를 구하시오.",
      (t) => conicText([k, a, b, 0, 0], t),
      [k, a, b, 0, 0],
    ),
);
const VERTICES = answerOf(
  named("꼭짓점", several(2, POINT)),
  named("주축의 길이", NUMBER),
);
const hyperbolaVertices = hyperbola(
  "geo-hyperbola-vertices",
  "쌍곡선의 꼭짓점과 주축의 길이",
  "두 꼭짓점 사이의 거리가 주축의 길이입니다.",
  () =>
    rowsOf([[1, 2], UNDER, UNDER], ([k, a, b]) =>
      thin(isWhole(k === 1 ? a : b) ? 4 : 40, k, a, b),
    ),
  ([k, a, b]) => {
    const w = k === 1 ? a : b;
    return view(
      "다음 쌍곡선의 꼭짓점의 좌표와 주축의 길이를 구하시오.",
      (t) => conicText([k, a, b, 0, 0], t),
      () => {
        const [x, y] = [root(w), root(w).map((n, i) => (i < 2 ? -n || 0 : n))];
        const zero = whole(0);
        return VERTICES.write(
          ...(k === 1 ? [x, zero, y, zero] : [zero, x, zero, y]),
          root(4 * w),
        );
      },
      (answer) => {
        const v = VERTICES.read(answer);
        if (!v) return false;
        const on = [v.slice(0, 2), v.slice(2, 4)];
        return (
          on.every(
            ([x, y]) =>
              near((x * x) / a - (y * y) / b, k === 1 ? 1 : -1) &&
              near(x * y, 0),
          ) &&
          near(distance(on[0], on[1]), v[4]) &&
          v[4] > 0
        );
      },
    );
  },
);
/** y = ±mx. */
const SLOPES: Field = {
  size: 4,
  text: (v, t) => `y=${t ? "\\pm " : "±"}${lead(v, "x", t)}`,
  ok: (v) => NUMBER.ok(v) && surdValue(v) > 0,
  values: (v) => [surdValue(v)],
};
const ASYMPTOTES = answerOf(SLOPES);
const hyperbolaAsymptotes = hyperbola(
  "geo-hyperbola-asymptotes",
  "쌍곡선의 점근선의 방정식",
  "우변을 0으로 바꾼 식을 y에 대하여 풉니다.",
  () =>
    rowsOf([[1, 2], UNDER, UNDER], ([k, a, b]) =>
      thin(isWhole(a) && isWhole(b) ? 1 : isWhole(a * b) ? 3 : 24, k, a, b),
    ),
  ([k, a, b]) =>
    view(
      "다음 쌍곡선의 점근선의 방정식을 구하시오.",
      (t) => conicText([k, a, b, 0, 0], t),
      () => ASYMPTOTES.write(root(b, a)),
      // 먼 곳에서 곡선과 직선이 가까워지는가.
      (answer) => {
        const m = ASYMPTOTES.read(answer)?.[0];
        const x = 1e5;
        const y = Math.sqrt(b * ((x * x) / a - (k === 1 ? 1 : -1)));
        return m !== undefined && Math.abs(m * x - y) < 1e-2;
      },
    ),
);
const hyperbolaCoefficients = hyperbola(
  "geo-hyperbola-coefficient-foci",
  "우변이 1 또는 -1이 아닌 쌍곡선의 초점",
  "양변을 우변의 수의 절댓값으로 나누어 우변을 1 또는 -1로 만듭니다.",
  // [m, n, N]: mx² − ny² = N
  () =>
    rowsOf(
      [range(1, 25), range(1, 25), nonzero(144)],
      ([m, n, N]) =>
        Math.abs(N) > 1 &&
        N % m === 0 &&
        N % n === 0 &&
        coprime(m, n) &&
        Math.abs(N) / Math.min(m, n) <= 100 &&
        thin(isWhole(Math.abs(N / m) + Math.abs(N / n)) ? 1 : 12, m, n, N),
    ),
  ([m, n, N]) =>
    fociView(
      "다음 쌍곡선의 초점의 좌표를 구하시오.",
      (t) => `${squares(m, -n, t)}=${N}`,
      [N > 0 ? 1 : 2, Math.abs(N) / m, Math.abs(N) / n, 0, 0],
    ),
);
/** [방향, c², a]: 방향 0 이면 초점이 x축 위. */
const hyperbolaOf = (s: number, w: number, a: number) =>
  s ? [2, w - a * a, a * a, 0, 0] : [1, a * a, w - a * a, 0, 0];
const hyperbolaDifference = hyperbola(
  "geo-hyperbola-from-difference",
  "초점과 거리의 차로 쌍곡선의 방정식 구하기",
  "거리의 차가 주축의 길이 2a이고, b²=c²-a²입니다.",
  () =>
    rowsOf(
      [[0, 1], range(2, 100), range(1, 9)],
      ([s, w, a]) => w > a * a && thin(isWhole(w) ? 1 : 7, s, w, a),
    ),
  ([s, w, a]) => {
    const curve = hyperbolaOf(s, w, a);
    return view(
      `두 초점의 좌표가 다음과 같고, 두 초점으로부터의 거리의 차가 $${2 * a}$인 쌍곡선의 방정식을 구하시오.`,
      (t) => fociText(curve, t),
      () => CONIC_ANSWER.write(curve),
      (answer) => definedBy(answer, 1, fociOf(curve), 2 * a),
    );
  },
);
/** 기울기 ±n/m 인 점근선. */
const SLOPE: Q[] = [
  [1, 1],
  [2, 1],
  [1, 2],
  [3, 1],
  [1, 3],
  [3, 2],
  [2, 3],
  [4, 3],
  [3, 4],
  [5, 12],
  [12, 5],
];
const slopesText = ([n, m]: Q, t: boolean) =>
  `y=${t ? "\\pm " : "±"}${lead(whole(n, m), "x", t)}`;
/** 답의 곡선이 원점을 중심으로 하고 점근선의 기울기가 n/m 인가. */
const leansTo = (c: readonly number[], [n, m]: Q) =>
  c[3] === 0 && c[4] === 0 && c[2] * m * m === c[1] * n * n;
const hyperbolaAsymptoteFocus = hyperbola(
  "geo-hyperbola-asymptote-focus",
  "점근선과 초점으로 쌍곡선의 방정식 구하기",
  "점근선의 기울기로 a와 b의 비를, 초점으로 a²+b²의 값을 구합니다.",
  // [방향, 점근선, 배수]: a² = m²k, b² = n²k
  () =>
    rowsOf([[0, 1], range(0, 10), range(1, 40)], ([s, i, k]) => {
      const [n, m] = SLOPE[i];
      const w = k * (n * n + m * m);
      return w <= 200 && thin(isWhole(w) ? 1 : 2, s, i, k);
    }),
  ([s, i, k]) => {
    const [n, m] = SLOPE[i];
    const curve = [s ? 2 : 1, m * m * k, n * n * k, 0, 0];
    return view(
      `점근선의 방정식이 $${slopesText(SLOPE[i], true)}$이고, 두 초점의 좌표가 다음과 같은 쌍곡선의 방정식을 구하시오.`,
      (t) => fociText(curve, t),
      () => CONIC_ANSWER.write(curve),
      (answer) => {
        const c = CONIC_ANSWER.read(answer);
        const [f, g] = fociOf(curve).map((p) => p.map(surdValue));
        return (
          c !== null && c[0] > 0 && leansTo(c, SLOPE[i]) && areFoci(c, f, g)
        );
      },
    );
  },
);
const hyperbolaAsymptotePoint = hyperbola(
  "geo-hyperbola-asymptote-point",
  "점근선과 지나는 점으로 쌍곡선의 방정식 구하기",
  "점근선의 기울기로 a와 b의 비를 정하고 점의 좌표를 대입합니다.",
  // [점근선, x, y]
  () =>
    rowsOf([range(0, 8), r(9), r(9)], ([i, x, y]) => {
      const [n, m] = SLOPE[i];
      const d = n * n * x * x - m * m * y * y;
      // x²/(d/n²) − y²/(d/m²) = 1 의 분모가 자연수가 되는 것만.
      return (
        x !== 0 &&
        y !== 0 &&
        d !== 0 &&
        d % (n * n) === 0 &&
        d % (m * m) === 0 &&
        Math.abs(d) <= 150 * Math.min(n * n, m * m) &&
        thin(3, i, x, y)
      );
    }),
  ([i, x, y]) => {
    const [n, m] = SLOPE[i];
    const d = n * n * x * x - m * m * y * y;
    return view(
      `점근선의 방정식이 $${slopesText(SLOPE[i], true)}$이고, 다음 점을 지나는 쌍곡선의 방정식을 구하시오.`,
      (t) => tuple([x, y], t),
      () =>
        CONIC_ANSWER.write(
          d > 0 ? 1 : 2,
          Math.abs(d) / (n * n),
          Math.abs(d) / (m * m),
          0,
          0,
        ),
      (answer) => {
        const c = CONIC_ANSWER.read(answer);
        return (
          c !== null &&
          c[0] > 0 &&
          leansTo(c, SLOPE[i]) &&
          near((x * x) / c[1] - (y * y) / c[2], c[0] === 1 ? 1 : -1)
        );
      },
    );
  },
);
const hyperbolaOther = hyperbola(
  "geo-hyperbola-other-distance",
  "쌍곡선 위의 점에서 다른 초점까지의 거리",
  "두 초점까지의 거리의 차는 주축의 길이와 같습니다.",
  // [방향, a, B, PF]. 가까운 쪽 가지의 점만 되도록 PF 를 좁힌다.
  () =>
    rowsOf(
      [[0, 1], range(1, 8), range(1, 60), range(1, 16)],
      ([s, a, B, d]) => {
        const c = Math.sqrt(a * a + B);
        return d > c - a && d < c + a - 1e-9 && thin(12, s, a, B, d);
      },
    ),
  ([s, a, B, d]) =>
    view(
      `다음 쌍곡선의 두 초점 ${F}, ${F2}과 쌍곡선 위의 점 ${P}에 대하여 $\\overline{\\mathrm{PF}}=${d}$일 때, $\\overline{\\mathrm{PF'}}$의 길이를 구하시오.`,
      (t) => conicText(s ? [2, B, a * a, 0, 0] : [1, a * a, B, 0, 0], t),
      () => ONE.write(whole(2 * a + d)),
      // PF = (c/a)x − a 인 점의 좌표를 구해 잰다.
      (answer) => {
        const c = Math.sqrt(a * a + B);
        const x = ((a + d) * a) / c;
        const y2 = B * ((x * x) / (a * a) - 1);
        return isOne(answer, Math.sqrt((x + c) ** 2 + y2));
      },
    ),
);
const hyperbolaRight = hyperbola(
  "geo-hyperbola-right-angle-area",
  "두 초점과 쌍곡선 위의 점이 만드는 직각삼각형의 넓이",
  "거리의 차와 피타고라스 정리로 두 거리의 곱을 구합니다.",
  () =>
    rowsOf([[0, 1], UNDER, range(1, 50)], ([s, A, B]) =>
      thin(isWhole(A) ? 4 : 14, s, A, B),
    ),
  ([s, A, B]) =>
    view(
      `다음 쌍곡선의 두 초점 ${F}, ${F2}과 쌍곡선 위의 점 ${P}에 대하여 ${ANGLE}일 때, 삼각형 $\\mathrm{PFF'}$의 넓이를 구하시오.`,
      (t) => conicText(s ? [2, B, A, 0, 0] : [1, A, B, 0, 0], t),
      () => ONE.write(whole(B)),
      (answer) => {
        const c2 = A + B;
        const y = Math.sqrt((B * (c2 - A)) / c2);
        return isOne(answer, Math.sqrt(c2) * y);
      },
    ),
);
const hyperbolaMove = hyperbola(
  "geo-hyperbola-translate",
  "쌍곡선의 평행이동",
  "x축의 방향으로 a만큼, y축의 방향으로 b만큼 평행이동하면 x 대신 x-a, y 대신 y-b를 대입합니다.",
  () =>
    rowsOf(
      [[1, 2], SQUARES.slice(0, 7), range(1, 20), nonzero(5), nonzero(5)],
      (v) => thin(32, ...v),
    ),
  (v) => translateView(1, v),
);
const hyperbolaReadMoved = hyperbola(
  "geo-hyperbola-read-moved",
  "평행이동한 쌍곡선의 중심과 초점",
  "평행이동하기 전의 초점을 구한 다음 같은 만큼 옮깁니다.",
  () => shiftedRows(1, 14),
  (v) => centerView(1, v, (t) => conicText(v, t)),
);
const hyperbolaReadGeneral = hyperbola(
  "geo-hyperbola-read-general",
  "이차방정식으로 주어진 쌍곡선의 중심과 초점",
  "x와 y에 대한 완전제곱식을 각각 만들어 우변을 1 또는 -1로 고칩니다.",
  () => generalRows(1, 3),
  (v) => centerView(1, v, (t) => generalConic(spreadConic(v), t)),
);
const hyperbolaMovedAsymptotes = hyperbola(
  "geo-hyperbola-moved-asymptotes",
  "평행이동한 쌍곡선의 점근선의 방정식",
  "평행이동하기 전의 점근선을 같은 만큼 옮깁니다. 두 점근선은 중심에서 만납니다.",
  () =>
    rowsOf([[1, 2], [1, 4, 9, 16, 25], [1, 4, 9, 16, 25], r(4), r(4)], (v) => {
      const m = Math.sqrt(v[2] / v[1]);
      return (
        (v[3] !== 0 || v[4] !== 0) &&
        thin(Number.isInteger(m * v[3]) ? 2 : 20, ...v)
      );
    }),
  (v) => {
    const [k, A, B, p, q] = v;
    const [a, b] = [Math.sqrt(A), Math.sqrt(B)];
    return view(
      "다음 쌍곡선의 점근선의 방정식을 모두 구하시오.",
      (t) => conicText(v, t),
      () => lineAnswer([b, -a, a * q - b * p], [b, a, -a * q - b * p]),
      (answer) => {
        const l = readLines(answer);
        const x = 1e5;
        return (
          l.length === 2 &&
          l[0].slope === -l[1].slope &&
          l[0].slope > 0 &&
          l.every(({ at, slope }) => {
            const y =
              Math.sign(slope) *
              Math.sqrt(B * ((x * x) / A - (k === 1 ? 1 : -1)));
            return Math.abs(at(p + x, q + y)) < 1e-2;
          })
        );
      },
    );
  },
);

/** 점 «$(1,\ 2)$를 · $(1,\ 3)$을». */
function withEulOf(y: number) {
  return [0, 1, 3, 6, 7, 8].includes(Math.abs(y) % 10) ? "을" : "를";
}

export const HIGH_CONIC_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  parabolaFocus,
  parabolaRead,
  parabolaPoint,
  parabolaDistance,
  parabolaChord,
  parabolaMove,
  parabolaVertexFocus,
  parabolaMovedFocus,
  parabolaReadMoved,
  parabolaReadGeneral,
  parabolaThree,
  ellipseFoci,
  ellipseAxes,
  ellipseCoefficients,
  ellipseSum,
  ellipseFromAxes,
  ellipseFociAxis,
  ellipsePoint,
  ellipseOther,
  ellipsePerimeter,
  ellipseRight,
  ellipseMove,
  ellipseReadMoved,
  ellipseReadGeneral,
  hyperbolaFoci,
  hyperbolaVertices,
  hyperbolaAsymptotes,
  hyperbolaCoefficients,
  hyperbolaDifference,
  hyperbolaAsymptoteFocus,
  hyperbolaAsymptotePoint,
  hyperbolaOther,
  hyperbolaRight,
  hyperbolaMove,
  hyperbolaReadMoved,
  hyperbolaReadGeneral,
  hyperbolaMovedAsymptotes,
];
