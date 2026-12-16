import { mark, read, requireCondition, written } from "../foundations/shared";
import { response } from "../lessons/shared";
import { coefficient, signed } from "../m2Depth/shared";

function linear(b: number, c: number) {
  return b ? `${coefficient(b)}x${signed(c)}` : String(c);
}

function answerFor(first: string, second: string) {
  return `각각 지운 뒤 더하면 $${first}$이고, 더한 뒤 지우면 $${second}$이다.`;
}

function make(
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
  f: number,
) {
  const first = linear(b + e, c + f);
  const cancels = a + d === 0;
  const second = cancels ? String(c + f) : first;
  return {
    parameters: { a, b, c, d, e, f },
    branch: cancels ? "합에서 이차항이 사라진다" : "합에서 이차항이 남는다",
    content: `어떤 규칙은 영이 아닌 다항식에서 차수가 가장 높은 항 하나를 지운다. 두 이차식 $A=${a}x^2${signed(b)}x${signed(c)}$, $B=${d}x^2${signed(e)}x${signed(f)}$에 이 규칙을 쓴다. 각각 지운 뒤 더한 결과와 더한 뒤 지운 결과를 구하시오. 두 이차식의 합이 영이 아닌 경우, 두 방법의 결과가 같아지는 조건을 이차항의 계수로 설명하시오.`,
    ...response(
      answerFor(first, second),
      mark(
        `각각 지우면 두 이차식의 이차항이 없어진다. 남은 동류항을 더하면 $${first}$이다.`,
        "각각 지울 때는 두 식에서 이차항을 없앤다는 점을 확인했다.",
        "두 식에서 이차항 아래의 항만 남긴 뒤 그 계수를 모아도 된다.",
        "각각 지울 때 이차항의 계수의 합으로 지울 항을 골랐다.",
      ),
      `먼저 더하는 방법에서는 이차항의 계수의 합 $${a + d}$가 지울 항의 차수를 결정한다.`,
      mark(
        cancels
          ? `이번 두 식의 이차항은 더할 때 상쇄되어 $A+B=${first}$이다. 이 합에서 차수가 가장 높은 일차항을 지우면 $${second}$이다.`
          : `이번에는 $A+B=${a + d}x^2${signed(b + e)}x${signed(c + f)}$이다. 이차항이 남으므로 이 합에서 이차항을 지우면 $${second}$이다.`,
        "먼저 더했을 때 이차항이 남는지 바르게 확인했다.",
        "두 이차항을 먼저 더해서 지울 항의 차수를 정한 뒤 필요한 계수만 더해도 된다.",
        "합에서 계수가 영인 항을 가장 높은 차수의 항이라고 보았다.",
      ),
      mark(
        "일반적으로 두 이차항의 계수의 합이 $0$이 아니면 두 방법 모두 이차항만 없애므로 결과가 같다. 그 합이 $0$이면 각각 지운 뒤 더한 결과는 처음 두 식의 합과 같다. 먼저 더한 뒤 지우면 그 합에서 영이 아닌 항을 하나 더 없애므로 결과가 다르다.",
        "이차항의 계수의 합이 $0$이 아닐 때 두 결과가 같음을 설명했다.",
        "계수의 합이 $0$일 때에는 먼저 더한 식이 일차식이면 일차항, 상수이면 그 상수항이 더 없어짐을 나누어 설명해도 된다.",
        "각각 지운 뒤 더하는 것과 더한 뒤 지우는 것이 언제나 같다고 판단했다.",
      ),
      answerFor(first, second),
    ),
  };
}

export const removeHighestTerm = written({
  id: "reasoning-m2-lower-remove-highest-term",
  grade: "중2",
  section: "다항식의 덧셈과 뺄셈",
  difficulty: "심화하",
  title: "최고차항 지우기와 덧셈의 순서 비교",
  insight:
    "합에서 이차항의 상쇄 여부를 확인하고, 적용 순서가 결과를 바꾸는 조건을 설명한다.",
  directSelectionOnly: true,
  cases: [
    [3, -4, 7, -3, 7, -5],
    [4, 8, -6, 3, -5, 2],
    [5, 2, 4, -5, -7, 3],
    [6, -4, 5, -2, 7, 3],
    [7, 3, -5, -7, -6, 9],
    [3, 2, -4, -5, 6, -3],
    [2, -7, 5, -2, 3, 4],
    [5, 3, 7, 2, -5, -3],
  ].map(([a, b, c, d, e, f]) => make(a, b, c, d, e, f)),
  inspect(content) {
    const [a, b, c, d, e, f] = read(
      content,
      /^어떤 규칙은 영이 아닌 다항식에서 차수가 가장 높은 항 하나를 지운다\. 두 이차식 \$A=(\d+)x\^2([+-]\d+)x([+-]\d+)\$, \$B=(-?\d+)x\^2([+-]\d+)x([+-]\d+)\$에 이 규칙을 쓴다\. 각각 지운 뒤 더한 결과와 더한 뒤 지운 결과를 구하시오\. 두 이차식의 합이 영이 아닌 경우, 두 방법의 결과가 같아지는 조건을 이차항의 계수로 설명하시오\.$/,
    ).map(Number);
    const sum = [c + f, b + e, a + d];
    const top = sum.findLastIndex((n) => n !== 0);
    requireCondition(a !== 0 && d !== 0 && top >= 0);
    const first = linear(sum[1], sum[0]);
    sum[top] = 0;
    const second = linear(sum[1], sum[0]);
    return {
      answer: answerFor(first, second),
      methods: [
        [`$${first}$`],
        [`$${second}$`, "합에서"],
        ["두 이차항의 계수의 합이 $0$이 아니면"],
      ],
    };
  },
});
