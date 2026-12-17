import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /하린이는 길이 \$(\d+)\\,\\mathrm\{m\}\$인 코스를 분속 \$(\d+)\\,\\mathrm\{m\}\$로 쉬지 않고 달리려고 했다\. 실제로는 출발부터 급수대까지 계획한 속력으로 달리고 급수대에서 \$(\d+)\$분 동안 멈추었다\. 급수대를 떠난 뒤에는 도착점까지 분속 \$(\d+)\\,\\mathrm\{m\}\$로 달렸다\. 전체에 걸린 시간은 계획과 같았다\. 출발점에서 급수대까지의 거리와 급수대를 떠난 뒤 달린 시간을 구하고, 급수대 전후의 시간과 정지 시간을 구분해 설명하시오\./u;
const answer = (before: number, afterTime: number) =>
  `출발점에서 급수대까지는 $${before}\\,\\mathrm{m}$이고, 급수대를 떠난 뒤에는 $${afterTime}$분 동안 달렸다.`;

function make(
  slow: number,
  fast: number,
  rest: number,
  firstTime: number,
): ReasoningCase {
  const afterTime = (rest * slow) / (fast - slow);
  const remainder = fast * afterTime;
  const before = slow * firstTime;
  const total = before + remainder;
  const planned = total / slow;
  const common = `출발부터 급수대까지는 계획대로 달렸으므로 이 구간의 시간은 계획과 실제가 같다. 급수대를 떠난 뒤 실제로 달린 시간을 $x$분이라 하면 남은 거리는 $${fast}x\\,\\mathrm{m}$이다.`;
  const equation = `계획대로라면 같은 거리를 가는 데 $\\frac{${fast}x}{${slow}}$분이 걸린다. 급수대까지 시간이 같고 전체 시간도 같으므로, 실제로는 급수대에 도착한 뒤 멈춘 시간까지 합해서 이 시간이 되어야 한다. 따라서 $\\frac{${fast}x}{${slow}}=${rest}+x$이다.`;
  const solve = `양변에 $${slow}$을 곱해 정리하면 $${fast - slow}x=${slow * rest}$이므로 $x=${afterTime}$이다. 급수대 뒤에 달린 거리는 $${fast}\\times${afterTime}=${remainder}$미터이므로 출발점에서 급수대까지는 $${total}-${remainder}=${before}$미터이다.`;
  const check = `급수대까지 $${firstTime}$분 달리고 $${rest}$분 멈춘 뒤 $${afterTime}$분을 달렸으므로 실제 전체 시간은 $${firstTime}+${rest}+${afterTime}=${planned}$분이다. 계획한 시간 $${total}\\div${slow}=${planned}$분과 같다.`;
  return {
    parameters: { total, slow, rest, fast },
    branch: "속력을 높여 정지 시간만큼 만회",
    content: `하린이는 길이 $${total}\\,\\mathrm{m}$인 코스를 분속 $${slow}\\,\\mathrm{m}$로 쉬지 않고 달리려고 했다. 실제로는 출발부터 급수대까지 계획한 속력으로 달리고 급수대에서 $${rest}$분 동안 멈추었다. 급수대를 떠난 뒤에는 도착점까지 분속 $${fast}\\,\\mathrm{m}$로 달렸다. 전체에 걸린 시간은 계획과 같았다. 출발점에서 급수대까지의 거리와 급수대를 떠난 뒤 달린 시간을 구하고, 급수대 전후의 시간과 정지 시간을 구분해 설명하시오.`,
    answer: answer(before, afterTime),
    steps: [common, equation, solve, check, answer(before, afterTime)],
    methods: [
      mark(
        common,
        "급수대 뒤의 실제 거리와 이동 시간의 관계를 바르게 나타냈다.",
        "급수대 뒤의 거리를 미지수로 두고 두 계획의 이동 시간을 각각 나타냈다.",
        "정지 시간에도 달린 것으로 보아 급수대 뒤의 거리를 구했다.",
      ),
      mark(
        equation + " " + solve,
        "급수대 뒤에서 줄인 이동 시간이 정지 시간과 같아야 함을 설명했다.",
        "실제 전체 시간과 계획한 전체 시간의 식을 세운 뒤 공통 시간을 없애 풀었다.",
        "계획 시간과 실제 이동 시간만 같다고 놓았다.",
      ),
      mark(
        check,
        "계획한 전체 시간 또는 실제 전체 시간을 바르게 구했다.",
        "급수대까지 걸린 시간이 계획대로이고 이후에 단축한 시간이 정지 시간과 같음을 확인했다.",
        "정지 시간을 이동 거리에 포함했다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const [total, slow, rest, fast] = read(content, figure, prompt).map(Number);
  // In the remaining planned time, increasing the pace gains precisely the
  // distance that would have been covered at the planned pace during the stop.
  const afterTime = (rest * slow) / (fast - slow);
  const before = total - afterTime * fast;
  if (
    slow <= 0 ||
    fast <= slow ||
    rest <= 0 ||
    before <= 0 ||
    !Number.isSafeInteger(afterTime) ||
    !Number.isSafeInteger(before / slow)
  )
    throw Error("급수대와 도착 시각의 조건을 확인해야 합니다.");
  return { total, slow, rest, fast, before, afterTime };
}

export const recoveredDelay: ReasoningFamily = {
  id: "reasoning-m1-phase2-recovered-delay",
  grade: "중1",
  section: "일차방정식의 활용(거리, 속력, 시간)",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c3", "m1-03-06-c7"],
  title: "급수대에 멈춘 시간을 뒤 구간에서 만회하기",
  insight:
    "출발부터 급수대까지 걸린 공통 시간을 없애고, 같은 남은 거리를 달리는 두 시간의 차가 멈춘 시간과 같아야 한다는 식으로 푼다.",
  cases: [
    make(150, 200, 2, 7),
    make(120, 180, 3, 8),
    make(160, 200, 2, 9),
    make(140, 210, 2, 12),
    make(180, 240, 3, 8),
    make(120, 150, 2, 11),
    make(150, 225, 2, 9),
    make(160, 240, 1, 13),
  ],
  solve(content, figure) {
    const { before, afterTime } = solvePrinted(content, figure);
    return answer(before, afterTime);
  },
  methodEvidence(content, figure) {
    const { total, slow, rest, fast, before, afterTime } = solvePrinted(
      content,
      figure,
    );
    return [
      [`${fast}x\\,\\mathrm{m}`],
      [`\\frac{${fast}x}{${slow}}=${rest}+x`, `x=${afterTime}`],
      [
        `${before / slow}+${rest}+${afterTime}=${total / slow}`,
        `${total}\\div${slow}=${total / slow}`,
      ],
    ];
  },
};
