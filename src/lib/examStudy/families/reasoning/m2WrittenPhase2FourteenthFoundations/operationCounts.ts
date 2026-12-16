import { mark } from "../m2Bridge/common";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const monomial = (coefficient: number, x: number, y: number) =>
  `${coefficient === 1 ? "" : coefficient}${x === 1 ? "x" : `x^{${x}}`}${y === 1 ? "y" : `y^{${y}}`}`;

function prompt(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  coefficient: number,
) {
  return tex`$x,y$는 $0$이 아니다. $${monomial(8, fromX, fromY)}$에서 시작하여 $2x^2y$를 원하는 횟수만큼 곱한 뒤 $2xy^2$로 원하는 횟수만큼 나눈다. 각각 한 번도 하지 않아도 된다. 결과가 $${monomial(coefficient, toX, toY)}$인 단항식이 될 수 있는지 판정하시오. 될 수 있다면 곱한 횟수와 나눈 횟수를 각각 구하고, 지수와 계수를 모두 근거로 하여 설명하시오.`;
}

const equations =
  "곱한 횟수를 $a$, 나눈 횟수를 $b$라 하면 $x$의 지수는 $2a-b$만큼, $y$의 지수는 $a-2b$만큼 변한다.";
const coefficientRule =
  "곱할 때마다 계수에 $2$를 곱하고 나눌 때마다 $2$로 나누므로 계수에도 같은 횟수를 적용해야 한다.";

function counts(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  coefficient: number,
) {
  const xChange = toX - fromX;
  const yChange = toY - fromY;
  const aNumerator = 2 * xChange - yChange;
  const bNumerator = xChange - 2 * yChange;
  const a = aNumerator / 3;
  const b = bNumerator / 3;
  const possibleCounts = [a, b].every((n) => Number.isInteger(n) && n >= 0);
  const expectedCoefficient = 8 * 2 ** (a - b);
  const possible = possibleCounts && expectedCoefficient === coefficient;
  const found = tex`따라서 횟수의 후보는 $a=\dfrac{${aNumerator}}{3}$, $b=\dfrac{${bNumerator}}{3}$ 한 쌍뿐이다.`;
  const check = possibleCounts
    ? `이 횟수로 얻는 계수는 $${expectedCoefficient}$이므로 주어진 계수 $${coefficient}$${possible ? "와 같다." : "와 다르다."}`
    : "횟수는 $0$ 이상인 정수여야 하므로 두 지수를 동시에 맞출 수 없다.";
  return {
    xChange,
    yChange,
    aNumerator,
    bNumerator,
    a,
    b,
    possibleCounts,
    possible,
    found,
    check,
  };
}

function makeCase(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  coefficient: number,
): ReasoningCase {
  const result = counts(fromX, fromY, toX, toY, coefficient);
  const {
    xChange,
    yChange,
    aNumerator,
    bNumerator,
    a,
    b,
    possibleCounts,
    possible,
    found,
    check,
  } = result;
  const answer = possible
    ? `곱셈을 $${a}$번, 나눗셈을 $${b}$번 하면 된다.`
    : "주어진 단항식은 만들 수 없다.";
  const elimination = tex`이를 두 지수의 변화에 맞추면 $2a-b=${xChange}$, $a-2b=${yChange}$이다. 첫 식의 두 배에서 둘째 식을 빼면 $3a=${aNumerator}$이고 첫 식에서 둘째 식의 두 배를 빼면 $3b=${bNumerator}$이다. ${found}`;
  return {
    parameters: { fromX, fromY, toX, toY, coefficient },
    branch: possible
      ? a && b
        ? "두 연산을 사용함"
        : a || b
          ? "한 연산을 사용함"
          : "두 연산 모두 없이 유지"
      : possibleCounts
        ? "계수가 다름"
        : "횟수 범위를 벗어남",
    content: prompt(fromX, fromY, toX, toY, coefficient),
    answer,
    steps: [
      "곱셈과 나눗셈은 각각 반복할 때마다 문자 부분의 지수를 일정하게 바꾼다.",
      equations,
      elimination,
      `${coefficientRule} ${check}`,
      possible
        ? `구한 횟수로 곱셈을 먼저 한 뒤 나눗셈을 하면 계산할 수 있고 두 지수와 계수가 모두 맞는다. ${answer}`
        : answer,
    ],
    methods: [
      mark(
        equations,
        "두 연산을 했을 때 한 문자의 지수가 어떻게 바뀌는지 적었다.",
        "곱셈과 나눗셈 한 번의 문자별 변화량을 표로 써도 된다.",
        "나눗셈을 했을 때에도 지수가 커진다고 보았다.",
      ),
      mark(
        elimination,
        "두 지수 조건 중 하나를 식으로 세우거나 후보 횟수 한쪽을 바르게 구했다.",
        "한 식에서 한 횟수를 정리해 다른 식에 대입했다.",
        "한 문자에 대한 지수만 맞는 횟수를 모두 가능한 것으로 보았다.",
      ),
      mark(
        `${coefficientRule} ${check}`,
        possibleCounts
          ? "구한 횟수를 계수 계산에 사용했다."
          : "횟수가 만족해야 할 범위를 밝혔다.",
        "후보 횟수로 직접 곱한 뒤 나누어 결과를 확인했다.",
        "계수 또는 가능한 횟수의 조건을 살피지 않았다.",
      ),
    ],
  };
}

function given(content: string, figure?: Record<string, unknown>) {
  const printed = [
    ...content.matchAll(/\$(\d*)x(?:\^\{(\d+)\})?y(?:\^\{(\d+)\})?\$/gu),
  ];
  const error = "연산을 적용할 처음과 마지막 단항식을 확인해야 합니다.";
  if (figure || printed.length !== 2) throw Error(error);
  const needs = ([, coefficient, x, y]: RegExpMatchArray) => [
    Number(coefficient || 1),
    Number(x ?? 1),
    Number(y ?? 1),
  ];
  const [, fromX, fromY] = needs(printed[0]);
  const [coefficient, toX, toY] = needs(printed[1]);
  if (prompt(fromX, fromY, toX, toY, coefficient) !== content)
    throw Error(error);
  return [fromX, fromY, toX, toY, coefficient] as const;
}

export const operationCounts: ReasoningFamily = {
  id: "reasoning-m2-phase2-monomial-operation-counts",
  grade: "중2",
  section: "단항식의 곱셈과 나눗셈",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "두 문자의 지수 변화에서 곱하고 나눈 횟수 복원하기",
  insight:
    "두 문자의 지수 변화를 함께 맞추면 횟수 후보는 하나뿐이다. 횟수가 될 수 있는 수인지 살피고 같은 횟수로 얻는 계수를 비교한다.",
  prerequisites: ["m2-01-05-c4", "m2-01-05-c7", "m1-03-06-c5"],
  cases: (
    [
      [7, 9, 12, 10, 32],
      [8, 8, 6, 4, 2],
      [6, 6, 12, 9, 64],
      [9, 9, 6, 3, 1],
      [8, 9, 11, 9, 16],
      [9, 10, 8, 8, 4],
      [7, 7, 11, 8, 16],
      [7, 10, 8, 12, 16],
      [6, 9, 9, 9, 8],
      [10, 10, 10, 7, 8],
      [8, 6, 8, 6, 8],
      [9, 9, 8, 10, 8],
    ] as const
  ).map(([fromX, fromY, toX, toY, coefficient]) =>
    makeCase(fromX, fromY, toX, toY, coefficient),
  ),
  solve(content, figure) {
    return makeCase(...given(content, figure)).answer;
  },
  methodEvidence(content, figure) {
    const { found, check } = counts(...given(content, figure));
    return [[equations], [found], [check]].map((facts) =>
      facts.map(reasoningJosa),
    );
  },
};
