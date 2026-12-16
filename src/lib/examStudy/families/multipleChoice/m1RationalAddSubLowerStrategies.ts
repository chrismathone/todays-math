import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "유리수의 덧셈과 뺄셈";

function fraction(numerator: number, denominator: number) {
  return tex`${numerator < 0 ? "-" : ""}\dfrac{${Math.abs(numerator)}}{${denominator}}`;
}

export const M1_RATIONAL_ADD_SUB_LOWER_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "overlap-subtotal-from-signed-total",
    title: "겹치는 두 기간의 변화량 합에서 공통 기간 복원",
    grade: "중1",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "두 기간의 합을 더하면 공통 기간의 변화량이 한 번 더 들어간다. 전체 변화량의 부호를 높이의 대소로 판단하고 두 집계에서 빼면 공통 부분을 복원할 수 있다.",
    make(rng) {
      const denominator = intBetween(rng, 3, 9);
      const commonDrop = intBetween(rng, 2, 7);
      const wholeDrop = commonDrop + intBetween(rng, 2, 7);
      const early = intBetween(rng, 4, 16);
      const lateDrop = early + wholeDrop + commonDrop;
      const fractionWithDenominator = (n: number) => fraction(n, denominator);
      return {
        parameters: { denominator, early, lateDrop, wholeDrop },
        stem: tex`수조의 수위를 매일 같은 시각에 재었다. 전날보다 높으면 변화량을 양수로, 낮으면 음수로 기록했다. 첫째 날부터 넷째 날까지 기록한 변화량의 합은 $${fractionWithDenominator(early)}\,\mathrm{m}$이고, 셋째 날부터 여섯째 날까지 기록한 변화량의 합은 $${fractionWithDenominator(-lateDrop)}\,\mathrm{m}$이다.

여섯째 날에 잰 수위는 기록을 시작하기 전날에 잰 수위보다 $${fractionWithDenominator(wholeDrop)}\,\mathrm{m}$ 낮았다. 셋째 날과 넷째 날의 변화량의 합을 분모가 $${denominator}$인 분수로 나타낼 때, 분자는?`,
        answer: -commonDrop,
        distractors: [
          commonDrop,
          -wholeDrop - commonDrop,
          -2 * wholeDrop - commonDrop,
          -wholeDrop,
        ],
        solution: tex`기록 첫날의 변화량은 기록을 시작하기 전날과 비교한 값이다. 여섯째 날의 수위가 기록 시작 전날보다 낮았으므로, 여섯 날 전체 변화량의 합은 $${fractionWithDenominator(-wholeDrop)}\,\mathrm{m}$이다.

두 기간의 변화량을 더하면 첫째 날부터 여섯째 날까지의 변화량이 모두 들어간다. 이때 셋째 날과 넷째 날의 변화량은 두 기간에 모두 들어 있어 두 번씩 더해진다. 따라서 두 기간의 합에서 전체 변화량을 빼면 셋째 날과 넷째 날의 변화량의 합이 한 번 남는다.

분모가 모두 $${denominator}$이므로 분자끼리 계산하면 $${early}+(-${lateDrop})-(-${wholeDrop})=${-commonDrop}$이다. 따라서 분자는 $${-commonDrop}$이다.`,
      };
    },
    solve(stem, choices) {
      const [early, d1, lateDrop, d2, wholeDrop, d3, answerDenominator] =
        readNumbers(
          stem,
          /합은 \$\\dfrac\{(\d+)\}\{(\d+)\}\\,\\mathrm\{m\}\$이고, 셋째 날부터 여섯째 날까지 기록한 변화량의 합은 \$-\\dfrac\{(\d+)\}\{(\d+)\}\\,\\mathrm\{m\}\$이다\.[\s\S]+수위보다 \$\\dfrac\{(\d+)\}\{(\d+)\}\\,\\mathrm\{m\}\$ 낮았다.*분모가 \$(\d+)\$/,
        );
      if (d1 !== d2 || d2 !== d3 || d3 !== answerDenominator) return NaN;
      // Recover only the two disjoint parts, then reconstruct the entire record.
      const valid = choices.filter((common) => {
        const firstTwo = early - common;
        const lastTwo = -lateDrop - common;
        return firstTwo + common + lastTwo === -wholeDrop;
      });
      return valid.length === 1 ? valid[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "negative-subtotal-from-magnitude-and-signed-sums",
    title: "절댓값의 합과 실제 합에서 음수의 합 복원",
    grade: "중1",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "절댓값을 더하면 음수 부분은 그 크기만큼 더해지고, 실제 합에서는 같은 크기만큼 빠진다. 두 합의 차가 음수 부분의 크기의 두 배가 된다는 점으로 음수의 합을 복원한다.",
    make(rng) {
      const denominator = intBetween(rng, 4, 11);
      const decrease = intBetween(rng, 3, 12);
      const remaining = decrease + intBetween(rng, 2, 8);
      const increase = remaining + decrease;
      const magnitudeTotal = increase + decrease;
      const show = (n: number) => fraction(n, denominator);
      return {
        parameters: { denominator, remaining, magnitudeTotal },
        stem: tex`양수와 음수가 섞인 수 목록을 두 방법으로 더했다. 각 수의 절댓값을 더한 값은 $${show(magnitudeTotal)}$이다. 목록에 적힌 부호 그대로 수를 더한 값은 양수이고, 그 절댓값은 $${show(remaining)}$이다. 목록에서 음수만 골라 더한 값을 분모가 $${denominator}$인 분수로 나타낼 때, 분자는?`,
        answer: -decrease,
        distractors: [decrease, -2 * decrease, -increase, -magnitudeTotal],
        solution: tex`음수를 더하면 그 절댓값만큼 합이 줄어들지만, 그 수의 절댓값을 더하면 오히려 그만큼 합이 늘어난다. 양수는 어느 방법으로 더해도 그대로이다. 따라서 두 결과의 차는 음수들의 절댓값을 더한 값의 두 배이다.

부호 그대로 더한 값은 양수이므로 $${show(remaining)}$이다. 각 수의 절댓값을 더한 값에서 이를 빼면 $${show(magnitudeTotal)}-${show(remaining)}=${show(2 * decrease)}$이다. 그 절반인 $${show(decrease)}$가 음수들의 절댓값을 더한 값이다.

음수만 골라 더한 값은 $${show(-decrease)}$이므로 분자는 $${-decrease}$이다.`,
      };
    },
    solve(stem) {
      const [magnitude, d1, remaining, d2, answerDenominator] = readNumbers(
        stem,
        /절댓값을 더한 값은 \$\\dfrac\{(\d+)\}\{(\d+)\}\$이다\. 목록에 적힌 부호 그대로 수를 더한 값은 양수이고, 그 절댓값은 \$\\dfrac\{(\d+)\}\{(\d+)\}\$이다\..*분모가 \$(\d+)\$/,
      );
      if (d1 !== d2 || d2 !== answerDenominator) return NaN;
      for (let positive = 1; positive < magnitude; positive++) {
        const negativeMagnitude = magnitude - positive;
        if (positive - negativeMagnitude === remaining)
          return -negativeMagnitude;
      }
      return NaN;
    },
  }),
];
