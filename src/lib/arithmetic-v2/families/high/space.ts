import type { ArithmeticV2Definition } from "../../types";
import { coprime, listed, surdValue, withRo } from "./algebraShared";
import { thin } from "./calculusShared";
import { rowsOf, view, withWa } from "./common2Shared";
import { nonzero, range, once } from "./core";
import { typesOf } from "./expression";
import {
  answerOf,
  distance,
  dot,
  facts,
  generalSphere,
  isOne,
  isWhole,
  named,
  near,
  NUMBER,
  ONE,
  onSphere,
  root,
  SPHERE,
  sphereText,
  spotField,
  spotOf,
  tuple,
  whole,
  type Field,
} from "./geometryShared";
import {
  agreesOnLine,
  rangeAnswer,
  readDistinctRoots,
  rootsAnswer,
  type End,
} from "./solutions";

const r = (n: number) => range(-n, n);
const seg = (name: string, t: boolean) =>
  t ? `\\overline{\\mathrm{${name}}}` : name;
const ALPHA = "$\\alpha$";
const m = (body: string) => `$\\mathrm{${body}}$`;

// ───────────────────────── 공간도형 ─────────────────────────

const solid = typesOf("기하", "공간도형", "공간도형과 정사영");
/** 30° · 45° · 60° 의 코사인의 제곱의 네 배. */
const DEGREES = [30, 45, 60];
const COS4 = [3, 2, 1];
const degree = (d: number) => `$${d}^{\\circ}$`;
const cosine = (i: number) => Math.cos((DEGREES[i] * Math.PI) / 180);
/** 길이 k√s. */
const LENGTHS = once(() =>
  rowsOf([range(1, 20), [1, 2, 3]], ([k, s]) => s === 1 || k <= 10),
);
const lengthText = (k: number, s: number, t: boolean) =>
  NUMBER.text(root(k * k * s), t);

const projection = solid(
  "geo-solid-projection-length",
  "선분의 정사영의 길이",
  "선분의 길이에 직선과 평면이 이루는 각의 코사인 값을 곱합니다.",
  () => LENGTHS().flatMap((v) => [0, 1, 2].map((i) => [...v, i])),
  ([k, s, i]) =>
    view(
      `평면 ${ALPHA}와 이루는 각의 크기가 ${degree(DEGREES[i])}이고 길이가 다음과 같은 선분 ${m("AB")}의 평면 ${ALPHA} 위로의 정사영의 길이를 구하시오.`,
      (t) => `${seg("AB", t)}=${lengthText(k, s, t)}`,
      () => ONE.write(root(k * k * s * COS4[i], 4)),
      (answer) => isOne(answer, k * Math.sqrt(s) * cosine(i)),
    ),
);
const projectionBack = solid(
  "geo-solid-projection-original",
  "정사영의 길이로 선분의 길이 구하기",
  "정사영의 길이를 직선과 평면이 이루는 각의 코사인 값으로 나눕니다.",
  () => LENGTHS().flatMap((v) => [0, 1, 2].map((i) => [...v, i])),
  ([k, s, i]) =>
    view(
      `평면 ${ALPHA}와 이루는 각의 크기가 ${degree(DEGREES[i])}인 선분 ${m("AB")}의 평면 ${ALPHA} 위로의 정사영을 선분 ${m("A'B'")}이라 하자. 정사영의 길이가 다음과 같을 때, 선분 ${m("AB")}의 길이를 구하시오.`,
      (t) => `${seg("A'B'", t)}=${lengthText(k, s, t)}`,
      () => ONE.write(root(4 * k * k * s, COS4[i])),
      (answer) => {
        const v = ONE.read(answer)?.[0];
        return v !== undefined && near(v * cosine(i), k * Math.sqrt(s));
      },
    ),
);
const DEGREE: Field = {
  size: 1,
  text: ([d], t) => (t ? `${d}^{\\circ}` : `${d}°`),
  ok: ([d]) => d > 0 && d <= 90,
  values: (v) => [...v],
};
const ANGLE = answerOf(DEGREE);
const projectionAngle = solid(
  "geo-solid-projection-angle",
  "정사영의 길이로 직선과 평면이 이루는 각 구하기",
  "정사영의 길이를 선분의 길이로 나눈 값이 이루는 각의 코사인 값입니다.",
  () => LENGTHS().flatMap((v) => [0, 1, 2].map((i) => [...v, i])),
  ([k, s, i]) =>
    view(
      `선분 ${m("AB")}의 평면 ${ALPHA} 위로의 정사영을 선분 ${m("A'B'")}이라 하자. 두 선분의 길이가 다음과 같을 때, 선분 ${m("AB")}와 평면 ${ALPHA}가 이루는 각의 크기를 구하시오.`,
      (t) =>
        listed(
          [
            `${seg("AB", t)}=${lengthText(k, s, t)}`,
            `${seg("A'B'", t)}=${NUMBER.text(root(k * k * s * COS4[i], 4), t)}`,
          ],
          t,
        ),
      () => ANGLE.write(DEGREES[i]),
      (answer) => {
        const d = ANGLE.read(answer)?.[0];
        const made = surdValue(root(k * k * s * COS4[i], 4));
        return (
          d !== undefined &&
          near(Math.cos((d * Math.PI) / 180) * k * Math.sqrt(s), made)
        );
      },
    ),
);
/** 정사영의 넓이. S' 으로 적으면 지면이 점의 이름으로 읽어 곧은 글자로 찍는다. */
const PRIME = (t: boolean) => (t ? "S^{\\prime}" : "S'");
const AREAS = once(() =>
  rowsOf(
    [range(2, 40), [1, 2, 3], [0, 1, 2]],
    ([k, s]) => (s === 1 || k <= 20) && k % 2 === 0,
  ),
);
const areaProjection = solid(
  "geo-solid-projection-area",
  "도형의 정사영의 넓이",
  "도형의 넓이에 두 평면이 이루는 각의 코사인 값을 곱합니다.",
  AREAS,
  ([k, s, i]) =>
    view(
      `평면 ${ALPHA}와 이루는 각의 크기가 ${degree(DEGREES[i])}인 평면 위에 있는 도형의 넓이 $S$가 다음과 같을 때, 이 도형의 평면 ${ALPHA} 위로의 정사영의 넓이를 구하시오.`,
      (t) => `S=${lengthText(k, s, t)}`,
      () => ONE.write(root(k * k * s * COS4[i], 4)),
      (answer) => isOne(answer, k * Math.sqrt(s) * cosine(i)),
    ),
);
const areaBack = solid(
  "geo-solid-projection-area-original",
  "정사영의 넓이로 도형의 넓이 구하기",
  "정사영의 넓이를 두 평면이 이루는 각의 코사인 값으로 나눕니다.",
  AREAS,
  ([k, s, i]) =>
    view(
      `평면 ${ALPHA}와 이루는 각의 크기가 ${degree(DEGREES[i])}인 평면 위에 있는 도형의 평면 ${ALPHA} 위로의 정사영의 넓이 $S^{\\prime}$이 다음과 같을 때, 이 도형의 넓이를 구하시오.`,
      (t) => `${PRIME(t)}=${lengthText(k, s, t)}`,
      () => ONE.write(root(4 * k * k * s, COS4[i])),
      (answer) => {
        const v = ONE.read(answer)?.[0];
        return v !== undefined && near(v * cosine(i), k * Math.sqrt(s));
      },
    ),
);
const areaCosine = solid(
  "geo-solid-projection-area-cosine",
  "넓이로 두 평면이 이루는 각의 코사인 값 구하기",
  "정사영의 넓이를 도형의 넓이로 나눕니다.",
  () =>
    rowsOf([range(3, 40), range(2, 36)], ([a, b]) => b < a && thin(2, a, b)),
  ([a, b]) =>
    view(
      `평면 ${ALPHA}와 이루는 예각의 크기가 $\\theta$인 평면 위에 있는 도형의 넓이 $S$와 이 도형의 평면 ${ALPHA} 위로의 정사영의 넓이 $S^{\\prime}$이 다음과 같을 때, $\\cos\\theta$의 값을 구하시오.`,
      (t) => listed([`S=${a}`, `${PRIME(t)}=${b}`], t),
      () => ONE.write(whole(b, a)),
      (answer) => {
        const v = ONE.read(answer)?.[0];
        return v !== undefined && near(v * a, b);
      },
    ),
);

const FOOT = `평면 ${ALPHA} 위에 있지 않은 점 ${m("P")}에서 평면 ${ALPHA}에 내린 수선의 발을 ${m("O")}, 점 ${m("O")}에서 평면 ${ALPHA} 위의 직선 $l$에 내린 수선의 발을 ${m("H")}라 하자.`;
/** 직선 l 을 x축, 평면 α 를 xy평면으로 놓은 좌표. */
const placed = (po: number, oh: number, hq = 0) => ({
  P: [0, oh, po],
  H: [0, 0, 0],
  Q: [hq, 0, 0],
  O: [0, oh, 0],
});
const equalities = (
  list: readonly (readonly [string, readonly number[]])[],
  t: boolean,
) =>
  listed(
    list.map(([name, v]) => `${seg(name, t)}=${NUMBER.text(v, t)}`),
    t,
  );
const perpendicular = solid(
  "geo-solid-three-perpendiculars",
  "삼수선의 정리로 점과 직선 사이의 거리 구하기",
  "삼수선의 정리에 의하여 점에서 두 번째 수선의 발까지 그은 선분은 직선에 수직입니다.",
  () =>
    rowsOf([range(1, 24), range(1, 24)], ([a, b]) =>
      thin(isWhole(a * a + b * b) ? 1 : 5, a, b),
    ),
  ([a, b]) =>
    view(
      `${FOOT} 다음이 성립할 때, 점 ${m("P")}와 직선 $l$ 사이의 거리를 구하시오.`,
      (t) =>
        equalities(
          [
            ["PO", whole(a)],
            ["OH", whole(b)],
          ],
          t,
        ),
      () => ONE.write(root(a * a + b * b)),
      (answer) => {
        const { P, H } = placed(a, b);
        return isOne(answer, distance(P, H));
      },
    ),
);
const perpendicularBack = solid(
  "geo-solid-point-plane-distance",
  "직각삼각형으로 점과 평면 사이의 거리 구하기",
  "점과 두 수선의 발을 꼭짓점으로 하는 직각삼각형에서 피타고라스 정리를 이용합니다.",
  () =>
    rowsOf(
      [range(2, 26), range(1, 25)],
      ([a, b]) => a > b && thin(isWhole(a * a - b * b) ? 1 : 5, a, b),
    ),
  ([a, b]) =>
    view(
      `${FOOT} 다음이 성립할 때, 점 ${m("P")}와 평면 ${ALPHA} 사이의 거리를 구하시오.`,
      (t) =>
        equalities(
          [
            ["PH", whole(a)],
            ["OH", whole(b)],
          ],
          t,
        ),
      () => ONE.write(root(a * a - b * b)),
      (answer) => {
        const v = ONE.read(answer)?.[0];
        if (v === undefined || v <= 0) return false;
        const { P, H } = placed(v, b);
        return near(distance(P, H), a);
      },
    ),
);
const perpendicularPoint = solid(
  "geo-solid-three-perpendiculars-point",
  "삼수선의 정리로 두 점 사이의 거리 구하기",
  "직각삼각형을 두 번 이용합니다.",
  () =>
    rowsOf([range(1, 12), range(1, 12), range(1, 12)], ([a, b, c]) =>
      thin(isWhole(a * a + b * b + c * c) ? 1 : 12, a, b, c),
    ),
  ([a, b, c]) =>
    view(
      `${FOOT} 직선 $l$ 위의 점 ${m("Q")}에 대하여 다음이 성립할 때, 선분 ${m("PQ")}의 길이를 구하시오.`,
      (t) =>
        equalities(
          [
            ["PO", whole(a)],
            ["OH", whole(b)],
            ["HQ", whole(c)],
          ],
          t,
        ),
      () => ONE.write(root(a * a + b * b + c * c)),
      (answer) => {
        const { P, Q } = placed(a, b, c);
        return isOne(answer, distance(P, Q));
      },
    ),
);
const dihedral = solid(
  "geo-solid-dihedral-cosine",
  "삼수선의 정리로 두 평면이 이루는 각의 코사인 값 구하기",
  "교선 위의 한 점에서 교선에 수직으로 그은 두 선분이 이루는 각을 찾습니다.",
  () =>
    rowsOf(
      [range(1, 24), range(1, 24)],
      ([a, b]) =>
        isWhole(a * a + b * b) || (coprime(a, b) && a * a + b * b < 75),
    ),
  ([a, b]) =>
    view(
      `${FOOT} 점 ${m("P")}와 직선 $l$을 포함하는 평면이 평면 ${ALPHA}와 이루는 예각의 크기를 $\\theta$라 하자. 다음이 성립할 때, $\\cos\\theta$의 값을 구하시오.`,
      (t) =>
        equalities(
          [
            ["PO", whole(a)],
            ["OH", whole(b)],
          ],
          t,
        ),
      () => ONE.write(root(b * b, a * a + b * b)),
      (answer) => {
        const { P, H, O } = placed(a, b);
        return isOne(answer, dot(P, O) / (distance(P, H) * distance(O, H)));
      },
    ),
);
const BOX = "직육면체 $\\mathrm{ABCD}-\\mathrm{EFGH}$";
const boxText = (v: readonly number[], t: boolean) =>
  equalities(
    ["AB", "AD", "AE"].map((name, i) => [name, whole(v[i])] as const),
    t,
  );
const boxDiagonal = solid(
  "geo-solid-box-diagonal-angle",
  "직육면체의 대각선과 한 면이 이루는 각의 코사인 값",
  "대각선의 밑면 위로의 정사영은 밑면의 대각선입니다.",
  () =>
    rowsOf([range(1, 9), range(1, 9), range(1, 9)], ([a, b, c]) => {
      const [p, w] = [a * a + b * b, a * a + b * b + c * c];
      return (
        coprime(a, b, c) &&
        (isWhole(p * w) || isWhole(p) || isWhole(w) || w < 30)
      );
    }),
  ([a, b, c]) =>
    view(
      `다음과 같은 ${BOX}에서 대각선 ${m("AG")}와 평면 ${m("ABCD")}가 이루는 예각의 크기를 $\\theta$라 할 때, $\\cos\\theta$의 값을 구하시오.`,
      (t) => boxText([a, b, c], t),
      () => ONE.write(root(a * a + b * b, a * a + b * b + c * c)),
      // 직선과 밑면의 법선이 이루는 각의 사인.
      (answer) => {
        const g = [a, b, c];
        const s = c / distance(g, [0, 0, 0]);
        return isOne(answer, Math.sqrt(1 - s * s));
      },
    ),
);
const boxPlane = solid(
  "geo-solid-box-plane-angle",
  "직육면체에서 두 평면이 이루는 각의 코사인 값",
  "꼭짓점에서 교선에 수선을 그어 이면각을 찾거나, 정사영의 넓이를 이용합니다.",
  () =>
    rowsOf([range(1, 6), range(1, 6), range(1, 6)], ([a, b, c]) => {
      const w = (a * b) ** 2 + (b * c) ** 2 + (c * a) ** 2;
      return (
        coprime(a, b, c) && (isWhole(w) || w < 200 ? true : thin(6, a, b, c))
      );
    }),
  ([a, b, c]) =>
    view(
      `다음과 같은 ${BOX}에서 평면 ${m("BDE")}와 평면 ${m("ABCD")}가 이루는 예각의 크기를 $\\theta$라 할 때, $\\cos\\theta$의 값을 구하시오.`,
      (t) => boxText([a, b, c], t),
      () =>
        ONE.write(
          root((a * b) ** 2, (a * b) ** 2 + (b * c) ** 2 + (c * a) ** 2),
        ),
      // 점 A 에서 BD 에 내린 수선의 발 H 로 각 EHA 를 잰다.
      (answer) => {
        const h = (a * b) / Math.hypot(a, b);
        return isOne(answer, h / Math.hypot(h, c));
      },
    ),
);

// ───────────────────────── 공간좌표 ─────────────────────────

const point = typesOf("기하", "공간도형", "공간좌표");
const SPOT = spotField(3);
const SPACE = answerOf(SPOT);
const whole3 = (v: readonly number[], d = 1) => v.map((x) => whole(x, d));
const spotView = (
  ask: string,
  body: (t: boolean) => string,
  value: () => readonly End[],
  check: (v: readonly number[]) => boolean,
) =>
  view(
    ask,
    body,
    () => SPACE.write(...value()),
    (answer) => {
      const v = SPACE.read(answer);
      return v !== null && check(v);
    },
  );
const PLANES = ["xy", "yz", "zx"];
/** 좌표평면 · 좌표축 · 원점의 이름과, 그 위에서 자유로운 좌표. */
const PLACES: readonly (readonly [string, readonly number[]])[] = [
  ["$xy$평면", [0, 1]],
  ["$yz$평면", [1, 2]],
  ["$zx$평면", [0, 2]],
  ["$x$축", [0]],
  ["$y$축", [1]],
  ["$z$축", [2]],
  ["원점", []],
];
const foot = point(
  "geo-space-foot",
  "좌표평면과 좌표축에 내린 수선의 발",
  "좌표평면이나 좌표축의 이름에 없는 문자의 좌표를 0으로 바꿉니다.",
  () =>
    rowsOf([range(0, 5), nonzero(7), nonzero(7), nonzero(7)], (v) =>
      thin(12, ...v),
    ),
  ([i, ...p]) =>
    spotView(
      `다음 점에서 ${PLACES[i][0]}에 내린 수선의 발의 좌표를 구하시오.`,
      (t) => tuple(p, t),
      () => whole3(p.map((x, k) => (PLACES[i][1].includes(k) ? x : 0))),
      // 그 위에 있고, 이은 선분이 그 위의 방향마다 수직이다.
      (v) =>
        v.every((x, k) =>
          PLACES[i][1].includes(k) ? near(x - p[k], 0) : x === 0,
        ),
    ),
);
const mirror = point(
  "geo-space-reflection",
  "좌표공간에서 대칭인 점의 좌표",
  "대칭의 기준이 되는 좌표평면이나 좌표축의 이름에 없는 문자의 좌표의 부호를 바꿉니다.",
  () =>
    rowsOf([range(0, 6), nonzero(7), nonzero(7), nonzero(7)], (v) =>
      thin(13, ...v),
    ),
  ([i, ...p]) =>
    spotView(
      `다음 점과 ${PLACES[i][0]}에 대하여 대칭인 점의 좌표를 구하시오.`,
      (t) => tuple(p, t),
      () => whole3(p.map((x, k) => (PLACES[i][1].includes(k) ? x : -x))),
      // 두 점의 중점이 수선의 발이다.
      (v) =>
        v.every((x, k) =>
          near((x + p[k]) / 2, PLACES[i][1].includes(k) ? p[k] : 0),
        ),
    ),
);
/** 두 점 [a, b, c, p, q, r]. 거리가 정수인 것을 앞세운다. */
const TWO = (n: number, reach: number, some: number, rest: number) =>
  rowsOf([r(3), r(reach), r(n), r(3), r(reach), r(n)], (v) => {
    const w = [0, 1, 2].map((i) => v[i] - v[i + 3]);
    if (w.filter((x) => x).length < 3) return false;
    return thin(isWhole(dot(w, w)) ? some : rest, ...v);
  });
const pairText = (v: readonly number[], t: boolean) =>
  listed([spotOf("A", v.slice(0, 3), t), spotOf("B", v.slice(3), t)], t);
const spaceDistance = point(
  "geo-space-distance",
  "좌표공간에서 두 점 사이의 거리",
  "각 좌표의 차의 제곱을 더한 값의 양의 제곱근입니다.",
  () => TWO(3, 4, 30, 300),
  (v) =>
    view(
      "다음 두 점 사이의 거리를 구하시오.",
      (t) => pairText(v, t),
      () =>
        ONE.write(
          root([0, 1, 2].reduce((s, i) => s + (v[i] - v[i + 3]) ** 2, 0)),
        ),
      (answer) => isOne(answer, distance(v.slice(0, 3), v.slice(3))),
    ),
);
const placeDistance = point(
  "geo-space-distance-to-axis",
  "점과 좌표평면, 좌표축 사이의 거리",
  "점에서 내린 수선의 발까지의 거리를 구합니다.",
  () =>
    rowsOf([range(0, 6), nonzero(8), nonzero(8), nonzero(8)], ([i, ...p]) => {
      const w = p.reduce(
        (s, x, k) => s + (PLACES[i][1].includes(k) ? 0 : x * x),
        0,
      );
      return thin(i < 3 ? 40 : isWhole(w) ? 8 : 50, i, ...p);
    }),
  ([i, ...p]) =>
    view(
      `다음 점과 ${PLACES[i][0]} 사이의 거리를 구하시오.`,
      (t) => tuple(p, t),
      () =>
        ONE.write(
          root(
            p.reduce(
              (s, x, k) => s + (PLACES[i][1].includes(k) ? 0 : x * x),
              0,
            ),
          ),
        ),
      (answer) =>
        isOne(
          answer,
          distance(
            p,
            p.map((x, k) => (PLACES[i][1].includes(k) ? x : 0)),
          ),
        ),
    ),
);
const planeProjection = point(
  "geo-space-projection-length",
  "좌표평면 위로의 정사영의 길이",
  "두 끝점에서 좌표평면에 내린 수선의 발 사이의 거리를 구합니다.",
  () =>
    rowsOf([[0, 1, 2], r(3), r(3), r(4), r(3), r(3), r(4)], ([i, ...v]) => {
      const w = [0, 1, 2].map((k) => v[k] - v[k + 3]);
      if (w.some((x) => !x)) return false;
      const s = PLACES[i][1].reduce((sum, k) => sum + w[k] ** 2, 0);
      return thin(isWhole(s) ? 80 : 500, i, ...v);
    }),
  ([i, ...v]) =>
    view(
      `다음 두 점을 이은 선분 ${m("AB")}의 $${PLANES[i]}$평면 위로의 정사영의 길이를 구하시오.`,
      (t) => pairText(v, t),
      () =>
        ONE.write(
          root(
            PLACES[i][1].reduce((sum, k) => sum + (v[k] - v[k + 3]) ** 2, 0),
          ),
        ),
      (answer) => {
        const drop = (p: number[]) =>
          p.map((x, k) => (PLACES[i][1].includes(k) ? x : 0));
        return isOne(answer, distance(drop(v.slice(0, 3)), drop(v.slice(3))));
      },
    ),
);
const AXES = ["x", "y", "z"];
const equidistant = point(
  "geo-space-equidistant",
  "두 점에서 같은 거리에 있는 좌표축 위의 점",
  "좌표축 위의 점의 좌표를 문자로 놓고 두 거리의 제곱이 같다는 식을 세웁니다.",
  () =>
    rowsOf([[0, 1, 2], r(3), r(3), r(3), r(3), r(3), r(3)], ([i, ...v]) => {
      const [a, b] = [v.slice(0, 3), v.slice(3)];
      const d = 2 * (a[i] - b[i]);
      const n = dot(a, a) - dot(b, b);
      return d !== 0 && n !== 0 && n % d === 0 && thin(160, i, ...v);
    }),
  ([i, ...v]) => {
    const [a, b] = [v.slice(0, 3), v.slice(3)];
    const put = (x: number) => [0, 1, 2].map((k) => (k === i ? x : 0));
    return spotView(
      `다음 두 점에서 같은 거리에 있는 $${AXES[i]}$축 위의 점의 좌표를 구하시오.`,
      (t) => pairText(v, t),
      () => whole3(put((dot(a, a) - dot(b, b)) / (2 * (a[i] - b[i])))),
      (p) =>
        p.every((x, k) => k === i || x === 0) &&
        near(distance(p, a), distance(p, b)),
    );
  },
);
const distanceUnknown = point(
  "geo-space-distance-unknown",
  "두 점 사이의 거리로 좌표 구하기",
  "거리의 제곱으로 이차방정식을 세웁니다.",
  // [a 의 자리, 점 A, 점 B, 거리] — A 의 i 번째 좌표가 a
  () =>
    rowsOf([[0, 1, 2], r(3), r(3), r(4), r(3), r(3), range(2, 9)], (v) => {
      const [, p, q, b0, b1, b2, d] = v;
      const w = d * d - (p - b1) ** 2 - (q - b2) ** 2;
      return (
        p !== b1 &&
        q !== b2 &&
        b0 !== 0 &&
        w > 0 &&
        isWhole(w) &&
        thin(16, ...v)
      );
    }),
  ([i, p, q, b0, b1, b2, d]) => {
    const others = [0, 1, 2].filter((k) => k !== i);
    const A: (number | string)[] = [0, 0, 0];
    const B = [0, 0, 0];
    A[i] = "a";
    B[i] = b0;
    others.forEach((k, n) => {
      A[k] = [p, q][n];
      B[k] = [b1, b2][n];
    });
    const w = Math.sqrt(d * d - (p - b1) ** 2 - (q - b2) ** 2);
    return view(
      `다음 두 점 사이의 거리가 $${d}$일 때, $a$의 값을 모두 구하시오.`,
      (t) => listed([spotOf("A", A, t), spotOf("B", B, t)], t),
      () =>
        rootsAnswer(
          [
            [b0 - w, 0, 1, 1],
            [b0 + w, 0, 1, 1],
          ],
          "a",
        ),
      (answer) => {
        const v = readDistinctRoots(answer, "a");
        return (
          v?.length === 2 &&
          v.every(
            ([n, k, , e]) =>
              k === 0 &&
              near(
                distance(
                  A.map((x) => (typeof x === "number" ? x : n / e)),
                  B,
                ),
                d,
              ),
          )
        );
      },
    );
  },
);
const RATIOS = [
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
  [1, 4],
  [4, 1],
];
/** [비의 번호, 점 A, 점 B]: 내분점의 좌표가 모두 정수. */
const DIVIDED = once(() =>
  rowsOf(
    [range(0, 7), r(4), r(4), r(4), r(1), r(1), r(1)],
    ([i, ...v]) => v.slice(3).filter((x) => x).length > 1 && thin(60, i, ...v),
  ).map(([i, ...v]) => {
    const n = RATIOS[i][0] + RATIOS[i][1];
    return [
      i,
      v[0],
      v[1],
      v[2],
      v[0] + n * v[3],
      v[1] + n * v[4],
      v[2] + n * v[5],
    ];
  }),
);
const divide = point(
  "geo-space-internal-division",
  "좌표공간에서 선분의 내분점",
  "평면에서와 같은 방법으로 세 좌표를 각각 구합니다.",
  DIVIDED,
  ([i, ...v]) => {
    const [p, q] = RATIOS[i];
    const [a, b] = [v.slice(0, 3), v.slice(3)];
    return spotView(
      `다음 두 점을 이은 선분 ${m("AB")}를 $${p}:${q}$${withRo(q)} 내분하는 점의 좌표를 구하시오.`,
      (t) => pairText(v, t),
      () => whole3(a.map((x, k) => (p * b[k] + q * x) / (p + q))),
      (c) => c.every((x, k) => near(q * (x - a[k]), p * (b[k] - x))),
    );
  },
);
const middle = point(
  "geo-space-midpoint",
  "좌표공간에서 선분의 중점",
  "두 점의 좌표를 각각 더하여 2로 나눕니다.",
  () =>
    rowsOf([r(4), r(4), r(4), r(4), r(4), r(4)], (v) => {
      const odd = [0, 1, 2].filter((i) => (v[i] + v[i + 3]) % 2).length;
      return (
        v[0] !== v[3] && v[1] !== v[4] && odd < 2 && thin(odd ? 900 : 300, ...v)
      );
    }),
  (v) => {
    const [a, b] = [v.slice(0, 3), v.slice(3)];
    return spotView(
      `다음 두 점을 이은 선분 ${m("AB")}의 중점의 좌표를 구하시오.`,
      (t) => pairText(v, t),
      () => a.map((x, k) => whole(x + b[k], 2)),
      (c) => c.every((x, k) => near(x - a[k], b[k] - x)),
    );
  },
);
const divideBack = point(
  "geo-space-division-endpoint",
  "내분점으로 선분의 다른 끝점 구하기",
  "다른 끝점의 좌표를 문자로 놓고 내분점의 식을 세웁니다.",
  () => DIVIDED().filter((v) => thin(2, ...v)),
  ([i, ...v]) => {
    const [p, q] = RATIOS[i];
    const [a, b] = [v.slice(0, 3), v.slice(3)];
    const c = a.map((x, k) => (p * b[k] + q * x) / (p + q));
    return spotView(
      `선분 ${m("AB")}를 $${p}:${q}$${withRo(q)} 내분하는 점이 ${m("P")}이다. 두 점 ${m("A")}, ${m("P")}의 좌표가 다음과 같을 때, 점 ${m("B")}의 좌표를 구하시오.`,
      (t) => listed([spotOf("A", a, t), spotOf("P", c, t)], t),
      () => whole3(b),
      (w) => w.every((x, k) => near(q * (c[k] - a[k]), p * (x - c[k]))),
    );
  },
);
const TRIPLE = (keep: (v: number[]) => boolean) =>
  rowsOf([r(2), r(3), r(4), r(2), r(3), r(4)], (v) => thin(20, ...v)).flatMap(
    (v) => {
      const h = v.reduce((s, x, i) => (s * 7 + (x + 5) * (i + 3)) % 9973, 11);
      const w = [
        ...v,
        (h % 9) - 4,
        (Math.floor(h / 9) % 9) - 4,
        (Math.floor(h / 81) % 9) - 4,
      ];
      return keep(w) ? [w] : [];
    },
  );
const three = (v: readonly number[], t: boolean, names = "ABC") =>
  listed(
    [0, 1, 2].map((i) => spotOf(names[i], v.slice(3 * i, 3 * i + 3), t)),
    t,
  );
/** 세 점이 한 직선 위에 있지 않은가. */
const spread = (v: readonly number[]) => {
  const [u, w] = [3, 6].map((i) => [0, 1, 2].map((k) => v[i + k] - v[k]));
  return dot(u, u) * dot(w, w) - dot(u, w) ** 2 > 0;
};
const centroid = point(
  "geo-space-centroid",
  "좌표공간에서 삼각형의 무게중심",
  "세 꼭짓점의 좌표를 각각 더하여 3으로 나눕니다.",
  () =>
    TRIPLE(
      (v) =>
        spread(v) &&
        [0, 1, 2].every((k) => (v[k] + v[k + 3] + v[k + 6]) % 3 === 0),
    ),
  (v) =>
    spotView(
      `다음 세 점을 꼭짓점으로 하는 삼각형 ${m("ABC")}의 무게중심의 좌표를 구하시오.`,
      (t) => three(v, t),
      () => whole3([0, 1, 2].map((k) => (v[k] + v[k + 3] + v[k + 6]) / 3)),
      // 중선을 2 : 1 로 나눈다.
      (g) =>
        g.every((x, k) => near(x - v[k], 2 * ((v[k + 3] + v[k + 6]) / 2 - x))),
    ),
);
const parallelogram = point(
  "geo-space-parallelogram",
  "평행사변형의 나머지 한 꼭짓점",
  "두 대각선의 중점이 일치합니다.",
  () => TRIPLE((v) => spread(v) && thin(5, ...v)),
  (v) =>
    spotView(
      `다음 세 점에 대하여 사각형 ${m("ABCD")}가 평행사변형이 되도록 하는 점 ${m("D")}의 좌표를 구하시오.`,
      (t) => three(v, t),
      () => whole3([0, 1, 2].map((k) => v[k] - v[k + 3] + v[k + 6])),
      (d) => d.every((x, k) => near((x + v[k + 3]) / 2, (v[k] + v[k + 6]) / 2)),
    ),
);
/** m : n */
const RATIO: Field = {
  size: 2,
  text: ([a, b]) => `${a}:${b}`,
  ok: ([a, b]) => a > 0 && b > 0 && coprime(a, b),
  values: (v) => [...v],
};
const RATIO_ANSWER = answerOf(RATIO);
const planeRatio = point(
  "geo-space-plane-ratio",
  "좌표평면이 선분을 나누는 비",
  "좌표평면의 이름에 없는 문자의 좌표가 0이 되도록 내분하는 비를 찾습니다.",
  () =>
    rowsOf(
      [[0, 1, 2], r(4), r(4), nonzero(9), r(4), r(4), nonzero(9)],
      (v) =>
        v[3] * v[6] < 0 && v[3] !== -v[6] && v[1] !== v[4] && thin(1200, ...v),
    ),
  ([i, p, q, a, s, u, b]) => {
    // 평면 밖의 좌표가 a, b 이다.
    const free = PLACES[i][1];
    const gone = [0, 1, 2].find((k) => !free.includes(k))!;
    const put = (x: number, y: number, z: number) => {
      const v = [0, 0, 0];
      [v[free[0]], v[free[1]], v[gone]] = [x, y, z];
      return v;
    };
    const g = (x: number, y: number): number => (y ? g(y, x % y) : x);
    const d = g(Math.abs(a), Math.abs(b));
    return view(
      `다음 두 점을 이은 선분 ${m("AB")}가 $${PLANES[i]}$평면과 만나는 점을 ${m("P")}라 할 때, $\\overline{\\mathrm{AP}}:\\overline{\\mathrm{PB}}$를 가장 간단한 자연수의 비로 나타내시오.`,
      (t) => pairText([...put(p, q, a), ...put(s, u, b)], t),
      () => RATIO_ANSWER.write(Math.abs(a) / d, Math.abs(b) / d),
      (answer) => {
        const v = RATIO_ANSWER.read(answer);
        return v !== null && near(v[0] * b + v[1] * a, 0);
      },
    );
  },
);

// ───────────────────────── 구 ─────────────────────────

const sphere = typesOf("기하", "공간도형", "구의 방정식");
const SPHERE_ANSWER = answerOf(SPHERE);
const SQUARES = [1, 4, 9, 16, 25, 36, 49, 2, 3, 5, 6, 8, 12, 18];
const sphereView = (
  ask: string,
  body: (t: boolean) => string,
  v: () => readonly number[],
  check: (
    at: (p: readonly number[]) => number,
    c: readonly number[],
  ) => boolean,
) =>
  view(
    ask,
    body,
    () => SPHERE_ANSWER.write(v()),
    (answer) => {
      const c = SPHERE_ANSWER.read(answer);
      return (
        c !== null && check((p) => distance(p, c.slice(0, 3)) ** 2 - c[3], c)
      );
    },
  );
const CENTERS = (n: number, reach = 5) =>
  rowsOf([r(reach), r(reach), r(reach), SQUARES], (v) => thin(n, ...v));
const sphereMake = sphere(
  "geo-sphere-center-radius",
  "중심과 반지름의 길이로 구의 방정식 구하기",
  "중심이 (a, b, c)이고 반지름의 길이가 r인 구의 방정식은 (x-a)²+(y-b)²+(z-c)²=r²입니다.",
  () => CENTERS(24),
  ([a, b, c, w]) =>
    sphereView(
      "중심의 좌표와 반지름의 길이가 다음과 같은 구의 방정식을 구하시오.",
      (t) =>
        facts(
          [
            ["중심", tuple([a, b, c], t)],
            ["반지름의 길이", NUMBER.text(root(w), t)],
          ],
          t,
        ),
      () => [a, b, c, w],
      (at) => {
        const s = Math.sqrt(w);
        return [
          [s, 0, 0],
          [-s, 0, 0],
          [0, s, 0],
          [0, -s, 0],
          [0, 0, s],
          [0, 0, -s],
        ].every(([x, y, z]) => near(at([a + x, b + y, c + z]), 0));
      },
    ),
);
const CENTER = answerOf(named("중심", SPOT), named("반지름의 길이", NUMBER));
const centerView = (v: readonly number[], body: (t: boolean) => string) =>
  view(
    "다음 구의 중심의 좌표와 반지름의 길이를 구하시오.",
    body,
    () => CENTER.write(...whole3(v.slice(0, 3)), root(v[3])),
    (answer) => {
      const c = CENTER.read(answer);
      return (
        c !== null &&
        onSphere(v).every((p) => near(distance(p, c.slice(0, 3)), c[3]))
      );
    },
  );
const sphereRead = sphere(
  "geo-sphere-read-standard",
  "구의 방정식에서 중심과 반지름의 길이 읽기",
  "괄호 안이 0이 되는 x, y, z의 값이 중심의 좌표이고, 우변은 반지름의 길이의 제곱입니다.",
  () => CENTERS(25),
  (v) => centerView(v, (t) => sphereText(v, t)),
);
const generalOf = ([a, b, c, w]: readonly number[]) => [
  -2 * a,
  -2 * b,
  -2 * c,
  a * a + b * b + c * c - w,
];
const sphereReadGeneral = sphere(
  "geo-sphere-read-general",
  "이차방정식으로 주어진 구의 중심과 반지름의 길이",
  "x, y, z에 대한 완전제곱식을 각각 만들어 고칩니다.",
  () =>
    CENTERS(20).filter(([a, b, c]) => [a, b, c].filter((x) => x).length > 1),
  (v) => centerView(v, (t) => generalSphere(generalOf(v), t)),
);
const sphereCenterPoint = sphere(
  "geo-sphere-center-point",
  "중심과 구 위의 한 점으로 구의 방정식 구하기",
  "중심과 구 위의 점 사이의 거리가 반지름의 길이입니다.",
  () => TWO(3, 4, 60, 400),
  (v) => {
    const [a, b] = [v.slice(0, 3), v.slice(3)];
    return sphereView(
      `중심의 좌표가 $${tuple(a, true)}$이고 다음 점을 지나는 구의 방정식을 구하시오.`,
      (t) => tuple(b, t),
      () => [...a, dot(b, b) - 2 * dot(a, b) + dot(a, a)],
      // 중심에 대하여 대칭인 점도 구 위에 있다.
      (at) =>
        near(at(b), 0) &&
        near(at(a.map((x, k) => 2 * x - b[k])), 0) &&
        near(at([a[0] + distance(a, b), a[1], a[2]]), 0),
    );
  },
);
const sphereDiameter = sphere(
  "geo-sphere-diameter",
  "지름의 양 끝점으로 구의 방정식 구하기",
  "두 점의 중점이 중심이고, 두 점 사이의 거리의 반이 반지름의 길이입니다.",
  () =>
    TWO(4, 4, 12, 24).filter(
      (v) =>
        v[0] < v[3] &&
        [0, 1, 2].every((i) => (v[i] + v[i + 3]) % 2 === 0) &&
        thin(6, ...v),
    ),
  (v) => {
    const [a, b] = [v.slice(0, 3), v.slice(3)];
    return sphereView(
      "다음 두 점을 지름의 양 끝점으로 하는 구의 방정식을 구하시오.",
      (t) => pairText(v, t),
      () => [
        ...a.map((x, k) => (x + b[k]) / 2),
        a.reduce((s, x, k) => s + (x - b[k]) ** 2, 0) / 4,
      ],
      // 지름을 바라보는 각은 직각이다: (p−a)·(p−b) = 0 과 같은 식인가.
      (at) =>
        [
          [0, 0, 0],
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
          [2, -1, 3],
        ].every((p) =>
          near(
            at(p),
            dot(
              p.map((x, k) => x - a[k]),
              p.map((x, k) => x - b[k]),
            ),
          ),
        ),
    );
  },
);
const sphereTouch = sphere(
  "geo-sphere-tangent-place",
  "좌표평면이나 좌표축에 접하는 구의 방정식",
  "중심에서 좌표평면이나 좌표축까지의 거리가 반지름의 길이입니다.",
  () =>
    rowsOf([range(0, 5), nonzero(6), nonzero(6), nonzero(6)], (v) =>
      thin(10, ...v),
    ),
  ([i, ...p]) =>
    sphereView(
      `중심의 좌표가 다음과 같고 ${PLACES[i][0]}에 접하는 구의 방정식을 구하시오.`,
      (t) => tuple(p, t),
      () => [
        ...p,
        p.reduce((s, x, k) => s + (PLACES[i][1].includes(k) ? 0 : x * x), 0),
      ],
      // 수선의 발은 구 위에 있고, 그 옆의 점은 구 밖에 있다.
      (at, c) => {
        const h = p.map((x, k) => (PLACES[i][1].includes(k) ? x : 0));
        return (
          c.slice(0, 3).every((x, k) => x === p[k]) &&
          near(at(h), 0) &&
          PLACES[i][1].every((k) =>
            [1, -1].every(
              (s) => at(h.map((x, n) => (n === k ? x + s : x))) > 0,
            ),
          )
        );
      },
    ),
);
const sphereOrigin = sphere(
  "geo-sphere-four-points",
  "원점과 좌표축 위의 세 점을 지나는 구의 방정식",
  "x²+y²+z²+Ax+By+Cz+D=0으로 놓고 네 점의 좌표를 대입합니다.",
  () => rowsOf([nonzero(8), nonzero(8), nonzero(8)], (v) => thin(6, ...v)),
  (v) =>
    view(
      "원점과 다음 세 점을 지나는 구의 방정식을 구하시오.",
      (t) =>
        listed(
          v.map((x, i) =>
            spotOf(
              "ABC"[i],
              [0, 1, 2].map((k) => (k === i ? x : 0)),
              t,
            ),
          ),
          t,
        ),
      () => GENERAL.write(...v.map((x) => -x), 0),
      (answer) => {
        const c = GENERAL.read(answer);
        return (
          c !== null && c[3] === 0 && v.every((x, k) => x * x + c[k] * x === 0)
        );
      },
    ),
);
const GENERAL = answerOf({
  size: 4,
  text: (v, t) => generalSphere(v, t),
  ok: () => true,
  values: (v) => [...v],
});
/** 구 [a, b, c, w] 와 좌표평면 i 의 교원의 반지름의 제곱. */
const cutBy = (i: number, v: readonly number[]) => {
  const gone = [0, 1, 2].find((k) => !PLACES[i][1].includes(k))!;
  return v[3] - v[gone] ** 2;
};
const sphereSection = sphere(
  "geo-sphere-section-radius",
  "구와 좌표평면이 만나서 생기는 원의 반지름의 길이",
  "좌표평면의 이름에 없는 문자에 0을 대입하거나, 중심과 평면 사이의 거리로 직각삼각형을 만듭니다.",
  () =>
    rowsOf(
      [[0, 1, 2], r(5), r(5), r(5), [9, 16, 25, 36, 49, 20, 30, 50]],
      (v) => {
        const w = cutBy(v[0], v.slice(1));
        return w > 0 && w < v[4] && thin(isWhole(w) ? 6 : 50, ...v);
      },
    ),
  ([i, ...v]) =>
    view(
      `다음 구와 $${PLANES[i]}$평면이 만나서 생기는 원의 반지름의 길이를 구하시오.`,
      (t) => sphereText(v, t),
      () => ONE.write(root(cutBy(i, v))),
      // 원 위의 점은 평면 위에 있고 구 위에 있다.
      (answer) => {
        const x = ONE.read(answer)?.[0];
        if (x === undefined || x <= 0) return false;
        const h = v
          .slice(0, 3)
          .map((n, k) => (PLACES[i][1].includes(k) ? n : 0));
        return PLACES[i][1].every((k) =>
          near(
            distance(
              h.map((n, j) => (j === k ? n + x : n)),
              v.slice(0, 3),
            ) ** 2,
            v[3],
          ),
        );
      },
    ),
);
const sphereAxis = sphere(
  "geo-sphere-axis-chord",
  "구가 좌표축과 만나는 두 점 사이의 거리",
  "좌표축의 이름에 없는 두 문자에 0을 대입합니다.",
  () =>
    rowsOf(
      [[3, 4, 5], r(4), r(4), r(4), [9, 16, 25, 36, 49, 14, 30]],
      ([i, ...v]) => {
        const w =
          v[3] -
          v.slice(0, 3).reduce((s, x, k) => s + (k === i - 3 ? 0 : x * x), 0);
        return w > 0 && w < v[3] && thin(isWhole(w) ? 2 : 24, i, ...v);
      },
    ),
  ([i, ...v]) =>
    view(
      `다음 구가 ${PLACES[i][0]}과 만나는 두 점 사이의 거리를 구하시오.`,
      (t) => sphereText(v, t),
      () =>
        ONE.write(
          root(
            4 *
              (v[3] -
                v
                  .slice(0, 3)
                  .reduce((s, x, k) => s + (k === i - 3 ? 0 : x * x), 0)),
          ),
        ),
      // 축 위의 점 s 를 대입한 이차방정식의 두 근의 차.
      (answer) => {
        const g = (s: number) =>
          distance(
            [0, 1, 2].map((k) => (k === i - 3 ? s : 0)),
            v.slice(0, 3),
          ) **
            2 -
          v[3];
        const [A, B] = [(g(1) + g(-1)) / 2 - g(0), (g(1) - g(-1)) / 2];
        return isOne(answer, Math.sqrt(B * B - 4 * A * g(0)) / A);
      },
    ),
);
const sphereCondition = sphere(
  "geo-sphere-condition",
  "구를 나타내도록 하는 상수의 범위",
  "완전제곱식으로 고쳤을 때 우변이 양수이어야 합니다.",
  () =>
    rowsOf([r(4), r(4), r(4), [1, -1, 2]], ([a, b, c, k]) => {
      const w = a * a + b * b + c * c;
      return (
        [a, b, c].filter((x) => x).length > 1 && w < 38 && thin(5, a, b, c, k)
      );
    }),
  ([a, b, c, k]) =>
    view(
      "다음 방정식이 구를 나타낼 때, 상수 $k$의 값의 범위를 구하시오.",
      (t) => generalSphere([-2 * a, -2 * b, -2 * c, k], t, "k"),
      () => {
        const end = whole(a * a + b * b + c * c, k);
        return rangeAnswer(
          [k > 0 ? [null, false, end, false] : [end, false, null, false]],
          "k",
        );
      },
      // 좌변의 최솟값(중심에서의 값)이 음수인가.
      (answer) =>
        agreesOnLine(
          answer,
          (n, d) =>
            a * a + b * b + c * c - 2 * (a * a + b * b + c * c) + (k * n) / d <
            -1e-9,
          { name: "k" },
        ),
    ),
);
/** [점, 구]: 점이 구 밖에 있다. */
const OUTSIDE = (
  some: number,
  rest: number,
  square: (d: number, w: number) => number,
) =>
  rowsOf(
    [r(4), r(4), r(4), r(2), r(2), r(2), [1, 4, 9, 16, 25, 5, 10]],
    (v) => {
      const d = distance(v.slice(0, 3), v.slice(3, 6)) ** 2;
      const n = square(Math.round(d), v[6]);
      return Math.round(d) > v[6] && thin(isWhole(n) ? some : rest, ...v);
    },
  );
const sphereTangent = sphere(
  "geo-sphere-tangent-length",
  "구 밖의 점에서 그은 접선의 길이",
  "중심과 점 사이의 거리의 제곱에서 반지름의 길이의 제곱을 뺀 값의 양의 제곱근입니다.",
  () => OUTSIDE(140, 900, (d, w) => d - w),
  (v) => {
    const [p, s] = [v.slice(0, 3), v.slice(3)];
    return view(
      `점 $${tuple(p, true)}$에서 다음 구에 그은 접선의 길이를 구하시오.`,
      (t) => sphereText(s, t),
      () =>
        ONE.write(root(p.reduce((n, x, k) => n + (x - s[k]) ** 2, 0) - s[3])),
      // 접선의 길이의 제곱은 점의 좌표를 구의 식에 대입한 값이다.
      (answer) => {
        const g = generalOf(s);
        return isOne(
          answer,
          Math.sqrt(dot(p, p) + dot(p, g.slice(0, 3)) + g[3]),
        );
      },
    );
  },
);
const EXTREMA = answerOf(named("최댓값", NUMBER), named("최솟값", NUMBER));
const sphereExtrema = sphere(
  "geo-sphere-distance-extrema",
  "구 위의 점까지의 거리의 최댓값과 최솟값",
  "점과 중심 사이의 거리에 반지름의 길이를 더하면 최댓값, 빼면 최솟값입니다.",
  () => OUTSIDE(60, 1e9, (d) => d).filter((v) => isWhole(v[6])),
  (v) => {
    const [p, s] = [v.slice(0, 3), v.slice(3)];
    const d = distance(p, s.slice(0, 3));
    const w = Math.sqrt(s[3]);
    return view(
      `점 $${tuple(p, true)}$${withWa(p[2])} 다음 구 위의 점 사이의 거리의 최댓값과 최솟값을 구하시오.`,
      (t) => sphereText(s, t),
      () => EXTREMA.write(whole(Math.round(d + w)), whole(Math.round(d - w))),
      // 점과 중심을 잇는 직선이 구와 만나는 두 점에서 얻고, 다른 점은 그 사이다.
      (answer) => {
        const e = EXTREMA.read(answer);
        const c = s.slice(0, 3);
        const ends = [1, -1].map((k) =>
          distance(
            p,
            c.map((x, i) => x + (k * w * (x - p[i])) / d),
          ),
        );
        return (
          e !== null &&
          near(e[0], ends[0]) &&
          near(e[1], ends[1]) &&
          onSphere(s).every((q) => {
            const far = distance(p, q);
            return far <= e[0] + 1e-9 && far >= e[1] - 1e-9;
          })
        );
      },
    );
  },
);

export const HIGH_SPACE_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  projection,
  projectionBack,
  projectionAngle,
  areaProjection,
  areaBack,
  areaCosine,
  perpendicular,
  perpendicularBack,
  perpendicularPoint,
  dihedral,
  boxDiagonal,
  boxPlane,
  foot,
  mirror,
  spaceDistance,
  placeDistance,
  planeProjection,
  equidistant,
  distanceUnknown,
  middle,
  divide,
  divideBack,
  centroid,
  parallelogram,
  planeRatio,
  sphereMake,
  sphereRead,
  sphereReadGeneral,
  sphereCenterPoint,
  sphereDiameter,
  sphereOrigin,
  sphereTouch,
  sphereSection,
  sphereAxis,
  sphereCondition,
  sphereTangent,
  sphereExtrema,
];
