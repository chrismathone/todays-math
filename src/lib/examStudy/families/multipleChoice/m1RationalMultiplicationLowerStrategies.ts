import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;

export const M1_RATIONAL_MULTIPLICATION_LOWER_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "opposite-multipliers-shrink-gap-but-grow-magnitude",
    title: "반대 부호의 배율로 간격을 줄이면서 절댓값 늘리기",
    grade: "중1",
    section: "유리수의 곱셈",
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "반대 부호인 두 수에 부호가 서로 반대인 배율을 곱하면 결과는 원점의 같은 쪽에 놓인다. 결과의 순서로 배율의 부호를 고르고, 두 결과의 거리가 절댓값의 차라는 점으로 배율의 크기를 제한한다.",
    make(rng) {
      const firstMagnitude = intBetween(rng, 2, 11);
      const secondMagnitude = firstMagnitude * intBetween(rng, 2, 3);
      const originalGap = firstMagnitude + secondMagnitude;
      const magnitudeGap = secondMagnitude - firstMagnitude;
      const upperMagnitude = originalGap / magnitudeGap;
      const denominator = intBetween(rng, 4, 13);
      const numeratorMagnitude = intBetween(
        rng,
        denominator + 1,
        upperMagnitude * denominator - 1,
      );
      return {
        parameters: {
          firstMagnitude,
          secondMagnitude,
          denominator,
          numeratorMagnitude,
        },
        stem: tex`첫째 수는 $-${firstMagnitude}$, 둘째 수는 $${secondMagnitude}$이다. 첫째 수에는 유리수 $x$를 곱하고, 둘째 수에는 $-x$를 곱했다.

곱한 결과에서 첫째 수가 둘째 수보다 작고, 수직선에서 두 결과 사이의 거리는 처음 두 수 사이의 거리보다 짧다. 그런데 첫째 수에 곱해서 얻은 결과의 절댓값은 처음 첫째 수의 절댓값보다 크다. $x$를 분모가 $${denominator}$인 분수로 나타낼 때, 분자는?`,
        answer: -numeratorMagnitude,
        distractors: [
          numeratorMagnitude,
          -denominator,
          -upperMagnitude * denominator,
          1 - denominator,
        ],
        solution: tex`$x$가 $0$이면 두 결과가 같으므로 첫째 결과가 둘째 결과보다 작을 수 없다. $x$가 양수이면 두 결과는 모두 음수이다. 이때 $${secondMagnitude}>${firstMagnitude}$이므로 둘째 결과의 절댓값이 더 커서 둘째 결과가 더 작다. 따라서 첫째 결과가 더 작으려면 $x$는 음수여야 한다. 이때 두 결과는 모두 양수이고, 각각 $${firstMagnitude}|x|$와 $${secondMagnitude}|x|$이다.

처음에는 두 수가 원점의 양쪽에 있으므로 두 수 사이의 거리는 $${firstMagnitude}+${secondMagnitude}=${originalGap}$이다. 곱한 뒤에는 두 결과가 원점의 같은 쪽에 있으므로 두 결과 사이의 거리는 절댓값의 차인 $(${secondMagnitude}-${firstMagnitude})|x|=${magnitudeGap}|x|$이다. 이 거리가 처음보다 짧고 $${originalGap}=${magnitudeGap}\times${upperMagnitude}$이므로 $|x|<${upperMagnitude}$이다.

첫째 결과의 절댓값 $${firstMagnitude}|x|$가 처음의 절댓값 $${firstMagnitude}$보다 크므로 $|x|>1$이다. 분모가 $${denominator}$인 음의 분수에서 절댓값이 $1$보다 크고 $${upperMagnitude}$보다 작으려면 분자의 절댓값은 $${denominator}$보다 크고 $${upperMagnitude * denominator}$보다 작아야 한다. 이 조건을 만족하는 보기의 분자는 $${-numeratorMagnitude}$이다.`,
      };
    },
    solve(stem, choices) {
      const [a, b, denominator] = readNumbers(
        stem,
        /첫째 수는 \$(-\d+)\$, 둘째 수는 \$(\d+)\$이다\.[\s\S]+분모가 \$(\d+)\$/,
      );
      const valid = choices.filter((numerator) => {
        const first = a * numerator;
        const second = b * -numerator;
        return (
          first < second &&
          Math.abs(second - first) < (b - a) * denominator &&
          Math.abs(first) > Math.abs(a) * denominator
        );
      });
      return valid.length === 1 ? valid[0] : NaN;
    },
  }),
];
