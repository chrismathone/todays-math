import { gcd } from "../middle/shared";
import { list, mark, medium, read } from "../m1Medium/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase } from "../types";

type Fraction = readonly [numerator: number, denominator: number];
type Cards = readonly [Fraction, Fraction, Fraction, Fraction];
const tex = String.raw;
const id = "reasoning-m1-phase2-shared-noninteger-denominator";

function display([n, d]: Fraction) {
  return tex`$${n < 0 ? "-" : ""}\frac{${Math.abs(n)}}{${d}}$`;
}

function reduce([n, d]: Fraction): Fraction {
  const divisor = gcd(Math.abs(n), d);
  return [n / divisor, d / divisor];
}

function statement(cards: Cards, limit: number) {
  return reasoningJosa(
    `네 카드에 ${cards.map(display).join(", ")}가 한 장에 하나씩 적혀 있다. $${limit}$ 이하인 자연수 $k$를 골라 각 카드의 분자에 $k$를 곱하고 처음 분모는 그대로 둔다. 음의 유리수 두 개는 모두 정수가 되고, 양의 유리수 두 개는 모두 정수가 아니면서 각각 기약분수로 나타냈을 때 분모가 같아야 한다. 가능한 $k$를 모두 구하고, 빠진 경우가 없는 이유를 설명하시오.`,
  );
}

function readPage(content: string, figure?: Record<string, unknown>) {
  const fractions = [...content.matchAll(/\$(-?)\\frac\{(\d+)\}\{(\d+)\}\$/gu)];
  const [a, b, c, d] = fractions.map(([, sign, n, divisor]): Fraction => [
    Number(sign + n),
    Number(divisor),
  ]);
  const limit = Number(
    read(content, figure, /.*?\$(\d+)\$ 이하인 자연수 .*/u)[0],
  );
  if (
    fractions.length !== 4 ||
    a[0] >= 0 ||
    b[0] >= 0 ||
    c[0] <= 0 ||
    d[0] <= 0 ||
    [a, b, c, d].some(
      ([n, divisor]) => Math.abs(n) > 100 || divisor < 2 || divisor > 100,
    ) ||
    limit < 1 ||
    limit > 300 ||
    content !== statement([a, b, c, d], limit)
  )
    throw new Error("카드의 수와 자연수의 범위를 확인해야 합니다.");
  return { negative: [a, b] as const, positive: [c, d] as const, limit };
}

function result(choices: readonly number[]) {
  return choices.length ? list(choices) : "조건을 만족하는 자연수는 없다.";
}

function caseOf(cards: Cards, limit: number): ReasoningCase {
  const reduced = cards.map(reduce);
  const [, firstNegativeDenominator] = reduced[0];
  const [, secondNegativeDenominator] = reduced[1];
  const negativeStep =
    (firstNegativeDenominator * secondNegativeDenominator) /
    gcd(firstNegativeDenominator, secondNegativeDenominator);
  const candidates = Array.from(
    { length: Math.floor(limit / negativeStep) },
    (_, i) => (i + 1) * negativeStep,
  );
  const rows = candidates.map((k) => {
    const first = reduce([k * reduced[2][0], reduced[2][1]]);
    const second = reduce([k * reduced[3][0], reduced[3][1]]);
    return { k, first, second, valid: first[1] === second[1] && first[1] > 1 };
  });
  const choices = rows.filter(({ valid }) => valid).map(({ k }) => k);
  const answer = result(choices);
  const positiveChecks = rows.map(({ k, first: [, p], second: [, q] }) => {
    const reason =
      p === q && p > 1
        ? "두 수는 정수가 아닌 유리수이고 분모가 같다."
        : p === q
          ? "두 수가 모두 정수이다."
          : "두 수의 기약분수 분모가 서로 다르다.";
    return `$k=${k}$일 때 양의 유리수 두 개의 기약분수 분모는 차례로 $${p}$, $${q}$이므로 ${reason}`;
  });
  return {
    parameters: { cards, limit },
    branch:
      choices.length === 0
        ? "가능한 배수 없음"
        : choices.length === 1
          ? "가능한 배수 한 개"
          : "가능한 배수 여러 개",
    content: statement(cards, limit),
    answer,
    steps: [
      `$k$가 자연수이므로 분자에 곱해도 각 수의 부호는 그대로이다. 처음 카드의 수를 기약분수로 나타내면 차례로 ${reduced.map(display).join(", ")}이다. 기약분수의 분자와 분모는 서로소이므로, 분자에 곱한 $k$가 그 분모의 배수일 때에만 값이 정수가 된다.`,
      `음의 유리수 두 개가 모두 정수가 되려면 $k$는 $${firstNegativeDenominator}$와 $${secondNegativeDenominator}$의 공배수여야 한다. 최소공배수가 $${negativeStep}$이므로 $${limit}$ 이하에서 확인할 $k$는 ${list(candidates)}이다.`,
      "각 후보에서 양의 카드의 새 분자와 분모를 최대공약수로 나누어 기약분수로 나타낸다. 이때 분모가 $1$이면 값이 정수이다.",
      positiveChecks.join(" "),
      choices.length
        ? `두 분모가 같고 공통 분모가 $1$보다 큰 경우만 남긴다. 범위 안의 후보를 모두 확인했으므로 가능한 $k$는 ${answer}이다.`
        : "모든 후보에서 두 분모가 서로 다르거나 공통 분모가 $1$이다. 범위 안의 후보를 모두 확인했으므로 조건을 만족하는 자연수는 없다.",
    ],
    methods: [
      mark(
        "부호가 그대로임을 설명하고, 음의 수를 서로소인 분자와 분모의 기약분수로 나타낸 뒤 $k$가 각 분모의 배수여야 함을 설명했다.",
        "음의 분수 하나를 약분하고 그 분수가 정수가 되는 $k$의 조건을 맞게 나타냈다.",
        "원래 분모가 새 분자를 나누어떨어지게 하는 $k$의 주기를 두 음의 카드에서 각각 구했다.",
        "약분할 수 있는 경우에도 $k$가 항상 처음 분모의 배수여야 한다고 보았다.",
      ),
      mark(
        `최소공배수가 $${negativeStep}$임을 구하고 $${limit}$ 이하의 후보를 빠짐없이 적었다.`,
        "두 조건의 최소공배수를 구했으나 상한 이하의 배수를 모두 적지 않았다.",
        "한 카드가 정수가 되는 배수를 범위 안에서 나열한 뒤 다른 카드도 정수가 되는 값만 모두 남겼다.",
        "둘 중 하나만 정수가 되는 배수도 후보에 넣었다.",
      ),
      mark(
        "각 후보에서 양의 유리수 두 개의 기약분수 분모를 확인하고, 두 분모가 같으면서 $1$보다 큰 경우를 모두 골랐다.",
        "적어도 한 후보의 두 기약분수 분모를 바르게 확인했으나 나머지를 확인하지 않거나 분모가 $1$인 경우를 제외하지 않았다.",
        "각 분수와 값이 같은 분수를 만들 수 있는 가장 작은 분모를 찾고, 두 분모가 같으면서 두 수가 정수가 아닌 경우를 골랐다.",
        "두 양의 분수를 통분할 수 있다는 사실만으로 기약분수의 두 분모가 같다고 보았다.",
      ),
    ],
  };
}

export const sharedNonintegerDenominator = medium({
  id,
  section: "정수와 유리수",
  directSelectionOnly: true,
  prerequisites: ["m1-01-03-c2", "m1-01-04-c3"],
  title: "음의 정수가 되는 배수에서 같은 기약분수 분모 찾기",
  insight:
    "정수가 되는 두 음의 분수의 배수 주기를 겹친다. 남은 배수에서 양의 두 분수의 기약분수 분모를 비교해 분모가 같아도 둘 다 정수인 경우를 제외한다.",
  cases: [
    caseOf(
      [
        [-2, 8],
        [-3, 18],
        [2, 40],
        [3, 90],
      ],
      72,
    ),
    caseOf(
      [
        [-6, 20],
        [-4, 30],
        [3, 42],
        [2, 42],
      ],
      210,
    ),
    caseOf(
      [
        [-2, 12],
        [-3, 27],
        [5, 12],
        [3, 60],
      ],
      180,
    ),
    caseOf(
      [
        [-3, 24],
        [-6, 36],
        [5, 18],
        [7, 30],
      ],
      144,
    ),
    caseOf(
      [
        [-8, 12],
        [-6, 24],
        [3, 54],
        [5, 90],
      ],
      60,
    ),
    caseOf(
      [
        [-3, 15],
        [-5, 35],
        [7, 12],
        [4, 60],
      ],
      140,
    ),
    caseOf(
      [
        [-4, 18],
        [-3, 15],
        [3, 24],
        [2, 18],
      ],
      180,
    ),
    caseOf(
      [
        [-9, 12],
        [-5, 50],
        [4, 36],
        [6, 90],
      ],
      130,
    ),
  ],
  solve(content, figure) {
    const { negative, positive, limit } = readPage(content, figure);
    const choices: number[] = [];
    for (let k = 1; k <= limit; k++) {
      if (negative.some(([n, d]) => (n * k) % d !== 0)) continue;
      const denominators = positive.map(([n, d]) => d / gcd(n * k, d));
      if (denominators[0] === denominators[1] && denominators[0] > 1)
        choices.push(k);
    }
    return result(choices);
  },
  methodEvidence(content, figure) {
    const { negative, limit } = readPage(content, figure);
    const [a, b] = negative.map((card) => reduce(card)[1]);
    const step = (a * b) / gcd(a, b);
    return [
      ["기약분수", "서로소", "배수"],
      [`최소공배수가 $${step}$`, `$${limit}$ 이하`],
      ["기약분수 분모"],
    ];
  },
});

export const m1WrittenPhase2EighteenthRationalFamilies = [
  sharedNonintegerDenominator,
];
