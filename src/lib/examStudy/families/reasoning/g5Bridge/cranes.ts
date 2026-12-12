import { fracLatex } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import { fifth, list, mark, read } from "../g5Depth/common";

type RecordLine = [
  minimum: number,
  means: [number, number, number, number],
  gap: number,
];
const records: RecordLine[] = [
  [4, [17, 18, 19, 20], 28],
  [5, [16, 18, 19, 20], 32],
  [4, [20, 22, 23, 25], 36],
  [6, [24, 25, 27, 28], 40],
  [4, [25, 27, 28, 29], 44],
  [4, [14, 15, 16, 17], 24],
  [5, [15, 18, 20, 21], 32],
  [2, [12, 14, 15, 17], 24],
  [4, [17, 24, 25, 26], 48],
  [5, [20, 21, 25, 27], 36],
  [3, [18, 21, 26, 27], 40],
  [5, [18, 19, 20, 24], 28],
];

function recover(means: number[], missing: number, minimum: number) {
  const averages = [...means, missing].sort((a, b) => a - b);
  const sums = averages.map((n) => 4 * n);
  const combined = sums.reduce((a, b) => a + b);
  const total = combined / 4;
  const max = sums.at(-1)!;
  const start = `지워진 평균이 $${missing}$마리이면 다섯 평균은 ${list(averages)}이다. 네 명씩의 합은 차례로 ${averages.map((n) => `$${n}\\times4=${n * 4}$`).join(", ")}이다. 따라서 전체 합은 $(${sums.join("+")})\\div4=${combined}\\div4=${total}$(마리)이다.`;
  const fewest = total - max;
  if (fewest < minimum) {
    return {
      steps: [
        start,
        `네 사람의 합이 $${max}$마리이면 빠진 사람은 $${total}-${max}=${fewest}$(마리)를 접었다. $${fewest}<${minimum}$이므로 다섯 명 모두 $${minimum}$마리 이상 접었다는 조건에 맞지 않는다.`,
      ],
    };
  }
  const persons = sums.map((s) => total - s).reverse();
  const minimumCheck =
    fewest === minimum
      ? `가장 적게 접은 사람도 정확히 $${minimum}$마리를 접었다.`
      : `가장 적게 접은 사람도 $${fewest}>${minimum}$이므로 마릿수 조건에 맞는다.`;
  return {
    persons,
    steps: [
      start,
      `네 사람의 합이 클수록 빠진 사람은 적게 접었다. 큰 합부터 전체에서 차례로 빼면 ${[
        ...sums,
      ]
        .reverse()
        .map((s) => `$${total}-${s}=${total - s}$`)
        .join(
          ", ",
        )}이다. ${minimumCheck} 다섯 명이 접은 수의 합도 $${persons.join("+")}=${total}$로 맞는다.`,
      `실제로 한 명씩 빼고 평균을 구하면 ${persons.map((n) => `$(${total}-${n})\\div4=${total - n}\\div4=${(total - n) / 4}$`).join(", ")}이다. 남아 있는 네 평균과 지워진 평균이 모두 나온다.`,
    ],
  };
}

function make([minimum, means, gap]: RecordLine): ReasoningCase {
  const lo = means[0],
    hi = means[3];
  const span = gap / 4;
  const below = hi - span;
  const above = lo + span;
  const low = recover(means, below, minimum);
  const high = recover(means, above, minimum);
  const people = low.persons ?? high.persons!;
  const missing = low.persons ? below : above;
  const wrong = low.persons ? above : below;
  const answer = `지워진 평균 $${missing}$마리, 다섯 사람이 접은 수 ${list(people)}마리`;
  return {
    parameters: { minimum, means, gap },
    branch: low.persons ? "lost-smallest" : "lost-largest",
    content: `다섯 명이 종이학을 각각 $${minimum}$마리 이상 접었다. 한 명씩 돌아가며 자신을 뺀 나머지 네 사람이 접은 종이학 수의 평균을 적었다. 다섯 값 중 하나가 지워지고 ${list(means)}만 남았다.\n\n가장 많이 접은 사람과 가장 적게 접은 사람이 접은 수의 차는 $${gap}$마리이다. 지워진 평균과 다섯 사람이 접은 수를 각각 구하고, 다른 답이 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `빠지는 사람만 달라지므로 가장 많이 접은 사람이 빠질 때 남은 합이 가장 작고 가장 적게 접은 사람이 빠질 때 남은 합이 가장 크다. 두 경우에 함께 들어 있는 세 사람의 수는 같으므로 두 합의 차는 $${gap}$마리이다.`,
      `두 합을 각각 $4$로 나눈 값이 가장 작은 평균과 가장 큰 평균이다. $${gap}$마리만큼 더 많은 양을 네 명에게 고르게 나누면 한 사람당 $${gap}\\div4=${span}$(마리)씩 더 받으므로 두 평균의 차는 $${span}$마리이다.`,
      `남아 있는 평균의 양 끝 차는 $${hi}-${lo}=${hi - lo}$로 $${span}$보다 작다. 지워진 평균이 $${lo}$부터 $${hi}$ 사이에 있으면 이 차가 그대로이므로 불가능하다. 가장 작은 평균이 지워졌다면 $${hi}-${span}=${below}$이고 가장 큰 평균이 지워졌다면 $${lo}+${span}=${above}$이다.`,
      `평균에 $4$를 곱하면 한 명을 뺀 네 사람의 합이다. 네 명씩의 합을 모두 더하면 각 사람이 자기 차례 한 번만 빠져 $5-1=4$(번)씩 들어간다. 따라서 더한 값을 $4$로 나누면 다섯 사람의 전체 합이고, 여기서 네 사람의 합을 빼면 빠진 사람이 접은 수이다.`,
      ...low.steps,
      ...high.steps,
      `가장 많이 접은 수와 가장 적게 접은 수의 차도 $${people[4]}-${people[0]}=${gap}$(마리)이다. 남은 한 경우에서 각 수가 모두 정해지므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `네 사람의 합의 차가 $${gap}$마리인 이유를 설명하고 가장 큰 평균과 가장 작은 평균의 차 $${span}$마리에서 ${list([below, above])}를 찾는다.`,
        `평균의 차 $${span}$마리를 찾았지만 한쪽 평균이 지워진 경우만 생각한다.`,
        `남아 있는 네 사람씩의 합 중 가장 작은 $${4 * lo}$와 가장 큰 $${4 * hi}$를 이용하여 빠진 합을 $${gap}$만큼 높이거나 낮추어 복원한다.`,
        `한 사람의 기록 차 $${gap}$마리를 그대로 평균의 차로 본다.`,
      ),
      mark(
        `각 사람이 네 번씩 포함되는 까닭을 밝히고 두 경우 모두에서 전체 합과 네 사람의 합을 비교한다.`,
        `남은 평균 $${lo}$마리에 대응하는 합 $${4 * lo}$마리처럼 평균으로 네 사람의 합을 구한다.`,
        `다섯 평균을 더하면 각 사람이 접은 수의 사분의 일이 네 번씩 더해져 전체 합과 같아짐을 설명한다.`,
        `한 명씩 뺀 합을 더한 뒤 사람 수인 $5$로 나눈다.`,
      ),
      mark(
        `지워진 평균이 $${wrong}$마리라면 $${minimum}$마리보다 적게 접은 사람이 있음을 보이고, $${missing}$마리인 경우 다섯 수와 평균들을 확인한다.`,
        `$${missing}$마리인 경우에 맞는 예를 찾지만 $${wrong}$마리일 수 없는 이유를 빠뜨린다.`,
        `평균 중 가장 큰 값에 대응하는 사람이 $${people[0]}$마리로 가장 적게 접었음을 보이고 평균의 차에 $4$를 곱하여 다른 네 사람의 수를 되찾아 검산한다.`,
        `평균이 가장 클 때 빠진 사람이 가장 많이 접은 사람이라고 본다.`,
      ),
    ],
  };
}

export const cranes = fifth({
  id: "reasoning-g5-bridge-cranes",
  section: "2-6-2 평균을 이용하여 문제해결하기",
  title: "다섯 사람이 남긴 기록",
  insight:
    "한 사람을 뺄 때마다 달라지는 평균의 양 끝으로 빠진 기록을 두 곳으로 좁힌다. 여러 합에 각 사람이 들어간 횟수를 세고 한 사람씩 복원해야 실제로 가능한 기록이 결정된다.",
  cases: records.map(make),
  solve(content, figure) {
    const [minimum, a, b, c, d, gap] = read(
      content,
      /^다섯 명이 종이학을 각각 \$([1-9]\d?)\$마리 이상 접었다\. 한 명씩 돌아가며 자신을 뺀 나머지 네 사람이 접은 종이학 수의 평균을 적었다\. 다섯 값 중 하나가 지워지고 \$([1-9]\d?)\$, \$([1-9]\d?)\$, \$([1-9]\d?)\$, \$([1-9]\d?)\$만 남았다\.\n\n가장 많이 접은 사람과 가장 적게 접은 사람이 접은 수의 차는 \$([1-9]\d?)\$마리이다\. 지워진 평균과 다섯 사람이 접은 수를 각각 구하고, 다른 답이 없는 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    const results: string[] = [];
    // Some person made no more than a (the first visible mean).
    // Hence no individual made more than a + gap.
    for (let total = 5 * minimum; total <= 5 * (a + gap); total++) {
      const people = [a, b, c, d].map((m) => total - 4 * m);
      const last = total - people.reduce((x, y) => x + y);
      people.push(last);
      people.sort((x, y) => x - y);
      if (people[0] < minimum || people[4] - people[0] !== gap) continue;
      const erased = fracLatex(total - last, 4);
      results.push(
        `지워진 평균 $${erased}$마리, 다섯 사람이 접은 수 ${list(people)}마리`,
      );
    }
    if (results.length !== 1) throw Error("기록을 한 가지로 정할 수 없습니다.");
    return results[0];
  },
});
