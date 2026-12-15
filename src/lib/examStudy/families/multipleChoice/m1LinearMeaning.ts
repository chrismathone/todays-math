import { intBetween, pick } from "@/lib/elementary/rng";
import { shuffle } from "@/lib/middle/m1Shared";
import { nativeNumericChoice, readNumbers } from "./shared";

const lower = 2;
const upper = 18;
const constants = Array.from(
  { length: upper - lower + 1 },
  (_, i) => lower + i,
);

function factorsInRange(product: number) {
  return constants.flatMap((a) => {
    const b = product / a;
    return Number.isInteger(b) && a <= b && b <= upper ? [[a, b] as const] : [];
  });
}

const coefficientCases = constants.flatMap((a) =>
  constants.flatMap((b) => {
    if (a === b) return [];
    const productFactors = new Set(factorsInRange(a * b).flat());
    const alternativesFromProduct = constants.filter(
      (value) => value !== a && value !== b && productFactors.has(value),
    );
    const alternativesFromGap = constants.filter(
      (value) =>
        value !== a && value + b - a >= lower && value + b - a <= upper,
    );
    if (!alternativesFromProduct.length || !alternativesFromGap.length)
      return [];
    const wrong = [
      ...new Set([
        b,
        alternativesFromProduct[0],
        ...alternativesFromGap,
        ...alternativesFromProduct,
      ]),
    ];
    return wrong.length >= 4 ? [{ a, b, wrong }] : [];
  }),
);

type LinearTerm = { coefficient: number; constant: number };

function printed({ coefficient, constant }: LinearTerm) {
  return `${coefficient}x${constant > 0 ? "+" + constant : constant < 0 ? constant : ""}`;
}

function sameExpressionPairs(
  constantsInGroup: readonly number[],
  change: number,
) {
  return constantsInGroup.flatMap((first) =>
    constantsInGroup.includes(first + change)
      ? [[first, first + change] as const]
      : [],
  );
}

function explainGroup(
  coefficient: number,
  constantsInGroup: readonly number[],
  change: number,
) {
  const after = constantsInGroup.map((constant) => constant + change);
  const pairs = sameExpressionPairs(constantsInGroup, change).map(
    ([first, second]) => String.raw`$(${first}, ${second})$`,
  );
  return `$x$의 계수가 $${coefficient}$인 세 식의 상수항은 $${constantsInGroup.join(", ")}$이다. 첫 식으로 골랐을 때 바뀐 상수항을 차례대로 쓰면 $${after.join(", ")}$이다. 바꾸기 전 첫 식과 둘째 식의 상수항을 순서대로 적으면 가능한 짝은 ${pairs.join(", ")}이다.`;
}

export const M1_LINEAR_MEANING_MCQ = [
  nativeNumericChoice({
    key: "recover-coefficient-after-swapping-with-constant",
    title: "계수와 상수항을 바꾼 기록에서 처음 계수 복원",
    grade: "중1",
    section: "일차식의 뜻Ⅰ",
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "같은 수를 넣은 두 기록의 차에서 계수와 상수항의 차를 읽고, 곱이 정해진 자연수 짝을 판별한다.",
    make(rng) {
      const { a, b, wrong } = pick(rng, coefficientCases);
      const at = pick(rng, [-4, -3, -2, -1, 3, 4]);
      const product = a * b;
      const multiplier = at - 1;
      const gap = b - a;
      const difference = multiplier * gap;
      const pairs = factorsInRange(product);
      const differences = pairs.map(([first, second]) => second - first);
      const atText = at < 0 ? `(${at})` : String(at);
      const multiplierText =
        multiplier < 0 ? `(${multiplier})` : String(multiplier);
      return {
        parameters: { at, product, difference },
        stem: `일차식 $ax+b$의 $x$의 계수 $a$와 상수항 $b$는 모두 $2$ 이상 $18$ 이하의 자연수이고, 그 곱은 $${product}$이다. 이 식에서 계수와 상수항을 서로 바꾸어 두 번째 식을 만들었다. 두 식에 각각 $x=${at}$를 넣고 바꾼 식의 값에서 처음 식의 값을 빼니 $${difference}$이다. 처음 식에서 $x$의 계수는?`,
        answer: a,
        distractors: [wrong[0]!, wrong[1]!, wrong[2]!, wrong[3]!],
        solution: String.raw`$x=${at}$를 넣었을 때 처음 식의 값은 $${atText}a+b$, 바꾼 식의 값은 $${atText}b+a$이다. 바꾼 식의 값에서 처음 식의 값을 빼면 $${atText}b+a-(${atText}a+b)=${multiplierText}(b-a)$이다. 이 차가 $${difference}$이므로 $b-a=${difference}\div ${multiplierText}=${gap}$이다.

두 수의 곱이 $${product}$이고 두 수 모두 $2$ 이상 $18$ 이하이므로, 작은 수부터 적은 짝은 ${pairs.map(([first, second]) => `$(${first}, ${second})$`).join(", ")}이다. 각 짝에서 큰 수에서 작은 수를 빼면 차례로 $${differences.join(", ")}$이다. 이 중 차가 $${Math.abs(gap)}$인 짝에서 $b-a=${gap}$이 되게 순서를 정하면 $(a,b)=(${a}, ${b})$이다. 따라서 처음 식에서 $x$의 계수는 $${a}$이다.`,
      };
    },
    solve(stem) {
      const [min, max, product, at, difference] = readNumbers(
        stem,
        /모두 \$(\d+)\$ 이상 \$(\d+)\$ 이하의 자연수이고, 그 곱은 \$(\d+)\$이다\..*\$x=(-?\d+)\$를 넣고 바꾼 식의 값에서 처음 식의 값을 빼니 \$(-?\d+)\$/,
      );
      const matches: number[] = [];
      for (let a = min; a <= max; a++) {
        for (let b = min; b <= max; b++) {
          const original = a * at + b;
          const swapped = b * at + a;
          if (a * b === product && swapped - original === difference)
            matches.push(a);
        }
      }
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "count-identical-linear-expressions-after-one-shift",
    title: "한 식의 대입값만 바꿔 항상 같아지는 일차식 짝 세기",
    grade: "중1",
    section: "일차식의 뜻Ⅰ",
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "한 식에만 대입값을 바꿨을 때 유지되는 계수와 달라지는 상수항을 분리하고, 항상 같은 두 값이 되는 순서 있는 짝을 찾는다.",
    make(rng) {
      const positive = intBetween(rng, 2, 6);
      const negative = -intBetween(rng, 2, 7);
      const shift = intBetween(rng, 2, 5);
      const start = intBetween(rng, -17, 18);
      const rise = positive * shift;
      const fall = negative * shift;
      const secondStart = start + rise;
      const up = [start, secondStart, start + intBetween(rng, 2, 3) * rise];
      const down = [
        secondStart,
        secondStart + fall,
        secondStart + intBetween(rng, 2, 3) * fall,
      ];
      const terms = shuffle(rng, [
        ...up.map((constant) => ({ coefficient: positive, constant })),
        ...down.map((constant) => ({ coefficient: negative, constant })),
      ]);
      const answer =
        sameExpressionPairs(up, rise).length +
        sameExpressionPairs(down, fall).length;
      const constantsOnly = terms.reduce(
        (count, first, i) =>
          count +
          terms.filter(
            (second, j) =>
              j !== i &&
              second.constant === first.constant + first.coefficient * shift,
          ).length,
        0,
      );
      return {
        parameters: {
          shift,
          terms: terms.map(({ coefficient, constant }) => [
            coefficient,
            constant,
          ]),
        },
        stem: `다음 여섯 일차식 중 서로 다른 두 식을 첫 식, 둘째 식으로 고른다. 첫 식에만 $x$ 대신 $x+${shift}$를 넣고, 둘째 식에는 $x$를 그대로 넣는다. $x$에 어떤 수를 넣어도 두 식의 값이 같게 되는 짝은 몇 개인가? 첫 식과 둘째 식의 순서를 구별한다.

$${terms.map(printed).join(", ")}$`,
        answer,
        distractors: [
          12,
          constantsOnly,
          answer - 1,
          constantsOnly === 2 * answer ? answer + 1 : 2 * answer,
        ],
        solution: String.raw`첫 식의 $x$의 계수가 $a$이고 상수항이 $b$라면 $x+${shift}$를 넣은 값은 $a(x+${shift})+b=ax+(${shift}a+b)$이다. $x=0$에서 두 값이 같으려면 바꾼 첫 식의 상수항과 둘째 식의 상수항이 같아야 한다. 그 상태에서 $x=1$을 넣어도 값이 같으려면 두 식의 $x$의 계수도 같아야 한다. 반대로 두 항이 각각 같으면 어떤 수를 넣어도 값이 같다.

따라서 계수가 같은 식끼리만 비교한다. ${explainGroup(positive, up, rise)} ${explainGroup(negative, down, fall)} 괄호 안의 두 수는 고른 순서대로 적었으므로 모두 $${answer}$가지이다.`,
      };
    },
    solve(stem) {
      const [shift] = readNumbers(stem, /\$x\$ 대신 \$x\+(\d+)\$/);
      const row = /\n\n\$([^$]+)\$$/.exec(stem)?.[1];
      const terms = row?.split(", ").map((term) => {
        const [, coefficient, constant] =
          /^(-?\d+)x([+-]\d+)?$/.exec(term) ?? [];
        return (x: number) => Number(coefficient) * x + Number(constant ?? 0);
      });
      if (terms?.length !== 6) return NaN;
      let answer = 0;
      for (const first of terms) {
        for (const second of terms) {
          if (
            first !== second &&
            [-2, 3].every((x) => first(x + shift) === second(x))
          )
            answer++;
        }
      }
      return answer;
    },
  }),
];
