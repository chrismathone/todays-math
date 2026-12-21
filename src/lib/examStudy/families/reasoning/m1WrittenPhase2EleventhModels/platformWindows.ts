import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /길이가 \$(\d+)\\,\\mathrm\{m\}\$인 승강장 옆을 열차가 일정한 속력으로 지나간다\. 열차의 앞이 승강장에 들어서는 순간부터 열차의 뒤가 승강장을 벗어나는 순간까지 \$(\d+)\$초가 걸렸다\. 열차의 뒤가 승강장에 들어서는 순간부터 열차의 앞이 승강장을 벗어나는 순간까지는 \$(\d+)\$초가 걸렸다\. 열차의 속력과 길이를 구하고, 두 시간 동안 이동한 거리가 각각 승강장의 길이와 어떻게 다른지 설명하시오\./u;
const answer = (speed: number, length: number) =>
  `열차의 속력은 초속 $${speed}\\,\\mathrm{m}$이고, 길이는 $${length}\\,\\mathrm{m}$이다.`;

function make(speed: number, enter: number, inside: number): ReasoningCase {
  const platform = speed * (enter + inside);
  const length = speed * enter;
  const total = 2 * enter + inside;
  const full = `열차의 속력을 초속 $x\\,\\mathrm{m}$라 하고 열차의 앞부분을 기준으로 거리를 잰다. 첫 기록에서 열차의 앞은 승강장 입구에서 출구를 지나 열차 길이만큼 더 간다. 이때 이동한 거리는 $${total}x\\,\\mathrm{m}$로, 승강장보다 열차 길이만큼 길다.`;
  const inner = `둘째 기록이 시작할 때 열차의 앞은 이미 입구에서 열차 길이만큼 들어와 있다. 기록이 끝날 때 열차의 앞이 출구에 닿으므로 이때 이동한 거리 $${inside}x\\,\\mathrm{m}$는 승강장보다 열차 길이만큼 짧다.`;
  const solve = `두 거리를 더하면 열차 길이만큼 더하고 뺀 부분이 상쇄되어 승강장 길이의 두 배가 된다. 따라서 $${total}x+${inside}x=2\\times${platform}$이고, 이를 정리하면 $${total + inside}x=${2 * platform}$이므로 $x=${speed}$이다. 첫 기록의 이동 거리에서 승강장 길이를 빼면 열차 길이는 $${total}\\times${speed}-${platform}=${length}$미터이다.`;
  const check = `열차가 승강장보다 짧으므로 열차 전체가 승강장에 들어오는 동안이 있다. 이동 거리는 첫 기록에서 $${platform}+${length}=${speed * total}$미터, 둘째 기록에서 $${platform}-${length}=${speed * inside}$미터이다. 두 거리를 각각 속력으로 나누면 $${total}$초와 $${inside}$초가 되어 기록과 맞는다.`;
  return {
    parameters: { platform, total, inside },
    branch: "같은 승강장에서 열차 길이의 합과 차",
    content: `길이가 $${platform}\\,\\mathrm{m}$인 승강장 옆을 열차가 일정한 속력으로 지나간다. 열차의 앞이 승강장에 들어서는 순간부터 열차의 뒤가 승강장을 벗어나는 순간까지 $${total}$초가 걸렸다. 열차의 뒤가 승강장에 들어서는 순간부터 열차의 앞이 승강장을 벗어나는 순간까지는 $${inside}$초가 걸렸다. 열차의 속력과 길이를 구하고, 두 시간 동안 이동한 거리가 각각 승강장의 길이와 어떻게 다른지 설명하시오.`,
    answer: answer(speed, length),
    steps: [full, inner, solve, check, answer(speed, length)],
    methods: [
      mark(
        full + " " + inner,
        "두 기록 중 하나에서 이동 거리를 승강장과 열차의 길이로 바르게 나타냈다.",
        "두 기록에서 열차의 뒷부분 위치를 기준으로 각각의 이동 거리를 구했다.",
        "둘째 기록에도 승강장과 열차의 길이를 더했다.",
      ),
      mark(
        solve,
        "열차 길이를 없애 속력만을 포함하는 일차방정식을 얻었다.",
        "속력이 같으므로 이동 거리의 비와 걸린 시간의 비가 같음을 이용해 길이를 먼저 구했다.",
        "이동 거리를 같다고 놓고 두 시간을 비교했다.",
      ),
      mark(
        check,
        "두 시간 중 하나 또는 열차가 승강장보다 짧음을 확인했다.",
        "두 시간에 각각 속력을 곱하여 구한 거리가 승강장 길이와 열차 길이의 합과 차인지 확인했다.",
        "열차 길이가 승강장 길이보다 길어도 둘째 기록을 얻을 수 있다고 보았다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const [platform, total, inside] = read(content, figure, prompt).map(Number);
  const length = (platform * (total - inside)) / (total + inside);
  const speed = (platform - length) / inside;
  if (
    inside <= 0 ||
    inside >= total ||
    length <= 0 ||
    length >= platform ||
    ![length, speed].every(Number.isSafeInteger)
  )
    throw Error("열차와 승강장 길이에 맞는 기록인지 확인해야 합니다.");
  return { platform, total, inside, length, speed };
}

const doubleStem =
  /^한 열차가 일정한 속력으로 두 승강장 옆을 차례로 지나간다\. 첫째 승강장의 길이는 \$(\d+)\\,\\mathrm\{m\}\$이고 완전히 통과하는 데 \$(\d+)\$초가 걸렸다\. 둘째 승강장의 길이는 \$(\d+)\\,\\mathrm\{m\}\$이고 완전히 통과하는 데 \$(\d+)\$초가 걸렸다\. 두 기록은 각각 열차 앞이 입구에 닿을 때부터 열차 뒤가 출구에 닿을 때까지 잰 것이다\. 열차의 속력과 길이를 구하고, 두 기록의 차에 어떤 길이가 남는지 설명하시오\.$/u;

function doubleCase(
  speed: number,
  trainTime: number,
  firstTime: number,
  secondTime: number,
): ReasoningCase {
  const train = speed * trainTime,
    first = speed * firstTime,
    second = speed * secondTime;
  const t1 = firstTime + trainTime,
    t2 = secondTime + trainTime;
  const model = `속력을 초속 $v$미터, 열차의 길이를 $l$미터라 하면, 한 승강장을 완전히 통과하는 동안 열차 앞은 승강장 길이에 열차 길이를 더한 만큼 움직인다. 따라서 $${t1}v=${first}+l$, $${t2}v=${second}+l$이다.`;
  const difference = `두 기록에서 열차 길이는 같으므로 둘째 식에서 첫째 식을 빼면 $(${t2}-${t1})v=${second}-${first}=${second - first}$이다. 이로부터 $v=${speed}$를 얻는다.`;
  const size = `첫째 기록의 전체 이동 거리는 $${t1}\\times${speed}$미터이다. 승강장 길이를 빼면 $l=${t1 * speed}-${first}=${train}$이다.`;
  return {
    parameters: { first, second, t1, t2 },
    branch: "길이가 다른 두 승강장의 전체 통과를 빼서 비교",
    content: `한 열차가 일정한 속력으로 두 승강장 옆을 차례로 지나간다. 첫째 승강장의 길이는 $${first}\\,\\mathrm{m}$이고 완전히 통과하는 데 $${t1}$초가 걸렸다. 둘째 승강장의 길이는 $${second}\\,\\mathrm{m}$이고 완전히 통과하는 데 $${t2}$초가 걸렸다. 두 기록은 각각 열차 앞이 입구에 닿을 때부터 열차 뒤가 출구에 닿을 때까지 잰 것이다. 열차의 속력과 길이를 구하고, 두 기록의 차에 어떤 길이가 남는지 설명하시오.`,
    answer: answer(speed, train),
    steps: [
      model,
      difference,
      size,
      `둘째 기록에 다시 넣으면 $${t2}\\times${speed}=${second}+${train}$이어서 조건에 맞는다.`,
      answer(speed, train),
    ],
    methods: [
      mark(
        model,
        "어느 한 기록의 거리와 시간 관계를 올바르게 썼다.",
        "열차의 뒷부분이 이동한 거리를 기준으로 같은 관계를 얻었다.",
        "완전 통과 때 승강장 길이만 이동한다고 보았다.",
      ),
      mark(
        difference,
        "두 기록의 차에서 열차 길이가 없어짐을 알고 속력을 구했다.",
        "같은 속력에서 두 시간의 차는 추가 승강장 길이를 지나가는 시간임을 설명했다.",
        "시간 차를 열차 길이에 해당하는 시간으로 보았다.",
      ),
      mark(
        size,
        "속력을 구한 뒤 열차 길이를 구하는 식을 바르게 세웠다.",
        "둘째 기록을 사용해 열차 길이를 구하고 첫 기록에서 확인했다.",
        "이동 거리에서 승강장 길이 대신 열차 길이만큼을 더했다.",
      ),
    ],
  };
}

function checkDouble(content: string, figure?: Record<string, unknown>) {
  const [first, t1, second, t2] = read(content, figure, doubleStem).map(Number);
  const speed = (second - first) / (t2 - t1);
  const train = t2 * speed - second;
  if (![speed, train].every((n) => Number.isSafeInteger(n) && n > 0))
    throw Error("두 승강장의 완전 통과 기록을 확인해야 합니다.");
  return { first, second, t1, t2, speed, train };
}

export const platformWindows: ReasoningFamily = {
  id: "reasoning-m1-phase2-platform-windows",
  grade: "중1",
  section: "일차방정식의 활용(거리, 속력, 시간)",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-05-c1", "m1-03-06-c3"],
  title: "열차의 전체 통과 시간과 승강장 안에 온전히 들어온 시간",
  insight:
    "어느 끝이 승강장 경계를 지나는지에 따라 이동 거리에 열차 길이가 더해지거나 빠진다. 두 식을 합쳐 열차 길이를 소거하고 일정한 속력을 구한다.",
  cases: [
    make(12, 7, 16),
    make(15, 9, 12),
    make(18, 8, 17),
    make(20, 6, 15),
    make(16, 11, 8),
    make(14, 8, 11),
    make(22, 7, 10),
    make(25, 6, 9),
    ...[11, 15, 18, 22].flatMap((speed) => [
      doubleCase(speed, 5, 12, 17),
      doubleCase(speed, 8, 11, 19),
    ]),
  ],
  solve(content, figure) {
    if (doubleStem.test(content)) {
      const { speed, train } = checkDouble(content, figure);
      return answer(speed, train);
    }
    const { speed, length } = solvePrinted(content, figure);
    return answer(speed, length);
  },
  methodEvidence(content, figure) {
    if (doubleStem.test(content)) {
      const { first, second, t1, t2, speed, train } = checkDouble(
        content,
        figure,
      );
      return [
        [`${t1}v=${first}+l`, `${t2}v=${second}+l`],
        [`${second}-${first}=${second - first}`, `v=${speed}`],
        [`l=${t1 * speed}-${first}=${train}`],
      ];
    }
    const { platform, total, inside, length, speed } = solvePrinted(
      content,
      figure,
    );
    return [
      [`${total}x\\,\\mathrm{m}`, `${inside}x\\,\\mathrm{m}`],
      [`${total + inside}x=${2 * platform}`, `x=${speed}`],
      [
        `${platform}+${length}=${speed * total}`,
        `${platform}-${length}=${speed * inside}`,
      ],
    ];
  },
};
