import { pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "상자그림";
const origins = [14, 16, 18, 20];
const scales = [1, 2];
const blockEnds = [
  [8, 12],
  [6, 12],
  [10, 14],
  [8, 14],
] as const;
const corrections = [
  [14, 7],
  [14, 8],
  [12, 7],
  [12, 8],
  [14, 11],
  [14, 12],
  [12, 13],
] as const;

type Summary = [number, number, number, number, number];

function boxPlot(values: Summary, axisStep: number, corrected?: Summary) {
  return {
    version: "elem-1",
    kind: "boxPlot",
    label: corrected ? "수정 전" : "자료",
    values,
    ...(corrected && { series2: { label: "수정 후", values: corrected } }),
    axisMin: values[0],
    axisMax: values[4],
    axisStep,
    maxWidth: 360,
    xLabel: "(점)",
  };
}

function readSummary(raw: unknown): raw is Summary {
  return (
    Array.isArray(raw) &&
    raw.length === 5 &&
    raw.every(
      (value, index) =>
        Number.isInteger(value) &&
        value >= 0 &&
        value <= 100 &&
        (index === 0 || value > raw[index - 1]),
    )
  );
}

function readPlot(figure: Record<string, unknown> | null, paired: boolean) {
  if (
    figure?.version !== "elem-1" ||
    figure.kind !== "boxPlot" ||
    figure.label !== (paired ? "수정 전" : "자료") ||
    figure.xLabel !== "(점)" ||
    !readSummary(figure.values)
  )
    return null;

  const first = figure.values;
  const step = figure.axisStep;
  if (
    typeof step !== "number" ||
    !Number.isInteger(step) ||
    step <= 0 ||
    figure.axisMin !== first[0] ||
    figure.axisMax !== first[4] ||
    first.some((value) => (value - first[0]) % step !== 0)
  )
    return null;

  if (!paired) return figure.series2 === undefined ? { first } : null;
  const second = figure.series2 as
    { label?: unknown; values?: unknown } | undefined;
  if (
    second?.label !== "수정 후" ||
    !readSummary(second.values) ||
    second.values.some(
      (value, index) =>
        (value - first[0]) % step !== 0 ||
        (index !== 2 && value !== first[index]),
    ) ||
    second.values[2] <= first[2]
  )
    return null;
  return { first, after: second.values };
}

export const M3_ADVANCED_BOX_PLOTS_MCQ = [
  nativeNumericChoice({
    key: "maximize-variance-under-two-quartile-block-sums",
    title: "상자그림과 두 묶음의 합으로 분산이 가장 큰 자료 복원",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    figure: "elem-1",
    basis:
      "사분위수와 부분합으로 순서 자료를 복원하고, 평균이 고정된 상태에서 두 쌍의 차를 각각 최대화한다.",
    make(rng) {
      const origin = pick(rng, origins);
      const scale = pick(rng, scales);
      const [fourthOffset, sixthOffset] = pick(rng, blockEnds);
      const score = (offset: number) => origin + offset * scale;
      const low = origin,
        q1 = score(4),
        median = score(10),
        q3 = score(16),
        high = score(22);
      const fourth = score(fourthOffset),
        sixth = score(sixthOffset);
      const lowerSum = low + 2 * q1 + fourth;
      const upperSum = sixth + 2 * q3 + high;
      const second = Math.max(low, 2 * q1 - fourth);
      const third = 2 * q1 - second;
      const seventh = Math.max(sixth, 2 * q3 - high);
      const eighth = 2 * q3 - seventh;
      const answer = third + seventh;
      const alternatives = [
        ...new Set([
          2 * median,
          fourth + sixth,
          second + eighth,
          q1 + q3,
          answer + 1,
          answer - 1,
          answer + 2,
          answer - 2,
        ]),
      ].filter((value) => value !== answer);
      return {
        parameters: { origin, scale, fourthOffset, sixthOffset },
        figureSpec: boxPlot([low, q1, median, q3, high], 2 * scale),
        stem: tex`아홉 개의 정수 점수를 작은 것부터 $a_1,a_2,\ldots,a_9$라 하자. 같은 점수도 기록마다 따로 센다. 중앙값 한 자리 $a_5$만 제외하고, 아래쪽 네 값과 위쪽 네 값 각각의 중앙값을 제$1$사분위수와 제$3$사분위수로 정한다. 상자그림은 이 자료를 나타낸다. 아래쪽 네 값의 합은 $${lowerSum}$이고 위쪽 네 값의 합은 $${upperSum}$이다. 이 조건을 만족하는 자료 중 분산이 가장 클 때, $a_3+a_7$의 값을 구하시오.`,
        answer,
        distractors: [
          alternatives[0]!,
          alternatives[1]!,
          alternatives[2]!,
          alternatives[3]!,
        ],
        solution: tex`상자그림의 최솟값과 중앙값, 최댓값을 읽으면 $a_1=${low}$, $a_5=${median}$, $a_9=${high}$이다. 아래쪽 네 값의 가운데 두 값의 평균이 $${q1}$이므로 $a_2+a_3=${2 * q1}$이고, 위쪽에서는 $a_7+a_8=${2 * q3}$이다. 아래쪽 합에서 $a_1$과 $a_2+a_3$을 빼면 $a_4=${lowerSum}-${low}-${2 * q1}=${fourth}$이다. 위쪽 합에서도 $a_7+a_8$과 $a_9$를 빼면 $a_6=${upperSum}-${2 * q3}-${high}=${sixth}$이다.

자료의 합은 $${lowerSum}+${median}+${upperSum}=${lowerSum + median + upperSum}$으로 일정하다. 평균을 $m$이라 하면 $(a_i-m)^2=a_i^2-2ma_i+m^2$이고, 아홉 식을 더할 때 $-2ma_i$의 합과 $m^2$의 합은 일정하다. 따라서 분산이 가장 크려면 아홉 제곱의 합이 가장 커야 한다. 이미 정해진 값들을 제외하면 $a_2^2+a_3^2$와 $a_7^2+a_8^2$만 비교하면 된다. $2(u^2+v^2)=(u+v)^2+(v-u)^2$이므로 합이 정해진 두 수 $u\le v$의 제곱합은 $v-u$가 클수록 크다. 이를 위해 각 쌍의 첫째 값을 가능한 한 작게 정한다.

$a_2$는 $a_1=${low}$ 이상이고 $a_3=${2 * q1}-a_2\le a_4=${fourth}$여야 하므로 $a_2\ge${2 * q1 - fourth}$이다. 두 하한 중 큰 값인 $${second}$를 택하면 $a_3=${2 * q1}-${second}=${third}$이다. 같은 방법으로 $a_7$은 $a_6=${sixth}$ 이상이고 $a_8=${2 * q3}-a_7\le a_9=${high}$이므로 $a_7\ge${2 * q3 - high}$이다. 이에 따라 $a_7=${seventh}$, $a_8=${eighth}$이다. 이때 아홉 값 $${[low, second, third, fourth, median, sixth, seventh, eighth, high].join(",")}$은 작은 것부터 차례로 놓이고 두 합과 사분위수 조건도 모두 맞으므로 두 쌍에서 제곱합이 가장 큰 경우를 동시에 얻는다. 따라서 $a_3+a_7=${third}+${seventh}=${answer}$이다.`,
      };
    },
    solve(stem, _choices, figure) {
      const plot = readPlot(figure, false);
      if (!plot) return NaN;
      const [lowerSum, upperSum] = readNumbers(
        stem,
        /아래쪽 네 값의 합은 \$(\d+)\$이고 위쪽 네 값의 합은 \$(\d+)\$/,
      );
      const [low, q1, median, q3, high] = plot.first;
      const fourth = lowerSum - low - 2 * q1;
      const sixth = upperSum - high - 2 * q3;
      if (fourth > median || sixth < median) return NaN;

      let best = -Infinity;
      const answers = new Set<number>();
      for (let second = low; second <= q1; second++) {
        const third = 2 * q1 - second;
        if (third > fourth) continue;
        for (let seventh = sixth; seventh <= q3; seventh++) {
          const eighth = 2 * q3 - seventh;
          if (eighth > high) continue;
          const squares = second ** 2 + third ** 2 + seventh ** 2 + eighth ** 2;
          if (squares > best) {
            best = squares;
            answers.clear();
          }
          if (squares === best) answers.add(third + seventh);
        }
      }
      return answers.size === 1 ? [...answers][0]! : NaN;
    },
  }),
  nativeNumericChoice({
    key: "recover-replacement-score-range-from-paired-box-plots",
    title: "수정 전후 상자그림과 합의 증가량으로 수정 점수 범위 복원",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    figure: "elem-1",
    basis:
      "수정 전후의 순서와 사분위수 보존을 함께 적용해 수정 점수의 범위를 얻고, 양 끝을 포함한 모든 값의 가능성을 구성한다.",
    make(rng) {
      const origin = pick(rng, origins);
      const scale = pick(rng, scales);
      const [newMedianOffset, increaseFactor] = pick(rng, corrections);
      const score = (offset: number) => origin + offset * scale;
      const low = origin,
        q1 = score(4),
        median = score(10),
        q3 = score(18),
        high = score(24);
      const newMedian = score(newMedianOffset);
      const increase = increaseFactor * scale;
      const lower = Math.max(newMedian, q1 + increase);
      const upper = Math.min(q3, median - 1 + increase);
      const answer = upper - lower + 1;
      const alternatives = [
        ...new Set([
          q3 - newMedian + 1,
          answer - 1,
          answer + 1,
          answer + 2,
          answer + 3,
        ]),
      ].filter((value) => value !== answer);
      return {
        parameters: { origin, scale, newMedianOffset, increaseFactor },
        figureSpec: boxPlot([low, q1, median, q3, high], 2 * scale, [
          low,
          q1,
          newMedian,
          q3,
          high,
        ]),
        stem: tex`일곱 개의 정수 점수 중 수정 전의 최솟값보다 크고 중앙값보다 작은 점수 하나를 더 큰 정수로 고쳤다. 나머지 점수는 그대로이며, 전체 점수의 합은 $${increase}$만큼 늘었다. 같은 점수도 기록마다 따로 센다. 상자그림은 수정 전과 수정 후의 자료를 나타낸다. 각각 작은 것부터 나열한 뒤, 중앙값인 네 번째 자리만 제외하고 아래쪽과 위쪽 세 값의 중앙값을 제$1$사분위수와 제$3$사분위수로 정한다. 수정해서 새로 적은 점수로 가능한 정수는 모두 몇 개인지 구하시오.`,
        answer,
        distractors: [
          alternatives[0]!,
          alternatives[1]!,
          alternatives[2]!,
          alternatives[3]!,
        ],
        solution: tex`수정 전에는 두 번째 값이 $${q1}$, 네 번째 값이 $${median}$, 여섯 번째 값이 $${q3}$이다. 지운 점수 $r$은 최솟값보다 크고 중앙값보다 작으므로 두 번째나 세 번째 자리에 있다. 새 점수 $t$는 $${median}$보다 커야 한다. 그렇지 않으면 지운 점수 대신 $${median}$ 이하의 점수가 들어가 $${median}$ 이하가 여전히 네 개 이상인데, 그림에서 수정 후 중앙값은 $${newMedian}$이기 때문이다.

수정 후 두 번째 값도 $${q1}$이다. 두 번째 값을 지웠다면 원래 세 번째 값이 두 번째 자리로 오므로 그 값 역시 $${q1}$이다. 이 경우 두 값이 같으므로 세 번째 자리를 지웠다고 보아도 자료가 같다. 따라서 $r$을 수정 전의 세 번째 값으로 볼 수 있고, $${q1}\le r\le ${median - 1}$이다. 수정하지 않은 여섯 값은 작은 것부터 $${low},${q1},${median},u,${q3},${high}$로 쓸 수 있다. 여기서 $u$는 수정 전 다섯 번째 값이다.

$t$를 끼우면 네 번째 값은 $u$와 $t$ 중 작은 값이므로 $t\ge${newMedian}$이다. 또 $t>${q3}$이면 여섯 번째 값은 $t$와 $${high}$ 중 작은 값이 되어 $${q3}$보다 커진다. 실제로는 여섯 번째 값이 $${q3}$으로 그대로이므로 $t\le${q3}$이다. 합의 증가량으로부터 $t=r+${increase}$이므로 $${q1 + increase}\le t\le${median - 1 + increase}$이다. 두 범위를 함께 만족하려면 $${lower}\le t\le${upper}$이어야 한다.

이 범위의 정수 $t$를 하나 택하면, 수정 전 자료를 $${low},${q1},t-${increase},${median},${newMedian},${q3},${high}$로 만들 수 있다. 지울 점수 $t-${increase}$는 $${q1}$ 이상이고 $${median}$ 미만이어서 처음 조건을 만족한다. 그 값을 $t$로 바꾸면 작은 것부터 $${low},${q1},${median},${newMedian},t,${q3},${high}$가 되어 범위의 양 끝에서도 자료가 만들어지며, 이웃한 두 값이 같을 때도 각각의 자리에 놓이므로 두 상자그림에 맞는다. 따라서 가능한 정수는 $${upper}-${lower}+1=${answer}$개이다.`,
      };
    },
    solve(stem, _choices, figure) {
      const plot = readPlot(figure, true);
      if (!plot?.after) return NaN;
      const [increase] = readNumbers(
        stem,
        /전체 점수의 합은 \$(\d+)\$만큼 늘었다/,
      );
      if (increase <= 0) return NaN;
      const [low, q1, median, q3, high] = plot.first;
      const possible = new Set<number>();
      for (let third = q1; third <= median; third++) {
        for (let fifth = median; fifth <= q3; fifth++) {
          const scores = [low, q1, third, median, fifth, q3, high];
          for (const index of [1, 2]) {
            const removed = scores[index]!;
            if (removed <= low || removed >= median) continue;
            const replacement = removed + increase;
            const revised = scores
              .map((value, i) => (i === index ? replacement : value))
              .sort((a, b) => a - b);
            if (
              [0, 1, 3, 5, 6].every((i, j) => revised[i] === plot.after![j])
            ) {
              possible.add(replacement);
            }
          }
        }
      }
      return possible.size || NaN;
    },
  }),
];
