import { gcd, lcm } from "@/lib/elementary/math";
import { pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "순환소수를 포함한 식의 계산";
const tex = String.raw;
const digits = [1, 2, 3, 4, 5, 6, 7, 8];
const lengths = digits.flatMap((recurring) =>
  digits.flatMap((prefix) =>
    digits.flatMap((repeated) => {
      const first = 10 * recurring;
      const second = 9 * prefix + repeated;
      const divisor = gcd(first, second);
      // Keep the second length's first digit outside the repetition, and
      // both reduced terms above one with a nontrivial common factor.
      return prefix !== repeated &&
        divisor > 1 &&
        first > divisor &&
        second > divisor
        ? [{ recurring, prefix, repeated, first, second, divisor }]
        : [];
    }),
  ),
);

// These cases give two different positive integer contributions to the
// common result, so both omission errors make plausible numeric choices.
const adjustments = [
  { gap: 12, add: 5, subtract: 2 },
  { gap: 12, add: 5, subtract: 4 },
  { gap: 14, add: 5, subtract: 2 },
  { gap: 14, add: 5, subtract: 3 },
  { gap: 15, add: 4, subtract: 1 },
  { gap: 16, add: 5, subtract: 2 },
  { gap: 16, add: 5, subtract: 3 },
  { gap: 16, add: 5, subtract: 4 },
];

export const M2_REPEATING_OPERATION_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "least-repeating-decimal-piece-count-for-equal-length",
    title: "순환소수 길이의 두 줄을 같게 만드는 최소 조각 수",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "반복 시작이 다른 두 길이를 분수로 바꾸고, 전체 길이가 같을 때 조각 수가 서로소인 두 수의 같은 배수임을 찾는다.",
    make(rng) {
      const { recurring, prefix, repeated, first, second, divisor } = pick(
        rng,
        lengths,
      );
      const p = first / divisor;
      const q = second / divisor;
      const answer = p + q;
      return {
        parameters: { recurring, prefix, repeated },
        stem: tex`가 조각 하나의 길이는 $0.\overline{${recurring}}\,\mathrm{cm}$이고, 나 조각 하나의 길이는 $0.${prefix}\overline{${repeated}}\,\mathrm{cm}$이다. 가 조각만 이어 붙인 줄과 나 조각만 이어 붙인 줄을 만든다. 각 줄에는 조각을 한 개 이상 쓰고, 조각은 자르거나 겹치지 않는다. 두 줄의 길이가 같을 때, 두 줄에 사용한 조각 수의 합의 최솟값은?`,
        answer,
        distractors: [p, q, p * q, first + second],
        solution: tex`가 조각 하나의 길이를 $A$라 하면 $10A$와 $A$의 소수 부분이 같다. 따라서 $10A-A=${recurring}$이므로 $A=\dfrac{${recurring}}{9}=\dfrac{${first}}{90}$이다. 나 조각 하나의 길이를 $B$라 하면 $100B$와 $10B$의 소수 부분이 같다. 따라서 $100B-10B=${10 * prefix + repeated}-${prefix}=${second}$이므로 $B=\dfrac{${second}}{90}$이다.

가 조각이 $m$개, 나 조각이 $n$개라면 두 줄의 길이는 각각 $\dfrac{${first}m}{90}$과 $\dfrac{${second}n}{90}$이다. 두 길이가 같으므로 $${first}m=${second}n$이다. 두 계수의 최대공약수 $${divisor}$로 양변을 나누면 $${p}m=${q}n$이 된다.

$${p}$와 $${q}$는 서로소이다. 따라서 $m$은 $${q}$의 배수, $n$은 $${p}$의 배수이고, 등식이 성립하려면 배수의 횟수가 서로 같아야 한다. 두 조각 수는 모두 양의 정수이므로 각각 $${q}$와 $${p}$일 때 합이 가장 작다. 그 합은 $${q}+${p}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [recurring, prefix, repeated] = readNumbers(
        stem,
        /0\.\\overline\{(\d)\}.*0\.(\d)\\overline\{(\d)\}/,
      );
      const first = 10 * recurring;
      const second = 9 * prefix + repeated;
      // The equal length is a common multiple in units of 1/90 cm.
      const commonLength = lcm(first, second);
      return commonLength / first + commonLength / second;
    },
  }),
  nativeNumericChoice({
    key: "equal-output-after-two-decimal-adjustments-and-quotients",
    title: "같은 수에서 시작한 두 순환소수 계산의 공통 결과",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "서로 다른 곱셈·덧셈으로 공통 결과를 되돌려 같은 처음 수를 나타내고, 두 식의 차에서 공통 결과를 정한다.",
    make(rng) {
      const { gap, add, subtract } = pick(rng, adjustments);
      const addScaled = gap * add;
      const subtractScaled = gap * subtract;
      const addDigit = addScaled / 10;
      const subtractPrefix = Math.floor(subtractScaled / 9);
      const subtractDigit = subtractScaled % 9;
      const smaller = pick(
        rng,
        digits.slice(0, 6).filter((n) => (10 * n + gap) % 9 !== 0),
      );
      const smallerScaled = 10 * smaller;
      const largerScaled = smallerScaled + gap;
      const largerPrefix = Math.floor(largerScaled / 9);
      const largerDigit = largerScaled % 9;
      const answer = add + subtract;
      const sum = addScaled + subtractScaled;
      return {
        parameters: {
          addDigit,
          subtractPrefix,
          subtractDigit,
          smaller,
          largerPrefix,
          largerDigit,
        },
        stem: tex`두 계산은 같은 수 $x$에서 시작하고 결과는 서로 같다. 가는 $x$에 $0.\overline{${addDigit}}$을 더한 결과를 $0.${largerPrefix}\overline{${largerDigit}}$로 나눈다. 나는 $x$에서 $0.${subtractPrefix}\overline{${subtractDigit}}$을 뺀 결과를 $0.\overline{${smaller}}$로 나눈다. 두 계산의 공통 결과는?`,
        answer,
        distractors: [add, subtract, add - subtract, gap],
        solution: tex`한 자리 순환소수는 $10$배 한 식에서 처음 식을 빼면 순환 부분이 사라진다. 따라서 $0.\overline{${addDigit}}=\dfrac{${addDigit}}{9}=\dfrac{${addScaled}}{90}$이고, $0.\overline{${smaller}}=\dfrac{${smaller}}{9}=\dfrac{${smallerScaled}}{90}$이다. 반복되지 않는 첫 자리가 있는 두 수는 $100$배 한 식에서 $10$배 한 식을 뺀다. $0.${largerPrefix}\overline{${largerDigit}}$에서는 정수 부분의 차가 $${10 * largerPrefix + largerDigit}-${largerPrefix}=${largerScaled}$이고, $0.${subtractPrefix}\overline{${subtractDigit}}$에서는 $${10 * subtractPrefix + subtractDigit}-${subtractPrefix}=${subtractScaled}$이다. 따라서 두 수는 각각 $\dfrac{${largerScaled}}{90}$과 $\dfrac{${subtractScaled}}{90}$이다.

두 계산의 공통 결과를 $y$라 하자. 가의 계산을 거꾸로 되돌리면 먼저 나눈 수를 곱한 뒤 처음에 더한 수를 빼므로 $x=\dfrac{${largerScaled}}{90}y-\dfrac{${addScaled}}{90}$이다. 나의 계산을 되돌릴 때는 나눈 수를 곱한 뒤 처음에 뺀 수를 더하므로 $x=\dfrac{${smallerScaled}}{90}y+\dfrac{${subtractScaled}}{90}$이다.

같은 $x$를 나타낸 두 식을 같게 놓고 양변에 $90$을 곱하면 $${largerScaled}y-${addScaled}=${smallerScaled}y+${subtractScaled}$이다. 따라서 $${gap}y=${addScaled}+${subtractScaled}=${sum}$이므로 공통 결과는 $y=${sum}\div${gap}=${answer}$이다.`,
      };
    },
    solve(stem, choices) {
      const [
        addDigit,
        largerPrefix,
        largerDigit,
        subtractPrefix,
        subtractDigit,
        smaller,
      ] = readNumbers(
        stem,
        /0\.\\overline\{(\d)\}.*0\.(\d)\\overline\{(\d)\}.*0\.(\d)\\overline\{(\d)\}.*0\.\\overline\{(\d)\}/,
      );
      const secondDivisor = 10 * smaller;
      const subtract = 9 * subtractPrefix + subtractDigit;
      const firstDivisor = 9 * largerPrefix + largerDigit;
      const add = 10 * addDigit;
      // Carry a prospective result backwards through the second calculation,
      // then apply the first calculation to the reconstructed input.
      const correct = choices.filter((result) => {
        const input = result * secondDivisor + subtract;
        return input + add === result * firstDivisor;
      });
      return correct.length === 1 ? correct[0] : NaN;
    },
  }),
];
