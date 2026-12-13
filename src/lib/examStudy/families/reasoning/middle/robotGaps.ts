import type { ReasoningCase, ReasoningFamily } from "../types";
import { fraction, readPrompt } from "./shared";

// Initial leader, A's switch time and speeds, unsigned gap at the switch,
// second observation time and unsigned gap. Neither record names its leader.
const observations = [
  ["B", 3, 7, 4, 12, 7, 28],
  ["A", 2, 3, 1, 10, 6, 18],
  ["B", 5, 7, 8, 9, 8, 24],
  ["B", 3, 7, 10, 18, 5, 14],
  ["A", 3, 1, 2, 15, 9, 33],
  ["B", 4, 10, 8, 12, 7, 27],
  ["B", 6, 6, 3, 24, 10, 44],
  ["A", 3, 4, 2, 16, 7, 28],
  ["B", 7, 10, 3, 20, 12, 5],
  ["B", 5, 5, 6, 18, 8, 12],
  ["A", 3, 3, 2, 15, 8, 30],
  ["B", 6, 9, 2, 16, 10, 4],
  ["B", 4, 9, 5, 21, 7, 12],
  ["A", 3, 4, 2, 20, 8, 35],
  ["B", 6, 9, 7, 14, 13, 49],
  ["B", 5, 8, 2, 7, 12, 28],
] as const;

function make([
  leader,
  change,
  before,
  after,
  first,
  end,
  last,
]: (typeof observations)[number]): ReasoningCase {
  const span = end - change;
  const sign = leader === "B" ? 1 : -1;
  const startRule = sign > 0 ? "d>0" : "d<0";
  const choices = [first, -first].flatMap((x) =>
    [last, -last].map((y) => {
      const v = after + (y - x) / span;
      const d = x - change * (v - before);
      return { x, y, v, d, result: `$(${x},${y})\\to(${v},${d})$` };
    }),
  );
  const good = choices.filter(({ v, d }) => v > 0 && d * sign > 0);
  const direction = choices.find(({ v, d }) => v < 0 && d * sign > 0);
  const start = choices.find(({ v, d }) => v > 0 && d * sign < 0);
  if (good.length !== 1 || !direction || !start)
    throw new Error("속력과 출발 순서가 모두 필요합니다.");
  const { x, y, v, d } = good[0];
  const answer = `$B$의 속력은 초속 $${v}$ m, 처음 간격은 $${Math.abs(d)}$ m`;
  return {
    parameters: { leader, change, before, after, first, end, last },
    branch:
      x * sign < 0
        ? "passed-before"
        : y * sign < 0
          ? "passed-after"
          : "same-order",
    content: `로봇 $A$, $B$가 나란한 직선 레일에서 동시에 같은 방향으로 출발했다. 처음에는 $${leader}$가 앞에 있었다. $A$는 처음 $${change}$초 동안 초속 $${before}$ m로, 그 뒤에는 초속 $${after}$ m로 달렸다. $B$는 내내 일정한 속력으로 달렸다. 두 로봇의 앞뒤 간격은 $A$가 속력을 바꾼 순간 $${first}$ m, 출발한 지 $${end}$초 후에는 $${last}$ m였다. $B$의 속력과 처음 두 로봇의 앞뒤 간격을 구하고, 답이 하나뿐인 이유를 설명하시오.`,
    answer,
    steps: [
      `$B$가 $A$보다 앞선 거리를 m 단위로 나타내되 뒤에 있으면 음수로 쓴다. 출발할 때의 값을 $d$, $${change}$초와 $${end}$초 후의 값을 차례로 $x$, $y$라 한다. 간격만 주어졌으므로 $x$는 $${first}$ 또는 $-${first}$, $y$는 $${last}$ 또는 $-${last}$이다.`,
      `$B$의 속력을 초속 $v$ m로 놓는다. 앞선 거리를 시간에 따라 나타낸 그래프의 기울기는 처음에 $v-${before}$, 그 뒤에는 $v-${after}$이다. 두 관측 사이가 $${end}-${change}=${span}$초이므로 $y-x=${span}(v-${after})$이다.`,
      `따라서 $v=${after}+\\frac{y-x}{${span}}$이고, 처음 $${change}$초의 변화량을 빼면 $d=x-${change}(v-${before})$이다. 네 경우에 대해 $(x,y)$에서 $(v,d)$를 구하면 ${choices.map((c) => c.result).join(", ")}이다.`,
      `두 로봇이 같은 방향으로 달렸으므로 $v>0$이고 처음에는 $${leader}$가 앞섰으므로 $${startRule}$이다. 두 조건을 모두 만족하는 것은 $(v,d)=(${v},${d})$뿐이다.`,
      `실제로 $${d}+${change}(${v}-${before})=${x}$, $${x}+${span}(${v}-${after})=${y}$이므로 앞뒤 간격은 각각 $${first}$ m, $${last}$ m로 기록과 맞는다. 따라서 ${answer}이다.`,
    ],
    methods: [
      {
        full: `$${change}$초와 $${end}$초의 선두가 각각 달라질 수 있음을 설명하고 $${first}$ m와 $${last}$ m에 각각 두 부호를 적용했다.`,
        partial: `첫 간격 $${first}$ m만으로 어느 로봇이 앞섰는지 알 수 없음을 지적했다.`,
        alternative: `$A$의 출발점을 기준으로 $B$가 있을 수 있는 곳을 $${change * before}\\pm${first}$ m와 $${change * before + span * after}\\pm${last}$ m로 나타냈다.`,
        error: `처음에 $${leader}$가 앞섰으므로 $${change}$초 뒤와 $${end}$초 뒤에도 반드시 $${leader}$가 앞섰다고 단정했다.`,
      },
      {
        full: `두 관측 사이 $${span}$초 동안의 기울기에서 $v=${after}+\\frac{y-x}{${span}}$를 얻고 앞 구간을 거슬러 $d=x-${change}(v-${before})$를 구했다.`,
        partial: `두 관측 사이 $${span}$초 동안의 변화를 두 로봇의 속력 차와 연결했다.`,
        alternative: `$${change}$초와 $${end}$초에 $B$가 있을 수 있는 위치를 이어 기울기로 속력을, 출발 시점까지 연장한 그래프의 절편으로 처음 위치를 구했다.`,
        error: `$A$가 처음부터 초속 $${after}$ m로 달렸다고 보고 처음 간격을 계산했다.`,
      },
      {
        full: `두 조건 $v>0$, $${startRule}$을 네 경우에 모두 적용해 $(${x},${y})$만 남는 이유를 설명하고 실제 간격을 확인했다.`,
        partial: `${direction.result}에서는 $B$가 같은 방향으로 달릴 수 없거나, ${start.result}에서는 처음에 $${leader}$가 앞설 수 없음을 보였다.`,
        alternative: `$A$의 출발점을 기준으로 한 $B$의 위치 그래프 중 기울기가 양수이고 절편이 $${d}$인 직선만 두 기록과 처음 순서에 맞음을 보였다.`,
        error: `${start.result}처럼 속력이 양수이기만 하면 처음의 앞뒤 관계도 맞는다고 보았다.`,
      },
    ],
  };
}

export const robotGaps: ReasoningFamily = {
  id: "reasoning-m2-robot-gaps",
  grade: "중2",
  section: "일차함수의 활용(속력, 도형, 기타)",
  title: "앞뒤 간격만 남은 두 로봇의 주행 기록",
  difficulty: "심화중",
  insight:
    "간격만으로는 각 시각에 누가 앞섰는지 알 수 없다. 가능한 이동 그래프의 기울기와 출발 시점의 위치를 함께 따져 진행 방향이나 처음의 순서에 어긋나는 후보를 제외한다.",
  cases: observations.map(make),
  solve(content, figure) {
    const [leader, ...numbers] = readPrompt(
      content,
      figure,
      /^로봇 \$A\$, \$B\$가 나란한 직선 레일에서 동시에 같은 방향으로 출발했다\. 처음에는 \$([AB])\$가 앞에 있었다\. \$A\$는 처음 \$(\d+)\$초 동안 초속 \$(\d+)\$ m로, 그 뒤에는 초속 \$(\d+)\$ m로 달렸다\. \$B\$는 내내 일정한 속력으로 달렸다\. 두 로봇의 앞뒤 간격은 \$A\$가 속력을 바꾼 순간 \$(\d+)\$ m, 출발한 지 \$(\d+)\$초 후에는 \$(\d+)\$ m였다\. \$B\$의 속력과 처음 두 로봇의 앞뒤 간격을 구하고, 답이 하나뿐인 이유를 설명하시오\.$/,
    );
    const [t, early, late, gap1, end, gap2] = numbers.map(Number);
    if (end <= t || early === late)
      throw new Error("속력이 바뀌는 시각과 두 기록을 확인하세요.");
    // Locate B on the track relative to A's starting line. Its single
    // straight travel graph must rise and have the right intercept.
    const dt = end - t,
      firstA = early * t,
      lastA = firstA + late * dt;
    const result: string[] = [];
    for (const firstB of [firstA - gap1, firstA + gap1])
      for (const lastB of [lastA - gap2, lastA + gap2]) {
        const travel = lastB - firstB;
        const intercept = firstB * end - lastB * t; // distance scaled by dt
        if (travel <= 0 || (leader === "A" ? intercept >= 0 : intercept <= 0))
          continue;
        result.push(
          `$B$의 속력은 초속 $${fraction(travel, dt)}$ m, 처음 간격은 $${fraction(Math.abs(intercept), dt)}$ m`,
        );
      }
    if (result.length !== 1)
      throw new Error("주행 기록에 맞는 답이 하나가 아닙니다.");
    return result[0];
  },
};
