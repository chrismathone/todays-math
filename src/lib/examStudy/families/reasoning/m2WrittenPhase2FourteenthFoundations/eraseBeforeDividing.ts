import { mark, signed } from "../m2Bridge/common";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const terms = ["x^2y", "xy^2", "x^2", "y^2"];

function prompt(
  a: number,
  b: number,
  c: number,
  d: number,
  k: number,
  h: number,
) {
  return tex`$x,y$가 $0$이 아닐 때 다항식 $${a}${terms[0]}${signed(b)}${terms[1]}${signed(c)}${terms[2]}${signed(d)}${terms[3]}$의 네 항 중 한 항을 지운 뒤, 남은 식을 $${k}x$ 또는 $${h}y$ 중 하나로 나눈다. 결과는 문자에 대한 음의 지수가 없고 모든 계수가 정수인 다항식이어야 한다. 가능한 (지우는 항, 나누는 단항식)의 쌍을 모두 구하시오. 답을 빠짐없이 찾은 이유를 설명하시오.`;
}

function choices(
  a: number,
  b: number,
  c: number,
  d: number,
  k: number,
  h: number,
) {
  const possibilities = [
    { remove: `${d}${terms[3]}`, divisor: `${k}x`, coefficients: [a, b, c] },
    { remove: `${c}${terms[2]}`, divisor: `${h}y`, coefficients: [a, b, d] },
  ].map((option) => ({
    ...option,
    blocked: option.coefficients.find(
      (coefficient) => coefficient % Number.parseInt(option.divisor, 10) !== 0,
    ),
  }));
  const [byX, byY] = possibilities;
  const only = `$${k}x$로 나눌 때에는 $x$가 없는 $${byX.remove}$를 지워야 한다. $${h}y$로 나눌 때에는 $y$가 없는 $${byY.remove}$를 지워야 한다.`;
  const witness = (option: (typeof possibilities)[number]) => {
    const { divisor, remove, blocked, coefficients } = option;
    return blocked === undefined
      ? `$${remove}$를 지우면 남은 항의 계수 $${coefficients.join(", ")}$가 모두 제수 $${divisor}$의 계수로 나누어떨어진다. 각 항의 문자도 나누는 단항식의 문자를 포함하므로 이 쌍은 가능하다.`
      : `$${remove}$를 지워도 나머지 항 중 계수가 $${blocked}$인 항의 계수는 $${divisor}$의 계수로 나누어떨어지지 않으므로 이 쌍은 불가능하다.`;
  };
  const works = possibilities.filter((option) => option.blocked === undefined);
  const answer =
    works.length > 0
      ? `가능한 쌍은 ${works.map(({ remove, divisor }) => `($${remove}$, $${divisor}$)`).join(", ")}이다.`
      : "조건에 맞는 쌍은 없다.";
  return { only, xCheck: witness(byX), yCheck: witness(byY), works, answer };
}

function makeCase(
  a: number,
  b: number,
  c: number,
  d: number,
  k: number,
  h: number,
): ReasoningCase {
  const { only, xCheck, yCheck, works, answer } = choices(a, b, c, d, k, h);
  return {
    parameters: { a, b, c, d, k, h },
    branch:
      works.map((option) => option.divisor.at(-1)).join("") ||
      "두 쌍 모두 불가능",
    content: prompt(a, b, c, d, k, h),
    answer,
    steps: [
      "다항식을 단항식으로 나눌 때 각 항을 그 단항식으로 나눈다. 나누는 문자가 들어 있지 않으면 그 문자가 분모에 남는다.",
      only,
      xCheck,
      yCheck,
      `두 제수에서 지워야 할 항은 각각 하나로 정해지므로 다른 쌍을 더 고려할 필요가 없다. ${answer}`,
    ],
    methods: [
      mark(
        only,
        "제수 하나에 대해 어떤 항의 문자가 분모에 남는지 밝혔다.",
        "두 제수별로 문자 부분만 먼저 나누어 각각 문제 되는 항을 표시했다.",
        "제수에 들어 있는 문자가 있는 항을 지웠다.",
      ),
      mark(
        xCheck,
        "첫 제수로 나눌 때 남는 항의 계수 중 하나 이상을 나누어 보았다.",
        "남는 식을 실제로 나누어 모든 계수와 문자 지수를 확인했다.",
        "한 항의 계수만 정수인 것으로 첫 후보가 가능하다고 결론지었다.",
      ),
      mark(
        yCheck,
        "둘째 제수로 나눌 때 남는 항의 계수 중 하나 이상을 나누어 보았다.",
        "둘째 제수로 나눈 식에서 불가능함을 보이는 분수 계수를 하나 제시했다.",
        "첫 제수에서 얻은 결론을 둘째 제수에도 그대로 적용했다.",
      ),
    ],
  };
}

function given(content: string, figure?: Record<string, unknown>) {
  const values = [
    ...content.matchAll(/(-?\d+)(?=x\^2y|xy\^2|x\^2|y\^2|[xy]\$)/gu),
  ].map(([n]) => Number(n));
  const [a, b, c, d, k, h] = values;
  if (figure || prompt(a, b, c, d, k, h) !== content) {
    throw Error("지우기 전 다항식과 두 제수를 확인해야 합니다.");
  }
  return [a, b, c, d, k, h] as const;
}

export const eraseBeforeDividing: ReasoningFamily = {
  id: "reasoning-m2-phase2-erase-before-dividing",
  grade: "중2",
  section: "다항식의 곱셈과 나눗셈",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "항 하나를 지워 정수 계수의 몫을 만드는 방법 분류하기",
  insight:
    "제수의 문자가 없는 항이 지울 항을 강제한다. 지운 뒤 남는 모든 항의 계수를 함께 검사하여 가능한 쌍을 빠짐없이 찾는다.",
  prerequisites: ["m2-01-05-c7", "m1-03-02-c3"],
  cases: (
    [
      [12, -6, 8, -9, 2, 3],
      [24, 12, -7, 15, 4, 3],
      [30, 20, -12, -9, 2, 5],
      [18, -24, 5, 14, 3, 6],
      [60, -30, 15, 24, 5, 6],
      [42, -21, 12, 14, 3, 7],
      [24, 36, -20, 21, 4, 6],
      [24, 18, -16, 15, 4, 6],
      [28, 42, 30, -14, 2, 7],
      [16, -24, 14, 10, 4, 8],
      [36, 48, -18, -28, 3, 4],
      [20, 30, 13, -17, 5, 10],
    ] as const
  ).map(([a, b, c, d, k, h]) => makeCase(a, b, c, d, k, h)),
  solve(content, figure) {
    return choices(...given(content, figure)).answer;
  },
  methodEvidence(content, figure) {
    const { only, xCheck, yCheck } = choices(...given(content, figure));
    return [[only], [xCheck], [yCheck]].map((facts) =>
      facts.map(reasoningJosa),
    );
  },
};
