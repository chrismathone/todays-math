import { intBetween, pick } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "이등변삼각형의 성질";
const tex = String.raw;
const seg = (name: string) => tex`\overline{\mathrm{${name}}}`;
const angle = (name: string) => tex`\angle\mathrm{${name}}`;
const tri = (name: string) => tex`\triangle\mathrm{${name}}`;

// These schematics preserve incidences and equalities without using the
// generated angle measures or lengths as coordinates.
const parallelFigure = {
  version: 2,
  points: {
    A: [100, 240],
    B: [0, 0],
    C: [260, 0],
    D: [200, 0],
    E: [2900 / 13, 720 / 13],
    F: [332, 0],
  },
  segments: {
    AB: ["A", "B"],
    AC: ["A", "C"],
    AD: ["A", "D"],
    BF: ["B", "F"],
    DE: ["D", "E"],
  },
  labels: { A: "A", B: "B", C: "C", D: "D", E: "E", F: "F" },
};

const crossingFigure = {
  version: 2,
  points: {
    A: [0, (76 * 90) / 70],
    B: [-90, 0],
    C: [90, 0],
    D: [-20, 76],
    E: [20, 76],
    P: [0, (76 * 90) / 110],
  },
  segments: {
    AB: ["A", "B"],
    AC: ["A", "C"],
    BC: ["B", "C"],
    BE: ["B", "E"],
    CD: ["C", "D"],
  },
  labels: { A: "A", B: "B", C: "C", D: "D", E: "E", P: "P" },
};

const crossingCases = [
  { halfBase: 21, innerHalf: 6, diagonal: 45 },
  { halfBase: 15, innerHalf: 10, diagonal: 65 },
  { halfBase: 16, innerHalf: 4, diagonal: 25 },
  { halfBase: 45, innerHalf: 30, diagonal: 85 },
];

const parallelSpec = stableStringify(parallelFigure);
const crossingSpec = stableStringify(crossingFigure);

export const M2_ADVANCED_ISOSCELES_MCQ = [
  nativeNumericChoice({
    key: "isosceles-parallel-exterior-weighted-angle",
    title: "평행선과 두 이등변삼각형의 각 관계로 꼭짓각 복원",
    grade: "중2",
    section,
    difficulty: "심화상",
    figure: "figure-v2",
    directSelectionOnly: true,
    choiceUnit: "^\\circ",
    basis:
      "평행선의 동위각으로 두 이등변삼각형의 각을 연결하고, 외각과 꼭짓각의 가중합에서 두 선분이 나누는 각을 복원한다.",
    make(rng) {
      const base = 2 * intBetween(rng, 35, 43);
      const weight = intBetween(rng, 2, 4);
      const atC = (180 - base) / 2;
      const inner = 180 - 2 * base;
      const atA = 180 - base - atC;
      const total = 180 - atC + weight * inner;
      const answer = atA - inner;
      const coefficient = 4 * weight - 1;
      const constant = 180 + 360 * weight;
      return {
        parameters: { weight, total },
        figureSpec: structuredClone(parallelFigure),
        stem: tex`삼각형 $\mathrm{ABC}$에서 점 $\mathrm{D}$는 변 $${seg("BC")}$의 내부에 있고, 점 $\mathrm{E}$는 변 $${seg("AC")}$의 내부에 있다. $${seg("DE")}$와 $${seg("AB")}$는 평행하고, $${seg("AB")}=${seg("AD")}$, $${seg("CD")}=${seg("DE")}$이다. 점 $\mathrm{F}$는 반직선 $\overrightarrow{\mathrm{BC}}$ 위에 있고, $\mathrm{C}$는 선분 $${seg("BF")}$의 내부에 있다. $${angle("ECF")}+${weight}${angle("BAD")}=${total}^\circ$일 때, $${angle("DAC")}$의 크기를 구하시오. 그림은 점과 선분의 위치 관계를 나타내며 각의 크기에 비례하지 않는다.`,
        answer,
        distractors: [atC, inner, base, 2 * atC],
        solution: tex`$${angle("ABC")}=x^\circ$라 하자. $${seg("DE")}$와 $${seg("AB")}$는 평행하고 $\mathrm{B},\mathrm{D},\mathrm{C}$는 이 순서로 한 직선 위에 있으므로 동위각 $${angle("CDE")}$도 $x^\circ$이다. $${seg("CD")}=${seg("DE")}$이므로 $${tri("CDE")}$의 두 밑각 $${angle("DCE")}$와 $${angle("CED")}$는 각각 $\left(\dfrac{180-x}{2}\right)^\circ$이다. $\overrightarrow{\mathrm{CD}}$와 $\overrightarrow{\mathrm{CF}}$는 $\mathrm{C}$에서 서로 반대 방향이므로 $${angle("ECF")}=\left(180-\dfrac{180-x}{2}\right)^\circ=\left(90+\dfrac{x}{2}\right)^\circ$이다.

한편 $${seg("AB")}=${seg("AD")}$이므로 $${tri("ABD")}$의 두 밑각 $${angle("ABD")}$와 $${angle("ADB")}$는 각각 $x^\circ$이다. 따라서 그 꼭짓각 $${angle("BAD")}$는 $(180-2x)^\circ$이다. 주어진 각의 합에 대입하면 $90+\dfrac{x}{2}+${weight}(180-2x)=${total}$이다. 양변에 $2$를 곱하고 정리하면 $${coefficient}x=${constant}-${2 * total}=${coefficient * base}$이므로 $x=${base}$이다.

$\overrightarrow{\mathrm{CD}}$와 $\overrightarrow{\mathrm{CB}}$는 $\mathrm{C}$에서 같은 방향이고 $\overrightarrow{\mathrm{CE}}$와 $\overrightarrow{\mathrm{CA}}$도 같은 방향이므로 $${angle("BCA")}=${angle("DCE")}=\left(\dfrac{180-${base}}{2}\right)^\circ=${atC}^\circ$이다. $${tri("ABC")}$의 내각의 합에서 $${angle("BAC")}=(180-${base}-${atC})^\circ=${atA}^\circ$이다. $\mathrm{D}$가 변 $${seg("BC")}$의 내부에 있으므로 $${angle("BAC")}=${angle("BAD")}+${angle("DAC")}$이다. $${angle("BAD")}=(180-2\times${base})^\circ=${inner}^\circ$이므로 $${angle("DAC")}=(${atA}-${inner})^\circ=${answer}^\circ$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== parallelSpec) return NaN;
      const [weight, total] = readNumbers(
        stem,
        /\\angle\\mathrm\{ECF\}\+(\d+)\\angle\\mathrm\{BAD\}=(\d+)\^\\circ/,
      );
      // Evaluate in half-degrees so both even and odd integer base angles are checked.
      for (let base = 1; base < 90; base++) {
        const atC = 180 - base;
        const inner = 360 - 4 * base;
        if (360 - atC + weight * inner !== 2 * total) continue;
        const outer = 360 - 2 * base - atC;
        if (outer > inner) return (outer - inner) / 2;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "isosceles-crossed-cevians-perimeter-length",
    title: "교차하는 선분의 합동과 한 삼각형의 둘레로 부분 길이 복원",
    grade: "중2",
    section,
    difficulty: "심화상",
    figure: "figure-v2",
    directSelectionOnly: true,
    basis:
      "같은 두 변에서 같은 부분을 빼 SAS 합동을 얻고, 대응각을 각각 같은 밑각에서 빼 새 이등변삼각형을 판정해 교차 선분의 부분 길이를 복원한다.",
    make(rng) {
      const { halfBase, innerHalf, diagonal } = pick(rng, crossingCases);
      const scale = intBetween(rng, 1, 6);
      const width = 2 * halfBase * scale;
      const whole = diagonal * scale;
      const near = (whole * halfBase) / (halfBase + innerHalf);
      const answer = whole - near;
      const perimeter = width + 2 * near;
      return {
        parameters: { width, perimeter, whole },
        figureSpec: structuredClone(crossingFigure),
        stem: tex`$${seg("AB")}=${seg("AC")}$인 삼각형 $\mathrm{ABC}$가 있다. 변 $${seg("AB")}$와 $${seg("AC")}$의 내부에 각각 점 $\mathrm{D}$와 $\mathrm{E}$를 잡아 $${seg("BD")}=${seg("CE")}$가 되게 한다. 선분 $${seg("BE")}$와 $${seg("CD")}$의 교점을 $\mathrm{P}$라 하자. $${seg("BC")}=${width}$, $${seg("CD")}=${whole}$이고, $${tri("PBC")}$의 둘레가 $${perimeter}$일 때, $${seg("PE")}$의 길이를 구하시오. 그림은 점과 선분의 위치 관계를 나타내며 길이에 비례하지 않는다.`,
        answer,
        distractors: [near, whole, 2 * near, whole + near],
        solution: tex`$${seg("AB")}=${seg("AC")}$이고 $${seg("BD")}=${seg("CE")}$이다. 같은 길이에서 각각 같은 길이를 빼면 $${seg("AD")}=${seg("AB")}-${seg("BD")}=${seg("AC")}-${seg("CE")}=${seg("AE")}$이다. $${angle("BAE")}$와 $${angle("CAD")}$는 모두 꼭짓각 $${angle("BAC")}$이므로 같다. 따라서 두 변과 그 끼인각이 각각 같아 $${tri("ABE")}\cong${tri("ACD")}$이다. 대응하는 변과 각을 비교하면 $${seg("BE")}=${seg("CD")}=${whole}$이고 $${angle("ABE")}=${angle("ACD")}$이다.

$${tri("ABC")}$에서 $${seg("AB")}=${seg("AC")}$이므로 $${angle("ABC")}=${angle("BCA")}$이다. $\mathrm{P}$는 선분 $${seg("BE")}$와 $${seg("CD")}$의 내부에 있으므로 $${angle("PBC")}=${angle("ABC")}-${angle("ABE")}$이고 $${angle("BCP")}=${angle("BCA")}-${angle("ACD")}$이다. 같았던 두 밑각에서 서로 같은 각을 뺐으므로 $${angle("PBC")}=${angle("BCP")}$이다. 두 각이 같은 $${tri("PBC")}$에서 그 각의 맞은편 변 $${seg("PC")}$와 $${seg("PB")}$의 길이는 같다.

$${tri("PBC")}$의 둘레에서 변 $${seg("BC")}$의 길이를 빼면 $${seg("PB")}+${seg("PC")}=${perimeter}-${width}=${2 * near}$이다. 두 길이가 같으므로 $${seg("PB")}=\dfrac{${2 * near}}{2}=${near}$이다. $\mathrm{P}$가 선분 $${seg("BE")}$의 내부에 있으므로 $${seg("PE")}=${seg("BE")}-${seg("PB")}=${whole}-${near}=${answer}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== crossingSpec) return NaN;
      const [width, whole, perimeter] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{BC\}\}=(\d+)\$, \$\\overline\{\\mathrm\{CD\}\}=(\d+)\$이고, \$\\triangle\\mathrm\{PBC\}\$의 둘레가 \$(\d+)\$/,
      );
      return whole - (perimeter - width) / 2;
    },
  }),
];
