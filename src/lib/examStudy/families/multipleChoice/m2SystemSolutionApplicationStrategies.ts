import { gcd } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "연립방정식의 풀이의 응용";
const tex = String.raw;

export const M2_SYSTEM_SOLUTION_APPLICATION_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "select-feasible-second-linear-reading",
    title: "두 자연수의 순서 조건으로 가능한 계산 기록 고르기",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "각 기록을 둘째 식으로 가정해 가감·대입하고, 순서쌍의 자연수 조건과 대소 조건을 함께 적용한다.",
    make(rng) {
      const [firstY, secondY] = pick(rng, [
        [3, 3],
        [5, 3],
        [5, 5],
        [7, 3],
        [7, 5],
      ] as const);
      const x = intBetween(rng, 15, 22);
      const y = intBetween(rng, 4, 8);
      const total = 2 * x + firstY * y;
      const answer = 4 * x + secondY * y;
      const leftY = 2 * firstY - secondY;
      const steps = Math.ceil((x - y) / (firstY + 2));
      const reversedX = x - firstY * steps;
      const reversedY = y + 2 * steps;
      const reverse = 4 * reversedX + secondY * reversedY;
      return {
        parameters: { total, firstY, secondY },
        stem: tex`두 자연수 $x,y$는 $x>y$를 만족한다. 두 수로 계산한 기록 중 $2x+${firstY}y=${total}$은 남아 있지만 $4x+${secondY}y$의 계산 결과는 지워졌다. 보기 중 지워진 계산 결과로 가능한 것은?`,
        answer,
        distractors: [answer - 1, answer + 1, answer - leftY, reverse],
        solution: tex`지워진 계산 결과를 $r$이라 하면 두 식은 $2x+${firstY}y=${total}$, $4x+${secondY}y=r$이다. 첫 식의 두 배에서 둘째 식을 빼면 $${leftY}y=${2 * total}-r$이다. 따라서 $y=(${2 * total}-r)\div${leftY}$이고, 이를 첫 식에 대입하면 $x=(${total}-${firstY}y)\div2$이다.

$r=${answer - 1}$ 또는 $r=${answer + 1}$이면 $${leftY}y$의 값이 각각 $${leftY * y + 1}$, $${leftY * y - 1}$이다. 둘 다 $${leftY}$의 배수가 아니므로 $y$는 자연수가 아니다. $r=${answer - leftY}$이면 $${leftY}y=${leftY * (y + 1)}$에서 $y=${y + 1}$이지만, $x=(${total}-${firstY}\times${y + 1})\div2=\dfrac{${2 * x - firstY}}{2}$이므로 $x$가 자연수가 아니다.

$r=${reverse}$이면 $y=${leftY * reversedY}\div${leftY}=${reversedY}$이고 $x=(${total}-${firstY}\times${reversedY})\div2=${reversedX}$여서 $x>y$를 만족하지 않는다. $r=${answer}$이면 $y=${leftY * y}\div${leftY}=${y}$, $x=(${total}-${firstY}\times${y})\div2=${x}$이다. 두 값은 자연수이고 $${x}>${y}$이므로 가능한 계산 결과는 $${answer}$이다.`,
      };
    },
    solve(stem, choices) {
      const [firstY, total, secondY] = readNumbers(
        stem,
        /2x\+(\d+)y=(\d+).*4x\+(\d+)y/,
      );
      const feasible = new Set<number>();
      for (let x = 2; 2 * x < total; x++) {
        const y = (total - 2 * x) / firstY;
        if (Number.isInteger(y) && y > 0 && x > y) {
          feasible.add(4 * x + secondY * y);
        }
      }
      const matches = choices.filter((value) => feasible.has(value));
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "choose-elimination-under-multiplier-limit",
    title: "제한 안에서 배수의 합이 가장 작은 가감 방법",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "두 미지수의 소거에 필요한 최소 배수를 비교하고, 제약 안에서 배수의 합이 가장 작은 연산을 골라 실행한다.",
    make(rng) {
      const e = intBetween(rng, 2, 4);
      const limit = 2 * e + intBetween(rng, 0, 1);
      const d = limit + intBetween(rng, 1, 3);
      const a = pick(
        rng,
        [1, 2].filter((value) => gcd(value, d) === 1),
      );
      const firstB = d + a - e + 1;
      const b = pick(
        rng,
        [firstB, firstB + 1, firstB + 2, firstB + 3].filter(
          (value) => gcd(value, e) === 1,
        ),
      );
      const x = intBetween(rng, 4, 9);
      const y = intBetween(rng, 2, 7);
      const firstX = 2 * a;
      const secondX = 2 * d;
      const firstRhs = firstX * x + b * y;
      const secondRhs = secondX * x - e * y;
      const answer = e * firstX + b * secondX;
      return {
        parameters: { firstX, b, firstRhs, secondX, e, secondRhs, limit },
        stem: tex`연립방정식의 첫째 식은 $${firstX}x+${b}y=${firstRhs}$이고 둘째 식은 $${secondX}x-${e}y=${secondRhs}$이다. 각 식의 양변에 자연수를 곱한 뒤, 두 식의 양변을 더하거나 빼서 미지수 하나를 없앤다. 첫째 식에 곱하는 수는 $${limit}$ 이하여야 한다. 이 제한을 지키면서 두 식에 곱하는 수의 합을 가장 작게 할 때, 얻은 일차방정식에서 남은 미지수의 계수의 절댓값은?`,
        answer,
        distractors: [
          d * b + a * e,
          answer * 2,
          b * secondX - e * firstX,
          firstX + secondX,
        ],
        solution: tex`$x$를 없애려면 두 $x$의 계수를 같게 만든 뒤 두 식을 빼야 한다. $${firstX}=2\times${a}$, $${secondX}=2\times${d}$이고 두 계수를 각각 $2$로 나눈 수는 서로소이므로 계수의 최소공배수는 $${2 * a * d}$이다. 이에 필요한 첫째 식의 배수는 $${2 * a * d}\div${firstX}=${d}$이다. $${d}>${limit}$이므로 이 방법은 제한을 지킬 수 없다.

$y$를 없애려면 두 $y$의 계수의 절댓값을 같게 만들어 두 식을 더한다. 계수의 절댓값이 서로소이므로 최소공배수는 $${b}\times${e}=${b * e}$이다. 따라서 첫째 식에 곱하는 수는 $${b * e}\div${b}=${e}$이고, 둘째 식에 곱하는 수는 $${b * e}\div${e}=${b}$이다. $${e}\leq${limit}$이므로 제한을 지킨다. 더 큰 공배수를 쓰면 두 배수가 함께 커지므로 두 배수의 합도 커진다.

이 배수를 적용한 두 식은 $${e * firstX}x+${e * b}y=${e * firstRhs}$, $${b * secondX}x-${b * e}y=${b * secondRhs}$이다. 두 식을 더하면 $(${e * firstX}+${b * secondX})x=${e * firstRhs}+${b * secondRhs}$, 즉 $${answer}x=${e * firstRhs + b * secondRhs}$이다. 따라서 남은 미지수의 계수의 절댓값은 $${answer}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, x, y, limit] = readNumbers(
        stem,
        /\$(\d+)x\+(\d+)y=\d+\$이고 둘째 식은 \$(\d+)x-(\d+)y=\d+\$.*곱하는 수는 \$(\d+)\$ 이하/,
      );
      const candidates: { cost: number; coefficient: number }[] = [];
      for (let first = 1; first <= limit; first++) {
        const secondForX = (first * a) / x;
        if (Number.isInteger(secondForX)) {
          candidates.push({
            cost: first + secondForX,
            coefficient: first * b + secondForX * y,
          });
        }
        const secondForY = (first * b) / y;
        if (Number.isInteger(secondForY)) {
          candidates.push({
            cost: first + secondForY,
            coefficient: first * a + secondForY * x,
          });
        }
      }
      const cost = Math.min(...candidates.map((candidate) => candidate.cost));
      const results = candidates.filter((candidate) => candidate.cost === cost);
      return results.length === 1 ? results[0].coefficient : NaN;
    },
  }),
];
