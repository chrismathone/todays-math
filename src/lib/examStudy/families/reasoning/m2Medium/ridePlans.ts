import type { ReasoningCase } from "../types";
import { mark, medium, numbers, read } from "./common";

// A zero in a tariff means the corresponding charge is absent.
const plans = [
  [["횟수", 4, 12], 1000, 900, 3600, 500],
  [["횟수", 5, 15], 6600, 0, 1200, 500],
  [["횟수", 6, 14], 4000, 400, 0, 800],
  [["왕복", 3, 6], 1800, 1100, 6600, 700],
  [["왕복", 2, 5], 5100, 0, 900, 600],
  [["왕복", 4, 6], 4800, 500, 0, 800],
  [["도보", 20, 4, 11], 1800, 700, 6300, 400],
  [["도보", 13, 2, 10], 5400, 0, 1200, 600],
  [["도보", 22, 3, 16], 6600, 400, 0, 1000],
  [["매일", 7], 2000, 800, 6000, 300],
  [["매일", 6], 6800, 0, 800, 600],
  [["매일", 10], 4500, 500, 0, 800],
] as const;

const intro = "이번 달에 쓸 자전거 대여 요금제를 미리 하나 고른다";
const definition =
  "선택한 요금제가 다른 쪽보다 비싸면 그 차액을 손해액이라 하고, 그렇지 않으면 손해액은 없다고 한다";
const ask =
  "각 요금제에서 손해액이 가장 클 때의 대여 횟수와 손해액을 각각 구하고, 최대 손해액이 가장 작은 요금제를 모두 골라 그 이유를 설명하시오";

function rangeOf([kind, n, p, q]: (typeof plans)[number][0]) {
  if (kind === "횟수")
    return {
      condition: `대여 횟수는 $${n}$회 이상 $${p}$회 이하이다`,
      low: n,
      high: p,
      proof: `횟수의 범위에 두 끝이 모두 들어가므로 $${n}$회와 $${p}$회는 실제로 가능하다.`,
      mistake: "범위에 포함되는 양 끝의 횟수를 제외했다.",
    };
  if (kind === "왕복")
    return {
      condition: `꼭 타는 $${n}$일 외에 최대 $${p}$일 더 탈 수 있고, 타는 날에는 왕복으로 두 번씩 빌린다`,
      low: 2 * n,
      high: 2 * (n + p),
      proof: `추가로 타지 않으면 $2\\times ${n}=${2 * n}$회이고, 모두 타면 $2\\times(${n}+${p})=${2 * (n + p)}$회이다. 그 사이에는 짝수 횟수만 가능하다.`,
      mistake: `추가로 타는 날도 왕복인데 추가 횟수를 $${p}$회까지만 세었다.`,
    };
  if (kind === "도보")
    return {
      condition: `모두 $${n}$번 이동하는데 그중 $${p}$번 이상 $${q}$번 이하를 걷고 나머지는 매번 자전거를 한 번씩 빌린다`,
      low: n - q,
      high: n - p,
      proof: `가장 많이 걸으면 대여 횟수는 $${n}-${q}=${n - q}$회로 가장 적다. 가장 적게 걸으면 $${n}-${p}=${n - p}$회로 가장 많다.`,
      mistake: "걷는 횟수가 가장 많을 때 자전거도 가장 많이 빌린다고 보았다.",
    };
  return {
    condition: `$${n}$일 동안 매일 한 번 또는 두 번씩 빌린다`,
    low: n,
    high: 2 * n,
    proof: `매일 한 번씩만 빌리면 $${n}$회이고 매일 두 번씩 빌리면 $2\\times ${n}=${2 * n}$회이다. 하루에 이보다 적게 또는 많이 빌릴 수 없다.`,
    mistake: "날마다 빌리는 횟수를 따지지 않고 대여 일수만 계산했다.",
  };
}

function make([usage, a, r, b, s]: (typeof plans)[number]): ReasoningCase {
  const { condition, low, high, proof, mistake } = rangeOf(usage);
  const first = r
    ? `월 기본요금 $${a}$원에 한 번마다 $${r}$원을 더 내고`
    : `횟수에 관계없이 한 달에 $${a}$원을 내고`;
  const second = b
    ? `월 기본요금 $${b}$원에 한 번마다 $${s}$원을 더 낸다`
    : `기본요금 없이 한 번마다 $${s}$원을 낸다`;
  const firstExpr = r ? `${a}+${r}x` : String(a);
  const secondExpr = b ? `${b}+${s}x` : `${s}x`;
  const change = r - s;
  const extra = (x: number) => a - b + change * x;
  const mostA = change > 0 ? high : low,
    mostB = change > 0 ? low : high;
  const lossA = extra(mostA),
    lossB = -extra(mostB);
  if (lossA <= 0 || lossB <= 0)
    throw Error("두 요금제가 각각 더 비싼 경우가 필요합니다.");
  const best =
    lossA === lossB
      ? "두 요금제의 최대 손해액이 같아 둘 다 고를 수 있다"
      : `${lossA < lossB ? "가" : "나"} 요금제의 최대 손해액이 더 작다`;
  const answer = `가 요금제는 $${mostA}$회에 $${lossA}$원, 나 요금제는 $${mostB}$회에 $${lossB}$원이며 ${best}`;
  function at(x: number) {
    return `$${x}$회일 때 가 요금제의 요금은 $${r ? `${a}+${r}\\times ${x}=` : ""}${a + r * x}$원, 나 요금제의 요금은 $${b ? `${b}+` : ""}${s}\\times ${x}=${b + s * x}$원이다.`;
  }
  return {
    parameters: { usage, a, r, b, s },
    branch: !r
      ? "정액과 이용량에 따른 요금"
      : !b
        ? "기본요금이 한쪽에만 있는 경우"
        : "두 기본요금과 회당 요금의 차",
    content: `${intro}. ${condition}. 가 요금제는 ${first}, 나 요금제는 ${second}. ${definition}. ${ask}.`,
    answer,
    steps: [
      "손해액은 같은 횟수에서 두 요금을 비교하여 정한다. 따라서 한쪽 요금이 가장 클 때를 찾는 것만으로는 부족하고, 대여 횟수에 따라 두 요금의 차가 어떻게 변하는지 살펴야 한다.",
      proof,
      `$x$회 빌릴 때 가 요금제의 요금은 $${firstExpr}$원, 나 요금제의 요금은 $${secondExpr}$원이다. 가 요금제의 요금에서 나 요금제의 요금을 뺀 금액을 $y$원이라 하면 $y=${firstExpr}-(${secondExpr})=${a - b}${change > 0 ? "+" : ""}${change}x$이다.`,
      `대여 횟수가 한 번 늘 때마다 $y$는 $${Math.abs(change)}$씩 ${change > 0 ? "커지므로" : "작아지므로"} 가능한 횟수 중 $${mostA}$회에서 가장 크고 $${mostB}$회에서 가장 작다. ${usage[0] === "왕복" ? "두 번씩 늘어도 변화의 방향은 같다. " : ""}가 요금제가 비싸면 $y$가 손해액이고 나 요금제가 비싸면 $-y$가 손해액이다.`,
      `${at(mostA)} 따라서 가 요금제를 골랐을 때의 최대 손해액은 $${a + r * mostA}-${b + s * mostA}=${lossA}$원이다.`,
      `${at(mostB)} 이번에는 나 요금제가 더 비싸므로 그 최대 손해액은 $${b + s * mostB}-${a + r * mostB}=${lossB}$원이다.`,
      `이 두 금액은 모두 양수이므로 손해가 없는 경우도 더 살필 필요가 없다. $${lossA}${lossA === lossB ? "=" : lossA < lossB ? "<" : ">"}${lossB}$이므로 ${answer}.`,
    ],
    methods: [
      mark(
        `실제로 가능한 양 끝인 $${low}$회와 $${high}$회를 찾고 두 요금의 식을 세웠다.`,
        `대여 횟수의 최솟값 $${low}$회와 최댓값 $${high}$회를 구했다.`,
        `대여 일정별로 실제 요금을 표에 채워 기본요금과 회당 요금이 반영되도록 했다.`,
        mistake,
      ),
      mark(
        `가 요금에서 나 요금을 뺀 값이 한 번에 $${Math.abs(change)}$원씩 ${change > 0 ? "늘어남을" : "줄어듦을"} 이용해 두 손해액이 각각 $${mostA}$회와 $${mostB}$회에서 가장 큼을 보였다.`,
        `두 요금의 차를 나타내는 일차함수의 기울기 $${change}$를 구했다.`,
        `두 요금의 그래프에서 $${low}$회부터 $${high}$회까지 어느 쪽이 위에 있는지와 위아래 간격이 가장 큰 곳을 각각 확인했다.`,
        `두 요금 모두 $${high}$회일 때 손해가 가장 크다고 보았다.`,
      ),
      mark(
        `두 끝의 요금을 확인하고 최대 손해액 $${lossA}$원과 $${lossB}$원을 비교해 선택을 설명했다.`,
        `가 요금제와 나 요금제 중 하나에 대해 최대 손해액과 그때의 대여 횟수를 함께 구했다.`,
        `각 횟수에서 싼 쪽의 요금을 두 금액에서 각각 뺀 뒤 요금제별로 남은 가장 큰 금액을 비교했다.`,
        "실제 납부액이 가장 적은 달만 보고 미리 고를 요금제를 정했다.",
      ),
    ],
  };
}

export const ridePlans = medium({
  id: "reasoning-m2-ride-plans",
  section: "일차함수의 활용(속력, 도형, 기타)",
  title: "이용 횟수를 모를 때 가장 큰 손해 줄이기",
  insight:
    "손해를 두 요금의 차로 나타내고, 그 차가 변하는 방향을 이용해 요금제마다 불리한 횟수가 서로 다른 이유를 설명해야 한다.",
  cases: plans.map(make),
  solve(content, figure) {
    const [, [usage], [aText, bText]] = read(
      content,
      figure,
      intro,
      /(대여 횟수는 \$\d{1,2}\$회 이상 \$\d{1,2}\$회 이하이다|꼭 타는 \$\d{1,2}\$일 외에 최대 \$\d{1,2}\$일 더 탈 수 있고, 타는 날에는 왕복으로 두 번씩 빌린다|모두 \$\d{1,2}\$번 이동하는데 그중 \$\d{1,2}\$번 이상 \$\d{1,2}\$번 이하를 걷고 나머지는 매번 자전거를 한 번씩 빌린다|\$\d{1,2}\$일 동안 매일 한 번 또는 두 번씩 빌린다)/,
      /가 요금제는 (월 기본요금 \$\d+\$원에 한 번마다 \$\d+\$원을 더 내고|횟수에 관계없이 한 달에 \$\d+\$원을 내고), 나 요금제는 (월 기본요금 \$\d+\$원에 한 번마다 \$\d+\$원을 더 낸다|기본요금 없이 한 번마다 \$\d+\$원을 낸다)/,
      definition,
      ask,
    );
    const [n, p, q] = numbers(usage);
    const rides: number[] = [];
    if (usage.startsWith("대여")) {
      for (let i = n; i <= p; i++) rides.push(i);
    } else if (usage.startsWith("꼭")) {
      for (let days = n; days <= n + p; days++) rides.push(days + days);
    } else if (usage.startsWith("모두")) {
      if (q > n) throw Error("걸은 횟수가 이동 횟수보다 많습니다.");
      for (let walk = p; walk <= q; walk++) rides.push(n - walk);
    } else {
      for (let twice = 0; twice <= n; twice++) rides.push(n + twice);
    }
    if (!rides.length) throw Error("가능한 대여 횟수가 없습니다.");
    const [fixed, unit = 0] = numbers(aText);
    const [monthly, rate] = numbers(
      bText.startsWith("기본요금 없이") ? "0 " + bText : bText,
    );
    // No endpoint assumption. Compare actual bills for every feasible schedule.
    const excess = rides.map((count) => {
      const prices = [fixed + unit * count, monthly + rate * count];
      return prices.map((value) => value - Math.min(...prices));
    });
    const [x, y] = [0, 1].map((index) =>
      Math.max(...excess.map((pair) => pair[index])),
    );
    const where = (i: number, max: number) =>
      rides
        .filter((_, j) => excess[j][i] === max)
        .sort((u, v) => u - v)
        .map((v) => `$${v}$회`)
        .join(", ");
    const decision =
      x === y
        ? "두 요금제의 최대 손해액이 같아 둘 다 고를 수 있다"
        : x > y
          ? "나 요금제의 최대 손해액이 더 작다"
          : "가 요금제의 최대 손해액이 더 작다";
    return `가 요금제는 ${where(0, x)}에 $${x}$원, 나 요금제는 ${where(1, y)}에 $${y}$원이며 ${decision}`;
  },
});
