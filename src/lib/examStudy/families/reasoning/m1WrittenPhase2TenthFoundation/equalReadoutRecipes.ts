import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const names = ["가", "나", "다"];
const prompt =
  /두 수 \$A\$, \$B\$가 서로 같다\. \$A\$에 \$(\d+)\$[을를] 더한 뒤 \$(\d+)\$배 한 값을 왼쪽 기록에 적는다\. \$B\$에 \$(\d+)\$[을를] 더한 값에 다음 조작을 하여 오른쪽 기록에 적는다\.\n가 \$(-?\d+)\$[을를] 더한 뒤 \$\2\$배 한다\.\n나 \$\2\$배 한 뒤 \$(-?\d+)\$[을를] 더한다\.\n다 \$(\d+)\$[을를] 뺀 뒤 \$\2\$배 한다\.\n처음의 같은 두 수가 무엇이든 두 기록이 같게 되는 조작을 모두 고르시오\. 고른 조작은 등식의 성질로 설명하고, 나머지 조작은 두 기록이 다른 예를 드시오\./u;

function answerText(good: number[]) {
  return `조건을 만족하는 조작 ${good.map((i) => names[i]).join(", ")}를 고른다.`;
}

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [p, k, q, r, s, t] = read(content, figure, prompt).map(Number);
  const testInputs = [0, 1].map((value) => {
    const left = (value + p) * k;
    const right = value + q;
    return {
      left,
      readings: [(right + r) * k, right * k + s, (right - t) * k],
    };
  });
  const good = names.flatMap((_, i) =>
    testInputs.every(({ left, readings }) => readings[i] === left) ? [i] : [],
  );
  return { good, left: testInputs[0].left, readings: testInputs[0].readings };
}

function witness(left: number, readings: number[], good: number[]) {
  const wrong = readings.flatMap((value, i) =>
    good.includes(i)
      ? []
      : [`조작 ${names[i]}에서 오른쪽 기록은 $${value}$이다.`],
  );
  return `예를 들어 $A=B=0$이면 왼쪽 기록은 $${left}$이다. ${wrong.join(" ")} 이 조작에서는 두 기록이 서로 다르다.`;
}

function make(
  p: number,
  k: number,
  q: number,
  withSecond: boolean,
): ReasoningCase {
  const difference = p - q;
  const r = difference > 0 ? difference : difference + 1;
  const offset = k * difference;
  const s = withSecond ? offset : offset + 1;
  const t = difference < 0 ? -difference : difference + 1;
  const good = [
    ...(difference > 0 ? [0] : []),
    ...(withSecond ? [1] : []),
    ...(difference < 0 ? [2] : []),
  ];
  const answer = answerText(good);
  const left = k * p;
  const readings = [k * (q + r), k * q + s, k * (q - t)];
  const reference = `처음 등식 $A=B$의 양변에 $${p}$를 더하고 양변에 $${k}$를 곱하면 $${k}(A+${p})=${k}(B+${p})$가 된다.`;
  const checks = [
    `가에서는 $B$에 먼저 $${q}$를 더한 값에 $${r}$를 더하므로 $(${q})+(${r})=${q + r}$만큼 더한 뒤 $${k}$를 곱하는 셈이다.${good.includes(0) ? ` 이것은 $B$에 $${p}$를 더하고 $${k}$를 곱한 값이다.` : " 처음에 더하는 수가 달라 조건을 만족하지 않는다."}`,
    `나에서는 오른쪽 값 $${k}(B+${q})$를 만든 뒤 $${s}$를 더한다. 기준값 $${k}(B+${p})$와 같으려면 $${k}(B+${q})$에 $${k}(${p}-${q})=${offset}$를 더해야 한다.${good.includes(1) ? " 이 값은 나에서 더하는 수와 같다." : " 이 값과 나에서 더하는 수는 다르다."}`,
    `다에서는 $B$에 $${q}$를 더했다가 $${t}$를 빼므로 $${q}-${t}=${q - t}$만큼 더한 뒤 $${k}$를 곱하는 셈이다.${good.includes(2) ? ` 이것은 $B$에 $${p}$를 더하고 $${k}$를 곱한 값이다.` : " 곱하기 전에 더해진 수가 달라 조건을 만족하지 않는다."}`,
  ];
  const example = witness(left, readings, good);
  return {
    parameters: { p, k, q, r, s, t },
    branch:
      difference > 0
        ? withSecond
          ? "가와 나"
          : "가만"
        : withSecond
          ? "나와 다"
          : "다만",
    content: `두 수 $A$, $B$가 서로 같다. $A$에 $${p}$를 더한 뒤 $${k}$배 한 값을 왼쪽 기록에 적는다. $B$에 $${q}$를 더한 값에 다음 조작을 하여 오른쪽 기록에 적는다.\n가 $${r}$를 더한 뒤 $${k}$배 한다.\n나 $${k}$배 한 뒤 $${s}$를 더한다.\n다 $${t}$를 뺀 뒤 $${k}$배 한다.\n처음의 같은 두 수가 무엇이든 두 기록이 같게 되는 조작을 모두 고르시오. 고른 조작은 등식의 성질로 설명하고, 나머지 조작은 두 기록이 다른 예를 드시오.`,
    answer,
    steps: [
      reference,
      "따라서 오른쪽 기록이 이 등식의 우변과 같아야 한다.",
      ...checks,
      example,
      answer,
    ],
    methods: [
      mark(
        reference,
        "처음 등식의 양변에 같은 수를 더하거나 같은 수를 곱할 수 있음을 밝혔다.",
        "왼쪽과 같은 조작을 오른쪽에 적용했을 때 기준값이 됨을 식으로 나타냈다.",
        "왼쪽의 조작을 해도 처음 오른쪽 값과 여전히 같다고 하였다.",
      ),
      mark(
        `각 조작 결과가 $${k}(B+${p})$와 같은지 판정했다. ${checks[1]} ${answer}`,
        "한 조작이 기준값을 만드는지 식으로 바르게 판단했다.",
        "각 조작이 $B$의 배수와 고정된 수의 합을 만드는지 비교했다.",
        "곱하기 전에 더한 양과 곱한 뒤에 더한 양을 그대로 비교했다.",
      ),
      mark(
        example,
        "고르지 않은 조작 중 하나에서 두 기록이 다르게 되는 예를 확인했다.",
        "처음의 같은 두 수를 영 이외의 수로 정하여 두 기록 값을 직접 비교했다.",
        "처음의 두 수가 서로 다른 예만 들었다.",
      ),
    ],
  };
}

export const equalReadoutRecipes: ReasoningFamily = {
  id: "reasoning-m1-phase2-equal-readout-recipes",
  grade: "중1",
  section: "등식의 성질",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-03-c3", "m1-03-04-c2"],
  title: "같은 값을 보존하는 서로 다른 기록 조작",
  insight:
    "등식의 양변을 함께 변형한 결과를 기준으로 삼아, 곱셈 전후의 보정값이 서로 달라도 같은 기록을 만드는지 판정한다.",
  cases: [
    make(7, 2, 4, true),
    make(5, 3, 2, false),
    make(3, 2, 6, true),
    make(4, 3, 8, false),
    make(9, 4, 5, true),
    make(7, 4, 2, false),
    make(3, 4, 8, true),
    make(2, 5, 6, false),
  ],
  solve(content, figure) {
    return answerText(fromPage(content, figure).good);
  },
  methodEvidence(content, figure) {
    const [p, k, q] = read(content, figure, prompt).map(Number);
    const { good, left, readings } = fromPage(content, figure);
    return [
      [`$${k}(A+${p})=${k}(B+${p})$`],
      [`$${k}(${p}-${q})=${k * (p - q)}$`, answerText(good)],
      [witness(left, readings, good)],
    ];
  },
};
