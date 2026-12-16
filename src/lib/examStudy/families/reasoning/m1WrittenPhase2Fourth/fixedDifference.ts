import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /^두 정수 \$a\$, \$b\$가 \$a\+(\d+)=b\+(\d+)\$[을를] 만족한다\. \$a-b\$와 \$a\+b\$ 중 언제나 같은 값으로 정해지는 식을 찾고 그 값을 구하시오\. 값이 정해지지 않는 식은 처음 등식을 만족하는 두 예를 들어 설명하시오\.$/;

function check(content: string, figure?: Record<string, unknown>) {
  const [p, q] = read(content, figure, prompt).map(Number);
  // Take b=0, then change b while keeping both expressions equal.
  const possibleA = (b: number) =>
    Array.from({ length: 2 * (p + q) + 1 }, (_, i) => i - p - q).filter(
      (a) => a + p === b + q,
    );
  const [difference] = possibleA(0);
  const [next] = possibleA(1);
  if (difference === undefined || next === undefined || difference === next + 1)
    throw new Error("서로 다른 두 합을 확인해야 합니다.");
  return difference;
}

const conclusion = (difference: number) =>
  `$a-b=${difference}$이고 $a+b$의 값은 정해지지 않는다.`;

function make(p: number, q: number): ReasoningCase {
  const difference = q - p;
  const a = q;
  const b = p;
  const total = p + q;
  const answer = conclusion(difference);
  const subtraction = `$a-b=${q}-${p}=${difference}$`;
  return {
    parameters: { p, q },
    branch: p === q ? "두 수가 같음" : p > q ? "차가 음수" : "차가 양수",
    content: `두 정수 $a$, $b$가 $a+${p}=b+${q}$를 만족한다. $a-b$와 $a+b$ 중 언제나 같은 값으로 정해지는 식을 찾고 그 값을 구하시오. 값이 정해지지 않는 식은 처음 등식을 만족하는 두 예를 들어 설명하시오.`,
    answer,
    steps: [
      `주어진 등식의 양변에서 같은 식 $b+${p}$를 빼도 등식은 성립한다.`,
      `왼쪽의 $${p}$와 오른쪽의 $b$가 사라져 ${subtraction}이다. 그러므로 처음 등식을 만족하는 두 수의 차는 언제나 $${difference}$이다.`,
      `$a=${a}$, $b=${b}$이면 처음 등식의 양변이 모두 $${total}$이다. 이때 두 수의 합은 $${total}$이다.`,
      `$a$와 $b$를 모두 $1$씩 늘리면 처음 등식의 양변이 모두 $1$씩 늘어난다. $a=${a + 1}$, $b=${b + 1}$일 때 양변은 모두 $${total + 1}$이고 두 수의 합은 $${total + 2}$이다.`,
      `처음 등식을 만족하는 두 예의 합이 서로 다르다. 따라서 ${answer}`,
    ],
    methods: [
      mark(
        `양변에서 $b+${p}$를 똑같이 빼서 ${subtraction}임을 밝혔다.`,
        "양변에서 빼야 하는 같은 식을 찾았다.",
        "양변에서 같은 수를 두 번 빼거나 등식의 성질을 근거로 이항했다.",
        "좌변에서 뺀 것과 우변에서 뺀 것이 다르다.",
      ),
      mark(
        `처음 등식을 만족하는 두 짝을 보였고 두 예의 합이 $${total}$과 $${total + 2}$로 다름을 밝혔다.`,
        "처음 등식을 만족하는 한 짝과 그 짝의 합을 바르게 구했다.",
        "임의의 한 정수 쌍을 골라 두 수를 함께 한 칸씩 옮기면 등식이 유지되고 합은 $2$만큼 바뀜을 두 짝으로 보였다.",
        "처음 등식을 만족하지 않는 짝으로 합이 달라진다고 판단했다.",
      ),
    ],
  };
}

export const fixedDifference: ReasoningFamily = {
  id: "reasoning-m1-phase2-fixed-difference",
  grade: "중1",
  difficulty: "심화하",
  section: "등식의 성질",
  directSelectionOnly: true,
  prerequisites: ["m1-02-03-c5", "m1-03-01-c3"],
  title: "등식이 정하는 차와 달라질 수 있는 합",
  insight:
    "양변에 같은 식을 빼면 두 수의 차 하나가 정해진다. 두 수를 함께 움직여도 원래 등식이 유지되는 두 예를 만들면 합은 정해지지 않음을 확인할 수 있다.",
  cases: [3, 5, 7, 9, 11, 13].flatMap((p, i) =>
    [p - 2 - i, p, p + 2 + i].map((q) => make(p, q)),
  ),
  solve(content, figure) {
    return conclusion(check(content, figure));
  },
  methodEvidence(content, figure) {
    const [p, q] = read(content, figure, prompt).map(Number);
    const difference = check(content, figure);
    const equalSides = q + p;
    return [
      [`$a-b=${q}-${p}=${difference}$`],
      [`$${equalSides}$`, `$${equalSides + 2}$`],
    ];
  },
};
