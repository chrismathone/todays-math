import { intBetween } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "평행사변형의 성질";
const tex = String.raw;
const segment = (name: string) => tex`\overline{\mathrm{${name}}}`;
const angle = (name: string) => tex`\angle\mathrm{${name}}`;
const squareCm = tex`\,\mathrm{cm}^2`;

type Point = [number, number];

function areaFigure() {
  return {
    version: 2,
    points: {
      A: [0, 100],
      B: [225, 100],
      C: [260, 0],
      D: [35, 0],
      E: [85, 100],
      F: [236.9, 66],
      G: [120, 0],
      H: [11.9, 66],
      P: { x: 96.9, y: 66, dot: true },
    },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      DA: ["D", "A"],
      EG: ["E", "G"],
      HF: ["H", "F"],
    },
    labels: {
      A: "A",
      B: "B",
      C: "C",
      D: "D",
      E: { text: "E", dx: 0, dy: 17 },
      F: { text: "F", dx: 19, dy: 0 },
      G: { text: "G", dx: 0, dy: -17 },
      H: { text: "H", dx: -17, dy: 0 },
      P: { text: "P", dx: 15, dy: -17 },
    },
  };
}

function onRay(length: number, direction: number): Point {
  const radians = (direction * Math.PI) / 180;
  return [length * Math.cos(radians), -length * Math.sin(radians)];
}

function exteriorPoints(first: number, second: number, atA: number) {
  const A: Point = [-105, 0];
  const B: Point = [0, 0];
  const C = onRay(88, atA);
  const D: Point = [A[0] + C[0], C[1]];
  const E = onRay(105, 180 + first);
  const F = onRay(88, atA - second);
  return { A, B, C, D, E, F };
}

function exteriorFigure() {
  // This fixed sketch preserves the equal lengths and the order of the rays.
  const points = exteriorPoints(36, 62, 49);
  return {
    version: 2,
    points,
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      DA: ["D", "A"],
      BE: ["B", "E"],
      BF: ["B", "F"],
      AC: { points: ["A", "C"], dash: "5 4" },
      EF: { points: ["E", "F"], dash: "5 4" },
    },
    labels: { A: "A", B: "B", C: "C", D: "D", E: "E", F: "F" },
  };
}

const areaDiagramKey = stableStringify(areaFigure());
const exteriorDiagramKey = stableStringify(exteriorFigure());

export const M2_PARALLELOGRAM_PROPERTIES_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "parallel-grid-area-ratio",
    title: "이웃한 변에 평행한 두 직선과 넓이비",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    choiceUnit: squareCm,
    basis:
      "아래 두 평행사변형의 넓이비를 공통 높이로 밑변의 비로 바꾸고, 같은 길이의 마주 보는 변을 이용해 그 비를 위쪽에 옮긴다.",
    make(rng) {
      const left = intBetween(rng, 2, 6);
      const right = left + intBetween(rng, 2, 5);
      const bottom = intBetween(rng, 2, 6);
      const top = bottom + intBetween(rng, 2, 5);
      const lowerLeft = left * bottom;
      const lowerRight = right * bottom;
      const upperRight = right * top;
      const answer = left * top;
      return {
        parameters: { lowerLeft, lowerRight, upperRight },
        figureSpec: areaFigure(),
        stem: tex`평행사변형 $\mathrm{ABCD}$의 내부에 점 $\mathrm{P}$가 있다. $\mathrm{P}$를 지나고 $${segment("AD")}$에 평행한 직선이 변 $${segment("AB")}$, $${segment("CD")}$와 만나는 점을 각각 $\mathrm{E}$, $\mathrm{G}$라 한다. $\mathrm{P}$를 지나고 $${segment("AB")}$에 평행한 직선이 변 $${segment("AD")}$, $${segment("BC")}$와 만나는 점을 각각 $\mathrm{H}$, $\mathrm{F}$라 한다. 사각형 $\mathrm{AEPH}$, $\mathrm{EBFP}$, $\mathrm{PFCG}$의 넓이는 이 순서대로 $${lowerLeft}${squareCm}$, $${lowerRight}${squareCm}$, $${upperRight}${squareCm}$이다. 사각형 $\mathrm{HPGD}$의 넓이는? 그림은 점과 선분의 위치 관계를 나타낸 것이다.`,
        answer,
        distractors: [
          lowerLeft,
          upperRight,
          (left + right) * top,
          answer + right - left,
        ],
        solution: tex`그림의 네 작은 사각형은 각각 두 쌍의 마주 보는 변이 평행하므로 평행사변형이다. 아래쪽의 $\mathrm{AEPH}$와 $\mathrm{EBFP}$는 $${segment("AE")}$, $${segment("EB")}$를 밑변으로 잡으면 높이가 같다. 따라서 아래쪽 두 사각형의 넓이비와 밑변의 길이비는 모두 $${lowerLeft}:${lowerRight}$이다.

평행사변형의 마주 보는 변은 길이가 같으므로 $${segment("AE")}=${segment("HP")}$이고 $${segment("EB")}=${segment("PF")}$이다. 위쪽의 $\mathrm{HPGD}$와 $\mathrm{PFCG}$도 $${segment("HP")}$, $${segment("PF")}$를 밑변으로 잡으면 높이가 같다.

따라서 위쪽 두 사각형의 넓이의 비도 $${lowerLeft}:${lowerRight}$이다. 오른쪽 위의 넓이에 이 비를 적용하면 사각형 $\mathrm{HPGD}$의 넓이는 $${upperRight}\times\dfrac{${lowerLeft}}{${lowerRight}}=${answer}${squareCm}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== areaDiagramKey) return NaN;
      const [lowerLeft, lowerRight, upperRight] = readNumbers(
        stem,
        /넓이는 이 순서대로 \$(\d+)\\,\\mathrm\{cm\}\^2\$, \$(\d+)\\,\\mathrm\{cm\}\^2\$, \$(\d+)\\,\\mathrm\{cm\}\^2\$/,
      );
      // Use a rectangle with bottom strip of height one. Find the full
      // upper strip's area, then remove its known right part.
      const width = lowerLeft + lowerRight;
      const upperHeight = upperRight / lowerRight;
      const leftArea = width * upperHeight - upperRight;
      return Math.abs(Math.round(leftArea) - leftArea) < 1e-8
        ? Math.round(leftArea)
        : NaN;
    },
  }),
  nativeNumericChoice({
    key: "exterior-rays-sss-parallelogram-angle",
    title: "바깥쪽의 두 반직선과 세 변의 합동으로 각 찾기",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "figure-v2",
    choiceUnit: tex`^\circ`,
    basis:
      "평행사변형 안쪽과 바깥쪽의 삼각형을 세 변으로 대응시켜 같은 꼭짓점 각을 얻고, 꼭짓점 주위 각과 이웃각의 합을 적용한다.",
    make(rng) {
      const first = 2 * intBetween(rng, 15, 29);
      const second = first + 2 * intBetween(rng, 4, 12);
      const answer = (first + second) / 2;
      const atB = 180 - answer;
      return {
        parameters: { first, second },
        figureSpec: exteriorFigure(),
        stem: tex`평행사변형 $\mathrm{ABCD}$에서 점 $\mathrm{E}$는 직선 $\overleftrightarrow{\mathrm{AB}}$의 $\mathrm{C}$와 반대쪽에, 점 $\mathrm{F}$는 직선 $\overleftrightarrow{\mathrm{BC}}$의 $\mathrm{A}$와 반대쪽에 있다. 두 반직선 $\overrightarrow{\mathrm{BE}}$와 $\overrightarrow{\mathrm{BF}}$가 이루는 작은 각의 내부에 반직선 $\overrightarrow{\mathrm{BA}}$와 $\overrightarrow{\mathrm{BC}}$가 없다. $${segment("AB")}=${segment("BE")}$, $${segment("BC")}=${segment("BF")}$, $${segment("AC")}=${segment("EF")}$이고 $${angle("ABE")}=${first}^\circ$, $${angle("CBF")}=${second}^\circ$일 때, $${angle("DAB")}$의 크기는? 그림은 점과 선분의 위치 관계를 나타낸 것이다.`,
        answer,
        distractors: [(second - first) / 2, first, second, atB],
        solution: tex`삼각형 $\mathrm{ABC}$와 $\mathrm{EBF}$에서 $${segment("AB")}=${segment("BE")}$, $${segment("BC")}=${segment("BF")}$, $${segment("AC")}=${segment("EF")}$이다. 세 쌍의 대응변의 길이가 각각 같으므로 두 삼각형은 $\mathrm{SSS}$ 합동이다. 따라서 대응하는 각의 크기는 $${angle("ABC")}=${angle("EBF")}$이다.

점 $\mathrm{B}$ 주위의 네 각 $${angle("ABE")}$, $${angle("EBF")}$, $${angle("FBC")}$, $${angle("CBA")}$는 한 바퀴를 이룬다. 이 중 $${angle("EBF")}$와 $${angle("CBA")}$의 크기가 같으므로 $2${angle("ABC")}=360^\circ-(${first}^\circ+${second}^\circ)=${2 * atB}^\circ$이고 $${angle("ABC")}=${atB}^\circ$이다.

평행사변형의 이웃한 두 각의 크기의 합은 $180^\circ$이다. 따라서 $${angle("DAB")}=180^\circ-${atB}^\circ=${answer}^\circ$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== exteriorDiagramKey) return NaN;
      const [first, second] = readNumbers(
        stem,
        /\\angle\\mathrm\{ABE\}=(\d+)\^\\circ\$, \$\\angle\\mathrm\{CBF\}=(\d+)\^\\circ\$/,
      );
      const candidates = [];
      // Match AC and EF by constructing the rays, independently of
      // the angle-sum calculation in the explanation.
      for (let atA = 1; atA < first + second; atA++) {
        const { A, C, E, F } = exteriorPoints(first, second, atA);
        const ac = Math.hypot(A[0] - C[0], A[1] - C[1]);
        const ef = Math.hypot(E[0] - F[0], E[1] - F[1]);
        if (Math.abs(ac - ef) < 1e-8) candidates.push(atA);
      }
      return candidates.length === 1 ? candidates[0] : NaN;
    },
  }),
];
