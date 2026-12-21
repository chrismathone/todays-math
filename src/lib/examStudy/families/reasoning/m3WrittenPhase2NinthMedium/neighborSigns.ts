import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import type { ReasoningCase } from "../types";

function polynomial(sum: number, product: number, variable = "x") {
  return variable + "^2-" + sum + variable + "+" + product;
}

function answerFor(starts: number[]) {
  return starts.length === 0
    ? "조건을 만족하는 정수는 없다."
    : "조건을 만족하는 정수는 $" + starts.join(", ") + "$이다.";
}

function make(left: number, right: number) {
  const sum = left + right;
  const product = left * right;
  const hasNegative = right - left > 1;
  const starts = hasNegative ? [left, right - 1] : [];
  const answer = answerFor(starts);
  const factor = "$(x-" + left + ")(x-" + right + ")$";
  const interval = "$" + left + "<x<" + right + "$";
  return {
    parameters: { sum, product },
    branch: hasNegative ? "근 사이에 정수가 있음" : "근 사이에 정수가 없음",
    content:
      "정수 $n$과 그 바로 다음 정수 $n+1$을 각각 식 $" +
      polynomial(sum, product) +
      "$에 대입한다. 두 식의 값 중 정확히 하나만 음수가 되는 정수 $n$을 모두 구하시오. 값이 $0$이면 음수로 세지 않는다.",
    ...response(
      answer,
      "식에 넣는 두 정수의 차이는 $1$이므로 식의 값이 음수가 되는 범위의 경계를 살핀다.",
      mark(
        "곱이 $" +
          product +
          "$이고 합이 $" +
          sum +
          "$인 두 수 $" +
          left +
          ", " +
          right +
          "$를 이용해 주어진 식을 " +
          factor +
          "로 인수분해한다. 값이 $0$이 되는 두 근은 $" +
          left +
          ", " +
          right +
          "$이다.",
        "인수 하나를 바르게 찾았거나 두 근을 모두 구했으나 인수분해를 설명하지 않았다.",
        "두 수를 식에 직접 대입해 확인하고, 일차인수의 곱을 전개해 같은 식임을 보여도 된다.",
        "인수의 부호를 바꾸어 곱을 전개하면 일차항의 계수가 달라진다.",
      ),
      mark(
        "작은 근의 왼쪽에서는 두 인수가 모두 음수이고 큰 근의 오른쪽에서는 둘 다 양수이다. " +
          interval +
          "에서만 두 인수의 부호가 달라 곱이 음수이다. 두 근에서는 곱이 $0$이다. " +
          (hasNegative
            ? "따라서 음수가 나오는 정수 대입값은 $" +
              (left + 1) +
              "$부터 $" +
              (right - 1) +
              "$까지이다."
            : "두 근이 이웃한 정수이므로 음수가 나오는 정수 대입값은 없다."),
        "두 근 사이에서 두 인수의 부호가 다름을 보였으나 근에서의 값이나 정수 조건을 처리하지 않았다.",
        "두 근으로 나눈 세 범위마다 일차인수의 부호를 표로 확인해도 된다.",
        "곱이 영인 양 끝을 음수 범위에 포함했다.",
      ),
      mark(
        hasNegative
          ? "$n,n+1$ 중 정확히 하나만 이 범위에 들려면 연속한 두 정수가 범위의 왼쪽 끝 또는 오른쪽 끝을 지나야 한다. 왼쪽에서는 $n=" +
              left +
              "$일 때 $n+1=" +
              (left + 1) +
              "$만 들어가고, 오른쪽에서는 $n=" +
              (right - 1) +
              "$일 때 $n$만 들어간다. 그 밖의 $n$에서는 두 정수가 모두 범위 안에 있거나 모두 범위 밖에 있다."
          : "$n$과 $n+1$은 모두 정수이므로 어느 것도 음수인 식의 값을 만들지 못한다. 따라서 두 값 중 하나만 음수인 경우는 없다.",
        "앞에서 얻은 음수 정수 범위를 기준으로 경계 한 곳을 바르게 처리했거나, 범위가 비었을 때 두 대입값이 모두 음수가 아님을 설명했다.",
        "음수인 정수 대입값의 바로 앞과 바로 뒤를 각각 대조하여 같은 결론을 얻어도 된다.",
        "음수가 나오는 정수 대입값을 그대로 모두 $n$의 답으로 썼다.",
      ),
      answer,
    ),
  };
}

const zerosStem =
  /^정수 \$n\$과 그 바로 다음 정수 \$n\+1\$을 각각 식 \$x\^2-(\d+)x\+(\d+)\$에 대입한다\. 두 값 중 정확히 하나만 영이 되는 정수 \$n\$을 모두 구하시오\. 두 값이 모두 영인 경우는 세지 않는다\.$/;
function makeZeros(left: number): ReasoningCase {
  const right = left + 1,
    sum = left + right,
    product = left * right;
  const answer = answerFor([left - 1, right]);
  const factor = `합이 $${sum}$이고 곱이 $${product}$인 두 수는 $${left}$, $${right}$이다. 따라서 주어진 식을 $(x-${left})(x-${right})$로 인수분해할 수 있고, 식이 영이 되는 수는 두 수뿐이다.`;
  const collect = `두 근이 연속한 정수이므로 $${left}$를 첫 수로 잡으면 $n$과 $n+1$이 모두 근이 된다. 이 경우는 정확히 하나만 영이라는 조건에서 제외된다.`;
  const conclusion = `첫 근의 바로 앞인 $n=${left - 1}$에서는 두 번째 값만 영이다. 둘째 근을 첫 수로 하는 $n=${right}$에서는 첫 번째 값만 영이다. 다른 경우에는 두 근 중 어느 것도 대입하지 않는다.`;
  return {
    parameters: { sum, product, exactlyOneZero: true },
    branch: "두 근이 이웃해 두 값이 모두 영인 한 경계를 제거",
    content: `정수 $n$과 그 바로 다음 정수 $n+1$을 각각 식 $${polynomial(sum, product)}$에 대입한다. 두 값 중 정확히 하나만 영이 되는 정수 $n$을 모두 구하시오. 두 값이 모두 영인 경우는 세지 않는다.`,
    ...response(
      answer,
      "식이 영이 되는 대입값은 인수분해로 확인한다.",
      mark(
        factor,
        "인수 하나를 바르게 구하거나 두 근을 확인했다.",
        "두 근을 대입하고 두 일차식의 곱을 전개해 근이 더 생기지 않음을 확인했다.",
        "영이 되는 대입값을 찾지 않고 작은 값만 골랐다.",
      ),
      mark(
        collect,
        "두 근이 이웃하여 두 대입값이 함께 영이 되는 경우가 있음을 확인했다.",
        "두 근이 각각 첫 수와 둘째 수에 오는 경우를 나열해 겹치는 경우를 지웠다.",
        "두 값이 영인 대입 쌍도 한 해로 셌다.",
      ),
      mark(
        conclusion,
        "첫 근 전이나 둘째 근부터 시작하는 경우 중 하나를 바르게 찾았다.",
        "영이 되는 두 수 앞뒤의 연속 쌍을 직접 확인했다.",
        "근 자체를 모두 $n$의 답으로 적었다.",
      ),
      answer,
    ),
  };
}

export const neighborSigns = written({
  id: "reasoning-m3-medium-quadratic-neighbor-signs",
  grade: "중3",
  section: "이차방정식의 풀이",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m3-02-02-c2"],
  title: "연속하는 두 정수에서 이차식의 음수가 시작되거나 끝나는 자리",
  insight:
    "인수분해로 근을 찾고 곱의 부호로 음수인 정수 범위를 정한다. 연속한 두 정수가 이 범위의 경계를 지나는 경우만 성립한다.",
  cases: [
    ...[
      [2, 3],
      [2, 4],
      [3, 7],
      [4, 5],
      [4, 8],
      [5, 7],
      [6, 7],
      [7, 11],
    ].map(([a, b]) => make(a, b)),
    makeZeros(3),
    makeZeros(8),
  ],
  inspect(content) {
    if (zerosStem.test(content)) {
      const [sum, product] = read(content, zerosStem).map(Number);
      const evaluate = (x: number) => x * x - sum * x + product;
      const [left, right] = range(0, sum).filter((x) => evaluate(x) === 0);
      requireCondition(right === left + 1);
      const starts = range(-1, sum).filter(
        (n) => (evaluate(n) === 0) !== (evaluate(n + 1) === 0),
      );
      return proof(answerFor(starts), `$(x-${left})(x-${right})$`, "모두 근", [
        `$n=${left - 1}$`,
        `$n=${right}$`,
      ]);
    }
    const [sum, product] = read(
      content,
      /^정수 \$n\$과 그 바로 다음 정수 \$n\+1\$을 각각 식 \$x\^2-(\d+)x\+(\d+)\$에 대입한다\. 두 식의 값 중 정확히 하나만 음수가 되는 정수 \$n\$을 모두 구하시오\. 값이 \$0\$이면 음수로 세지 않는다\.$/,
    ).map(Number);
    requireCondition(sum >= 4 && sum <= 30 && product > 0 && product < 200);
    const evaluate = (x: number) => x * x - sum * x + product;
    const roots = range(0, sum).filter((x) => evaluate(x) === 0);
    requireCondition(roots.length === 2 && roots[0] > 0);
    const [left, right] = roots;
    // For x <= 0 or x >= sum, x(x-sum)+product is positive.
    const starts = range(-1, sum).filter(
      (n) => evaluate(n) < 0 !== evaluate(n + 1) < 0,
    );
    const answer = answerFor(starts);
    return proof(
      answer,
      "$(x-" + left + ")(x-" + right + ")$",
      "$" + left + "<x<" + right + "$",
      starts.length
        ? ["$n=" + left + "$", "$n=" + (right - 1) + "$"]
        : "어느 것도 음수인 식의 값을 만들지 못한다",
    );
  },
});
