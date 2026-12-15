import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "상대도수";
const tex = String.raw;
type Counts = readonly [number, number, number, number | "x"];

function scoreTable(counts: Counts) {
  const rows = counts.map(
    (count, i) => tex`${10 * i}\leq t<${10 * (i + 1)}&${count}`,
  );
  return tex`\begin{array}{c|r}\text{점수 }t\text{ (점)}&\text{도수 (개)}\\\hline ${rows.join(tex`\\`)}\end{array}`;
}

function readTable(stem: string) {
  const rows = [...stem.matchAll(/(\d+)\\leq t<(\d+)&(\d+|x)/g)];
  if (
    rows.length !== 4 ||
    rows.some(
      ([, low, high], i) =>
        Number(low) !== 10 * i || Number(high) !== 10 * (i + 1),
    )
  )
    throw new Error("발문의 도수분포표에서 네 계급을 읽을 수 없습니다.");
  return rows.map((row) => row[3]);
}

const mergeCases = [6, 7, 8].flatMap((marginDenominator) =>
  Array.from({ length: 6 }, (_, i) => i + 4).flatMap((first) =>
    Array.from({ length: 10 }, (_, j) => j + 16).flatMap((second) =>
      Array.from({ length: 6 }, (_, k) => k + 9).flatMap((third) => {
        const lowerTotal = Math.ceil(
          (first + (marginDenominator + 1) * second) / (marginDenominator - 1),
        );
        return second - (lowerTotal - third) >= 3
          ? [{ first, second, third, marginDenominator, lowerTotal }]
          : [];
      }),
    ),
  ),
);

export const M1_RELATIVE_FREQUENCY_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "relative-frequency-merge-reverses-order",
    title: "두 계급을 합친 뒤 상대도수의 순위가 바뀌는 경우",
    grade: "중1",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "같은 자료의 이웃 계급을 합치기 전후에 상대도수의 차를 비교하고, 차이가 기준 이상인 자연수 범위와 원래 순위 조건을 함께 적용한다.",
    make(rng) {
      const { first, second, third, marginDenominator, lowerTotal } = pick(
        rng,
        mergeCases,
      );
      const fixedSum = first + second + third;
      const leftCoefficient = marginDenominator - 1;
      const rightValue = first + (marginDenominator + 1) * second;
      const firstPossible = lowerTotal - third;
      const lastPossible = second - 1;
      const answer = lastPossible - firstPossible + 1;
      return {
        parameters: { first, second, third, marginDenominator },
        stem: `시험 점수 자료를 네 계급으로 나눈 도수분포표이다. $x$는 자연수이고, 둘째 계급의 상대도수가 다른 세 계급보다 크다.\n\n$$\n${scoreTable([first, second, third, "x"])}\n$$\n\n같은 자료에서 셋째와 넷째 계급을 하나로 합친다. 합친 계급의 상대도수에서 둘째 계급의 상대도수를 뺀 값이 $\\dfrac{1}{${marginDenominator}}$ 이상이 되도록 하는 $x$는 몇 가지인가?`,
        answer,
        distractors: [answer - 1, answer + 1, third - 1, second],
        solution: `상대도수는 각 계급의 도수를 전체 도수로 나눈 값이다. 처음 표에서 상대도수를 구할 때 쓰는 분모는 모두 $${fixedSum}+x$이다. 따라서 상대도수와 도수의 순서는 같다. 첫째 계급의 도수는 $${first}$, 셋째 계급의 도수는 $${third}$이다. 두 도수 모두 둘째 계급의 도수 $${second}$보다 작다. 둘째 계급이 가장 크려면 $x<${second}$여야 하므로 가능한 $x$의 최댓값은 $${lastPossible}$이다.\n\n셋째와 넷째 계급을 합친 도수를 $u$라 하면 $u=${third}+x$이다. 계급을 합쳐도 전체 도수는 $${first}+${second}+u$이다. 따라서 합친 계급과 둘째 계급의 상대도수 차는 $\\dfrac{u-${second}}{${first}+${second}+u}$이다. 이 값이 $\\dfrac1{${marginDenominator}}$ 이상이려면 두 분수를 같은 분모로 나타냈을 때의 분자에 대하여 $${marginDenominator}(u-${second})\\geq${first}+${second}+u$가 성립해야 한다. 양쪽을 전개하고 공통으로 더해진 $u$를 빼면 $${leftCoefficient}u\\geq${first}+(${marginDenominator}+1)\\times${second}=${rightValue}$이다.\n\n$${leftCoefficient}\\times${lowerTotal - 1}=${leftCoefficient * (lowerTotal - 1)}$까지는 $${rightValue}$보다 작고, $${leftCoefficient}\\times${lowerTotal}=${leftCoefficient * lowerTotal}$부터 조건에 맞는다. 따라서 $u$의 최솟값은 $${lowerTotal}$이고 $x$의 최솟값은 $${lowerTotal}-${third}=${firstPossible}$이다. 두 조건을 함께 만족시키는 $x$는 $${firstPossible}$부터 $${lastPossible}$까지 $${lastPossible}-${firstPossible}+1=${answer}$가지이다.`,
      };
    },
    solve(stem) {
      const [a, b, c, fourth] = readTable(stem);
      const [margin] = readNumbers(stem, /뺀 값이 \$\\dfrac\{1\}\{(\d+)\}/);
      const first = Number(a);
      const second = Number(b);
      const third = Number(c);
      if (
        fourth !== "x" ||
        Math.max(first, third) >= second ||
        !stem.includes("둘째 계급의 상대도수가 다른 세 계급보다 크다")
      )
        return NaN;
      let count = 0;
      for (let x = 1; x < second; x++) {
        const whole = first + second + third + x;
        if (margin * (third + x - second) >= whole) count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "relative-frequency-audited-removal",
    title: "무효 기록을 지우고 계급을 고친 뒤 삭제 수 복원",
    grade: "중1",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "삭제는 전체 도수와 계급 도수를 함께 바꾸고, 계급 이동은 특정 계급 도수만 바꾼다는 차이로 수정 전후의 분수를 연결한다.",
    make(rng) {
      const [p, q] = pick(rng, [
        [1, 3],
        [1, 4],
        [2, 5],
        [3, 7],
      ] as const);
      const scale = intBetween(rng, 10, 15);
      const removedSecond = intBetween(rng, 3, 7);
      const moved = intBetween(rng, 2, 5);
      const first = intBetween(rng, 4, 8);
      const second = intBetween(rng, 5, 9) + removedSecond;
      const third = p * scale + 2 * removedSecond - moved;
      const fourth = (q - p) * scale - first - (second - removedSecond) + moved;
      const whole = first + second + third + fourth;
      const coefficient = 2 * q - 3 * p;
      const gap = q * (third + moved) - p * whole;
      const answer = 3 * removedSecond;
      return {
        parameters: { first, second, third, fourth, moved, p, q },
        stem: `시험 점수 기록의 도수분포표이다.\n\n$$\n${scoreTable([first, second, third, fourth])}\n$$\n\n둘째와 셋째 계급에서 무효인 기록을 골라 삭제했다. 셋째 계급에서 삭제한 기록 수는 둘째 계급에서 삭제한 기록 수의 두 배이다. 이어서 넷째 계급에 잘못 분류된 기록 $${moved}$개를 셋째 계급으로 옮겼다. 이 수정이 끝난 뒤 셋째 계급의 상대도수는 $\\dfrac{${p}}{${q}}$이다. 삭제한 기록은 모두 몇 개인가?`,
        answer,
        distractors: [
          removedSecond,
          2 * removedSecond,
          answer + 1,
          answer + moved,
        ],
        solution: `수정 전 기록은 모두 $${first}+${second}+${third}+${fourth}=${whole}$개였다. 둘째 계급에서 삭제한 수를 $x$라 하면 셋째 계급의 삭제 수는 $2x$이다. 따라서 전체 기록은 $x+2x=3x$개 줄어 $${whole}-3x$개가 된다. 넷째 계급에서 옮긴 $${moved}$개는 전체 기록의 수를 바꾸지 않으며 셋째 계급의 도수에는 더해진다. 그러므로 셋째 계급의 수정 후 도수는 $${third}-2x+${moved}=${third + moved}-2x$이다.\n\n수정 후 상대도수가 $\\dfrac{${p}}{${q}}$이므로 $\\dfrac{${third + moved}-2x}{${whole}-3x}=\\dfrac{${p}}{${q}}$이다. 두 분수를 통분해 분자를 비교하면 $${q}(${third + moved}-2x)=${p}(${whole}-3x)$이다. 이를 전개하면 $${q * (third + moved)}-${2 * q}x=${p * whole}-${3 * p}x$이고, 같은 양을 양쪽에 더하거나 빼서 정리하면 $${coefficient}x=${gap}$이다. 따라서 $x=${gap}\\div${coefficient}=${removedSecond}$이다.\n\n이 값을 넣으면 수정 후 셋째 계급의 도수는 $${third + moved}-2\\times${removedSecond}=${p * scale}$이고 전체 도수는 $${whole}-3\\times${removedSecond}=${q * scale}$이다. 상대도수 $\\dfrac{${p * scale}}{${q * scale}}$를 약분하면 주어진 $\\dfrac{${p}}{${q}}$가 된다. 전체 삭제 수는 $3\\times${removedSecond}=${answer}$개이다.`,
      };
    },
    solve(stem) {
      const counts = readTable(stem).map(Number);
      const [moved, p, q] = readNumbers(
        stem,
        /기록 \$(\d+)\$개를 셋째 계급으로 옮겼다\..*상대도수는 \$\\dfrac\{(\d+)\}\{(\d+)\}/,
      );
      if (
        counts.some((value) => !Number.isFinite(value)) ||
        counts[3] < moved ||
        !stem.includes("삭제한 기록 수의 두 배")
      )
        return NaN;
      const results = [];
      for (let x = 0; x <= counts[1] && 2 * x <= counts[2]; x++) {
        const after = [
          counts[0],
          counts[1] - x,
          counts[2] - 2 * x + moved,
          counts[3] - moved,
        ];
        const whole = after.reduce((total, frequency) => total + frequency, 0);
        if (whole > 0 && after[2] * q === whole * p) results.push(3 * x);
      }
      return results.length === 1 ? results[0] : NaN;
    },
  }),
];
