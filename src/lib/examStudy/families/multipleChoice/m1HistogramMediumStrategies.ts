import { intBetween, pick } from "@/lib/elementary/rng";
import { chart, readChart } from "../reasoning/m1Statistics/charts";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "히스토그램";
const tex = String.raw;
const widths = [4, 5, 6, 8, 10];
const endPairs = [
  [2, 2],
  [2, 4],
  [4, 2],
  [3, 3],
  [3, 5],
  [5, 3],
  [4, 4],
  [5, 5],
] as const;
const boundaryPairs = [
  [1, 3],
  [1, 5],
  [2, 3],
  [2, 5],
  [2, 6],
  [3, 4],
  [3, 5],
  [3, 7],
  [4, 6],
  [4, 7],
] as const;

export const M1_HISTOGRAM_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "histogram-split-by-overlapping-group-totals",
    title: "겹치는 두 합으로 합친 자료의 모둠별 도수 찾기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: tex`\,\text{명}`,
    figure: "elem-1",
    basis:
      "합친 히스토그램에서 다른 모둠의 도수를 빼고, 겹치는 두 구간을 합칠 때 같은 계급이 두 번 세어지는 관계로 필요한 도수를 복원한다.",
    make(rng) {
      const width = pick(rng, widths);
      const [firstA, thirdA] = pick(rng, endPairs);
      const secondA = intBetween(rng, 2, 4);
      const meanOfEnds = (firstA + thirdA) / 2;
      const secondB = pick(
        rng,
        [5, 6, 7, 8, 9, 10].filter(
          (n) =>
            secondA + n <= 12 && n > meanOfEnds && n - meanOfEnds !== secondA,
        ),
      );
      const secondTotal = secondA + secondB;
      const omittedSubtraction = secondB - meanOfEnds;
      const firstB = intBetween(rng, 3, 6);
      const thirdB = pick(
        rng,
        [3, 4, 5, 6].filter(
          (n) =>
            ![secondA, secondB, secondTotal, omittedSubtraction].includes(
              firstB + n,
            ),
        ),
      );
      const bothEndsB = firstB + thirdB;
      const firstTotal = firstA + firstB;
      const thirdTotal = thirdA + thirdB;
      const firstTwoA = firstA + secondA;
      const lastTwoA = secondA + thirdA;
      const twiceSecondA = firstTwoA + lastTwoA - firstA - thirdA;
      const fourthTotal = intBetween(rng, 3, 10);
      return {
        parameters: {
          width,
          firstTotal,
          secondTotal,
          thirdTotal,
          fourthTotal,
          firstTwoA,
          lastTwoA,
          bothEndsB,
        },
        figureSpec: chart("histogram", width, [
          firstTotal,
          secondTotal,
          thirdTotal,
          fourthTotal,
        ]),
        stem: tex`가 모둠과 나 모둠 학생들의 하루 독서 시간 기록을 한데 모아 나타낸 히스토그램이다. 세로축은 도수이고, 각 계급은 왼쪽 끝값 이상 오른쪽 끝값 미만을 뜻한다. 가 모둠에서 첫째와 둘째 계급의 도수 합은 $${firstTwoA}$명, 둘째와 셋째 계급의 도수 합은 $${lastTwoA}$명이다. 나 모둠에서 첫째와 셋째 계급의 도수 합은 $${bothEndsB}$명이다. 나 모둠의 둘째 계급 도수를 구하시오.`,
        answer: secondB,
        distractors: [secondA, secondTotal, omittedSubtraction, bothEndsB],
        solution: tex`히스토그램에서 첫째, 둘째, 셋째 막대의 높이는 각각 $${firstTotal}$명, $${secondTotal}$명, $${thirdTotal}$명이다. 두 모둠을 합쳐 첫째와 셋째 계급에 속하는 학생은 $${firstTotal}+${thirdTotal}=${firstTotal + thirdTotal}$명이다. 이 중 나 모둠 학생이 $${bothEndsB}$명이므로 가 모둠의 첫째와 셋째 계급 도수 합은 $${firstTotal + thirdTotal}-${bothEndsB}=${firstA + thirdA}$명이다.

가 모둠에서 첫째와 둘째 계급의 도수 합에 둘째와 셋째 계급의 도수 합을 더하면 $${firstTwoA}+${lastTwoA}=${firstTwoA + lastTwoA}$명이다. 이때 둘째 계급만 두 번 들어간다. 여기에 한 번씩 들어간 첫째와 셋째 계급의 도수 합을 빼면 $${firstTwoA + lastTwoA}-${firstA + thirdA}=${twiceSecondA}$명이다. 이 값은 가 모둠의 둘째 계급 도수의 두 배이므로 그 도수는 $${twiceSecondA}\div2=${secondA}$명이다.

둘째 막대의 전체 도수 $${secondTotal}$명에서 가 모둠의 도수를 빼면 나 모둠의 둘째 계급 도수는 $${secondTotal}-${secondA}=${secondB}$명이다.`,
      };
    },
    solve(stem, _choices, figure) {
      const {
        values: [first, second, third],
      } = readChart(figure ?? undefined, "histogram", 4);
      const [leftPair, rightPair, otherGroup] = readNumbers(
        stem,
        /첫째와 둘째 계급의 도수 합은 \$(\d+)\$명, 둘째와 셋째 계급의 도수 합은 \$(\d+)\$명.*첫째와 셋째 계급의 도수 합은 \$(\d+)\$명/,
      );
      const possible = [];
      for (let middle = 0; middle <= second; middle++) {
        const left = leftPair - middle;
        const right = rightPair - middle;
        if (left < 0 || left > first || right < 0 || right > third) continue;
        if (first - left + third - right === otherGroup)
          possible.push(second - middle);
      }
      return possible.length === 1 ? possible[0]! : NaN;
    },
  }),
  nativeNumericChoice({
    key: "histogram-infer-boundaries-after-endpoint-switch",
    title: "포함하는 계급 끝을 바꿔 경계에 있는 학생 세기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: tex`\,\text{명}`,
    figure: "elem-1",
    basis:
      "막대의 누적 도수를 새 구분의 누적 도수와 대조하면, 끝값 포함 여부가 달라지는 정확한 경계의 도수만 얻을 수 있음을 이용한다.",
    make(rng) {
      const width = pick(rng, widths);
      const [firstBoundary, secondBoundary] = pick(rng, boundaryPairs);
      const first = intBetween(rng, 3, 9);
      const second = intBetween(rng, firstBoundary + 2, 12);
      const third = intBetween(rng, secondBoundary + 1, 12);
      const fourth = intBetween(rng, 3, 11);
      const nextFirst = first + firstBoundary;
      const nextSecond = second - firstBoundary + secondBoundary;
      const answer = firstBoundary + secondBoundary;
      return {
        parameters: {
          width,
          first,
          second,
          third,
          fourth,
          nextFirst,
          nextSecond,
        },
        figureSpec: chart("histogram", width, [first, second, third, fourth]),
        stem: tex`학생들의 운동 시간을 나타낸 원래 히스토그램이다. 세로축은 도수이고, 모든 운동 시간은 가로축의 양 끝 눈금 사이에 있으며 양 끝값과 같은 기록은 없다. 원래는 각 계급에 왼쪽 끝값을 포함하고 오른쪽 끝값을 제외했다. 같은 자료를 같은 눈금 위치에서 나누되, 각 계급에 왼쪽 끝값을 제외하고 오른쪽 끝값을 포함하여 새 히스토그램을 그렸다. 새 히스토그램의 첫째 계급 도수는 $${nextFirst}$명, 둘째 계급 도수는 $${nextSecond}$명이다. 운동 시간이 원래 첫째와 둘째 계급 사이의 경계값 또는 둘째와 셋째 계급 사이의 경계값과 같은 학생은 모두 몇 명인가?`,
        answer,
        distractors: [
          firstBoundary,
          secondBoundary,
          secondBoundary - firstBoundary,
          nextFirst + nextSecond,
        ],
        solution: tex`가로축에서 첫째와 둘째 계급 사이의 경계는 $${width}$분이다. 원래 첫째 막대는 $${width}$분 미만인 학생 $${first}$명을 나타낸다. 운동 시간이 $0$분인 학생이 없고 새 첫째 계급은 오른쪽 끝을 포함하므로, 새 첫째 계급에는 운동 시간이 정확히 $${width}$분인 학생만 더 들어간다. 따라서 운동 시간이 $${width}$분인 학생은 $${nextFirst}-${first}=${firstBoundary}$명이다.

둘째와 셋째 계급 사이의 경계는 $${2 * width}$분이다. 원래 첫째와 둘째 막대를 합하면 $${2 * width}$분 미만인 학생은 $${first}+${second}=${first + second}$명이다. 새 첫째와 둘째 계급의 도수 합은 $${nextFirst}+${nextSecond}=${nextFirst + nextSecond}$명이며, 이 합에는 $${2 * width}$분인 학생까지 포함된다. $${width}$분인 학생은 새 계급을 정할 때 둘째에서 첫째로 옮겨지지만 두 계급의 합에는 전과 같이 한 번 들어간다. 따라서 운동 시간이 정확히 $${2 * width}$분인 학생은 $${nextFirst + nextSecond}-${first + second}=${secondBoundary}$명이다.

두 경계값은 서로 다르므로 해당 학생을 중복 없이 더하면 $${firstBoundary}+${secondBoundary}=${answer}$명이다.`,
      };
    },
    solve(stem, _choices, figure) {
      const {
        values: [first, second, third],
      } = readChart(figure ?? undefined, "histogram", 4);
      const [newFirst, newSecond] = readNumbers(
        stem,
        /새 히스토그램의 첫째 계급 도수는 \$(\d+)\$명, 둘째 계급 도수는 \$(\d+)\$명/,
      );
      const possible = [];
      for (
        let atFirstBoundary = 0;
        atFirstBoundary <= second;
        atFirstBoundary++
      ) {
        for (
          let atSecondBoundary = 0;
          atSecondBoundary <= third;
          atSecondBoundary++
        ) {
          if (
            first + atFirstBoundary === newFirst &&
            second - atFirstBoundary + atSecondBoundary === newSecond
          )
            possible.push(atFirstBoundary + atSecondBoundary);
        }
      }
      return possible.length === 1 ? possible[0]! : NaN;
    },
  }),
];
