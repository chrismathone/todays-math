import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const stem =
  /^가 포장기는 상자 \$(\d+)\$개, 나 포장기는 상자 \$(\d+)\$개를 맡았다\. 가는 일 분에 \$(\d+)\$개 이상 \$(\d+)\$개 이하, 나는 일 분에 \$(\d+)\$개 이상 \$(\d+)\$개 이하에서 포장할 개수를 자연수로 정한다\. 두 포장기는 동시에 시작하여 각자 같은 빠르기로 쉬지 않고 일한다\. 맡은 상자를 모두 포장하는 데 두 포장기가 똑같이 자연수 분만큼 걸렸다면, 가능한 시간을 모두 구하고 그 까닭을 설명하시오\.$/;
const list = (numbers: number[]) => `$${numbers.join(",")}$`;
const conclusion = (times: number[]) =>
  `가능한 시간은 ${times.map((t) => `$${t}$분`).join(", ")}이다.`;
const rates = (t: number, a: number, b: number) =>
  `$${t}$분에서 두 빠르기는 차례로 $${a}$개, $${b}$개이다.`;
const divisors = (total: number) =>
  Array.from({ length: total }, (_, i) => i + 1).filter((n) => total % n === 0);

function make([a, b, lowA, highA, lowB, highB]: number[]): ReasoningCase {
  const firstDivisors = divisors(a);
  const secondDivisors = divisors(b);
  const common = firstDivisors.filter((t) => secondDivisors.includes(t));
  const pass = (range: number, low: number, high: number) =>
    range >= low && range <= high;
  const times = common.filter(
    (t) => pass(a / t, lowA, highA) && pass(b / t, lowB, highB),
  );
  const relationship = tex`공통 시간을 $t$분이라 하면 가와 나의 분당 포장 개수는 각각 $\frac{${a}}{t}$, $\frac{${b}}{t}$이다. 각 포장기에서 시간과 분당 포장 개수의 곱은 맡은 상자 수로 일정하므로 이 두 양은 반비례한다.`;
  const candidates = `분당 포장 개수가 둘 다 자연수이므로 $t$는 $${a}$와 $${b}$를 모두 나누어떨어지게 해야 한다. $${a}$의 약수는 ${list(firstDivisors)}이고, $${b}$의 약수는 ${list(secondDivisors)}이다. 두 목록에 공통으로 들어 있는 값은 ${list(common)}이다.`;
  const tested = `공약수마다 구한 빠르기를 가, 나 순서로 비교한다. ${common.map((t) => rates(t, a / t, b / t)).join(" ")}`;
  const kept = `가의 빠르기가 $${lowA}$ 이상 $${highA}$ 이하이고 나의 빠르기가 $${lowB}$ 이상 $${highB}$ 이하인 줄만 남기면 ${list(times)}이다. 남은 경우에는 정한 빠르기에 시간을 곱하면 각각 맡은 상자 수가 되므로 두 포장기가 같은 때에 마친다.`;
  const answer = conclusion(times);
  return {
    parameters: { a, b, lowA, highA, lowB, highB },
    branch: times.length === 1 ? "한 가지 공통 시간" : "여러 공통 시간",
    content: `가 포장기는 상자 $${a}$개, 나 포장기는 상자 $${b}$개를 맡았다. 가는 일 분에 $${lowA}$개 이상 $${highA}$개 이하, 나는 일 분에 $${lowB}$개 이상 $${highB}$개 이하에서 포장할 개수를 자연수로 정한다. 두 포장기는 동시에 시작하여 각자 같은 빠르기로 쉬지 않고 일한다. 맡은 상자를 모두 포장하는 데 두 포장기가 똑같이 자연수 분만큼 걸렸다면, 가능한 시간을 모두 구하고 그 까닭을 설명하시오.`,
    answer,
    steps: [relationship, candidates, tested, kept, answer],
    methods: [
      mark(
        relationship,
        "포장기 하나에서 시간을 알 때 분당 포장 개수를 나타내는 식을 바르게 썼다.",
        "각 포장기에서 분당 포장 개수에 같은 시간을 곱하여 각 상자 수와 같다고 놓았다.",
        "두 포장기의 분당 포장 개수가 같다고 놓았다.",
      ),
      mark(
        candidates,
        "같은 시간이 두 상자 수를 나누어떨어지게 해야 한다고 밝혔다.",
        "각 포장기에 가능한 자연수 시간을 별도로 모아 겹치는 시간을 모두 찾았다.",
        "두 상자 수의 공배수를 가능한 시간으로 골랐다.",
      ),
      mark(
        `${tested} ${kept}`,
        "후보 하나에서 두 빠르기를 구하여 허용 범위를 모두 확인했다.",
        "각 포장기의 빠르기 범위로 가능한 시간을 먼저 좁힌 뒤 두 목록에 공통으로 남은 값을 골랐다.",
        "한 포장기의 범위만 확인하고 다른 포장기도 같은 시간에 가능하다고 결론 내렸다.",
      ),
    ],
  };
}

function simulate(prompt: string, figure: Record<string, unknown> | undefined) {
  const [a, b, lowA, highA, lowB, highB] = read(prompt, figure, stem).map(
    Number,
  );
  const schedules = (total: number, first: number, last: number) => {
    const options = new Map<number, number>();
    for (let rate = first; rate <= last; rate++) {
      for (let minute = 1; minute * rate <= total; minute++) {
        if (minute * rate === total) options.set(minute, rate);
      }
    }
    return options;
  };
  const first = schedules(a, lowA, highA);
  const second = schedules(b, lowB, highB);
  const unrestricted = schedules(b, 1, b);
  const common = [...schedules(a, 1, a).keys()]
    .filter((t) => unrestricted.has(t))
    .sort((x, y) => x - y);
  const times = common.filter((t) => first.has(t) && second.has(t));
  return { a, b, common, times, first, second };
}

export const sharedRuntime: ReasoningFamily = {
  id: "reasoning-m1-phase2-shared-inverse-runtime",
  grade: "중1",
  section: "반비례 관계 y=a/x의 그래프",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-01-03-c1"],
  title: "빠르기 제한이 있는 두 포장기의 공통 가동 시간",
  insight:
    "같은 가동 시간은 두 포장량의 공약수이며, 포장량을 그 시간으로 각각 나눈 두 값이 각자의 빠르기 범위에 들어야 한다.",
  cases: [
    [24, 36, 3, 8, 4, 10],
    [24, 36, 4, 8, 5, 8],
    [30, 45, 2, 10, 3, 9],
    [30, 45, 3, 10, 8, 16],
    [24, 40, 3, 12, 5, 14],
    [24, 40, 4, 12, 9, 17],
    [32, 48, 2, 10, 3, 13],
    [32, 48, 4, 11, 8, 15],
    [36, 60, 3, 12, 5, 14],
    [36, 60, 5, 13, 5, 13],
    [30, 42, 3, 16, 5, 15],
    [42, 70, 3, 12, 4, 15],
  ].map(make),
  solve(prompt, figure) {
    return conclusion(simulate(prompt, figure).times);
  },
  methodEvidence(prompt, figure) {
    const { a, b, common, times, first, second } = simulate(prompt, figure);
    return [
      [tex`$\frac{${a}}{t}$`, tex`$\frac{${b}}{t}$`],
      [list(common)],
      times.map((t) => rates(t, first.get(t)!, second.get(t)!)),
    ];
  },
};
