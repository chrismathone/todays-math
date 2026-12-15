import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "대푯값과 산포도";
const tex = String.raw;

export const M3_CENTER_SPREAD_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "mean-shift-after-variance-preserving-removal",
    title: "분산을 유지하며 한 자료를 뺐을 때 평균 복원하기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "자료의 합에서 빠진 값의 편차를 새 평균의 이동량으로 나타내고, 처음과 나중의 편차 제곱합을 연결한다.",
    make(rng) {
      const count = pick(rng, [5, 10]);
      const remaining = count - 1;
      const mean = intBetween(rng, 70, 95);
      const shift = intBetween(rng, 1, 4);
      const variance = count * remaining * shift ** 2;
      const answer = mean + shift;
      return {
        parameters: { count, mean, variance },
        stem: tex`$${count}$개의 정수 자료의 평균은 $${mean}$이고 분산은 $${variance}$이다. 처음 평균보다 작은 자료 하나를 제외했더니, 남은 자료의 분산은 처음 분산과 같았다. 남은 자료의 평균은?`,
        answer,
        distractors: [
          mean - shift,
          mean,
          mean + remaining * shift,
          mean + count * shift,
        ],
        solution: tex`평균보다 작은 값을 빼면 남은 자료의 평균은 커진다. 새 평균을 $${mean}+h$라 하면 $h>0$이다. 처음 자료의 합은 $${count}\times${mean}$이고 남은 자료의 합은 $${remaining}(${mean}+h)$이므로, 제외한 값은 $${count}\times${mean}-${remaining}(${mean}+h)=${mean}-${remaining}h$이다. 따라서 처음 평균을 기준으로 한 제외값의 편차는 $-${remaining}h$이다.

남은 각 자료의 새 편차를 $d$라 하면 처음 평균에 대한 편차는 $d+h$이다. $(d+h)^2=d^2+2dh+h^2$이고, 새 편차의 합은 $0$이므로 $2dh$를 모두 더하면 $0$이다. 따라서 남은 자료의 편차 제곱합을 처음 평균으로 계산하면 새 편차 제곱합보다 $${remaining}h^2$만큼 크다.

분산에 자료의 개수를 곱하면 편차 제곱합이다. 처음과 나중의 분산이 모두 $${variance}$이므로 제외한 값까지 포함하면 $${count}\times${variance}=${remaining}\times${variance}+${remaining}h^2+(-${remaining}h)^2$이다. 정리하면 $${variance}=${count * remaining}h^2$, 즉 $h^2=${shift ** 2}$이다. $h$는 양수이므로 $h=${shift}$이고, 새 평균은 $${mean}+${shift}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [count, mean, variance] = readNumbers(
        stem,
        /^\$(\d+)\$개의 정수 자료의 평균은 \$(\d+)\$이고 분산은 \$(\d+)\$/,
      );
      const remaining = count - 1;
      const sum = count * mean;
      const squares = count * (variance + mean ** 2);
      const furthest = Math.floor(Math.sqrt(count * variance));
      // Try the actual removed record, using the sum and sum of raw squares.
      for (let value = mean - furthest; value < mean; value++) {
        const afterSum = sum - value;
        const afterSquares = squares - value ** 2;
        if (
          remaining * afterSquares - afterSum ** 2 ===
          remaining ** 2 * variance
        )
          return afterSum / remaining;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "minimize-variance-with-fixed-median-and-distinct-integers",
    title: "중앙값과 서로 다른 정수 조건으로 분산의 최솟값 찾기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "평균이 정하는 두 값의 합을 유지하면서 중앙값과 중복 금지가 허용하는, 평균에 가장 가까운 두 값을 찾는다.",
    make(rng) {
      const median = intBetween(rng, 18, 54);
      const gap = pick(rng, [7, 12, 17, 22]);
      const offset = (2 * gap + 1) / 5;
      const mean = median + offset;
      const low = median - 1;
      const high = median + gap + 2;
      const sum = 2 * median + gap;
      const fixedSquares =
        (low - mean) ** 2 + (median - mean) ** 2 + (high - mean) ** 2;
      const squareSum = (distance: number) =>
        fixedSquares +
        (distance + offset) ** 2 +
        (gap + distance - offset) ** 2;
      const answer = squareSum(3);
      return {
        parameters: { median, high, mean },
        stem: tex`서로 다른 정수 다섯 개로 이루어진 자료에서 세 값은 $${low}, ${median}, ${high}$이다. 전체 자료의 평균은 $${mean}$이고 중앙값은 $${median}$이다. 가능한 자료의 분산의 최솟값이 $\dfrac{k}{5}$일 때, $k$의 값은?`,
        answer,
        distractors: [
          squareSum(0),
          squareSum(2),
          squareSum(-Math.floor(gap / 2)),
          squareSum(4),
        ],
        solution: tex`알려지지 않은 두 값을 작은 것부터 $x,y$라 하자. 다섯 값의 합은 $5\times${mean}=${5 * mean}$이므로 $x+y=${5 * mean}-(${low}+${median}+${high})=${sum}$이다. 중앙값 $${median}$보다 작은 값과 큰 값이 각각 두 개씩 있어야 한다. 알려진 세 값 중 작은 값과 큰 값이 하나씩 있으므로 $x<${median}<y$이다.

$x$는 이미 있는 값 $${low}$와도 달라야 하므로 $${median}-2=${median - 2}$ 이하이다. 그런데 $x=${median - 2}$이면 $y=${sum}-${median - 2}=${high}$가 되어 이미 있는 값과 같다. 따라서 가능한 가장 큰 $x$는 $${median - 3}$이고, 그때 $y=${sum}-${median - 3}=${median + gap + 3}$이다. 이 두 값은 중앙값 조건을 만족하며 이미 있는 값들과 모두 다르다.

평균 $${mean}$은 $x$의 최댓값 $${median - 3}$과 $y$의 최솟값 $${median + gap + 3}$ 사이에 있다. 합이 같으므로 $x$를 더 작게 하면 $y$는 더 커져 두 값 모두 평균에서 더 멀어진다. 알려진 세 값의 편차는 그대로이므로 위의 두 값에서 분산이 가장 작다. 그때 편차 제곱합은 $(${low - mean})^2+(${median - mean})^2+(${high - mean})^2+(${median - 3 - mean})^2+(${median + gap + 3 - mean})^2=${answer}$이다. 분산이 $\dfrac{${answer}}{5}$이므로 $k=${answer}$이다.`,
      };
    },
    solve(stem, choices) {
      const [low, middle, high, mean, median] = readNumbers(
        stem,
        /세 값은 \$(\d+), (\d+), (\d+)\$이다.*평균은 \$(\d+)\$이고 중앙값은 \$(\d+)\$/,
      );
      const remainingSum = 5 * mean - low - middle - high;
      const limit = Math.floor(Math.sqrt(Math.max(...choices)));
      let best = Infinity;
      // Outside this radius one squared deviation already exceeds every choice.
      for (let x = mean - limit; x < median; x++) {
        const y = remainingSum - x;
        const list = [low, middle, high, x, y].sort((a, b) => a - b);
        if (new Set(list).size !== 5 || list[2] !== median) continue;
        const squares = list.reduce((total, value) => total + value ** 2, 0);
        best = Math.min(best, squares - 5 * mean ** 2);
      }
      return best;
    },
  }),
];
