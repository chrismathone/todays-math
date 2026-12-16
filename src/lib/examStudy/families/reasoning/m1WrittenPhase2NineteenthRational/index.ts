import { list, mark, medium } from "../m1Medium/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase } from "../types";

type Givens = {
  numerators: readonly number[];
  denominators: readonly number[];
};
type Fraction = readonly [numerator: number, denominator: number];
const id = "reasoning-m1-phase2-one-noninteger-denominator-assignment";
const tex = String.raw;

function statement({ numerators, denominators }: Givens) {
  return reasoningJosa(
    `다섯 분수의 분자에 ${list(numerators)}가 하나씩 적혀 있고, 분모는 모두 비어 있다. 분모 칸에 ${list(denominators)}를 각각 한 번씩 적는다. 완성한 다섯 분수 중 음의 정수와 양의 정수가 각각 두 개일 때, 정수가 아닌 분수로 적힐 수 있는 것을 모두 구하고 그 이유를 설명하시오. 답은 약분하지 않고 적으시오.`,
  );
}

function display([n, d]: Fraction) {
  return tex`$\frac{${n}}{${d}}$`;
}

function answerOf(fractions: readonly Fraction[]) {
  return [...fractions]
    .sort(([n, d], [otherN, otherD]) => n - otherN || d - otherD)
    .map(display)
    .join(", ");
}

function caseOf(
  numerators: readonly number[],
  denominators: readonly number[],
): ReasoningCase {
  const givens = { numerators, denominators };
  const small = denominators.slice(0, 2);
  const large = denominators.slice(2);
  const support = large.map((d) => numerators.filter((n) => n % d === 0));
  const sharedNumerators = [...new Set(support.flat())];
  const [first, second] = sharedNumerators;
  const outside = numerators.filter((n) => !sharedNumerators.includes(n));
  const [a, b] = small;
  if (
    sharedNumerators.length !== 2 ||
    support.some((row) => row.length === 0)
  ) {
    throw new Error("큰 분모 세 개의 정수 분자 후보를 확인해야 합니다.");
  }

  const exceptionDenominators = large.filter((_, i) => {
    const [left, right] = support.filter((_, j) => j !== i);
    return (
      (left.includes(first) && right.includes(second)) ||
      (left.includes(second) && right.includes(first))
    );
  });
  const exceptionNumerators = outside.filter((n) => {
    if (n < 0) return false;
    const [left, right] = outside.filter((m) => m !== n);
    return (
      (left % a === 0 && right % b === 0) || (left % b === 0 && right % a === 0)
    );
  });
  const answer = answerOf(
    exceptionNumerators.flatMap((n) =>
      exceptionDenominators.map((d): Fraction => [n, d]),
    ),
  );

  const largeChecks = large.map((d, i) => {
    const [left, right] = large.filter((_, j) => j !== i);
    const [leftSupport, rightSupport] = support.filter((_, j) => j !== i);
    if (!exceptionDenominators.includes(d)) {
      return `$${d}$를 빼면 $${left}$, $${right}$가 모두 분자 $${leftSupport[0]}$에서만 정수가 되므로 둘을 함께 쓸 수 없다.`;
    }
    const firstMatch =
      leftSupport.includes(first) && rightSupport.includes(second)
        ? first
        : second;
    const secondMatch = firstMatch === first ? second : first;
    return `$${d}$를 빼면 $${left}$, $${right}$를 각각 분자 $${firstMatch}$, $${secondMatch}$에 써서 두 정수를 만들 수 있다.`;
  });
  const smallChecks = outside
    .filter((n) => n > 0)
    .map((n) => {
      const [left, right] = outside.filter((m) => m !== n);
      if (!exceptionNumerators.includes(n)) {
        return `분자 $${n}$을 남기면 분자 $${left}$, $${right}$에 $${a}$, $${b}$를 어느 순서로 써도 두 수를 모두 정수로 만들 수 없다.`;
      }
      const ordered = left % a === 0 && right % b === 0 ? small : [b, a];
      return `분자 $${n}$을 남기면 분자 $${left}$, $${right}$에 각각 $${ordered[0]}$, $${ordered[1]}$를 써서 두 정수를 만들 수 있다.`;
    });

  return {
    parameters: givens,
    branch: `남는 분자 ${exceptionNumerators.length}개, 분모 ${exceptionDenominators.length}개`,
    content: statement(givens),
    answer,
    steps: [
      "분모는 모두 자연수이므로 완성한 분수의 부호는 분자의 부호와 같다. 음의 분수 두 개와 양의 분수 세 개 가운데 음의 분수는 모두 정수이고 양의 분수는 두 개만 정수여야 한다. 따라서 정수가 아닌 분수는 양의 분수 한 개이다. 분자가 음수일 때에는 부호를 떼고, 분모가 분자를 나누어떨어지게 하는 경우를 찾으면 정수가 되는 짝을 알 수 있다.",
      `가장 큰 분모 세 개부터 살펴본다. ${large.map((d, i) => `분모 $${d}$로 정수를 만드는 분자는 ${list(support[i])}이다.`).join(" ")} 이 분모 세 개로 정수를 만들 수 있는 분자는 ${list(sharedNumerators)}뿐이다. 분자 하나에 분모를 하나만 적으므로 이 분모 세 개 중 둘은 그 두 분자에 쓰이고 나머지 하나는 정수가 아닌 분수에 쓰인다.`,
      `${largeChecks.join(" ")} 따라서 정수가 아닌 분수에 쓸 수 있는 분모는 ${list(exceptionDenominators)}이다.`,
      `두 정수가 된 분자를 빼면 남은 분자는 ${list(outside)}이다. 이 중 양의 분자 하나를 남기고, 다른 두 분자에 작은 분모 ${list(small)}를 하나씩 써서 모두 정수가 되는지 확인한다. ${smallChecks.join(" ")} 따라서 정수가 아닌 분수에 남길 수 있는 분자는 ${list(exceptionNumerators)}이다.`,
      `큰 분모 두 개로 만드는 정수와 작은 분모 두 개로 만드는 정수는 서로 다른 분자를 쓴다. 남길 수 있는 분자와 분모를 어느 쪽에서 하나씩 골라도 그 밖의 네 칸에서 두 음의 정수와 두 양의 정수를 만들 수 있다. 남긴 분자는 큰 분모로 나누어떨어지지 않으므로 약분하기 전의 가능한 분수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        "분모가 양수여서 분자의 부호로 분수의 부호가 정해지고, 정수가 아닌 분수는 양의 분수 한 개임을 설명했다. 분모가 분자를 나누어떨어지게 하는지를 정수 판정 기준으로 삼았다.",
        "유일한 비정수가 양수임을 설명했거나 정수가 되는 분자와 분모의 조건을 맞게 설명했다.",
        "음의 두 분수가 모두 음의 정수라고 정리하고, 정확히 나누어떨어지는 몫으로 네 정수를 판정했다.",
        "분자가 음수이면 분수의 값이 정수가 될 수 없다고 보았다.",
      ),
      mark(
        "큰 분모 세 개가 정수를 만들 수 있는 분자가 두 개뿐임을 설명하고, 두 분모가 서로 다른 분자와 짝을 이루는 경우를 모두 확인했다.",
        "큰 분모별로 정수가 되는 분자를 찾았으나 두 분모를 서로 다른 분자에 넣을 수 있는지 일부만 확인했다.",
        "분자마다 정수가 되는 분모를 표에 적고, 같은 분자를 두 번 쓰지 않는 두 정수의 짝을 빠짐없이 찾았다.",
        "두 분모가 각각 어느 분자에서 정수가 된다는 이유로 같은 분자에 두 분모를 모두 쓸 수 있다고 보았다.",
      ),
      mark(
        "나머지 분자에서 작은 분모 두 개로 정수를 만드는 배치를 모두 확인하고, 큰 분모 쪽과 서로 다른 분자를 사용하여 전체 배치가 가능함을 설명했다.",
        "작은 두 분모를 써서 정수 두 개를 만드는 배치를 하나 이상 맞게 찾았으나 경우를 모두 확인하거나 큰 분모 쪽 배치와 합칠 수 있음을 설명하지 않았다.",
        "각 양의 비정수 후보를 정하고 나머지 네 분자에 서로 다른 분모를 사용한 정수 배치가 있는지 표에서 확인했다.",
        "정수가 되는 분자와 분모의 짝을 찾기만 하고 남은 네 분모를 각각 한 번만 쓰는지 확인하지 않았다.",
      ),
    ],
  };
}

export const oneNonintegerDenominatorAssignment = medium({
  id,
  section: "정수와 유리수",
  directSelectionOnly: true,
  prerequisites: ["m1-01-02-c1"],
  title: "분모를 한 번씩 써서 남는 양의 분수 찾기",
  insight:
    "큰 분모 세 개가 정수를 만들 수 있는 분자는 두 개뿐이어서, 큰 분모 하나는 비정수에 쓰인다. 큰 분모 두 개와 작은 분모 두 개를 각각 겹치지 않게 쓸 수 있는지 확인하여 비정수의 분자와 분모를 정한다.",
  cases: [
    caseOf([-70, -6, 35, 8, 9], [2, 3, 5, 7, 10]),
    caseOf([-70, -4, 35, 8, 9], [2, 3, 5, 7, 10]),
    caseOf([-50, -6, 21, 8, 9], [2, 3, 5, 7, 10]),
    caseOf([-50, -4, 21, 8, 9], [2, 3, 5, 7, 10]),
    caseOf([-28, -9, 42, 10, 11], [2, 3, 4, 6, 7]),
    caseOf([-36, -10, 24, 15, 11], [2, 3, 4, 8, 9]),
    caseOf([-40, -6, 27, 14, 21], [2, 3, 5, 8, 9]),
    caseOf([-35, -12, 20, 9, 16], [3, 4, 5, 7, 10]),
  ],
  solve(content, figure) {
    const numbers = [...content.matchAll(/\$(-?\d+)\$/gu)].map(([, n]) =>
      Number(n),
    );
    const numerators = numbers.slice(0, 5);
    const denominators = numbers.slice(5);
    if (
      figure !== undefined ||
      numbers.length !== 10 ||
      numerators.some((n) => !Number.isSafeInteger(n) || n === 0) ||
      denominators.some((d) => !Number.isSafeInteger(d) || d < 1) ||
      content !== statement({ numerators, denominators })
    ) {
      throw new Error("인쇄된 분자와 분모의 조건을 확인해야 합니다.");
    }
    const answers = new Map<string, Fraction>();
    function assign(used: readonly number[], remaining: readonly number[]) {
      if (remaining.length) {
        remaining.forEach((d, i) =>
          assign(
            [...used, d],
            remaining.filter((_, j) => i !== j),
          ),
        );
        return;
      }
      const values = numerators.map((n, i) => n / used[i]);
      const integers = values.filter(Number.isInteger);
      if (
        integers.filter((n) => n < 0).length !== 2 ||
        integers.filter((n) => n > 0).length !== 2
      )
        return;
      const index = values.findIndex((n) => !Number.isInteger(n));
      const fraction = [numerators[index], used[index]] as const;
      answers.set(display(fraction), fraction);
    }
    assign([], denominators);
    return answerOf([...answers.values()]);
  },
  methodEvidence() {
    return [
      ["나누어떨어지게", "양의 분수 한 개"],
      ["분모 세 개", "서로 다른 분자"],
      ["작은 분모", "서로 다른 분자"],
    ];
  },
});

export const m1WrittenPhase2NineteenthRationalFamilies = [
  oneNonintegerDenominatorAssignment,
];
