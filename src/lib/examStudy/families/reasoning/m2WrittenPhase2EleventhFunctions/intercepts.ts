import { factor, interceptSection, mark, ratio } from "../m2Functions/common";
import { read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const interceptAnswer = (x: string, y: number) =>
  `$x$절편은 $${x}$이고 $y$절편은 $${y}$이다.`;

const sumPattern =
  /^일차함수 \$y=ax\+b\$에서 \$a=(-?\d+)\$이다\. \$x=(-?\d+)\$일 때와 \$x=(-?\d+)\$일 때의 함숫값을 더하면 \$(-?\d+)\$이다\. 이 두 함숫값을 각각 구하지 않고, 두 절편을 어떻게 구할 수 있는지 설명하시오\.$/;
const sumPrompt = (a: number, k: number, sum: number) =>
  `일차함수 $y=ax+b$에서 $a=${a}$이다. $x=-${k}$일 때와 $x=${k}$일 때의 함숫값을 더하면 $${sum}$이다. 이 두 함숫값을 각각 구하지 않고, 두 절편을 어떻게 구할 수 있는지 설명하시오.`;

function sumCase(a: number, b: number, k: number): ReasoningCase {
  const sum = 2 * b;
  const x = ratio(-b, a);
  const combined = `$(a\\times(-${k})+b)+(a\\times${k}+b)=2b$`;
  const constant = `$b=${sum}\\div 2=${b}$`;
  const answer = interceptAnswer(x, b);
  return {
    parameters: { a, k, sum },
    branch: Number.isInteger(-b / a) ? "정수 가로 절편" : "분수 가로 절편",
    content: sumPrompt(a, k, sum),
    answer,
    steps: [
      `$x=-${k}$와 $x=${k}$를 대입한 두 식을 더하면 ${combined}이다.`,
      `입력값이 서로 반대여서 $a$가 곱해진 항은 합이 $0$이고, $b$는 두 번 더해진다. 두 값의 합이 $${sum}$이므로 ${constant}이다.`,
      `$y$축 위에서는 $x=0$이다. 이때 $y=b=${b}$이므로 $y$절편은 $${b}$이다.`,
      `$x$축 위에서는 $y=0$이다. 따라서 $0=${a}x+${factor(b)}$에서 $${a}x=${-b}$이고, $x=${x}$이다.`,
      `두 축을 만나는 점은 각각 $(${x},0)$과 $(0,${b})$이다. 따라서 ${answer}`,
    ],
    methods: [
      mark(
        `${combined}라고 정리하여 ${constant}를 얻었다.`,
        `$a\\times(-${k})$와 $a\\times${k}$의 합이 $0$임을 보였다.`,
        "두 입력의 평균이 $0$이고 두 출력의 평균이 상수항과 같음을 식으로 보였다.",
        "함숫값의 합을 그대로 상수항이라고 보았다.",
      ),
      mark(
        `$x=0$일 때 $y=b=${b}$이고, $y=0$일 때 $x=${x}$임을 각각 확인했다.`,
        "어느 한 절편을 찾기 위해 대입해야 하는 좌표를 정확하게 썼다.",
        "두 축 위의 점을 각각 식에 대입해 어느 좌표가 절편인지 확인했다.",
        "두 절편의 좌표를 하나의 순서쌍으로 묶어 같은 점이라고 판단했다.",
      ),
    ],
  };
}

export const interceptFromSymmetricInputs: ReasoningFamily = {
  id: "reasoning-m2-phase2-intercepts-from-symmetric-inputs",
  grade: "중2",
  section: interceptSection,
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-04-01-c3", "m2-04-01-c4"],
  title: "반대인 입력에서 나온 함숫값의 합으로 절편 구하기",
  insight:
    "서로 반대인 입력에서는 일차항이 합에서 사라진다. 함숫값 두 개를 각각 복원하지 않고 상수항을 바로 되찾아 두 절편을 정할 수 있다.",
  cases: [-3, -2, 4].flatMap((a) =>
    [-6, 8].flatMap((b) => [2, 5].map((k) => sumCase(a, b, k))),
  ),
  solve(content, figure) {
    const { a, b } = sumGivens(content, figure);
    return interceptAnswer(ratio(-b, a), b);
  },
  methodEvidence(content, figure) {
    const { a, b, sum } = sumGivens(content, figure);
    return [[`$b=${sum}\\div 2=${b}$`], [`$y=b=${b}$`, `$x=${ratio(-b, a)}$`]];
  },
};
function sumGivens(content: string, figure?: Record<string, unknown>) {
  const [a, low, high, sum] = read(content, figure, sumPattern).map(Number);
  if (!a || low >= high || low !== -high || sum % 2)
    throw Error("함숫값 합의 조건을 확인해야 합니다.");
  const b = (sum - a * low - a * high) / 2;
  return { a, b, sum };
}
