import { mark, read, requireCondition, written } from "../foundations/shared";
import { response } from "../lessons/shared";
import { coefficient, signed } from "../m2Depth/shared";

type Terms = readonly [number, number, number];

function polynomial([a, b, c]: Terms) {
  const x = b ? `${b > 0 && a ? "+" : ""}${coefficient(b)}x` : "";
  return `${a ? `${coefficient(a)}x^2` : ""}${x}${a || b ? signed(c) : c}`;
}

const impossible = "정수 계수 다항식 $T$는 없다.";

function make(a: Terms, b: Terms) {
  const difference: Terms = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [u, v, w] = difference;
  const possible = difference.every((n) => n % 2 === 0);
  const t = polynomial([u / 2, v / 2, w / 2]);
  const termNames = ["이차항의 계수가", "일차항의 계수가", "상수항이"];
  const oddTerm = termNames[difference.findIndex((n) => n % 2 !== 0)];
  const answer = possible ? `$T=${t}$` : impossible;
  return {
    parameters: { a, b },
    branch: possible ? "각 계수가 모두 짝수이다" : "홀수인 계수가 남는다",
    content: `두 다항식 $A=${polynomial(a)}$, $B=${polynomial(b)}$이다. $A$에는 $T$를 더하고 $B$에서는 같은 $T$를 빼서 두 결과가 같은 다항식이 되게 하려고 한다. 모든 계수가 정수인 다항식 $T$가 있는지 판단하시오. 있으면 그 식을 구하고, 없으면 어느 항 때문에 불가능한지 설명하시오.`,
    ...response(
      answer,
      mark(
        "두 결과가 같으면 $A+T=B-T$이다. 양변에 $T$를 더하고 $A$를 빼면 $2T=B-A$이다. 따라서 두 다항식의 차에서 각 항의 계수가 모두 짝수여야 정수 계수의 $T$를 얻을 수 있다.",
        "두 결과를 $A+T$와 $B-T$로 나타내고 같다고 놓았다.",
        "같은 항끼리 비교해 각 계수를 옮길 때 두 식의 계수 차가 그 계수의 두 배여야 한다고 설명해도 된다.",
        "한 식에서 뺀 양만큼 다른 식에 더하면 두 식의 차가 그 양만큼만 줄어든다고 보았다.",
      ),
      "$T$에 이차항보다 높은 차수의 항이 있으면 $2T$에도 그 항이 남으므로, $T$는 이차 이하의 식이다.",
      mark(
        `$A$의 각 항의 부호를 바꾸어 $B$에 더하고 동류항을 모으면 $B-A=${polynomial(difference)}$이다. 이차항의 계수, 일차항의 계수, 상수항은 각각 $${u}$, $${v}$, $${w}$이다.`,
        "$A$의 각 항의 부호를 바꾸고 차에서 두 계수 이상을 바르게 구했다.",
        "이차항, 일차항, 상수항의 계수를 세 번 따로 빼도 된다.",
        "$A$의 첫 항만 부호를 바꾸었다.",
      ),
      mark(
        possible
          ? `세 값이 모두 짝수이므로 각 계수를 $2$로 나누어 $T=${t}$를 얻는다. 이 식의 두 배가 $B-A$이므로 $A+T=B-T$가 성립한다.`
          : `$B-A$의 ${oddTerm} 홀수이다. 정수 계수인 $T$의 각 계수를 $2$배 하면 모두 짝수이므로 $2T=B-A$를 만족할 수 없다. 따라서 정수 계수 다항식 $T$는 없다.`,
        possible
          ? "자신이 구한 차에서 계수의 홀짝을 확인하고 두 계수 이상을 절반으로 줄였다."
          : "차에서 어느 항의 계수가 홀수인지 바르게 짚었다.",
        possible
          ? "구한 식을 두 결과에 각각 넣어 실제로 같은 다항식이 되는지 확인해도 된다."
          : "해당 항의 계수만 비교해서 그 항이 양쪽에서 같아질 수 없음을 보여도 된다.",
        "정수 계수 조건을 확인하지 않고 분수 계수의 다항식을 답으로 썼다.",
      ),
      possible
        ? `따라서 구하는 다항식은 $T=${t}$ 하나이다.`
        : "같은 항의 계수는 서로 맞아야 하므로 다른 항을 더해도 홀수 계수는 고쳐지지 않는다.",
    ),
  };
}

export const polynomialTransfer = written({
  id: "reasoning-m2-lower-polynomial-transfer",
  grade: "중2",
  section: "다항식의 덧셈과 뺄셈",
  difficulty: "심화하",
  title: "정수 계수 다항식을 옮겨 두 식을 같게 만들기",
  insight:
    "두 결과를 같게 만드는 양은 원래 차의 절반이다. 각 동류항의 계수가 정수 조건을 만족하는지 가린다.",
  directSelectionOnly: true,
  prerequisites: ["m1-03-05-c1"],
  cases: (
    [
      [
        [3, -4, 7],
        [7, 2, -3],
      ],
      [
        [4, 5, -7],
        [6, -3, 4],
      ],
      [
        [5, 6, 9],
        [3, -4, -3],
      ],
      [
        [7, -6, 4],
        [4, 2, 8],
      ],
      [
        [6, -5, -2],
        [2, 3, 8],
      ],
      [
        [2, 4, 7],
        [8, -3, 5],
      ],
      [
        [7, 3, -3],
        [9, -5, 5],
      ],
      [
        [4, -8, 5],
        [8, -2, -4],
      ],
    ] as const
  ).map(([a, b]) => make(a, b)),
  inspect(content) {
    const [a, b, c, d, e, f] = read(
      content,
      /^두 다항식 \$A=(\d+)x\^2([+-]\d+)x([+-]\d+)\$, \$B=(\d+)x\^2([+-]\d+)x([+-]\d+)\$이다\. \$A\$에는 \$T\$를 더하고 \$B\$에서는 같은 \$T\$를 빼서 두 결과가 같은 다항식이 되게 하려고 한다\. 모든 계수가 정수인 다항식 \$T\$가 있는지 판단하시오\. 있으면 그 식을 구하고, 없으면 어느 항 때문에 불가능한지 설명하시오\.$/,
    ).map(Number);
    const pairs = [
      [a, d],
      [b, e],
      [c, f],
    ];
    // Each matching coefficient must be the mean of its two original values.
    const [m, n, p] = pairs.map(([left, right]) => (left + right) / 2);
    const possible = [m, n, p].every(Number.isInteger);
    requireCondition(a > 0 && d > 0);
    return {
      answer: possible
        ? `$T=${polynomial([m - a, n - b, p - c])}$`
        : impossible,
      methods: [
        ["$2T=B-A$"],
        [`$B-A=${polynomial([d - a, e - b, f - c])}$`],
        [possible ? "$2$로 나누어" : "홀수"],
      ],
    };
  },
});
