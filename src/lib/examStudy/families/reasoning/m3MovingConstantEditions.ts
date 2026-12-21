import { mark, read, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningCase } from "./types";

const tex = String.raw;
const variable = (n: number) => (n === 1 ? "x" : n + "x");
const rootList = (roots: readonly number[]) =>
  roots.map((root) => "$x=" + root + "$").join(" 또는 ");
const positiveConstant = (sum: number, product: number) =>
  "x^2+" + variable(sum) + "+" + product + "=0";
const zeroConstant = (net: number) => "x^2+" + variable(net) + "=0";

const sameSign =
  /^이차방정식 \$x\^2\+(\d+)x=-(\d+)\$에서 오른쪽 상수항을 왼쪽으로 옮기시오\. 인수분해로 두 해의 부호와 값을 구하고 원래 식에서 확인하시오\.$/;
const zeroFactor =
  /^방정식 \$x\^2\+(\d+)x=(\d+)x\$에서 오른쪽의 일차항을 왼쪽으로 옮기시오\. 왼쪽의 공통인수를 찾아 인수분해하고 해를 모두 구하시오\. 구한 해를 원래 식에서 확인하시오\.$/;

const sameAnswer = (equation: string, roots: readonly number[]) =>
  "옮긴 식은 $" +
  equation +
  "$이고, 두 해 " +
  rootList(roots) +
  "는 모두 음수이다.";
const zeroAnswer = (equation: string, roots: readonly number[]) =>
  "옮긴 식은 $" + equation + "$이고, 해는 " + rootList(roots) + "이다.";

function sameSignCase(a: number, b: number): ReasoningCase {
  const sum = a + b;
  const product = a * b;
  const equation = positiveConstant(sum, product);
  const answer = sameAnswer(equation, [-b, -a]);
  const move =
    "양변에 $" +
    product +
    "$를 더하면 오른쪽이 $0$이 되어 $" +
    equation +
    "$이다.";
  const factorization =
    "$" +
    a +
    "+" +
    b +
    "=" +
    sum +
    "$이고 $" +
    a +
    "\\times " +
    b +
    "=" +
    product +
    "$이므로 $(x+" +
    a +
    ")(x+" +
    b +
    ")=0$이다.";
  const checking = [-b, -a]
    .map(
      (x) =>
        "$(" +
        x +
        ")^2+" +
        sum +
        "\\times(" +
        x +
        ")=" +
        x ** 2 +
        "-" +
        -sum * x +
        "=-" +
        product +
        "$이다.",
    )
    .join(" ");
  return {
    parameters: { sum, product, negativeRight: true },
    branch: "음의 상수항을 옮겨 두 음의 해를 찾음",
    content:
      "이차방정식 $x^2+" +
      sum +
      "x=-" +
      product +
      "$에서 오른쪽 상수항을 왼쪽으로 옮기시오. 인수분해로 두 해의 부호와 값을 구하고 원래 식에서 확인하시오.",
    ...response(
      answer,
      "곱이 영이 되는 조건을 쓰기 위해 오른쪽을 영으로 정리한다.",
      mark(
        move,
        "양변에 같은 양수를 더하거나 왼쪽의 상수항 부호를 알맞게 바꾸었다.",
        "음의 상수항을 왼쪽으로 옮기면 양의 상수항이 된다고 설명했다.",
        "음의 상수항을 부호 그대로 옮겼다.",
      ),
      "인수에 더할 두 수의 곱과 합이 모두 양수이므로 두 수는 모두 양수이다.",
      mark(
        factorization +
          " 따라서 " +
          rootList([-b, -a]) +
          "이고 원래 식에서 " +
          checking,
        "인수분해를 바르게 하거나 두 해를 찾았으나 대입 확인이 빠졌다.",
        "인수분해한 식을 전개한 뒤 각 인수가 영인 값을 원래 식에 대입했다.",
        "인수의 상수항이 양수이므로 해도 양수라고 판단했다.",
      ),
      answer,
    ),
  };
}

function zeroFactorCase(a: number, b: number): ReasoningCase {
  const net = a - b;
  const equation = zeroConstant(net);
  const answer = zeroAnswer(equation, [-net, 0]);
  const move =
    "양변에서 $" +
    b +
    "x$를 빼면 왼쪽의 일차항 계수는 $" +
    a +
    "-" +
    b +
    "=" +
    net +
    "$이고, 남은 식은 $" +
    equation +
    "$이다.";
  const factored = "$x(x+" + net + ")=0$이다.";
  const check = tex`$x=0$에서는 양변이 모두 $0$이다. $x=-${net}$에서는 왼쪽이 $(-${net})^2+${a}\times(-${net})=${net ** 2}-${a * net}=-${b * net}$이고 오른쪽도 $-${b * net}$이다.`;
  return {
    parameters: { a, b, zeroConstant: true },
    branch: "일차항을 옮겨 공통인수에서 영인 해를 찾음",
    content:
      "방정식 $x^2+" +
      a +
      "x=" +
      b +
      "x$에서 오른쪽의 일차항을 왼쪽으로 옮기시오. 왼쪽의 공통인수를 찾아 인수분해하고 해를 모두 구하시오. 구한 해를 원래 식에서 확인하시오.",
    ...response(
      answer,
      "양변에 들어 있는 일차항을 한쪽에 모으면 곱으로 정리할 수 있다.",
      mark(
        move,
        "양변에서 같은 일차항을 빼거나 왼쪽의 새 일차항 계수를 알맞게 계산했다.",
        "오른쪽의 일차항을 왼쪽으로 이항하여 일차항 두 개의 계수를 정리했다.",
        "오른쪽의 일차항을 왼쪽에 더했다.",
      ),
      "왼쪽에 남은 두 항 모두 $x$를 인수로 가지므로 공통인수로 묶을 수 있다.",
      mark(
        factored +
          " 한 인수라도 영이면 되므로 " +
          rootList([-net, 0]) +
          "이다. " +
          check,
        "공통인수로 묶거나 해를 모두 찾았으나 원래 식에서의 확인이 빠졌다.",
        "먼저 영이 해임을 확인하고 영과 다른 경우에만 양변을 $x$로 나누어 나머지 해를 찾았다.",
        "처음부터 양변을 $x$로 나누어 해 $0$을 빠뜨렸다.",
      ),
      answer,
    ),
  };
}

export const movingConstantEditions = [
  ...range(2, 5).flatMap((a) => range(6, 9).map((b) => sameSignCase(a, b))),
  ...range(4, 7).flatMap((a) =>
    range(2, 5).map((b) => zeroFactorCase(a + b, b)),
  ),
];

export function checkMovingConstantEdition(content: string) {
  if (sameSign.test(content)) {
    const [sum, product] = read(content, sameSign).map(Number);
    const roots = range(-sum, 0).filter((x) => x * x + sum * x === -product);
    requireCondition(roots.length === 2 && roots.every((x) => x < 0));
    const equation = positiveConstant(sum, product);
    return {
      answer: sameAnswer(equation, roots),
      methods: [
        ["$" + equation + "$"],
        ["$(x+" + -roots[1] + ")(x+" + -roots[0] + ")=0$"],
      ],
    };
  }
  if (zeroFactor.test(content)) {
    const [a, b] = read(content, zeroFactor).map(Number);
    const roots = range(-a, a).filter((x) => x * x + a * x === b * x);
    requireCondition(roots.length === 2 && roots[1] === 0);
    const net = -roots[0];
    const equation = zeroConstant(net);
    return {
      answer: zeroAnswer(equation, roots),
      methods: [["$" + equation + "$"], ["$x(x+" + net + ")=0$", "$x=0$"]],
    };
  }
}
