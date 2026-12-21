import { factor, interceptSection, mark, ratio } from "../m2Functions/common";
import { read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const interceptAnswer = (x: string, y: number) =>
  `$x$절편은 $${x}$이고 $y$절편은 $${y}$이다.`;

const sumPattern =
  /^일차함수 \$y=ax\+b\$에서 \$a=(-?\d+)\$이다\. \$x=(-?\d+)\$일 때와 \$x=(-?\d+)\$일 때의 함숫값을 더하면 \$(-?\d+)\$이다\. 이 두 함숫값을 각각 구하지 않고, 두 절편을 어떻게 구할 수 있는지 설명하시오\.$/;
const sumPrompt = (a: number, k: number, sum: number) =>
  `일차함수 $y=ax+b$에서 $a=${a}$이다. $x=-${k}$일 때와 $x=${k}$일 때의 함숫값을 더하면 $${sum}$이다. 이 두 함숫값을 각각 구하지 않고, 두 절편을 어떻게 구할 수 있는지 설명하시오.`;
const offsetPattern =
  /^일차함수 \$y=ax\+b\$에서 \$a=(-?\d+)\$이다\. \$x=(-?\d+)\$일 때와 \$x=(-?\d+)\$일 때의 함숫값을 더하면 \$(-?\d+)\$이다\. 두 입력의 가운데에서 함숫값을 구하고, 그 값으로 두 절편을 구하는 방법을 설명하시오\.$/;

function offsetCase(
  a: number,
  b: number,
  center: number,
  span: number,
): ReasoningCase {
  const left = center - span;
  const right = center + span;
  const mean = a * center + b;
  const sum = 2 * mean;
  const x = ratio(-b, a);
  const central = `두 입력의 가운데는 $(${factor(left)}+${factor(right)})\\div 2=${center}$이다. 일차함수에서 양옆으로 같은 거리만큼 움직이면 세로 변화량의 크기는 같고 부호는 반대이다. 따라서 가운데 입력에서의 함숫값은 두 함숫값의 평균 $${factor(sum)}\\div 2=${mean}$이다.`;
  const constant = `$x=${center}$에서 $a x=${a * center}$이므로 상수항은 $b=${factor(mean)}-${factor(a * center)}=${b}$이다.`;
  const intercepts = `$x=0$에서는 $y=b=${b}$이다. $y=0$에서는 $${a}x=${-b}$이므로 $x=${x}$이다.`;
  const answer = `가운데에서의 함숫값은 $${mean}$이다. ${interceptAnswer(x, b)}`;
  return {
    parameters: { a, left, right, sum },
    branch: "영이 아닌 가운데의 함숫값에서 일차항을 뺌",
    content: `일차함수 $y=ax+b$에서 $a=${a}$이다. $x=${left}$일 때와 $x=${right}$일 때의 함숫값을 더하면 $${sum}$이다. 두 입력의 가운데에서 함숫값을 구하고, 그 값으로 두 절편을 구하는 방법을 설명하시오.`,
    answer,
    steps: [
      "일차함수의 그래프에서는 가로로 같은 거리를 갈 때 세로 변화량의 크기도 같다.",
      central,
      constant,
      intercepts,
      answer,
    ],
    methods: [
      mark(
        central,
        "입력의 가운데 또는 그때의 함숫값이 되는 출력의 평균을 바르게 구했다.",
        "두 입력을 함수식에 넣어 더한 뒤, 식이 가운데 함숫값의 두 배임을 보였다.",
        "입력의 가운데가 영이 아닌데도 두 함숫값의 평균을 상수항이라고 했다.",
      ),
      mark(
        `${constant} ${intercepts}`,
        "가운데 함숫값에서 일차항을 빼거나 어느 한 절편을 바르게 구했다.",
        "가운데의 점에서 기울기만큼 이동하여 세로축에 닿는 높이를 구한 다음 가로축과 만나는 점을 찾았다.",
        "가운데 함숫값을 그대로 세로 절편으로 썼다.",
      ),
    ],
  };
}

function offsetGivens(content: string, figure?: Record<string, unknown>) {
  const [a, left, right, sum] = read(content, figure, offsetPattern).map(
    Number,
  );
  const center = (left + right) / 2;
  const mean = sum / 2;
  if (
    left >= right ||
    !a ||
    !center ||
    !Number.isInteger(center) ||
    !Number.isInteger(mean)
  )
    throw Error("가운데 입력의 조건을 확인해야 합니다.");
  return { a, mean, b: (sum - a * left - a * right) / 2 };
}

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
  cases: [
    ...[-3, -2, 4].flatMap((a) =>
      [-6, 8].flatMap((b) => [2, 5].map((k) => sumCase(a, b, k))),
    ),
    offsetCase(-3, 5, 2, 4),
    offsetCase(2, 7, 1, 3),
    offsetCase(4, -5, -2, 3),
    offsetCase(-2, 3, -1, 2),
  ],
  solve(content, figure) {
    if (offsetPattern.test(content)) {
      const { a, b, mean } = offsetGivens(content, figure);
      return `가운데에서의 함숫값은 $${mean}$이다. ${interceptAnswer(ratio(-b, a), b)}`;
    }
    const { a, b } = sumGivens(content, figure);
    return interceptAnswer(ratio(-b, a), b);
  },
  methodEvidence(content, figure) {
    if (offsetPattern.test(content)) {
      const { a, b, mean } = offsetGivens(content, figure);
      return [[`=${mean}$`], [`$y=b=${b}$`, `$x=${ratio(-b, a)}$`]];
    }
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
