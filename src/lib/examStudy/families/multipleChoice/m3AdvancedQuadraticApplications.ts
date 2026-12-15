import { gcd } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { stableStringify } from "@/lib/examStudy/identity";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "이차방정식의 활용";
const tex = String.raw;
const seg = (name: string) => tex`\overline{\mathrm{${name}}}`;
const triangle = (name: string) => tex`\triangle\mathrm{${name}}`;
const fraction = (a: number, b: number) => {
  const divisor = gcd(a, b);
  return tex`\dfrac{${a / divisor}}{${b / divisor}}`;
};

const cutCases = [5, 6, 7, 8, 9].flatMap((m) =>
  Array.from({ length: m - 2 - Math.floor(m / 2) }, (_, i) => {
    const rootFloor = Math.floor(m / 2) + 1 + i;
    return [rootFloor ** 2 + 1, rootFloor ** 2 + rootFloor].map((d) => ({
      m,
      rootFloor,
      d,
    }));
  }).flat(),
);

function cutFigure(height: number, x: number) {
  const scale = 180 / height;
  const inset = (height - x) * scale;
  const reach = 2 * x * scale;
  return {
    version: 2,
    points: {
      A: [0, 0],
      B: [0, 180],
      C: [360, 0],
      D: [0, inset],
      E: [reach, inset],
      F: [reach, 0],
    },
    segments: {
      AB: ["A", "B"],
      AC: ["A", "C"],
      BC: ["B", "C"],
      DE: ["D", "E"],
      EF: ["E", "F"],
    },
    angles: {
      corner: { vertex: "A", points: ["B", "C"], right: true },
      foot: { vertex: "F", points: ["C", "E"], right: true },
    },
    labels: { A: "A", B: "B", C: "C", D: "D", E: "E", F: "F" },
  };
}

function checksCutFigure(figure: unknown, height: number, x: number) {
  try {
    return stableStringify(figure) === stableStringify(cutFigure(height, x));
  } catch {
    return false;
  }
}

export const M3_ADVANCED_QUADRATIC_APPLICATIONS_MCQ = [
  nativeNumericChoice({
    key: "rectangle-and-two-triangle-areas-pick-the-quadratic-root",
    title: "삼각형에서 나눈 세 넓이로 선분의 길이 판정",
    grade: "중3",
    section,
    difficulty: "심화상",
    figure: "figure-v2",
    directSelectionOnly: true,
    basis:
      "닮음으로 직사각형과 두 삼각형의 넓이를 연결하고, 양수인 두 근을 넓이의 대소로 가린 뒤 근호를 연속한 두 정수와 비교한다.",
    make(rng) {
      const { m, rootFloor, d } = pick(rng, cutCases);
      const upper = pick(rng, [false, true]);
      const height = 3 * m;
      const width = 2 * height;
      const constant = m ** 2 - d;
      const difference = 3 * constant;
      const smallerFloor = m - rootFloor - 1;
      const greaterFloor = m + rootFloor;
      const answer = upper ? greaterFloor : smallerFloor;
      const rejected = upper ? smallerFloor : greaterFloor;
      const wrong = [
        ...new Set([
          rejected,
          m,
          answer + 1,
          answer - 1,
          answer + 2,
          answer + 3,
        ]),
      ].filter((value) => value >= 0 && value !== answer);
      const direction = upper ? "크다" : "작다";
      const side = upper ? ">" : "<";
      const rootSign = upper ? "+" : "-";
      const val = upper ? m + Math.sqrt(d) : m - Math.sqrt(d);
      return {
        parameters: { height, difference, upper: Number(upper) },
        figureSpec: cutFigure(height, val),
        stem: tex`직각삼각형 $\mathrm{ABC}$에서 $\angle\mathrm{BAC}=90^{\circ}$, $${seg("AB")}=${height}$, $${seg("AC")}=${width}$이다. 변 $${seg("AB")}$의 내부에 점 $\mathrm{D}$를 잡고, $\mathrm{D}$를 지나 $${seg("AC")}$에 평행한 직선이 $${seg("BC")}$와 만나는 점을 $\mathrm{E}$라 하자. $\mathrm{E}$에서 변 $${seg("AC")}$에 내린 수선의 발은 $\mathrm{F}$이다. 직사각형 $\mathrm{ADEF}$의 넓이는 $${triangle("BDE")}$의 넓이보다 $${difference}$만큼 크고, $${triangle("BDE")}$의 넓이는 $${triangle("EFC")}$의 넓이보다 ${direction}. $${seg("BD")}$의 길이 이하인 가장 큰 정수는?`,
        answer,
        distractors: [wrong[0]!, wrong[1]!, wrong[2]!, wrong[3]!],
        solution: tex`$${seg("BD")}=x$라 하면 $0<x<${height}$이다. $${seg("DE")}$와 $${seg("AC")}$가 평행이므로 $${triangle("BDE")}\sim ${triangle("BAC")}$이다. 따라서 $${seg("DE")}:${seg("BD")}=${width}:${height}=2:1$에서 $${seg("DE")}=2x$이다. 또 $${seg("AD")}=${height}-x$이므로 직사각형의 넓이는 $2x(${height}-x)$이고, $${triangle("BDE")}$의 넓이는 $\dfrac{2x\cdot x}{2}=x^2$이다.

두 넓이의 차가 $${difference}$이므로 $2x(${height}-x)-x^2=${difference}$이다. 이를 정리해 $3$으로 나누면 $x^2-${2 * m}x+${constant}=0$이고, $(x-${m})^2=${m ** 2}-${constant}=${d}$이다. 따라서 $x=${m}-\sqrt{${d}}$ 또는 $x=${m}+\sqrt{${d}}$이다. $${d}<${m ** 2}=${m}^2$이므로 두 근 모두 $0$보다 크고 $${2 * m}$보다 작아 길이의 범위를 만족한다.

$${seg("FC")}=${width}-2x=2(${height}-x)$이고 $${seg("EF")}=${height}-x$이므로 $${triangle("EFC")}$의 넓이는 $(${height}-x)^2$이다. $x$와 $${height}-x$가 모두 양수이므로 넓이 조건 $x^2${side}(${height}-x)^2$에서 $x${side}${height}-x$, 즉 $2x${side}${height}$이다. 한편 $4\times ${d}=${4 * d}>${m ** 2}$이므로 $2\sqrt{${d}}>${m}$이다. 따라서 $2(${m}-\sqrt{${d}})<${height}<2(${m}+\sqrt{${d}})$이고, 조건에 맞는 근은 $x=${m}${rootSign}\sqrt{${d}}$이다.

$${rootFloor}^2=${rootFloor ** 2}<${d}<${(rootFloor + 1) ** 2}=${rootFloor + 1}^2$이므로 $${rootFloor}<\sqrt{${d}}<${rootFloor + 1}$이다. ${upper ? `각 항에 $${m}$만큼 더하면 $${answer}<x<${answer + 1}$이다.` : `$${m}$에서 각 값을 빼고 순서를 정리하면 $${answer}<x<${answer + 1}$이다.`} 따라서 $${seg("BD")}$의 길이 이하인 가장 큰 정수는 $${answer}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      const [height, width, difference] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{AB\}\}=(\d+).*\\overline\{\\mathrm\{AC\}\}=(\d+).*넓이보다 \$(\d+)\$만큼/,
      );
      const center = height / 3;
      const displacement = Math.sqrt(
        center ** 2 - (2 * height * difference) / (3 * width),
      );
      const upper = stem.includes(tex`\triangle\mathrm{EFC}$의 넓이보다 크다`);
      const x = center + (upper ? displacement : -displacement);
      return checksCutFigure(figure, height, x) ? Math.floor(x) : NaN;
    },
  }),
  nativeNumericChoice({
    key: "two-urn-rates-select-a-quadratic-composition",
    title: "뽑는 방식이 두 가지일 때 상자 속 빨간 공의 수 복원",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "한 상자씩 뽑을 때 정확히 한 번 나오는 경우를 두 곱으로 세어 이차방정식을 만들고, 한 상자에서 두 개를 뽑는 경우의 확률로 두 근을 구별한다.",
    make(rng) {
      const a = pick(rng, [12, 14]);
      const delta = pick(rng, [-2, -1, 1, 2]);
      const b = a + 2 * delta;
      const low = intBetween(rng, 3, 5);
      const high = low + intBetween(rng, 2, 4);
      const allRed = low + high + delta;
      const chooseHigh = pick(rng, [false, true]);
      const answer = chooseHigh ? high : low;
      const oneRed = low * (b - (allRed - low)) + (a - low) * (allRed - low);
      const benchmark = Math.floor((low + high) / 2);
      const population = a * (a - 1);
      const boundary = benchmark * (benchmark - 1);
      const threshold = fraction(boundary, population);
      const probability = fraction(oneRed, a * b);
      const wrong = [
        ...new Set([
          chooseHigh ? low : high,
          allRed - answer,
          answer + 1,
          answer - 1,
          answer + 2,
          answer + 3,
        ]),
      ].filter((value) => value !== answer);
      const relation = chooseHigh ? "크다" : "작다";
      const lowPairs = low * (low - 1);
      const highPairs = high * (high - 1);
      return {
        parameters: {
          a,
          b,
          allRed,
          oneRed,
          benchmark,
          chooseHigh: Number(chooseHigh),
        },
        stem: tex`빨간 공과 파란 공만 든 상자 $\mathrm{A},\mathrm{B}$가 있다. 공은 $\mathrm{A}$에 $${a}$개, $\mathrm{B}$에 $${b}$개 있고, 두 상자의 빨간 공은 합해서 $${allRed}$개이다. 각 상자에서 $1$개씩 무작위로 뽑을 때 빨간 공이 정확히 $1$개일 확률은 $${probability}$이다. 처음 상태에서 별도로 $\mathrm{A}$만 사용해 공 $2$개를 동시에 무작위로 뽑을 때, 둘 다 빨간 공일 확률은 $${threshold}$보다 ${relation}. 처음 $\mathrm{A}$에 든 빨간 공은 몇 개인가?`,
        answer,
        distractors: [wrong[0]!, wrong[1]!, wrong[2]!, wrong[3]!],
        solution: tex`$\mathrm{A}$의 빨간 공을 $x$개라 하면 $\mathrm{A}$의 파란 공은 $${a}-x$개이다. $\mathrm{B}$의 빨간 공은 $${allRed}-x$개, 파란 공은 $${b}-(${allRed}-x)$개이다. 빨간 공이 정확히 한 개가 되려면 $\mathrm{A}$에서 빨강, $\mathrm{B}$에서 파랑을 뽑거나 $\mathrm{A}$에서 파랑, $\mathrm{B}$에서 빨강을 뽑아야 한다.

전체 선택의 수는 $${a}\times ${b}=${a * b}$이고, 확률이 $${probability}$이므로 빨간 공이 정확히 한 개 나오는 선택의 수는 $${a * b}\times ${probability}=${oneRed}$이다. 따라서 $x\{${b}-(${allRed}-x)\}+(${a}-x)(${allRed}-x)=${oneRed}$이다. 전개해 이항하면 $2x^2-${2 * (low + high)}x+${2 * low * high}=0$이다. 양변을 $2$로 나눈 뒤 인수분해하면 $(x-${low})(x-${high})=0$이므로 $x=${low}$ 또는 $${high}$이다. $\mathrm{B}$의 빨간 공은 각각 $${allRed - low}$개, $${allRed - high}$개이므로 두 후보 모두 상자에 들어 있는 공의 수와 맞는다.

$\mathrm{A}$에서 두 개를 뽑을 때 각 선택을 두 순서로 모두 세어도 확률은 같다. 순서를 붙여 세면 전체는 $${a}\times ${a - 1}=${population}$가지이고 둘 다 빨간 공인 경우는 $x(x-1)$가지이다. $x=${low}$이면 그 확률은 $\dfrac{${lowPairs}}{${population}}$, $x=${high}$이면 $\dfrac{${highPairs}}{${population}}$이다. 주어진 기준을 같은 분모로 나타내면 $\dfrac{${boundary}}{${population}}$이고 $${lowPairs}<${boundary}<${highPairs}$이다. 따라서 확률이 기준보다 ${chooseHigh ? "큰" : "작은"} 경우는 $x=${answer}$뿐이어서 처음 $\mathrm{A}$의 빨간 공은 $${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [a, b, allRed, p, q, thresholdNumerator, thresholdDenominator] =
        readNumbers(
          stem,
          /\\mathrm\{A\}\$에 \$(\d+)\$개, \$\\mathrm\{B\}\$에 \$(\d+)\$개.*합해서 \$(\d+)\$개.*확률은 \$\\dfrac\{(\d+)\}\{(\d+)\}\$.*확률은 \$\\dfrac\{(\d+)\}\{(\d+)\}\$보다/,
        );
      const higher = stem.includes("$보다 크다");
      const matches = [];
      for (let x = Math.max(0, allRed - b); x <= Math.min(a, allRed); x++) {
        const y = allRed - x;
        const sameColor = x * y + (a - x) * (b - y);
        if ((a * b - sameColor) * q !== a * b * p) continue;
        const difference =
          x * (x - 1) * thresholdDenominator - a * (a - 1) * thresholdNumerator;
        if (higher ? difference > 0 : difference < 0) matches.push(x);
      }
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
];
