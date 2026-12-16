import { intBetween } from "@/lib/elementary/rng";
import { shuffle } from "@/lib/middle/m1Shared";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "문자의 사용과 식의 값";

export const M1_EXPRESSION_SUBSTITUTION_LOWER_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "compare-count-differences-under-opposite-transfers",
    title: "서로 반대 방향으로 옮기는 두 방법의 수량 차 비교",
    grade: "중1",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "한쪽에서 빠진 수만큼 다른 쪽이 늘어나므로 두 모둠 수량의 차에는 같은 이동량이 두 번 반영된다. 처음 상태가 같은 두 방법을 비교하면 처음 수량은 없어지고 이동의 효과만 남는다.",
    make(rng) {
      const outOfFirst = intBetween(rng, 2, 8);
      const intoFirst = 3 * outOfFirst + intBetween(rng, 1, 8);
      const answer = 2 * (outOfFirst + intoFirst);
      return {
        parameters: { outOfFirst, intoFirst },
        stem: tex`갑 모둠과 을 모둠은 처음에 활동 자료를 각각 $x$장, $y$장 가지고 있다. 두 방법을 각각 처음 상태에서 시작한다.

방법 가에서는 갑에서 을로 자료를 $${outOfFirst}$장 옮긴다. 방법 나에서는 을에서 갑으로 자료를 $${intoFirst}$장 옮긴다. 옮긴 뒤 갑의 장수에서 을의 장수를 뺀 값은 방법 가에서 $A$, 방법 나에서 $B$이다. $B-A$는?`,
        answer,
        distractors: [
          outOfFirst + intoFirst,
          2 * (intoFirst - outOfFirst),
          2 * outOfFirst,
          2 * intoFirst,
        ],
        solution: tex`방법 가에서 갑은 $${outOfFirst}$장 줄고 을은 $${outOfFirst}$장 늘어난다. 따라서 $A=(x-${outOfFirst})-(y+${outOfFirst})=x-y-${2 * outOfFirst}$이다.

방법 나는 같은 처음 상태에서 시작한다. 갑은 $${intoFirst}$장 늘고 을은 $${intoFirst}$장 줄므로 $B=(x+${intoFirst})-(y-${intoFirst})=x-y+${2 * intoFirst}$이다.

두 식에 공통으로 들어 있는 $x-y$는 $B-A$를 계산할 때 서로 없어진다. 방법 나에서 늘어난 차와 방법 가에서 줄어든 차의 크기를 더하면 $B-A=${2 * intoFirst}-(-${2 * outOfFirst})=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [outOfFirst, intoFirst] = readNumbers(
        stem,
        /갑에서 을로 자료를 \$(\d+)\$장 옮긴다\. 방법 나에서는 을에서 갑으로 자료를 \$(\d+)\$장 옮긴다/,
      );
      const firstStock = outOfFirst;
      const secondStock = intoFirst;
      const differenceA = firstStock - outOfFirst - (secondStock + outOfFirst);
      const differenceB = firstStock + intoFirst - (secondStock - intoFirst);
      return differenceB - differenceA;
    },
  }),
  nativeNumericChoice({
    key: "two-thresholds-after-opposite-substitutions",
    title: "두 문자의 부호를 바꿔 대입하기 전후의 두 기준 비교",
    grade: "중1",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "같은 입력표에서 부호를 바꾸어도 제곱되는 항의 값은 유지되고 더하는 항의 부호만 바뀐다. 대입 전후의 서로 다른 두 기준을 모두 통과하는 기록을 가려낸다.",
    make(rng) {
      const base = intBetween(rng, 3, 7);
      const width = intBetween(rng, 2, 7);
      const low = base * base - width;
      const high = base * base + width;
      const inputs = shuffle(rng, [
        [base, -width - 1],
        [base, -width],
        [base - 1, -width],
        [base + 1, -width],
        [base, width + 1],
      ]).map(([magnitude, y], i) => ({
        x: intBetween(rng, 0, 1) ? -magnitude : magnitude,
        y,
        label: i + 1,
      }));
      const valid = inputs.find(
        ({ x, y }) => Math.abs(x) === base && y === -width - 1,
      )!;
      const [first, second, third, fourth] = inputs
        .filter(({ label }) => label !== valid.label)
        .map(({ label }) => label);
      const lines = inputs
        .map(
          ({ x, y, label }) =>
            `기록 ${label}에는 $x=${x}$, $y=${y}$가 적혀 있다.`,
        )
        .join("\n");
      const values = inputs
        .map(
          ({ x, y, label }) =>
            `기록 ${label}의 값은 부호를 바꾸기 전과 뒤에 각각 $${x * x + y}$, $${x * x - y}$이다.`,
        )
        .join("\n");
      return {
        parameters: { low, high, inputs: inputs.map(({ x, y }) => [x, y]) },
        stem: tex`다섯 기록에 적힌 두 수를 식 $x^2+y$에 대입한다. 그 뒤 같은 기록의 두 수를 각각 부호가 반대인 수로 바꾸어 같은 식에 다시 대입한다.

${lines}

처음 대입한 식의 값은 $${low}$보다 작고, 부호를 바꾼 뒤 대입한 식의 값은 $${high}$보다 큰 기록의 번호는?`,
        answer: valid.label,
        distractors: [first, second, third, fourth],
        solution: tex`$x$의 부호를 바꾸어도 $x^2$의 값은 같다. $y$의 부호를 바꾸면 더하는 수가 $-y$가 된다. 따라서 기록마다 $x^2+y$와 $x^2-y$의 값을 이 순서로 비교하면 된다.

${values}

첫 값이 $${low}$보다 작으면서 두 번째 값이 $${high}$보다 큰 것은 기록 $${valid.label}$이다. 어느 한 값이 기준과 같은 경우는 포함하지 않는다.`,
      };
    },
    solve(stem) {
      const inputs = [
        ...stem.matchAll(
          /기록 (\d+)에는 \$x=(-?\d+)\$, \$y=(-?\d+)\$가 적혀 있다/g,
        ),
      ];
      const [low, high] = readNumbers(
        stem,
        /처음 대입한 식의 값은 \$(\d+)\$보다 작고, 부호를 바꾼 뒤 대입한 식의 값은 \$(\d+)\$보다 큰/,
      );
      if (inputs.length !== 5) return NaN;
      const valid = inputs.filter(([, , rawX, rawY]) => {
        const x = Number(rawX);
        const y = Number(rawY);
        return x * x + y < low && -x * -x + -y > high;
      });
      return valid.length === 1 ? Number(valid[0][1]) : NaN;
    },
  }),
];
