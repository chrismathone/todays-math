import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "대푯값과 산포도";
const tex = String.raw;

const correctionAmounts = [
  [2, 4],
  [4, 2],
] as const;
const groupProfiles = [
  { firstCount: 2, secondCount: 4, firstSd: 1, secondSd: 2 },
  { firstCount: 4, secondCount: 2, firstSd: 2, secondSd: 4 },
  { firstCount: 4, secondCount: 6, firstSd: 2, secondSd: 3 },
  { firstCount: 6, secondCount: 4, firstSd: 4, secondSd: 1 },
];

function squareSum(data: number[]) {
  return data.reduce((sum, value) => sum + value ** 2, 0);
}

export const M3_ADVANCED_SPREAD_MCQ = [
  nativeNumericChoice({
    key: "restore-middle-record-from-two-variance-corrections",
    title: "평균을 유지한 두 수정에서 원래 둘째 기록 복원",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "서로 다른 두 수정의 편차 제곱합 변화에서 원래 세 기록 사이의 두 차를 알아내고, 평균이 정하는 합으로 각 기록을 복원한다.",
    make(rng) {
      const [firstAmount, secondAmount] = pick(rng, correctionAmounts);
      const mean = pick(rng, [20, 25, 30]);
      const middle = mean + intBetween(rng, 2, 4);
      const firstExtra = intBetween(rng, 2, 4);
      const secondExtra = intBetween(rng, 2, 4);
      const leftGap = firstAmount + firstExtra;
      const rightGap = secondAmount + secondExtra;
      const first = middle - leftGap;
      const third = middle + rightGap;
      const fourth = 4 * mean - first - middle - third;
      const firstDrop = (firstAmount * firstExtra) / 2;
      const secondDrop = (secondAmount * secondExtra) / 2;
      const sum = 4 * mean - fourth;
      return {
        parameters: {
          mean,
          fourth,
          firstAmount,
          firstDrop,
          secondAmount,
          secondDrop,
        },
        stem: tex`자연수인 측정 기록 네 개를 기록한 순서대로 첫째부터 넷째까지 부른다. 원래 평균은 $${mean}$이고 넷째 기록은 $${fourth}$이다. 가와 나는 같은 원래 자료를 가지고 각각 수정 실험을 했다. 가의 실험에서는 첫째를 $${firstAmount}$만큼 늘리고 둘째를 $${firstAmount}$만큼 줄였더니 분산이 $${firstDrop}$만큼 작아졌다. 나의 실험에서는 둘째를 $${secondAmount}$만큼 늘리고 셋째를 $${secondAmount}$만큼 줄였더니 분산이 $${secondDrop}$만큼 작아졌다. 두 실험에서 언급하지 않은 기록은 그대로 두었다. 원래 둘째 기록을 구하시오.`,
        answer: middle,
        distractors: [
          first,
          third,
          first === mean ? mean - 1 : mean,
          middle + leftGap + rightGap,
        ],
        solution: tex`원래 첫째부터 셋째까지를 $x,y,z$라 하고, 원래 평균 $${mean}$에 대한 편차를 각각 $u,v,w$라 하자. 두 실험은 각각 한 값을 늘린 만큼 다른 값을 줄이므로 전체의 합과 평균이 변하지 않는다. 따라서 수정된 두 기록의 편차 제곱만 비교하면 전체 편차 제곱합의 감소량을 알 수 있다.

가의 실험에서 편차 $u,v$는 $u+${firstAmount},v-${firstAmount}$로 바뀐다. 분산이 $${firstDrop}$만큼 줄었으므로 편차 제곱합은 $4\times${firstDrop}=${4 * firstDrop}$만큼 줄었다. 한편 $u^2+v^2-(u+${firstAmount})^2-(v-${firstAmount})^2=${2 * firstAmount}(v-u-${firstAmount})$이다. 따라서 $v-u=${firstAmount}+\dfrac{${4 * firstDrop}}{${2 * firstAmount}}=${leftGap}$이다. 편차의 차는 원래 기록의 차와 같으므로 $y-x=${leftGap}$이다.

나의 실험은 원래 자료에서 따로 시작했다. 편차 $v,w$가 $v+${secondAmount},w-${secondAmount}$로 바뀌므로 제곱합의 감소량은 $v^2+w^2-(v+${secondAmount})^2-(w-${secondAmount})^2=${2 * secondAmount}(w-v-${secondAmount})$이다. 이 값은 $4\times${secondDrop}=${4 * secondDrop}$이므로 $w-v=${secondAmount}+\dfrac{${4 * secondDrop}}{${2 * secondAmount}}=${rightGap}$이고 $z-y=${rightGap}$이다.

네 기록의 합은 $4\times${mean}=${4 * mean}$이고 넷째가 $${fourth}$이므로 $x+y+z=${4 * mean}-${fourth}=${sum}$이다. $x=y-${leftGap}$와 $z=y+${rightGap}$를 대입하면 $(y-${leftGap})+y+(y+${rightGap})=${sum}$이다. 따라서 $3y=${sum}+${leftGap}-${rightGap}=${3 * middle}$이므로 원래 둘째 기록은 $${middle}$이다.`,
      };
    },
    solve(stem) {
      const [mean, fourth, p, printedP, lossA, q, printedQ, lossB] =
        readNumbers(
          stem,
          /원래 평균은 \$(\d+)\$이고 넷째 기록은 \$(\d+)\$.*첫째를 \$(\d+)\$만큼 늘리고 둘째를 \$(\d+)\$만큼 줄였더니 분산이 \$(\d+)\$.*둘째를 \$(\d+)\$만큼 늘리고 셋째를 \$(\d+)\$만큼 줄였더니 분산이 \$(\d+)\$/,
        );
      if (p !== printedP || q !== printedQ) return NaN;
      const total = 4 * mean - fourth;
      const matches: number[] = [];
      for (let x = 1; x < total - 1; x++) {
        for (let y = p + 1; y < total - x - q; y++) {
          const z = total - x - y;
          // The unchanged total cancels the same average-squared term.
          const before = squareSum([x, y, z]);
          const first = squareSum([x + p, y - p, z]);
          const second = squareSum([x, y + q, z - q]);
          if (before - first === 4 * lossA && before - second === 4 * lossB)
            matches.push(y);
        }
      }
      return matches.length === 1 ? matches[0]! : NaN;
    },
  }),
  nativeNumericChoice({
    key: "recover-group-mean-from-combined-spread-and-order",
    title: "합친 자료의 분산과 평균의 순서에서 한 모둠의 평균 복원",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "인원이 다른 두 모둠의 합친 평균에서 평균 이동량의 비를 구하고, 모둠 내 편차의 제곱합을 걷어 낸 뒤 남은 제곱과 평균의 순서로 부호를 고른다.",
    make(rng) {
      const { firstCount, secondCount, firstSd, secondSd } = pick(
        rng,
        groupProfiles,
      );
      const mean = intBetween(rng, 30, 35);
      const step = intBetween(rng, 1, 3);
      const firstHigher = pick(rng, [false, true]);
      const firstVariance = firstSd ** 2;
      const secondVariance = secondSd ** 2;
      const total = firstCount + secondCount;
      const within = firstCount * firstVariance + secondCount * secondVariance;
      const variance = within / total + firstCount * secondCount * step ** 2;
      const leftover = total * variance - within;
      const distance = secondCount * step;
      const firstSign = firstHigher ? 1 : -1;
      const answer = mean + firstSign * distance;
      const relation = firstHigher ? "크다" : "작다";
      const sign = firstHigher ? "양수" : "음수";
      const computation = firstHigher ? "+" : "-";
      return {
        parameters: {
          firstCount,
          secondCount,
          firstVariance,
          secondVariance,
          mean,
          variance,
          firstHigher: Number(firstHigher),
        },
        stem: tex`같은 단위로 잰 자료가 가 모둠에 $${firstCount}$개, 나 모둠에 $${secondCount}$개 있다. 각 모둠의 자료만으로 구한 분산은 가가 $${firstVariance}$, 나가 $${secondVariance}$이다. 두 모둠의 자료를 모두 합치면 평균은 $${mean}$이고 분산은 $${variance}$이다. 가의 평균은 나의 평균보다 ${relation}. 가의 평균을 구하시오.`,
        answer,
        distractors: [
          mean,
          mean - firstSign * distance,
          mean + firstSign * firstCount * step,
          mean - firstSign * firstCount * step,
        ],
        solution: tex`가의 평균에서 전체 평균 $${mean}$을 뺀 값을 $x$, 나의 평균에서 전체 평균을 뺀 값을 $y$라 하자. 즉 두 모둠의 평균은 $${mean}+x$, $${mean}+y$이다. 모든 자료의 전체 평균에 대한 편차의 합은 $0$이고, 각 모둠 안에서 자기 평균에 대한 편차의 합도 $0$이다. 따라서 $${firstCount}x+${secondCount}y=0$이다.

가의 한 자료에서 가의 평균을 뺀 편차를 $d$라 하면, 전체 평균에 대한 편차는 $d+x$이다. 이를 제곱하면 $d^2+2dx+x^2$이다. 모둠 전체에서 $d$의 합이 $0$이어서 $2dx$를 모두 더하면 $0$이다. 그래서 가의 제곱합은 $${firstCount}\times${firstVariance}+${firstCount}x^2$이다. 나도 같은 이유로 $${secondCount}\times${secondVariance}+${secondCount}y^2$이다.

전체 편차 제곱합은 $${total}\times${variance}=${total * variance}$이다. 여기서 각 모둠 안의 제곱합 $${firstCount}\times${firstVariance}+${secondCount}\times${secondVariance}=${within}$을 빼면 $${firstCount}x^2+${secondCount}y^2=${leftover}$이다. 첫 식에서 $y=-\dfrac{${firstCount}}{${secondCount}}x$이므로 대입하여 정리하면 $\dfrac{${firstCount * total}}{${secondCount}}x^2=${leftover}$이다. 따라서 $x^2=\dfrac{${leftover}\times${secondCount}}{${firstCount * total}}=${distance ** 2}$이다.

두 모둠 인원이 모두 양수이므로 전체 평균은 두 모둠 평균 사이에 있다. 가의 평균이 나의 평균보다 ${firstHigher ? "크므로" : "작으므로"} $x$는 ${sign}이고 $x=${firstSign * distance}$이다. 따라서 가의 평균은 $${mean}${computation}${distance}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, v, w, mean, combined] = readNumbers(
        stem,
        /가 모둠에 \$(\d+)\$개, 나 모둠에 \$(\d+)\$개.*분산은 가가 \$(\d+)\$, 나가 \$(\d+)\$.*평균은 \$(\d+)\$이고 분산은 \$(\d+)\$/,
      );
      const higher = stem.includes("가의 평균은 나의 평균보다 크다");
      // Use the sum of the original values' squares rather than expansion
      // about the combined mean. If A's mean is m, B's sum is fixed.
      const count = a + b;
      const sum = count * mean;
      const squares = count * (combined + mean ** 2);
      const maximumOffset = Math.ceil(Math.sqrt((count * combined) / a));
      const matches: number[] = [];
      for (
        let first = mean - maximumOffset;
        first <= mean + maximumOffset;
        first++
      ) {
        const second = (sum - a * first) / b;
        if (higher ? first <= second : first >= second) continue;
        if (
          (a * (v + first ** 2) + b * w - squares) * b +
            (sum - a * first) ** 2 ===
          0
        )
          matches.push(first);
      }
      return matches.length === 1 ? matches[0]! : NaN;
    },
  }),
];
