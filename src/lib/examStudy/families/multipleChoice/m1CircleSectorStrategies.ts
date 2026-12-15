import { gcd } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "원과 부채꼴";
const tex = String.raw;
const angle = (name: string) => tex`\angle\mathrm{${name}}`;

type Point = [number, number];
function onCircle(center: Point, radius: number, degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  return [
    center[0] + radius * Math.cos(radians),
    center[1] - radius * Math.sin(radians),
  ];
}

function bisectorFigure() {
  // Preserve both bisectors and ray order while keeping a fixed unscaled sketch.
  const O: Point = [0, 0];
  const radius = 125;
  return {
    version: 2,
    points: {
      O,
      A: onCircle(O, radius, 10),
      B: onCircle(O, radius, 46),
      E: onCircle(O, radius, 68),
      F: onCircle(O, radius, 108),
      C: onCircle(O, radius, 126),
      D: onCircle(O, radius, 170),
    },
    circles: { disk: { center: "O", radius, draw: false } },
    segments: {
      OA: ["O", "A"],
      OB: ["O", "B"],
      OE: ["O", "E"],
      OF: ["O", "F"],
      OC: ["O", "C"],
      OD: ["O", "D"],
    },
    arcs: { outer: { circle: "disk", from: "A", to: "D", dir: "ccw" } },
    labels: { O: "O", A: "A", B: "B", E: "E", F: "F", C: "C", D: "D" },
  };
}

function equalAreaFigure(m: number, n: number) {
  const firstRadius = 20 * m;
  const secondRadius = 20 * n;
  const O: Point = [0, 0];
  const P: Point = [firstRadius + 70, 0];
  const firstAngle = 116;
  const secondAngle = (firstAngle * m ** 2) / n ** 2;
  const firstArc = { circle: "first", from: "A", to: "B", dir: "ccw" };
  const secondArc = { circle: "second", from: "C", to: "D", dir: "ccw" };
  return {
    version: 2,
    points: {
      O,
      P,
      A: onCircle(O, firstRadius, 0),
      B: onCircle(O, firstRadius, firstAngle),
      C: onCircle(P, secondRadius, 15),
      D: onCircle(P, secondRadius, 15 + secondAngle),
    },
    circles: {
      first: { center: "O", radius: firstRadius, draw: false },
      second: { center: "P", radius: secondRadius, draw: false },
    },
    segments: {
      OA: ["O", "A"],
      OB: ["O", "B"],
      PC: ["P", "C"],
      PD: ["P", "D"],
    },
    arcs: { ab: firstArc, cd: secondArc },
    regions: {
      left: {
        boundary: [{ seg: ["O", "A"] }, { arc: firstArc }, { seg: ["B", "O"] }],
        fill: "#edf3fb",
      },
      right: {
        boundary: [
          { seg: ["P", "C"] },
          { arc: secondArc },
          { seg: ["D", "P"] },
        ],
        fill: "#edf3fb",
      },
    },
    labels: { O: "O", P: "P", A: "A", B: "B", C: "C", D: "D" },
  };
}

const bisectorKey = stableStringify(bisectorFigure());
const bisectorRatios = [
  [1, 3],
  [1, 4],
  [2, 3],
  [2, 5],
  [3, 4],
  [3, 5],
] as const;
const radiusRatios = [
  [2, 3],
  [2, 5],
  [3, 4],
  [3, 5],
  [4, 5],
  [4, 7],
] as const;

export const M1_CIRCLE_SECTOR_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "overlapping-bisectors-arc-ratio",
    title: "겹치는 두 중심각의 이등분선과 호의 길이비",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    choiceUnit: "^\\circ",
    basis:
      "두 이등분각의 차를 가운데 각을 뺀 나머지의 절반으로 표현하고, 같은 원의 호 길이비를 적용해 가운데 중심각을 복원한다.",
    make(rng) {
      const [p, q] = pick(rng, bisectorRatios);
      const scale = intBetween(
        rng,
        9,
        Math.min(18, Math.floor(168 / (2 * p + q))),
      );
      const total = (2 * p + q) * scale;
      const answer = q * scale;
      return {
        parameters: { p, q, total },
        figureSpec: bisectorFigure(),
        stem: tex`중심이 $\mathrm{O}$인 한 원의 짧은 호 $\mathrm{AD}$ 위에 점 $\mathrm{A},\mathrm{B},\mathrm{E},\mathrm{F},\mathrm{C},\mathrm{D}$가 이 순서대로 놓여 있다. 반직선 $\overrightarrow{\mathrm{OE}}$는 $${angle("AOC")}$를, 반직선 $\overrightarrow{\mathrm{OF}}$는 $${angle("BOD")}$를 이등분한다. $${angle("AOD")}=${total}^\circ$이고 짧은 호 $\mathrm{EF}$와 짧은 호 $\mathrm{BC}$의 길이의 비가 $${p}:${q}$일 때, $${angle("BOC")}$의 크기는? 그림은 각의 크기에 비례하지 않는다.`,
        answer,
        distractors: [p * scale, 2 * p * scale, (p + q) * scale, total],
        solution: tex`$${angle("AOB")}$, $${angle("BOC")}$, $${angle("COD")}$의 크기를 차례로 $x^\circ,y^\circ,z^\circ$라 하자. 두 이등분선 때문에 $${angle("AOE")}=\dfrac{x+y}{2}^\circ$이고 $${angle("BOF")}=\dfrac{y+z}{2}^\circ$이다.

점 $\mathrm{E},\mathrm{F}$는 이 순서대로 짧은 호 $\mathrm{AD}$ 위에 있으므로 $${angle("EOF")}$은 $${angle("AOF")}$에서 $${angle("AOE")}$를 뺀 각이다. 따라서 그 크기는 $x+\dfrac{y+z}{2}-\dfrac{x+y}{2}=\dfrac{x+z}{2}$도이다. 즉 가운데 각 $${angle("BOC")}$에 $${angle("EOF")}$의 두 배를 더하면 $${angle("AOD")}=(x+y+z)^\circ$가 된다.

같은 원에서 호의 길이의 비는 중심각의 크기의 비와 같으므로 $${angle("EOF")}:${angle("BOC")}=${p}:${q}$이다. $${angle("AOD")}$는 비의 한 몫을 $${p}+${q}+${p}=${2 * p + q}$번 합한 각이다. 한 몫이 $${total}^\circ\div${2 * p + q}=${scale}^\circ$이므로 $${angle("BOC")}=${q}\times${scale}^\circ=${answer}^\circ$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== bisectorKey) return NaN;
      const [total, p, q] = readNumbers(
        stem,
        /\\angle\\mathrm\{AOD\}=(\d+)\^\\circ.*길이의 비가 \$(\d+):(\d+)\$/,
      );
      // For a candidate middle angle, find the two midpoint directions
      // directly. Any split of the remaining angle gives the same result.
      for (let middle = 1; middle < total; middle++) {
        const left = (total - middle) / 2;
        const e = (left + middle) / 2;
        const f = (left + total) / 2;
        if ((f - e) * q === middle * p) return middle;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "equal-sector-areas-split-arc-total",
    title: "넓이가 같은 두 부채꼴의 호 길이 합 나누기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    choiceUnit: "\\pi\\,\\mathrm{cm}",
    basis:
      "넓이가 같은 부분은 원 전체에서 차지하는 비율이 서로 다르다. 이 비율과 서로 다른 원의 둘레 비를 함께 적용해 전체 호 길이를 나눈다.",
    make(rng) {
      const [m, n] = pick(rng, radiusRatios);
      const radiusScale = n + intBetween(rng, 2, 6);
      const first = 2 * m * radiusScale;
      const second = 2 * n * radiusScale;
      const arcScale = intBetween(
        rng,
        2,
        Math.min(4, Math.floor((m * radiusScale - 1) / n)),
      );
      const total = (m + n) * arcScale;
      const answer = n * arcScale;
      return {
        parameters: { first, second, total },
        figureSpec: equalAreaFigure(m, n),
        stem: tex`중심이 $\mathrm{O}$인 원의 둘레는 $${first}\pi\,\mathrm{cm}$이고, 중심이 $\mathrm{P}$인 원의 둘레는 $${second}\pi\,\mathrm{cm}$이다. 두 원에서 짧은 호를 따라 부채꼴 $\mathrm{AOB}$와 $\mathrm{CPD}$를 하나씩 잘랐다. 두 부채꼴의 넓이는 같고, 짧은 호 $\mathrm{AB}$와 짧은 호 $\mathrm{CD}$의 길이의 합은 $${total}\pi\,\mathrm{cm}$이다. 호 $\mathrm{AB}$의 길이는? 그림은 길이와 각의 크기에 비례하지 않는다.`,
        answer,
        distractors: [m * arcScale, answer - 1, answer + 1, total - 1],
        solution: tex`두 원의 둘레의 비는 $${first}:${second}=${m}:${n}$이다. 원의 둘레는 반지름에 정비례하므로 반지름의 비도 $${m}:${n}$이다. 원의 넓이는 반지름의 제곱에 정비례하므로 두 원의 넓이의 비는 $${m}^2:${n}^2=${m ** 2}:${n ** 2}$이다.

두 부채꼴의 넓이가 같으므로 전체 원의 넓이가 클수록 부채꼴이 차지하는 비율은 작다. 두 부채꼴이 각각 자기 원에서 차지하는 비율의 비는 $\dfrac{1}{${m ** 2}}:\dfrac{1}{${n ** 2}}=${n ** 2}:${m ** 2}$이다. 각 원에서 부채꼴이 넓이에서 차지하는 비율과 그 호가 원의 둘레에서 차지하는 비율은 서로 같다. 따라서 두 호의 길이의 비는 $(${m}\times${n ** 2}):(${n}\times${m ** 2})=${n}:${m}$이다.

호 $\mathrm{AB}$의 길이는 두 호 길이의 합의 $\dfrac{${n}}{${m}+${n}}$이다. 따라서 $${total}\pi\times\dfrac{${n}}{${m}+${n}}=${answer}\pi\,\mathrm{cm}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      const [first, second, total] = readNumbers(
        stem,
        /원의 둘레는 \$(\d+)\\pi\\,\\mathrm\{cm\}\$이고.*원의 둘레는 \$(\d+)\\pi\\,\\mathrm\{cm\}\$이다.*길이의 합은 \$(\d+)\\pi/,
      );
      const common = gcd(first, second);
      if (
        stableStringify(figure) !==
        stableStringify(equalAreaFigure(first / common, second / common))
      )
        return NaN;
      const r1 = first / 2;
      const r2 = second / 2;
      for (let arc = 1; arc < total; arc++) {
        const other = total - arc;
        if (
          2 * arc < first &&
          2 * other < second &&
          r1 ** 2 * arc * second === r2 ** 2 * other * first
        )
          return arc;
      }
      return NaN;
    },
  }),
];
