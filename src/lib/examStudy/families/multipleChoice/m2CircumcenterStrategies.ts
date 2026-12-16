import { intBetween } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "삼각형의 외심";
const cm = "\\,\\mathrm{cm}";
const point = (name: string) => `\\mathrm{${name}}`;
const angle = (name: string) => `\\angle${point(name)}`;
const segment = (name: string) => `\\overline{${point(name)}}`;
const ray = (name: string) => `\\overrightarrow{${point(name)}}`;
const triangle = (name: string) => `\\triangle${point(name)}`;

// Constant coordinates show incidence and ray directions. The given
// measurements never enter the schematic.
function parallelDiagram(sameDirection: boolean) {
  const direction = sameDirection ? 1 : -1;
  return {
    version: 2,
    points: {
      A: [-100, 0],
      B: [100, 0],
      C: [-20, 240],
      M: [0, 0],
      O: [0, 100],
      X: [28 * direction, 100 + 84 * direction],
    },
    segments: {
      AB: ["A", "B"],
      AC: ["A", "C"],
      BC: ["B", "C"],
      OA: ["O", "A"],
      OB: ["O", "B"],
      OC: ["O", "C"],
      OM: ["O", "M"],
      OX: ["O", "X"],
    },
    angles: { atM: { vertex: "M", points: ["A", "O"], right: true } },
    labels: { A: "A", B: "B", C: "C", M: "M", O: "O", X: "X" },
  };
}

const chordDiagram = {
  version: 2,
  points: {
    A: [96, 128],
    B: [160, 0],
    C: [96, -128],
    M: [128, 64],
    N: [128, -64],
    O: [0, 0],
  },
  segments: {
    AB: ["A", "B"],
    AC: ["A", "C"],
    BC: ["B", "C"],
    OA: ["O", "A"],
    OB: ["O", "B"],
    OC: ["O", "C"],
    OM: ["O", "M"],
    ON: ["O", "N"],
  },
  angles: {
    atM: { vertex: "M", points: ["B", "O"], right: true },
    atN: { vertex: "N", points: ["B", "O"], right: true },
  },
  labels: { A: "A", B: "B", C: "C", M: "M", N: "N", O: "O" },
};

export const M2_CIRCUMCENTER_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "circumcenter-parallel-angle-chain",
    title: "외심에서 수직이등분선과 평행한 반직선 사이의 각",
    grade: "중2",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    figure: "figure-v2",
    choiceUnit: "^\\circ",
    basis:
      "두 이등변삼각형에서 한 꼭짓점에 모이는 각을 얻고, 외심의 수직이등분선과 평행하게 옮긴 반직선의 방향을 함께 적용한다.",
    make(rng) {
      const alpha = intBetween(rng, 17, 28);
      const beta = intBetween(rng, 29, 35);
      const central = 180 - 2 * beta;
      const atA = alpha + beta;
      const sameDirection = intBetween(rng, 0, 1) === 1;
      const direction = sameDirection ? 1 : -1;
      const answer = 90 + direction * atA;
      return {
        parameters: { alpha, central, sameDirection },
        figureSpec: parallelDiagram(sameDirection),
        stem: `삼각형 $${point("ABC")}$의 내부에 외심 $${point("O")}$가 있고, $${point("M")}$은 변 $${segment("AB")}$의 중점이다. $${point("O")}$에서 $${segment("AC")}$와 평행하게 그은 반직선 $${ray("OX")}$의 방향은 $${ray("AC")}$와 ${sameDirection ? "같다" : "반대이다"}. $${angle("ABO")}=${alpha}^\\circ$, $${angle("AOC")}=${central}^\\circ$일 때 $${angle("MOX")}$의 크기는? 그림은 점과 선의 위치 관계를 나타낸다.`,
        answer,
        distractors: [
          90 - direction * atA,
          90 + direction * alpha,
          90 + direction * beta,
          90,
        ],
        solution: `외심에서 세 꼭짓점까지의 거리는 같으므로 $${segment("OA")}=${segment("OB")}=${segment("OC")}$이다. 이등변삼각형 $${triangle("AOB")}$에서 $${angle("BAO")}=${angle("ABO")}=${alpha}^\\circ$이다. 이등변삼각형 $${triangle("AOC")}$에서는 두 밑각이 같으므로 $${angle("OAC")}=(180^\\circ-${central}^\\circ)\\div2=${beta}^\\circ$이다. 외심이 삼각형의 내부에 있으므로 $${ray("AO")}$는 $${angle("BAC")}$의 안쪽에 있다. 따라서 $${angle("BAC")}=${alpha}^\\circ+${beta}^\\circ=${atA}^\\circ$이다.\n\n외심은 $${segment("AB")}$의 수직이등분선 위에 있으므로 중점 $${point("M")}$을 잇는 $${segment("OM")}$은 $${segment("AB")}$와 수직이다. $${point("O")}$에서 $${ray("AB")}$와 같은 방향의 평행한 반직선을 그으면, 이 반직선과 $${ray("OM")}$이 이루는 각은 $90^\\circ$이다. $${ray("AC")}$와 같은 방향으로 그은 평행한 반직선은 이 기준 반직선과 $${angle("BAC")}=${atA}^\\circ$를 이룬다. 이 각과 $${ray("OM")}$은 기준 반직선의 서로 다른 쪽에 있으므로, $${ray("OM")}$에서 $${ray("AC")}$와 같은 방향의 반직선까지의 각은 $90^\\circ+${atA}^\\circ=${90 + atA}^\\circ$이다.\n\n${sameDirection ? `$${ray("OX")}$가 $${ray("AC")}$와 같은 방향이므로 $${angle("MOX")}=${answer}^\\circ$이다.` : `$${ray("OX")}$가 $${ray("AC")}$와 반대 방향이므로 앞에서 구한 각과 $${angle("MOX")}$의 합은 $180^\\circ$이다. 따라서 $${angle("MOX")}=180^\\circ-${90 + atA}^\\circ=${answer}^\\circ$이다.`}`,
      };
    },
    solve(stem, _choices, figure) {
      const [alpha, central] = readNumbers(
        stem,
        /\\angle\\mathrm\{ABO\}=(\d+)\^\\circ\$, \$\\angle\\mathrm\{AOC\}=(\d+)\^\\circ/,
      );
      const sameDirection = stem.includes(`$${ray("AC")}$와 같다`);
      if (
        (!sameDirection && !stem.includes(`$${ray("AC")}$와 반대이다`)) ||
        stableStringify(figure) !==
          stableStringify(parallelDiagram(sameDirection))
      )
        return NaN;
      const angleFromNormalDifference = (central - 2 * alpha) / 2;
      return sameDirection
        ? 180 - angleFromNormalDifference
        : angleFromNormalDifference;
    },
  }),
  nativeNumericChoice({
    key: "circumcenter-congruent-half-chord-reconstruction",
    title: "합동인 직각삼각형과 두 둘레 기록으로 외접원 반지름 복원",
    grade: "중2",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    figure: "figure-v2",
    choiceUnit: cm,
    basis:
      "수직이등분선이 만드는 직각삼각형의 합동에서 두 변을 같게 놓고, 공통변이 소거되는 둘레 차를 반지름과 연결한다.",
    make(rng) {
      const radius = intBetween(rng, 22, 38);
      const gap = intBetween(rng, 4, 6);
      const perimeter = 3 * radius + gap;
      const difference = 2 * gap;
      return {
        parameters: { perimeter, difference },
        figureSpec: chordDiagram,
        stem: `삼각형 $${point("ABC")}$의 외심을 $${point("O")}$라 하고, 변 $${segment("AB")}$와 $${segment("BC")}$의 중점을 각각 $${point("M")}$과 $${point("N")}$이라 한다. $${segment("OM")}=${segment("ON")}$이다. 삼각형 $${point("AOB")}$의 둘레는 $${perimeter}${cm}$이고, 삼각형 $${point("ABC")}$의 둘레는 삼각형 $${point("AOC")}$의 둘레보다 $${difference}${cm}$만큼 길다. 삼각형 $${point("ABC")}$의 외접원 반지름의 길이는? 그림은 점과 선의 위치 관계를 나타낸다.`,
        answer: radius,
        distractors: [
          radius + gap,
          radius - gap,
          radius + difference,
          2 * radius,
        ],
        solution: `$${point("O")}$는 $${segment("AB")}$와 $${segment("BC")}$의 수직이등분선 위에 있으므로 $${segment("OM")}$과 $${segment("ON")}$은 각각 $${segment("AB")}$와 $${segment("BC")}$에 수직이다. $${triangle("BMO")}$와 $${triangle("BNO")}$에서 직각의 맞은편에 있는 빗변은 공통인 $${segment("BO")}$이다. 또한 두 직각변 $${segment("OM")}$과 $${segment("ON")}$의 길이가 같으므로 두 직각삼각형은 합동이다. 따라서 $${segment("BM")}=${segment("BN")}$이고, 두 선분이 각각 변의 절반이므로 $${segment("AB")}=${segment("BC")}$이다.\n\n외접원 반지름을 $r${cm}$, $${segment("AB")}$의 길이를 $s${cm}$라 하면 $${segment("OA")}=${segment("OB")}=${segment("OC")}$이므로 $${triangle("AOB")}$의 둘레에서 $s+2r=${perimeter}$이다. $${triangle("ABC")}$와 $${triangle("AOC")}$의 둘레를 비교하면 공통으로 더해지는 $${segment("AC")}$가 없어지고, $${triangle("ABC")}$ 쪽의 $${segment("AB")}+${segment("BC")}$에서 $${triangle("AOC")}$ 쪽의 $${segment("OA")}+${segment("OC")}$를 뺀 차만 남는다. 따라서 $2s-2r=${difference}$이다.\n\n$s-r=${difference}\\div2=${gap}$이므로 $s=r+${gap}$이다. 이 값을 첫 번째 식에 대입하면 $r+${gap}+2r=${perimeter}$이므로 $3r=${perimeter}-${gap}=${3 * radius}$이다. 따라서 외접원 반지름의 길이는 $${radius}${cm}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      const [perimeter, difference] = readNumbers(
        stem,
        /둘레는 \$(\d+)\\,\\mathrm\{cm\}\$이고.*둘레보다 \$(\d+)\\,\\mathrm\{cm\}\$만큼 길다/,
      );
      if (
        !stem.includes(`$${segment("OM")}=${segment("ON")}$`) ||
        stableStringify(figure) !== stableStringify(chordDiagram)
      )
        return NaN;
      const candidates = [];
      for (let r = 1; 2 * r < perimeter; r++) {
        const chord = perimeter - 2 * r;
        if (chord < 2 * r && chord + chord === 2 * r + difference)
          candidates.push(r);
      }
      return candidates.length === 1 ? candidates[0] : NaN;
    },
  }),
];
