import { gcd } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "삼각비의 활용";
const tex = String.raw;
const seg = (name: string) => tex`\overline{\mathrm{${name}}}`;
const angle = (name: string) => tex`\angle\mathrm{${name}}`;
const tri = (name: string) => tex`\triangle\mathrm{${name}}`;

const railProfiles = [
  { run: 12, lower: 5, upper: 9, near: 13, far: 15 },
  { run: 24, lower: 7, upper: 10, near: 25, far: 26 },
  { run: 20, lower: 15, upper: 21, near: 25, far: 29 },
  { run: 30, lower: 16, upper: 40, near: 34, far: 50 },
];

const parkProfiles = [
  { adjacent: 3, opposite: 4, hypotenuse: 5 },
  { adjacent: 4, opposite: 3, hypotenuse: 5 },
  { adjacent: 5, opposite: 12, hypotenuse: 13 },
  { adjacent: 12, opposite: 5, hypotenuse: 13 },
];

// Preserve incidence, levels and right angles with a fixed schematic.
const railFigure = {
  version: 2,
  points: {
    A: [0, 0],
    D: [100, 0],
    B: [340, 0],
    E: [100, -155],
    P: [340, -34],
    M: [340, -155],
    Q: [340, -276],
  },
  segments: {
    ground: ["A", "B"],
    post: ["D", "E"],
    rail: ["B", "Q"],
    level: ["E", "M"],
    calibration: ["A", "E"],
    lowerSight: ["A", "P"],
    upperSight: ["A", "Q"],
  },
  angles: {
    postFoot: { vertex: "D", points: ["A", "E"], right: true },
    railFoot: { vertex: "B", points: ["A", "Q"], right: true },
  },
  labels: { A: "A", B: "B", D: "D", E: "E", M: "M", P: "P", Q: "Q" },
};

function parkFigure(nearA: boolean) {
  // The foot lies on the correct half of the chord. Its offset is independent
  // of the supplied sine, and the coordinates preserve both right angles.
  const along = nearA ? 90 : 270;
  return {
    version: 2,
    points: {
      A: [0, 0],
      B: [along, -Math.sqrt(along * (360 - along))],
      C: [360, 0],
      D: [along, 0],
    },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      AC: ["A", "C"],
      BD: ["B", "D"],
    },
    angles: {
      pathCorner: { vertex: "B", points: ["A", "C"], right: true },
      foot: { vertex: "D", points: ["A", "B"], right: true },
    },
    labels: { A: "A", B: "B", C: "C", D: "D" },
  };
}

const railSpec = stableStringify(railFigure);
const nearASpec = stableStringify(parkFigure(true));
const nearCSpec = stableStringify(parkFigure(false));

export const M3_ADVANCED_TRIG_APPLICATIONS_MCQ = [
  nativeNumericChoice({
    key: "levelled-rail-midpoint-and-two-laser-ranges",
    title: "기준 높이와 두 거리로 수직 표시 사이 간격 측정",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "한 탄젠트로 다른 위치의 중점 높이를 얻고, 수평 거리가 같은 두 직각삼각형의 피타고라스 식을 빼 원하는 수직 간격만 남긴다.",
    make(rng) {
      const data = pick(rng, railProfiles);
      const scale = intBetween(rng, 1, 8);
      const foot = (data.run * scale) / 2;
      const heightSum = (data.lower + data.upper) * scale;
      const divisor = gcd(heightSum, 2 * foot);
      const rise = heightSum / divisor;
      const run = (2 * foot) / divisor;
      const near = data.near * scale;
      const far = data.far * scale;
      const answer = (data.upper - data.lower) * scale;
      const rangeSquareDifference = far ** 2 - near ** 2;
      const difference = far - near;
      const midpoint =
        heightSum % 2 === 0
          ? String(heightSum / 2)
          : tex`\dfrac{${heightSum}}{2}`;
      return {
        parameters: { foot, rise, run, near, far },
        figureSpec: structuredClone(railFigure),
        stem: tex`평평한 바닥 위에 관측점 $\mathrm{A}$, 기둥의 밑점 $\mathrm{D}$, 수직 안내 레일의 밑점 $\mathrm{B}$가 이 순서로 한 직선 위에 있다. 수직 기둥의 꼭대기는 $\mathrm{E}$이다. 레일의 $\mathrm{B}$ 위쪽에 표시점 $\mathrm{P}$와 $\mathrm{Q}$가 있고, $\mathrm{P}$가 $\mathrm{Q}$보다 낮다. 선분 $${seg("PQ")}$의 중점 $\mathrm{M}$과 $\mathrm{E}$의 높이는 같다. $${seg("AD")}=${foot}$이고 $\tan${angle("DAE")}=\dfrac{${rise}}{${run}}$이다. $\mathrm{A}$에서 레이저로 잰 거리가 $${seg("AP")}=${near}$, $${seg("AQ")}=${far}$일 때, 두 표시점 사이 거리 $${seg("PQ")}$를 구하시오. 길이의 단위는 $\mathrm{m}$이다. 그림은 위치 관계를 나타내며 길이에 비례하지 않는다.`,
        answer,
        distractors: [
          difference,
          2 * answer,
          heightSum,
          heightSum + difference,
        ],
        solution: tex`점 $\mathrm{A},\mathrm{D},\mathrm{B}$는 같은 수평선 위에 있고 기둥은 바닥에 수직이다. 직각삼각형 $${tri("ADE")}$에서 $\tan${angle("DAE")}=\dfrac{${seg("DE")}}{${seg("AD")}}$이므로 $${seg("DE")}=${foot}\times\dfrac{${rise}}{${run}}=${midpoint}$이다. 점 $\mathrm{E}$와 $\mathrm{M}$의 높이가 같아 $${seg("BM")}=${seg("DE")}=${midpoint}$이다. 중점 $\mathrm{M}$의 아래와 위로 나뉜 길이가 같으므로 $${seg("BP")}+${seg("BQ")}=2${seg("BM")}=${heightSum}$이다.

레일이 바닥과 수직이므로 직각삼각형 $${tri("ABP")}$와 $${tri("ABQ")}$에 피타고라스 정리를 적용하면 $${near}^2=${seg("AB")}^2+${seg("BP")}^2$, $${far}^2=${seg("AB")}^2+${seg("BQ")}^2$이다. 두 식의 차에는 공통 수평거리의 제곱이 없어져 $${seg("BQ")}^2-${seg("BP")}^2=${far}^2-${near}^2=${rangeSquareDifference}$이다.

제곱의 차를 인수분해하면 $(${seg("BQ")}-${seg("BP")})(${seg("BQ")}+${seg("BP")})=${rangeSquareDifference}$이다. 점 $\mathrm{B},\mathrm{P},\mathrm{Q}$가 이 순서로 레일 위에 있으므로 첫 번째 인수는 $${seg("PQ")}$이고, 두 번째 인수는 앞에서 구한 $${heightSum}$이다. 따라서 $${seg("PQ")}=\dfrac{${rangeSquareDifference}}{${heightSum}}=${answer}$이므로 두 표시점 사이의 거리는 $${answer}\,\mathrm{m}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (stableStringify(figure) !== railSpec) return NaN;
      const [foot, rise, run, near, far] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{AD\}\}=(\d+)\$.*\\tan\\angle\\mathrm\{DAE\}=\\dfrac\{(\d+)\}\{(\d+)\}.*\\overline\{\\mathrm\{AP\}\}=(\d+)\$, \$\\overline\{\\mathrm\{AQ\}\}=(\d+)/,
      );
      const level = (foot * rise) / run;
      // Use the mean elevation to locate the lower marker and reconstruct
      // the horizontal range before reading the second elevation.
      const lower = level - (far ** 2 - near ** 2) / (4 * level);
      const horizontalSquared = near ** 2 - lower ** 2;
      if (lower <= 0 || horizontalSquared <= foot ** 2) return NaN;
      return Math.sqrt(far ** 2 - horizontalSquared) - lower;
    },
  }),
  nativeNumericChoice({
    key: "perpendicular-paths-shortcut-from-foot-offset",
    title: "수선의 발에서 잰 거리 차로 산책로 지름길의 절약 거리 복원",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    figure: "figure-v2",
    basis:
      "사인과 피타고라스 정리로 직각변의 비를 얻고, 수선이 만든 닮음에서 빗변의 두 부분이 직각변의 제곱에 비례함을 이용한다.",
    make(rng) {
      const { adjacent, opposite, hypotenuse } = pick(rng, parkProfiles);
      const scale = intBetween(rng, 2, 8);
      const towardA = adjacent ** 2 * scale;
      const towardC = opposite ** 2 * scale;
      const nearA = towardA < towardC;
      const imbalance = Math.abs(towardA - towardC);
      const track = hypotenuse ** 2 * scale;
      const ab = adjacent * hypotenuse * scale;
      const bc = opposite * hypotenuse * scale;
      const answer = ab + bc - track;
      const larger = seg(nearA ? "DC" : "AD");
      const smaller = seg(nearA ? "AD" : "DC");
      return {
        parameters: { opposite, hypotenuse, imbalance },
        figureSpec: parkFigure(nearA),
        stem: tex`평평한 공원에서 곧은 산책로 $${seg("AB")}$와 $${seg("BC")}$는 $\mathrm{B}$에서 서로 수직이다. $\mathrm{A}$와 $\mathrm{C}$를 바로 잇는 곧은 지름길을 만들고, $\mathrm{B}$에서 지름길 $${seg("AC")}$에 내린 수선의 발을 $\mathrm{D}$라 한다. $\sin${angle("BAC")}=\dfrac{${opposite}}{${hypotenuse}}$이고 $${seg("AD")}$와 $${seg("DC")}$의 길이 차는 $${imbalance}\,\mathrm{m}$이다. $\mathrm{A}$에서 $\mathrm{B}$를 거쳐 $\mathrm{C}$로 가는 길과 비교하여 지름길로 절약되는 거리를 $\mathrm{m}$ 단위로 구하시오. 그림은 위치 관계를 나타내며 길이와 각의 크기에 비례하지 않는다.`,
        answer,
        distractors: [towardA, towardC, track, ab + bc],
        solution: tex`직각삼각형 $${tri("ABC")}$에서 $\sin${angle("BAC")}=\dfrac{${seg("BC")}}{${seg("AC")}}=\dfrac{${opposite}}{${hypotenuse}}$이다. 따라서 양수 $t$에 대하여 $${seg("BC")}=${opposite}t$, $${seg("AC")}=${hypotenuse}t$로 놓을 수 있다. 피타고라스 정리에 의해 $${seg("AB")}^2=(${hypotenuse}t)^2-(${opposite}t)^2=${adjacent ** 2}t^2$이므로 $${seg("AB")}=${adjacent}t$이다.

$${tri("ADB")}$와 $${tri("ABC")}$는 각각 $\mathrm{D}$와 $\mathrm{B}$에서 직각이고, $\mathrm{A}$에서의 각이 같으므로 두 각이 각각 같아 닮음이다. 대응하는 변의 비에서 $\dfrac{${seg("AD")}}{${seg("AB")}}=\dfrac{${seg("AB")}}{${seg("AC")}}$이므로 $${seg("AD")}=\dfrac{${adjacent ** 2}}{${hypotenuse}}t$이다. 수선의 발 $\mathrm{D}$는 지름길 안에 있으므로 $${seg("DC")}=${seg("AC")}-${seg("AD")}=${hypotenuse}t-\dfrac{${adjacent ** 2}}{${hypotenuse}}t=\dfrac{${opposite ** 2}}{${hypotenuse}}t$이다.

$t>0$이고 $${Math.max(adjacent ** 2, opposite ** 2)}>${Math.min(adjacent ** 2, opposite ** 2)}$이므로 $${larger}$ 쪽이 더 길다. 따라서 $${larger}-${smaller}=\dfrac{${Math.abs(adjacent ** 2 - opposite ** 2)}}{${hypotenuse}}t=${imbalance}$에서 $t=${hypotenuse * scale}$이다. 두 산책로의 길이는 각각 $${seg("AB")}=${ab}$, $${seg("BC")}=${bc}$이고 지름길은 $${seg("AC")}=${track}$이다. 그러므로 지름길로 가면 $${ab}+${bc}-${track}=${answer}$에서 $${answer}\,\mathrm{m}$를 덜 걷는다.`,
      };
    },
    solve(stem, _choices, figure) {
      const [opposite, hypotenuse, imbalance] = readNumbers(
        stem,
        /\\sin\\angle\\mathrm\{BAC\}=\\dfrac\{(\d+)\}\{(\d+)\}.*길이 차는 \$(\d+)\\,\\mathrm\{m\}/,
      );
      const adjacent = Math.sqrt(hypotenuse ** 2 - opposite ** 2);
      const nearA = opposite > adjacent;
      if (stableStringify(figure) !== (nearA ? nearASpec : nearCSpec))
        return NaN;
      // In coordinates along AC, D has abscissa AB times cos(A).
      const delta = Math.abs(adjacent ** 2 - opposite ** 2);
      return (
        (imbalance * hypotenuse * (adjacent + opposite - hypotenuse)) / delta
      );
    },
  }),
];
