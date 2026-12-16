import { intBetween } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { geometryLabel } from "@/lib/math/geometryNotation";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "원주각";
const tex = String.raw;
const arc = (name: string) => geometryLabel(name, "arc");
const seg = (name: string) => geometryLabel(name, "segment");
const angle = (name: string) => tex`\angle${geometryLabel(name, "angle")}`;
const triangle = (name: string) =>
  tex`\triangle${geometryLabel(name, "polygon")}`;

// The fixed drawing shows order and incidence. It does not scale to a prompt.
const arcFigure = {
  version: 2,
  style: { show_points: true },
  points: {
    O: [0, 0],
    A: [65, 0],
    B: [-39, -52],
    C: [-39, 52],
    D: { x: 39, y: 52, dot: true },
  },
  circles: { disk: { center: "O", radius: 65 } },
  segments: { OA: ["O", "A"], OB: ["O", "B"], AB: ["A", "B"], BC: ["B", "C"] },
  labels: { O: "O", A: "A", B: "B", C: "C", D: { text: "D", position: "SE" } },
};

// X extends BA beyond A. Adding the two unit vectors gives the exterior
// bisector, which is rounded consistently before being sent to the renderer.
const aPoint = [100, 0] as const;
const cPoint = [-96, -28] as const;
const xPoint = [140, 80] as const;
const cx = cPoint[0] - aPoint[0];
const cy = cPoint[1] - aPoint[1];
const xx = xPoint[0] - aPoint[0];
const xy = xPoint[1] - aPoint[1];
const cLength = Math.hypot(cx, cy);
const xLength = Math.hypot(xx, xy);
const bisectorX = cx / cLength + xx / xLength;
const bisectorY = cy / cLength + xy / xLength;
const bisectorLength = Math.hypot(bisectorX, bisectorY);
const bisectorFigure = {
  version: 2,
  points: {
    O: [0, 0],
    A: aPoint,
    B: [60, -80],
    C: cPoint,
    D: [-60, 80],
    X: xPoint,
    P: [
      Number((aPoint[0] + (150 * bisectorX) / bisectorLength).toFixed(8)),
      Number(((150 * bisectorY) / bisectorLength).toFixed(8)),
    ],
  },
  circles: { disk: { center: "O", radius: 100 } },
  segments: {
    AB: ["A", "B"],
    BC: ["B", "C"],
    AC: ["A", "C"],
    AD: ["A", "D"],
    BD: ["B", "D"],
    AX: ["A", "X"],
    AP: ["A", "P"],
  },
  labels: { A: "A", B: "B", C: "C", D: "D", X: "X", P: "P" },
};

const arcKey = stableStringify(arcFigure);
const bisectorKey = stableStringify(bisectorFigure);

export const M3_INSCRIBED_ARC_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "radius-base-angles-and-remaining-arc-length",
    title: "반지름이 만든 밑각과 맞은편 호로 호의 길이 찾기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "반지름 두 개의 이등변삼각형에서 첫 호의 중심각을 구하고, 원주각이 바라보는 다른 호를 제외하여 남은 호의 길이를 찾는다.",
    make(rng) {
      const base = 2 * intBetween(rng, 15, 19);
      const inscribed = 2 * intBetween(rng, 22, 25);
      const size = intBetween(rng, 1, 5);
      const perimeter = 90 * size;
      const ab = 180 - 2 * base;
      const adc = 2 * inscribed;
      const bc = 360 - ab - adc;
      const answer = (perimeter * bc) / 360;
      return {
        parameters: { base, inscribed, perimeter },
        figureSpec: structuredClone(arcFigure),
        stem: tex`중심이 $\mathrm{O}$인 원 위에 네 점 $\mathrm{A},\mathrm{B},\mathrm{C},\mathrm{D}$가 이 순서로 놓여 있다. 점 $\mathrm{C}$는 두 호 $${arc("AB")}$ 중 긴 호의 내부에 있다. $${angle("OAB")}=${base}^\circ$, $${angle("ABC")}=${inscribed}^\circ$이고 원둘레의 길이가 $${perimeter}$일 때, 점 $\mathrm{A}$를 포함하지 않는 호 $${arc("BC")}$의 길이는? 그림은 각과 길이의 크기에 비례하지 않는다.`,
        answer,
        distractors: [
          (perimeter * ab) / 360,
          (perimeter * adc) / 360,
          perimeter - (perimeter * adc) / 360,
          perimeter - answer,
        ],
        solution: tex`선분 $${seg("OA")}$와 $${seg("OB")}$는 모두 반지름이므로 $${triangle("OAB")}$는 이등변삼각형이다. 두 밑각은 각각 $${base}^\circ$이므로 중심각 $${angle("AOB")}$는 $180^\circ-2\times${base}^\circ=${ab}^\circ$이다. 점 $\mathrm{C}$가 긴 호 $${arc("AB")}$에 있으므로 점 $\mathrm{C}$를 포함하지 않는 호 $${arc("AB")}$는 이 중심각에 대한 짧은 호이다.

원주각 $${angle("ABC")}$의 꼭짓점은 $\mathrm{B}$이다. 따라서 점 $\mathrm{B}$를 포함하지 않고 $\mathrm{D}$를 지나는 호 $${arc("ADC")}$를 보며, 그 호의 중심각은 $2\times${inscribed}^\circ=${adc}^\circ$이다. 점 $\mathrm{A}$를 포함하지 않는 호 $${arc("BC")}$는 앞의 두 호와 함께 원둘레 전체를 이루므로, 그 중심각의 크기는 $360^\circ-${ab}^\circ-${adc}^\circ=${bc}^\circ$이다.

한 원에서 호의 길이는 중심각의 크기에 비례한다. 따라서 구하는 길이는 $${perimeter}\times\dfrac{${bc}}{360}=${answer}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== arcKey) return NaN;
      const [base, inscribed, perimeter] = readNumbers(
        stem,
        /\\angle\\mathrm\{OAB\}=(\d+)\^\\circ.*\\angle\\mathrm\{ABC\}=(\d+)\^\\circ.*원둘레의 길이가 \$(\d+)\$/,
      );
      // Moving the observer from B to D switches it to the arc through B.
      // Subtract the A–B part from that central angle.
      const arcThroughB = 2 * (180 - inscribed);
      return (perimeter * (arcThroughB - (180 - 2 * base))) / 360;
    },
  }),
  nativeNumericChoice({
    key: "transferred-angles-and-exterior-bisector",
    title: "두 호의 원주각을 옮겨 삼각형 외각의 이등분선 읽기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    choiceUnit: "^\\circ",
    basis:
      "두 호를 구별하여 삼각형의 내각과 현 사이의 각을 얻은 뒤, 외각의 이등분선을 기준으로 두 각의 차를 구한다.",
    make(rng) {
      const atB = 2 * intBetween(rng, 39, 45);
      const atD = 2 * intBetween(rng, 11, 16);
      const chord = intBetween(rng, 32, 39);
      const exterior = atB + atD;
      const half = exterior / 2;
      const answer = half - chord;
      return {
        parameters: { atB, atD, chord },
        figureSpec: structuredClone(bisectorFigure),
        stem: tex`한 원 위에 네 점 $\mathrm{A},\mathrm{B},\mathrm{C},\mathrm{D}$가 이 순서로 놓여 있다. 선분 $${seg("BA")}$를 점 $\mathrm{A}$ 너머로 연장한 부분에 점 $\mathrm{X}$가 있다. $${angle("XAC")}$의 내부에서 이 각의 이등분선 위에 있는 점을 $\mathrm{P}$라 한다. $${angle("ABC")}=${atB}^\circ$, $${angle("ADB")}=${atD}^\circ$, $${angle("CBD")}=${chord}^\circ$일 때, $${angle("DAP")}$의 크기는? 그림은 각의 크기에 비례하지 않는다.`,
        answer,
        distractors: [half, half + chord, exterior - chord, 180 - answer],
        solution: tex`점 $\mathrm{C}$와 점 $\mathrm{D}$는 현 $${seg("AB")}$의 같은 쪽에 있으므로 $${angle("ACB")}$와 $${angle("ADB")}$는 같은 호 $${arc("AB")}$를 보는 원주각이다. 따라서 $${triangle("ABC")}$의 내각 $${angle("ACB")}$는 $${atD}^\circ$이다. $${angle("XAC")}$는 이 삼각형의 외각이므로 이웃하지 않는 두 내각의 합인 $${atB}^\circ+${atD}^\circ=${exterior}^\circ$이다. 이를 이등분하면 $${angle("CAP")}=${exterior}^\circ\div2=${half}^\circ$이다.

한편 $${angle("CAD")}$와 $${angle("CBD")}$는 같은 호 $${arc("CD")}$를 본다. 이 호는 앞에서 본 호 $${arc("AB")}$와 다르며, 주어진 각에서 $${angle("CAD")}=${chord}^\circ$임을 알 수 있다.

점 $\mathrm{D}$와 점 $\mathrm{B}$는 현 $${seg("AC")}$의 서로 다른 쪽에 있어 반직선 $\overrightarrow{\mathrm{AD}}$는 외각 $${angle("XAC")}$ 안에 있다. 또한 $${chord}^\circ<${half}^\circ$이므로 반직선 $\overrightarrow{\mathrm{AD}}$는 반직선 $\overrightarrow{\mathrm{AC}}$와 $\overrightarrow{\mathrm{AP}}$ 사이에 있다. 따라서 $${angle("DAP")}=${half}^\circ-${chord}^\circ=${answer}^\circ$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== bisectorKey) return NaN;
      const [atB, atD, chord] = readNumbers(
        stem,
        /\\angle\\mathrm\{ABC\}=(\d+)\^\\circ.*\\angle\\mathrm\{ADB\}=(\d+)\^\\circ.*\\angle\\mathrm\{CBD\}=(\d+)\^\\circ/,
      );
      // Reconstruct the interior angle at A from the gap between B and C.
      const bc = 360 - 2 * atB - 2 * atD;
      return Math.abs((180 - bc / 2) / 2 - chord);
    },
  }),
];
