import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /^일차방정식 \$(\d+)\(x-(\d+)\)\+(\d+)=(\d+)\(\2-x\)\+(\d+)\$[을를] 풀려고 한다\. 두 괄호를 각각 전개하는 대신 괄호 속 두 식의 관계를 이용해 \$x-\2\$의 값을 먼저 구하고 해를 구하시오\.$/;

function check(content: string, figure?: Record<string, unknown>) {
  const [a, p, b, c, d] = read(content, figure, prompt).map(Number);
  const left = (x: number) => a * (x - p) + b;
  const right = (x: number) => c * (p - x) + d;
  const gap = (x: number) => left(x) - right(x);
  const slope = gap(1) - gap(0);
  if (!slope) throw new Error("일차방정식이어야 합니다.");
  const x = -gap(0) / slope;
  return { x, p, difference: x - p, slope };
}

const conclusion = (p: number, difference: number, x: number) =>
  `$x-${p}=${difference}$이고 해는 $x=${x}$이다.`;

function make(
  a: number,
  p: number,
  c: number,
  difference: number,
): ReasoningCase {
  const slope = a + c;
  const shift = slope * difference;
  const b = 5 + Math.max(0, -shift);
  const d = b + shift;
  const x = p + difference;
  const level = a * difference + b;
  const reversal = `$${p}-x=-(x-${p})$`;
  const combined = `$${slope}(x-${p})=${shift}$`;
  return {
    parameters: { a, b, c, d, p },
    branch: difference < 0 ? "괄호의 값이 음수" : "괄호의 값이 양수",
    content: `일차방정식 $${a}(x-${p})+${b}=${c}(${p}-x)+${d}$을 풀려고 한다. 두 괄호를 각각 전개하는 대신 괄호 속 두 식의 관계를 이용해 $x-${p}$의 값을 먼저 구하고 해를 구하시오.`,
    answer: conclusion(p, difference, x),
    steps: [
      `괄호 안에서 빼는 순서가 반대이므로 ${reversal}이다.`,
      `우변의 괄호를 바꿔 쓰면 $${a}(x-${p})+${b}=-${c}(x-${p})+${d}$이다. 이제 두 변에 같은 식 $x-${p}$의 배수가 있다.`,
      `우변의 $-${c}(x-${p})$를 좌변으로 이항하고, 좌변의 $${b}$를 우변으로 이항한다. 같은 식의 배수를 모으면 ${combined}이다.`,
      `양변을 $${slope}$로 나누면 $x-${p}=${difference}$이다. 양변에 $${p}$를 더하면 $x=${x}$이다.`,
      `원래 등식에 이 값을 넣으면 좌변은 $${a}\\times(${difference})+${b}=${level}$, 우변은 $${c}\\times(${-difference})+${d}=${level}$로 같다. 같은 식의 배수를 모은 뒤 계수가 영이 아니어서 이 해만 얻는다.`,
    ],
    methods: [
      mark(
        `${reversal}임을 이용하여 우변의 문자식을 $-${c}(x-${p})$로 바꿨다.`,
        "괄호 안 두 식의 값이 서로 부호만 다름을 밝혔다.",
        `$x-${p}$를 새 문자로 두고 우변의 괄호를 그 문자의 반대 부호로 읽었다.`,
        "두 괄호를 부호까지 같은 식이라고 보았다.",
      ),
      mark(
        `이항해 ${combined}을 얻어 $x-${p}=${difference}$, $x=${x}$을 차례로 구했다.`,
        "같은 괄호의 배수를 이항하여 한 변에 모았다.",
        "괄호를 새 문자로 써서 일차방정식을 푼 뒤 원래 문자로 돌아왔다.",
        "괄호의 값을 원래 미지수의 값으로 그대로 썼다.",
      ),
    ],
  };
}

export const reversedParentheses: ReasoningFamily = {
  id: "reasoning-m1-phase2-reversed-parentheses",
  grade: "중1",
  difficulty: "심화하",
  section: "일차방정식의 풀이",
  directSelectionOnly: true,
  prerequisites: ["m1-03-03-c5", "m1-03-03-c2"],
  title: "빼는 순서가 반대인 괄호를 한 덩어리로 풀기",
  insight:
    "빼는 순서가 반대인 두 식의 값은 서로 반대이다. 같은 괄호의 배수를 한쪽에 모아 괄호의 값부터 구하면 양쪽을 따로 전개할 필요 없이 일차방정식을 풀 수 있다.",
  cases: [3, 5, 7].flatMap((p, i) =>
    [2, 3].flatMap((a) => [-3, -2, 1, 3].map((n) => make(a, p, 2 + i, n))),
  ),
  solve(content, figure) {
    const { x, p, difference } = check(content, figure);
    return conclusion(p, difference, x);
  },
  methodEvidence(content, figure) {
    const { x, p, difference, slope } = check(content, figure);
    return [
      [`$${p}-x=-(x-${p})$`],
      [`$${slope}(x-${p})=${difference * slope}$`, `$x=${x}$`],
    ];
  },
};
