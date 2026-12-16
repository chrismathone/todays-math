import { list, mark, medium, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

const tests = [2, 3, 5, 7];
const prompt =
  /수 카드에 적힌 수는 (\$[0-9]+\$(?:, \$[0-9]+\$)*)이다\. 사용할 수 있는 검사는 (\$[0-9]+\$(?:, \$[0-9]+\$)*) 각각에 대한 배수 검사이다\. 검사를 하나 고르면 그 수의 배수인 카드를 모두 지운다\. 합성수인 카드만 모두 지우려면 최소 몇 가지 검사가 필요한지 구하시오\. 그 개수만큼 고를 수 있는 검사 목록을 모두 쓰고, 어느 목록에서나 남는 소수도 모두 쓰시오\. 더 적은 검사로는 안 되는 이유를 설명하시오\./u;

const divides = (value: number, divisor: number) => value % divisor === 0;
const tuple = (values: readonly number[]) => `$(${values.join(",")})$`;
const sets = (groups: readonly number[][]) => groups.map(tuple).join(", ");
const answerOf = (
  minimum: number,
  groups: readonly number[][],
  primes: number[],
) =>
  `최소 $${minimum}$가지, 검사 목록 ${sets(groups)}, 남는 소수 ${list(primes)}`;

function options(tests: readonly number[]) {
  return Array.from({ length: 2 ** tests.length }, (_, mask) =>
    tests.filter((_, i) => (mask & (1 << i)) !== 0),
  );
}

function checkPage(content: string, figure?: Record<string, unknown>) {
  const [rawCards, rawTests] = read(content, figure, prompt);
  const integers = (text: string) => (text.match(/\d+/gu) ?? []).map(Number);
  const cards = integers(rawCards);
  const tests = integers(rawTests);
  const primes = cards.filter((card) => {
    for (let divisor = 2; divisor < card; divisor++) {
      if (divides(card, divisor)) return false;
    }
    return true;
  });
  const valid = options(tests).filter((group) =>
    cards.every(
      (card) =>
        group.some((test) => divides(card, test)) === !primes.includes(card),
    ),
  );
  const minimum = Math.min(...valid.map((group) => group.length));
  const groups = valid.filter((group) => group.length === minimum);
  if (!groups.length)
    throw new Error("합성수 카드만 지우는 검사 목록이 필요합니다.");
  return { minimum, groups, primes };
}

function coverCase(cards: readonly number[]): ReasoningCase {
  const compositeTests = cards
    .map((card) => ({
      card,
      available: tests.filter((test) => divides(card, test)),
    }))
    .filter(({ available }) => available.length > 0);
  const primes = cards.filter(
    (card) => !compositeTests.some((entry) => entry.card === card),
  );
  const coverage = options(tests).map((group) => ({
    group,
    uncovered: compositeTests.find(({ available }) =>
      available.every((test) => !group.includes(test)),
    )?.card,
  }));
  const valid = coverage.filter(({ uncovered }) => uncovered === undefined);
  const minimum = Math.min(...valid.map(({ group }) => group.length));
  const groups = valid
    .filter(({ group }) => group.length === minimum)
    .map(({ group }) => group);
  const fewer = coverage
    .filter(({ group }) => group.length === minimum - 1)
    .map(({ group, uncovered }) => `${tuple(group)}에서 $${uncovered}$`);
  const rejected = coverage
    .filter(
      ({ group, uncovered }) =>
        group.length === minimum && uncovered !== undefined,
    )
    .map(({ group, uncovered }) => `${tuple(group)}에서 $${uncovered}$`);
  const divisibility = compositeTests.map(
    ({ card, available }) => `$${card}$에 대해 ${list(available)}`,
  );
  const answer = answerOf(minimum, groups, primes);
  return {
    parameters: { cards },
    branch:
      groups.length === 1
        ? "최소 검사 목록 한 가지"
        : "최소 검사 목록 여러 가지",
    content: `수 카드에 적힌 수는 ${list(cards)}이다. 사용할 수 있는 검사는 ${list(tests)} 각각에 대한 배수 검사이다. 검사를 하나 고르면 그 수의 배수인 카드를 모두 지운다. 합성수인 카드만 모두 지우려면 최소 몇 가지 검사가 필요한지 구하시오. 그 개수만큼 고를 수 있는 검사 목록을 모두 쓰고, 어느 목록에서나 남는 소수도 모두 쓰시오. 더 적은 검사로는 안 되는 이유를 설명하시오.`,
    answer,
    steps: [
      "카드에 적힌 수는 모두 $11$ 이상 $121$ 미만이다. 합성수라면 $1$보다 큰 두 인수 중 하나가 $10$ 이하이다. 두 인수가 모두 $11$ 이상이면 곱이 $121$ 이상이기 때문이다. $2$부터 $10$까지의 수는 각각 $2$, $3$, $5$, $7$ 중 하나의 배수이므로 합성수 카드는 네 검사 중 적어도 하나에서 지워진다.",
      `합성수 카드를 지울 수 있는 검사는 ${divisibility.join("이고, ")}이다. 어떤 검사에서도 지워지지 않는 ${list(primes)}은 모두 소수이다. 합성수마다 지울 수 있는 검사를 적어도 하나씩 골라야 한다.`,
      `$${minimum - 1}$가지 검사를 고르는 모든 경우에서 남는 합성수의 예는 ${fewer.join(", ")}이다. 검사를 더 적게 고르면 검사 수를 $${minimum - 1}$가지로 늘려도 어떤 합성수가 남으므로, 처음 선택만으로 합성수를 모두 지울 수 없다.`,
      `$${minimum}$가지 검사 목록 중 합성수를 모두 지우지 못하는 경우와 남는 합성수의 예는 ${rejected.join(", ")}이다.`,
      `나머지 ${sets(groups)}에서는 합성수마다 지울 수 있는 검사가 하나 이상 선택되었다. 따라서 최소 검사 수는 $${minimum}$가지이고, 가능한 최소 목록을 어느 것으로 고르든 소수 ${list(primes)}만 남는다.`,
    ],
    methods: [
      mark(
        `합성수라면 $10$ 이하인 인수가 적어도 하나 있으므로 네 검사가 충분함을 설명하고, 어느 검사로도 지워지지 않는 카드 ${list(primes)}을 소수로 분류했다.`,
        "카드별 나눗셈으로 소수와 합성수를 구분했으나 네 검사로 충분한 이유가 빠졌다.",
        "카드 각각의 인수쌍을 찾아 합성수를 확인하고 남는 수의 약수를 확인했다.",
        "선택한 검사 하나에서 지워지지 않은 카드를 모두 소수로 보았다.",
      ),
      mark(
        `합성수별로 가능한 검사를 찾아 $${minimum - 1}$가지 검사를 고르는 모든 경우에서 합성수가 남음을 보이고 더 적은 검사도 불가능함을 정당화했다.`,
        "합성수에 필요한 검사를 일부 찾았거나, 더 적은 검사에서 실패하는 경우를 일부 설명했다.",
        "합성수별 검사 조건으로 모든 목록의 크기에 대한 하한을 증명했다.",
        "한 목록이 성공하는 것만 보고 더 작은 목록은 검사하지 않았다.",
      ),
      mark(
        `$${minimum}$가지인 목록을 비교해 ${sets(groups)}에서만 모든 합성수가 지워짐을 설명했다.`,
        "성공하는 최소 검사 목록을 하나 이상 확인했다.",
        "각 합성수의 검사 조건을 동시에 만족하는 최소 목록을 모두 정리했다.",
        "하나의 성공 목록만 보고 다른 목록은 성공할 수 없다고 판단했다.",
      ),
    ],
  };
}

export const primeCover = medium({
  id: "reasoning-m1-phase2-minimum-prime-checks",
  section: "소수와 거듭제곱",
  directSelectionOnly: true,
  prerequisites: ["m1-01-01-c1", "m1-01-01-c2"],
  title: "합성수 카드만 지우는 최소 배수 검사",
  insight:
    "합성수 카드마다 지울 수 있는 검사를 모으면, 필요한 검사의 개수와 그 개수로 합성수를 모두 지우는 목록을 함께 증명할 수 있다.",
  cases: [
    coverCase([16, 22, 35, 45, 77, 83, 101]),
    coverCase([14, 20, 27, 37, 59, 71]),
    coverCase([15, 21, 35, 43, 67, 89]),
    coverCase([14, 25, 33, 47, 73, 97]),
    coverCase([18, 28, 35, 41, 61, 109]),
    coverCase([24, 49, 55, 65, 79, 107]),
    coverCase([26, 27, 45, 49, 53, 103]),
    coverCase([21, 22, 35, 37, 77, 113]),
  ],
  solve(content, figure) {
    const { minimum, groups, primes } = checkPage(content, figure);
    return answerOf(minimum, groups, primes);
  },
  methodEvidence(content, figure) {
    const { minimum, groups, primes } = checkPage(content, figure);
    return [[list(primes)], [`$${minimum - 1}$가지 검사`], [sets(groups)]];
  },
});
