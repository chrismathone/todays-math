import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const positions = [
  "좌변의 계수",
  "좌변의 상수항",
  "우변의 계수",
  "우변의 상수항",
];
const prompt =
  /^등식 \$([2-9])x\+(\d+)=([2-9])x\+(\d+)\$에서 \$x\$의 계수 두 개와 상수항 두 개 중 한 곳의 수만 \$(\d+)\$만큼 늘린다\. 바꾼 등식에서 \$x=(\d+)\$[이가] 해가 되도록 고칠 수 있는 위치를 모두 쓰고 이유를 설명하시오\.$/;

function check(content: string, figure?: Record<string, unknown>) {
  const [a, b, c, d, increment, x] = read(content, figure, prompt).map(Number);
  const values = [a, b, c, d];
  const valid = positions.filter((_, index) => {
    const [p, q, r, s] = values.map(
      (v, i) => v + (i === index ? increment : 0),
    );
    return p * x + q === r * x + s;
  });
  return { left: a * x + b, right: c * x + d, valid };
}

function make(
  x: number,
  increment: number,
  leftIsSmaller: boolean,
  coefficient: boolean,
): ReasoningCase {
  const a = 3 + (increment % 2);
  const c = a + 1;
  const b = 14 + 2 * x + increment;
  const change = coefficient ? increment * x : increment;
  const d = b - x + (leftIsSmaller ? change : -change);
  const left = a * x + b;
  const right = c * x + d;
  const small = leftIsSmaller ? "좌변" : "우변";
  const large = leftIsSmaller ? "우변" : "좌변";
  const answer =
    x === 1
      ? small + "의 계수 또는 " + small + "의 상수항"
      : small + (coefficient ? "의 계수" : "의 상수항");
  const values = `좌변은 $${left}$, 우변은 $${right}$`;
  const gap = `$${Math.max(left, right)}-${Math.min(left, right)}=${change}$`;
  const changes = `계수를 늘리면 $${increment}\\times${x}=${increment * x}$만큼, 상수항을 늘리면 $${increment}$만큼 증가한다`;
  return {
    parameters: { a, b, c, d, increment, x },
    branch: x === 1 ? "두 위치" : coefficient ? "계수만" : "상수항만",
    content: `등식 $${a}x+${b}=${c}x+${d}$에서 $x$의 계수 두 개와 상수항 두 개 중 한 곳의 수만 $${increment}$만큼 늘린다. 바꾼 등식에서 $x=${x}$가 해가 되도록 고칠 수 있는 위치를 모두 쓰고 이유를 설명하시오.`,
    answer,
    steps: [
      `$x=${x}$가 해가 되려면 이 값을 넣었을 때 양변의 값이 같아야 한다.`,
      `처음 등식에 대입하면 ${values}이다. ${small}의 값이 ${large}의 값보다 작고, 두 값의 차는 ${gap}이다.`,
      `큰 쪽인 ${large}의 수를 늘리면 차가 더 커진다. 따라서 작은 쪽인 ${small}의 값만 $${change}$만큼 커져야 한다.`,
      `$x=${x}$에서 ${changes}.`,
      `$${change}$만큼 증가시키는 위치는 ${answer}이다. 이 위치를 고치면 양변의 값이 모두 $${Math.max(left, right)}$이 된다.`,
    ],
    methods: [
      mark(
        `대입하면 ${values}이므로 ${small}의 값이 작고 차는 ${gap}이다.`,
        "두 변 중 한쪽의 값을 정확히 계산했다.",
        "대입한 두 식의 차를 먼저 계산해 작은 쪽과 차를 밝혔다.",
        "문자항의 계수끼리만 비교해 작은 쪽을 판단했다.",
      ),
      mark(
        `${changes}. 작은 쪽에서 두 값의 차만큼 증가시키는 위치로 ${answer}를 찾았다.`,
        "작은 쪽을 고쳐야 하는 이유를 밝혔거나 한 종류의 항을 바꿀 때의 증가량을 구했다.",
        "네 위치를 하나씩 바꾸어 대입하고, 참인 등식이 되는 위치만 남겼다.",
        "계수를 늘린 수만큼 문자항의 값도 늘어난다고 판단했다.",
      ),
    ],
  };
}

export const coefficientOrConstant: ReasoningFamily = {
  id: "reasoning-m1-phase2-coefficient-or-constant",
  grade: "중1",
  difficulty: "심화하",
  section: "방정식과 그 해",
  directSelectionOnly: true,
  prerequisites: ["m1-03-01-c3", "m1-03-02-c2", "m1-03-02-c3"],
  title: "주어진 수가 해가 되도록 고칠 자리",
  insight:
    "같은 수를 늘려도 계수 자리를 고치면 대입한 수만큼 곱해져 증가하고, 상수항 자리를 고치면 그대로 증가한다. 주어진 해에서 두 변의 차를 어느 쪽의 어떤 수정으로 메울지 판단한다.",
  cases: [2, 3, 4].flatMap((increment) =>
    [true, false].flatMap((leftIsSmaller) => [
      make(1, increment, leftIsSmaller, false),
      make(increment, increment, leftIsSmaller, true),
      make(increment + 1, increment, leftIsSmaller, false),
    ]),
  ),
  solve(content, figure) {
    return check(content, figure).valid.join(" 또는 ");
  },
  methodEvidence(content, figure) {
    const { left, right, valid } = check(content, figure);
    const [, , , , increment, x] = read(content, figure, prompt).map(Number);
    return [
      [`좌변은 $${left}$, 우변은 $${right}$`],
      [`$${increment}\\times${x}=${increment * x}$`, valid.join(" 또는 ")],
    ];
  },
};
