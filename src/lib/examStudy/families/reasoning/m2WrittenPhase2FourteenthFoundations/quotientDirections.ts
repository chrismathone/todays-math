import { mark } from "../m2Bridge/common";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const first = ["A\\div B", "B\\div A"];
const second = ["B\\div C", "C\\div B"];
const power = (n: number) => (n === 1 ? "x" : `x^{${n}}`);
const mono = (k: number, n: number) => `${k === 1 ? "" : k}${power(n)}`;

function prompt(
  a: number,
  p: number,
  b: number,
  q: number,
  k: number,
  r: number,
) {
  return tex`$x\ne0$이고 $A$, $B$, $C$는 계수가 양수이고 문자가 $x$인 단항식이다. $A$와 $B$ 중 하나를 다른 하나로 나누었더니 $${mono(a, p)}$이고, $B$와 $C$ 중 하나를 다른 하나로 나누었더니 $${mono(b, q)}$이다. 두 나눗셈 모두 어느 식이 나누어지는 식인지는 기록하지 않았다. 한편 $A\div C=${mono(k, r)}$이다. 세 기록이 함께 성립할 수 있는지 판정하고, 성립할 수 있다면 처음 두 나눗셈에서 각각 어느 식을 어느 식으로 나누었는지 구하시오. 다른 방향을 고를 수 없는 이유도 설명하시오.`;
}

function recover(
  a: number,
  p: number,
  b: number,
  q: number,
  k: number,
  r: number,
) {
  const candidates = [
    { i: 0, j: 0, exponent: p + q, numerator: a * b, denominator: 1 },
    { i: 0, j: 1, exponent: p - q, numerator: a, denominator: b },
    { i: 1, j: 0, exponent: q - p, numerator: b, denominator: a },
    { i: 1, j: 1, exponent: -p - q, numerator: 1, denominator: a * b },
  ];
  const exponentMatch = candidates.find((c) => c.exponent === r);
  const match =
    exponentMatch && exponentMatch.numerator === k * exponentMatch.denominator
      ? exponentMatch
      : undefined;
  const directions = (pair: (typeof candidates)[number]) =>
    `첫 기록은 $${first[pair.i]}$이고 둘째 기록은 $${second[pair.j]}$이다.`;
  const identity = tex`$A\div C=(A\div B)\times(B\div C)$이다. 기록의 방향이 반대이면 그 기록의 역수를 곱해야 한다.`;
  const exponentFact = `두 방향을 각각 그대로 쓰거나 거꾸로 쓰면 곱에서의 지수는 $${candidates.map((c) => c.exponent).join(", ")}$이다.`;
  const coefficientFact = exponentMatch
    ? tex`${directions(exponentMatch)} 이 방향에서 곱의 계수는 $\dfrac{${exponentMatch.numerator}}{${exponentMatch.denominator}}$이고 주어진 계수 $${k}$${match ? "와 같다." : "와 다르다."}`
    : `가능한 지수에서 $${r}$를 얻을 수 없으므로 계수를 따져도 세 기록을 맞출 수 없다.`;
  return {
    exponentMatch,
    match,
    identity,
    exponentFact,
    coefficientFact,
  };
}

function makeCase(
  a: number,
  p: number,
  b: number,
  q: number,
  k: number,
  r: number,
): ReasoningCase {
  const { exponentMatch, match, identity, exponentFact, coefficientFact } =
    recover(a, p, b, q, k, r);
  const answer = match
    ? `세 기록은 함께 성립할 수 있다. 첫 기록은 $${first[match.i]}$이고 둘째 기록은 $${second[match.j]}$이다.`
    : "세 기록은 함께 성립할 수 없다.";
  const check = match
    ? tex`실제로 $C=x^{${p + q + 1}}$로 두고 정한 방향에 맞춰 $C$에서 $B$를, $B$에서 $A$를 차례로 되찾을 수 있다. 얻은 식은 모두 양의 계수를 가진 단항식이고 $A\div C$도 세 번째 기록과 일치한다.`
    : "각 기록을 그대로 쓰거나 역수로 바꾸는 경우를 모두 확인했으므로 다른 방향에서도 세 기록을 맞출 수 없다.";
  return {
    parameters: { a, p, b, q, k, r },
    branch: match
      ? `방향 ${match.i}${match.j}`
      : exponentMatch
        ? "계수 불일치"
        : "지수 불일치",
    content: prompt(a, p, b, q, k, r),
    answer,
    steps: [
      identity,
      exponentFact,
      exponentMatch
        ? `그중 $${r}$가 되는 방향은 하나뿐이다.`
        : `어느 방향을 택해도 지수 $${r}$는 나오지 않는다.`,
      coefficientFact,
      check,
      answer,
    ],
    methods: [
      mark(
        identity,
        "두 나눗셈의 방향이 바뀌면 해당 몫은 역수가 된다고 밝혔다.",
        "곱의 분자와 분모에서 $B$가 약분됨을 보였다.",
        "방향을 바꿔도 같은 몫을 곱했다.",
      ),
      mark(
        exponentFact,
        "기록을 거꾸로 썼을 때 곱에서 해당 지수가 빠짐을 보여 주거나 지수 후보 두 개 이상을 구했다.",
        "먼저 지수가 양수인 경우만 남겨서 지수를 비교했다.",
        "두 지수를 방향과 관계없이 더했다.",
      ),
      mark(
        `${coefficientFact} ${check}`,
        exponentMatch
          ? "지수가 맞는 방향에서 곱할 계수 또는 그 역수를 바르게 골랐다."
          : "구한 지수 후보를 주어진 지수와 대조했다.",
        "각 방향의 곱을 계수와 지수까지 모두 구하여 대조했다.",
        "지수만 맞으면 주어진 기록이 모두 성립한다고 보았다.",
      ),
    ],
  };
}

function given(content: string, figure?: Record<string, unknown>) {
  const printed = [
    ...content.matchAll(/(?:\$|=)([2-9]\d*|1\d+)?x\^\{(\d+)\}\$/gu),
  ];
  const [a, p, b, q, k, r] = printed.flatMap(([, coefficient, exponent]) => [
    Number(coefficient ?? 1),
    Number(exponent ?? 1),
  ]);
  if (figure || prompt(a, p, b, q, k, r) !== content || p === q) {
    throw Error("몫의 방향 기록을 확인해야 합니다.");
  }
  return [a, p, b, q, k, r] as const;
}

export const quotientDirections: ReasoningFamily = {
  id: "reasoning-m2-phase2-quotient-directions",
  grade: "중2",
  section: "단항식의 곱셈과 나눗셈",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "몫을 잇는 관계로 지워진 나눗셈 방향을 판정하기",
  insight:
    "가운데 단항식이 약분되도록 두 몫의 방향을 연결하고 지수와 계수를 각각 대조한다. 남은 방향이 실제로 가능한지 설명한다.",
  prerequisites: ["m2-01-05-c4", "m2-01-05-c7"],
  cases: (
    [
      [2, 3, 3, 5, 6, 8],
      [9, 6, 3, 2, 3, 4],
      [2, 2, 8, 5, 4, 3],
      [5, 5, 3, 2, 14, 7],
      [4, 3, 2, 6, 8, 6],
      [4, 7, 5, 2, 20, 9],
      [8, 8, 2, 5, 4, 3],
      [3, 4, 15, 10, 5, 6],
      [10, 5, 2, 3, 4, 2],
      [3, 9, 12, 2, 36, 9],
      [6, 3, 12, 8, 2, 5],
      [21, 10, 7, 3, 3, 7],
    ] as const
  ).map(([a, p, b, q, k, r]) => makeCase(a, p, b, q, k, r)),
  solve(content, figure) {
    return makeCase(...given(content, figure)).answer;
  },
  methodEvidence(content, figure) {
    const { identity, exponentFact, coefficientFact } = recover(
      ...given(content, figure),
    );
    return [[identity], [exponentFact], [coefficientFact]].map((facts) =>
      facts.map(reasoningJosa),
    );
  },
};
