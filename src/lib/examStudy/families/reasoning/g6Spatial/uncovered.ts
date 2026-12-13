import { printed } from "../g6Depth/print";
import { range, readPrompt, requireResults } from "../space/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type View = [
  original: number,
  remaining: number,
  relation: "합" | "차",
  value: number,
];
const views: View[] = [
  [6, 4, "합", 7],
  [7, 5, "합", 9],
  [8, 6, "합", 12],
  [8, 5, "합", 10],
  [5, 4, "차", 2],
  [7, 5, "차", 3],
  [8, 6, "차", 5],
  [9, 7, "차", 4],
  [4, 3, "차", 1],
  [6, 4, "차", 2],
  [7, 4, "차", 3],
  [8, 5, "차", 3],
];

const report = (middle: number, total: number) =>
  `가운데 $${middle}$층, 전체 $${total}$개`;
function uncover([tall, second, relation, value]: View): ReasoningCase {
  const sum = relation === "합";
  const candidates = new Map<number, [number, number, number]>();
  const whole = tall + second,
    gap = tall - second;
  const endsMatch = (sum ? whole : gap) === value;
  const firstTrial = `높은 두 기둥을 양 끝에 놓으면 높이의 ${sum ? "합은" : "차는"} $${tall}${sum ? "+" : "-"}${second}=${sum ? whole : gap}$층이다.`;
  const trials: string[] = [];
  if (endsMatch) {
    trials.push(
      `${firstTrial} 주어진 $${value}$층과 같으므로 가운데에는 $1$층부터 $${second}$층까지 어느 높이든 놓을 수 있다.`,
    );
    for (let small = 1; small <= second; small++)
      candidates.set(small, [tall, small, second]);
  } else {
    trials.push(
      `${firstTrial} 주어진 $${value}$층과 다르므로 이 배치는 불가능하다.`,
    );
  }
  for (const end of [tall, second]) {
    const middle = end === tall ? second : tall;
    const small = sum ? value - end : end - value;
    const calculation = sum
      ? `${value}-${end}=${small}`
      : `${end}-${value}=${small}`;
    const previous = candidates.has(middle);
    trials.push(
      `$${middle}$층짜리를 가운데에 놓으면 양 끝에는 $${end}$층짜리와 가장 낮은 기둥이 남는다. 두 높이의 ${sum ? "합이" : "차가"} $${value}$층이므로 가장 낮은 기둥은 $${calculation}$층이어야 한다. ` +
        (previous
          ? `이는 앞에서 가운데가 $${middle}$층일 때와 같은 세 높이이다.`
          : `$1$층 이상이고 $${second}$층을 넘지 않으므로 가능하다.`),
    );
    candidates.set(middle, [end, middle, small]);
  }
  const options = [...candidates.values()].sort((a, b) => a[1] - b[1]);
  const answer = options.map(([a, m, b]) => report(m, a + m + b)).join(" / ");
  const examples = options.map(
    ([a, m, b]) =>
      `앞에서부터 $${a}$층, $${m}$층, $${b}$층으로 쌓으면 양 끝 높이의 ${sum ? "합은" : "차는"} $${a}${sum ? "+" : "-"}${b}=${value}$층이고 전체는 $${a}+${m}+${b}=${a + m}+${b}=${a + m + b}$개이다.`,
  );
  return printed({
    parameters: { tall, second, relation, value },
    branch: sum
      ? "양 끝의 합으로 가장 낮은 기둥을 정함"
      : endsMatch
        ? "양 끝의 차가 높은 두 기둥의 차와 같음"
        : "높은 두 기둥이 양 끝에 올 수 없음",
    content: `앞뒤로 늘어선 세 칸에 쌓기나무를 바닥부터 빈틈없이 한 기둥씩 쌓았다. 맨 앞 기둥과 맨 뒤 기둥의 높이의 ${sum ? "합은" : "차는"} $${value}$층이다. 앞에서 수평으로 보니 $${tall}$층으로 보였다. 그때 보인 쌓기나무만 모두 한꺼번에 걷어 내니 같은 쪽에서 $${second}$층으로 보였다.\n\n처음 가운데 기둥의 높이와 처음 쌓기나무 전체 개수를 짝지어 모두 구하고 그 까닭을 설명하시오.`,
    answer,
    steps: [
      `같은 층에서는 맨 앞에 있는 쌓기나무 하나만 보인다. 처음 $${tall}$층으로 보였으므로 가장 높은 기둥은 $${tall}$층이고, 그 아래 모든 층에도 받치는 쌓기나무가 있다.`,
      `한 층에 하나뿐이면 그 하나가 사라지고, 둘 이상이면 가장 앞의 하나만 사라진다. 한 기둥에서 보이는 부분은 앞 기둥들보다 높은 맨 위쪽이므로 걷어 내도 중간에 빈 곳이 생기지 않는다.`,
      `걷어 낸 뒤 $${second}$층이 보였으므로 처음 $${second}$층에는 적어도 두 개가 있었다. 그 바로 위 $${second}+1=${second + 1}$층에 두 개 이상 있었다면 걷어 낸 뒤에도 그 층이 보였을 것이다. 따라서 두 번째로 높은 기둥은 정확히 $${second}$층이다.`,
      `나머지 한 기둥도 바닥에 하나 이상 있어야 하며 $${second}$층을 넘을 수 없다. 가운데에는 가장 낮은 기둥, $${second}$층짜리, $${tall}$층짜리 중 하나를 놓는다. 양 끝을 맞바꾸어도 각 층의 개수와 양 끝 높이의 ${sum ? "합은" : "차는"} 바뀌지 않는다.`,
      ...trials,
      ...examples,
      `이 예들은 모두 $${tall}$층까지 쌓였고 $${second}$층까지는 한 층에 두 개 이상, $${second + 1}$층부터는 한 개뿐이다. 한 층에 하나씩 걷어 내면 실제로 $${second}$층까지 남는다. 따라서 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `매 층에서 하나씩만 걷어 내므로 처음 $${second}$층에는 두 개 이상, $${second + 1}$층에는 하나만 있었음을 설명한다.`,
        partial: `처음 $${tall}$개를 걷어 내며 한 층에 하나씩 없어진다고 설명한다.`,
        alternative: `남은 $${second}$층에서 맨 앞에 보이는 쌓기나무도 처음에는 같은 층의 다른 쌓기나무에 가려졌고, $${second + 1}$층에는 가려진 것이 없었음을 거꾸로 확인한다.`,
        error: `가장 앞 기둥을 통째로 치우는 것과 같다고 보아 무조건 맨 앞이 $${tall}$층이라고 판단한다.`,
      },
      {
        full: `두 높이 $${tall}$층과 $${second}$층을 고정하고 가운데에 올 기둥에 따라 양 끝의 ${sum ? "합이" : "차가"} $${value}$층이 되는 나머지 높이를 모두 찾는다.`,
        partial: `나머지 높이가 $1$층부터 $${second}$층까지임을 보인다.`,
        alternative: `나머지 높이를 한 층씩 늘려 보며 세 기둥 중 두 개를 고르는 모든 방법에서 ${sum ? "합이" : "차가"} $${value}$층이 되는지 확인한다.`,
        error: endsMatch
          ? `양 끝에 $${tall}$층과 $${second}$층을 놓는 경우만 생각해 가운데에 가장 높은 기둥을 놓는 경우를 놓친다.`
          : `양 끝의 ${sum ? "합이" : "차가"} $${value}$층이어야 하는데도 높은 두 기둥을 양 끝에 둔다.`,
      },
      {
        full: `가능한 짝 $${options.length}$가지마다 높이 세 개를 보이고 $${tall}$층에서 $${second}$층으로 바뀌는지와 전체 수를 확인한다.`,
        partial: `처음 가운데 기둥이 $${options[0][1]}$층인 예에서 양 끝의 높이를 골라 ${sum ? "합이" : "차가"} $${value}$층임을 보인다.`,
        alternative: `각 예에서 가장 낮은 높이까지는 한 층에 세 개, 그 위에서 $${second}$층까지는 두 개, 더 위의 $${gap}$개 층에는 하나씩 놓아 합계를 구한다.`,
        error: `두 차례 관찰한 높이를 더한 $${whole}$개를 전체로 보아 한 층에 세 개가 있던 곳의 가장 뒤쪽 쌓기나무를 빠뜨린다.`,
      },
    ],
  });
}

export const uncovered: ReasoningFamily = {
  id: "reasoning-g6-spatial-uncovered",
  grade: "초6",
  difficulty: "심화상",
  section: "2-3-2 쌓은 모양과 쌓기나무의 개수 알아보기 (1)",
  title: "한꺼번에 걷어 낸 쌓기나무",
  insight:
    "보이는 것만 걷어 낼 때 어떤 층이 남는지로 두 번째 높이를 알아내고, 양 끝 조건에 맞는 가운데 기둥과 전체 개수의 짝을 빠짐없이 구성해야 한다.",
  cases: views.map(uncover),
  solve(content, figure) {
    const [kind, value, h, next] = readPrompt(
      content,
      /^앞뒤로 늘어선 세 칸에 쌓기나무를 바닥부터 빈틈없이 한 기둥씩 쌓았다\. 맨 앞 기둥과 맨 뒤 기둥의 높이의 (합은|차는) \$([1-9]\d?)\$층이다\. 앞에서 수평으로 보니 \$([1-9]\d?)\$층으로 보였다\. 그때 보인 쌓기나무만 모두 한꺼번에 걷어 내니 같은 쪽에서 \$([1-9]\d?)\$층으로 보였다\.\n\n처음 가운데 기둥의 높이와 처음 쌓기나무 전체 개수를 짝지어 모두 구하고 그 까닭을 설명하시오\.$/,
      figure,
    );
    const found = new Map<string, [number, number]>();
    const sizes = range(1, +h);
    for (const a of sizes)
      for (const b of sizes) {
        if ((kind === "합은" ? a + b : Math.abs(a - b)) !== +value) continue;
        for (const m of sizes) {
          const piles = [a, m, b];
          if (Math.max(...piles) !== +h) continue;
          // Remove the first occupied cell on each line of sight, top down.
          for (let level = +h; level >= 1; level--) {
            const j = piles.findIndex((x) => x >= level);
            piles[j]--;
          }
          if (Math.max(...piles) === +next)
            found.set(report(m, a + m + b), [m, a + m + b]);
        }
      }
    return requireResults([...found.values()])
      .sort(([a, x], [b, y]) => a - b || x - y)
      .map(([m, n]) => report(m, n))
      .join(" / ");
  },
};
