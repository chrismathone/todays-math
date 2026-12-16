import { mark, read } from "../m1Medium/shared";
import { fraction } from "../middle/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /^일차방정식 \$\\frac\{x\+(\d+)\}\{(\d+)\}\+\\frac\{x\+(\d+)\}\{\2\}=x\+(\d+)\$에서 좌변의 두 분수를 먼저 하나로 합하고 정리한다\. 그 뒤 양변에 곱하여 모든 계수와 상수항을 정수로 만드는 가장 작은 자연수를 구하시오\. 그 수가 가장 작은 이유를 설명하고 방정식을 푸시오\.$/;

const show = (n: number, d: number) =>
  n < 0 ? `-${fraction(-n, d)}` : fraction(n, d);
const conclusion = (multiplier: number, root: string) =>
  `곱하는 가장 작은 자연수는 $${multiplier}$이고 해는 $x=${root}$이다.`;

function check(content: string, figure?: Record<string, unknown>) {
  const [a, denominator, b, offset] = read(content, figure, prompt).map(Number);
  const multiplier = Array.from({ length: denominator }, (_, i) => i + 1).find(
    (n) => (2 * n) % denominator === 0 && ((a + b) * n) % denominator === 0,
  );
  // Test half-integer inputs against the original two fractions using a common
  // denominator, without using the generator's rearranged equation.
  const inputs = Array.from({ length: 81 }, (_, i) => i - 40).filter(
    (n) => n + 2 * a + n + 2 * b === denominator * (n + 2 * offset),
  );
  if (!multiplier || inputs.length !== 1 || denominator <= 2) {
    throw new Error("최소 배수와 유일한 해를 확인해야 합니다.");
  }
  return { multiplier, root: show(inputs[0], 2), sum: a + b };
}

function make(
  denominator: number,
  offset: number,
  twiceRoot: number,
): ReasoningCase {
  const a = 2 + denominator / 4;
  const sum = denominator * offset + ((denominator - 2) * twiceRoot) / 2;
  const b = sum - a;
  const factor = sum % 2 === 0 ? 2 : 1;
  const multiplier = denominator / factor;
  const coefficient = 2 / factor;
  const constant = sum / factor;
  const difference = offset * multiplier - constant;
  const combined = `$\\frac{2x+${sum}}{${denominator}}$`;
  const minimal = `가장 작은 자연수는 $${multiplier}$`;
  const root = show(twiceRoot, 2);
  const answer = conclusion(multiplier, root);
  return {
    parameters: { a, b, denominator, offset },
    branch:
      factor === 2 ? "합한 분자 전체를 2로 약분" : "홀수 상수항이 분모를 결정",
    content: `일차방정식 $\\frac{x+${a}}{${denominator}}+\\frac{x+${b}}{${denominator}}=x+${offset}$에서 좌변의 두 분수를 먼저 하나로 합하고 정리한다. 그 뒤 양변에 곱하여 모든 계수와 상수항을 정수로 만드는 가장 작은 자연수를 구하시오. 그 수가 가장 작은 이유를 설명하고 방정식을 푸시오.`,
    answer,
    steps: [
      `두 분모가 같으므로 분자끼리 더한다. 좌변은 $\\frac{(x+${a})+(x+${b})}{${denominator}}$이므로 동류항을 모으면 ${combined}이다.`,
      factor === 2
        ? `$2x$와 $${sum}$이 모두 $2$의 배수이므로 분자와 분모를 $2$로 나누면 $\\frac{x+${constant}}{${multiplier}}$이다. $x$의 계수가 $\\frac{1}{${multiplier}}$이므로 곱하는 수는 $${multiplier}$의 배수여야 한다.`
        : `상수항 $\\frac{${sum}}{${denominator}}$에서 분자는 홀수이고 분모는 $2$의 거듭제곱이므로 기약분수이다. 이 상수항을 정수로 만들려면 곱하는 수가 $${denominator}$의 배수여야 한다.`,
      `$${multiplier}$을 곱하면 좌변의 계수와 상수항이 모두 정수이고 우변도 정수 계수와 정수 상수항을 유지한다. 따라서 ${minimal}이다.`,
      `양변에 $${multiplier}$을 곱하면 $${coefficient === 1 ? "x" : "2x"}+${constant}=${multiplier}x+${offset * multiplier}$이다. 우변의 문자항을 좌변으로, 좌변의 상수항을 우변으로 이항하면 $${coefficient - multiplier}x=${difference}$이다.`,
      `양변을 영이 아닌 $${coefficient - multiplier}$로 나누면 $x=${root}$이다. 이항과 곱셈 및 나눗셈을 되돌릴 수 있으므로 이 값이 원래 방정식의 유일한 해이다.`,
    ],
    methods: [
      mark(
        `좌변을 ${combined}로 정리하고 약분 여부를 따져 ${minimal}임을 밝혔다.`,
        `분자끼리 더하여 좌변을 ${combined}로 정리했다.`,
        "정리된 계수와 상수항을 각각 기약분수로 쓰고 두 분모의 최소공배수를 구했다.",
        "문자항만 약분하고 상수항의 분모를 확인하지 않았다.",
      ),
      mark(
        `양변에 같은 수를 곱하고 이항하여 $${coefficient - multiplier}x=${difference}$를 얻은 뒤 $x=${root}$을 구했다.`,
        "자신이 찾은 양변의 배수로 문자항과 상수항의 순서를 지켜 정수 계수의 등식을 바르게 썼다.",
        "정리 전의 공통 분모를 곱해 해를 구하되, 가장 작은 자연수는 정리한 식에서 따로 밝혔다.",
        "좌변에만 배수를 곱하여 해를 구했다.",
      ),
    ],
  };
}

export const reducedDenominator: ReasoningFamily = {
  id: "reasoning-m1-phase2-reduced-denominator",
  grade: "중1",
  difficulty: "심화하",
  section: "일차방정식의 풀이",
  directSelectionOnly: true,
  prerequisites: ["m1-03-03-c2", "m1-03-05-c3"],
  title: "분수를 합친 뒤 양변에 곱할 가장 작은 수",
  insight:
    "분모가 같아도 분자끼리 합친 뒤 문자항과 상수항이 함께 약분되는지는 상수항의 홀짝에 달려 있다. 줄어든 분모를 확인한 뒤 정수 계수의 일차방정식을 푼다.",
  cases: [4, 8].flatMap((denominator) =>
    [4, 6].flatMap((offset) =>
      [-3, -2, 3, 4].map((n) => make(denominator, offset, n)),
    ),
  ),
  solve(content, figure) {
    const { multiplier, root } = check(content, figure);
    return conclusion(multiplier, root);
  },
  methodEvidence(content, figure) {
    const [, denominator] = read(content, figure, prompt).map(Number);
    const { multiplier, root, sum } = check(content, figure);
    return [
      [
        `$\\frac{2x+${sum}}{${denominator}}$`,
        `가장 작은 자연수는 $${multiplier}$`,
      ],
      [`$x=${root}$`],
    ];
  },
};
