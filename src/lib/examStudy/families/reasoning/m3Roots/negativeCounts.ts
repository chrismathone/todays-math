import { eulReul } from "@/lib/middle/m2Josa";
import type { ReasoningCase } from "../types";
import {
  list,
  mark,
  operand,
  pairs,
  read,
  root,
  roots,
  signed,
} from "./shared";

const settings = [
  [2, 3, 9, 6, 12],
  [2, 5, 14, 6, 16],
  [3, 4, 14, 10, 20],
  [3, 5, 11, 7, 22],
  [4, 5, 14, 9, 37],
  [5, 6, 14, 12, 48],
  [2, 3, 12, 7, -7],
  [2, 5, 14, 5, -17],
  [3, 4, 12, 10, -28],
  [3, 5, 14, 8, -24],
  [4, 5, 11, 10, -36],
  [5, 6, 13, 11, -49],
] as const;

function make([
  a,
  b,
  top,
  bottom,
  target,
]: (typeof settings)[number]): ReasoningCase {
  const down = target > 0;
  const total = a * top + b * bottom;
  const loss = total - Math.abs(target),
    half = loss / 2;
  const limit = Math.floor(half / b);
  const remainders = Array.from({ length: limit + 1 }, (_, y) => half - b * y);
  const hits = remainders.flatMap((rest, y) =>
    rest % a ? [] : [[rest / a, y]],
  );
  const negatives = hits.map(([x, y]) =>
    down ? [x, y] : [top - x, bottom - y],
  );
  const counts = negatives.map(([i, j]) => i + j).sort((u, v) => u - v);
  const answer = list(counts);
  const from = down ? "양수" : "음수",
    to = down ? "음수" : "양수";
  const sign = down ? "줄어든다" : "늘어난다";
  const failed = remainders.findIndex((n) => n % a);
  const checks = negatives.map(([i, j], index) => {
    const [x, y] = hits[index];
    const topSum = a * (top - 2 * i),
      bottomSum = b * (bottom - 2 * j);
    return `$(x,y)=(${x},${y})$이면 음수는 ${down ? `$${i}+${j}=${i + j}$` : `$(${top}-${x})+(${bottom}-${y})=${i + j}$`}칸이다. 두 줄의 합은 각각 $(${top - i}-${i})\\times ${a}=${topSum}$, $(${bottom - j}-${j})\\times ${b}=${bottomSum}$이므로 전체 합은 $${topSum}${signed(bottomSum)}=${target}$이다.`;
  });
  return {
    parameters: { top, topSquare: a * a, bottom, bottomSquare: b * b, target },
    branch:
      hits.length === 3
        ? "세 가지 배치"
        : hits.some(([x, y]) => !x || !y)
          ? "한 줄만 바꾸는 경우 포함"
          : "두 줄 모두 바꿔야 하는 두 경우",
    content: `윗줄 $${top}$칸에는 칸마다 $\\pm${root(a * a)}$, 아랫줄 $${bottom}$칸에는 칸마다 $\\pm${root(b * b)}$ 표시가 있다. 각 칸에서 두 수 중 하나씩 골랐을 때 그 합은 $${target}$이다. 음수를 고른 칸의 총개수로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `$${a}^2=${a * a}$, $${b}^2=${b * b}$이므로 윗줄에서는 $${a}$ 또는 $-${a}$, 아랫줄에서는 $${b}$ 또는 $-${b}$를 고른다. 같은 줄의 칸끼리는 고른 수의 자리를 바꾸어도 합이 같다.`,
      `처음에 모두 같은 부호를 고르면 서로 다른 칸을 하나씩 바꿀 때 합이 한쪽으로만 변한다. 목표인 $${target}$에 더 가깝도록 모두 ${from}인 경우부터 살핀다. 처음 합은 $${operand(down ? a : -a)}\\times ${top}${down ? "+" : "-"}${b}\\times ${bottom}=${down ? total : -total}$이다.`,
      `한 칸에서 ${from} 대신 ${to}를 고르면 윗줄에서는 $${a}-(-${a})=${2 * a}$만큼, 아랫줄에서는 $${b}-(-${b})=${2 * b}$만큼 합이 ${sign}.`,
      `윗줄에서 바꾼 칸이 $x$개, 아랫줄에서 바꾼 칸이 $y$개이면 $0\\le x\\le ${top}$, $0\\le y\\le ${bottom}$이다. 바뀐 양은 $${down ? total : target}-${operand(down ? target : -total)}=${loss}$이다.`,
      `따라서 $${2 * a}x+${2 * b}y=${loss}$이고 양변을 $2$로 나누면 $${a}x+${b}y=${half}$이다. $x$가 음수가 아니고 $${b}\\times ${limit + 1}=${b * (limit + 1)}>${half}$이므로 $y$는 $0$부터 $${limit}$까지의 정수이다.`,
      `$y$를 $0$부터 하나씩 늘리면 $${a}x=${half}-${b}y$의 우변은 차례로 ${list(remainders)}이다. 이 중 $${a}$의 배수인 ${list(hits.map(([x]) => x * a))}만 남겨 각각 $${a}$로 나눈다.`,
      `그러면 $(x,y)$는 ${pairs(hits)}이다. 두 줄에서 바꾼 칸의 수가 각각 $${top}$ 이하, $${bottom}$ 이하이므로 각 줄의 앞에서부터 그만큼 ${to}를 고르면 모두 만들 수 있다.`,
      ...checks,
      `모든 경우를 확인했으므로 음수를 고른 칸의 총개수로 가능한 값은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `모두 ${from}로 고른 뒤 한 칸을 바꿀 때 합이 $${2 * a}$ 또는 $${2 * b}$만큼 달라짐을 보였다.`,
        `각 줄에서 고를 수 있는 수가 $\\pm ${a}$, $\\pm ${b}$임을 밝혔다.`,
        `두 줄의 음수 개수를 $i,j$라 하여 합을 $${a}(${top}-2i)+${b}(${bottom}-2j)$로 썼다.`,
        `부호를 바꾸면 윗줄 합이 $${a}$만큼만 달라진다고 보았다.`,
      ),
      mark(
        `$${a}x+${b}y=${half}$에서 정수 조건으로 ${hits.length === 3 ? "세" : "두"} 짝만 남겼다.`,
        `$y=${limit + 1}$이면 $x<0$임을 보였다.`,
        `윗줄의 합을 $-${a * top}$부터 $${2 * a}$씩 늘려 아랫줄에서 가능한 합과 짝지었다.`,
        `$y=${failed}$일 때 $${remainders[failed]}$${eulReul(remainders[failed])} $${a}$로 나눈 몫을 그대로 썼다.`,
      ),
      mark(
        `각 짝에서 실제 음수의 개수를 세고 합이 $${target}$이 되는 배치를 보였다.`,
        `음수를 $${counts[0]}$칸에서 고르는 예를 만들었다.`,
        `음수의 총개수를 고정한 뒤 두 줄에 나누어 합이 $${target}$이 되는지 확인했다.`,
        `$${counts[0]}$칸과 나머지 $${top + bottom - counts[0]}$칸의 부호를 뒤바꾸었다.`,
      ),
    ],
  };
}

export const negativeCounts = roots({
  id: "reasoning-m3-negative-counts",
  title: "두 줄에서 제곱근을 골라 정해진 합 만들기",
  difficulty: "심화중",
  insight:
    "부호를 바꿀 때 달라지는 합으로 두 줄의 개수 조건을 세우고 정수인 모든 짝을 찾아 실제 배치를 확인해야 한다.",
  cases: settings.map(make),
  solve(line) {
    const [top, a, bottom, b, target] = read(
      line,
      /^윗줄 \$([1-9]|1\d)\$칸에는 칸마다 \$\\pm\\sqrt\{([1-9]\d{0,2})\}\$, 아랫줄 \$([1-9]|1\d)\$칸에는 칸마다 \$\\pm\\sqrt\{([1-9]\d{0,2})\}\$ 표시가 있다\. 각 칸에서 두 수 중 하나씩 골랐을 때 그 합은 \$(-?[1-9]\d{0,2}|0)\$이다\. 음수를 고른 칸의 총개수로 가능한 값을 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    // Reachable sums by negative count after each single cell. No reduction
    // to the author's equation or assumption about which sign is common.
    let sums = [new Set([0])];
    for (let i = 0; i < top + bottom; i++) {
      const r = Math.sqrt(i < top ? a : b);
      if (!Number.isInteger(r)) throw new Error("정수인 제곱근이 필요합니다.");
      const next = Array.from(
        { length: sums.length + 1 },
        () => new Set<number>(),
      );
      sums.forEach((values, count) => {
        for (const value of values) {
          next[count].add(value + r);
          next[count + 1].add(value - r);
        }
      });
      sums = next;
    }
    const hits = sums.flatMap((values, n) => (values.has(target) ? [n] : []));
    if (!hits.length) throw new Error("주어진 합을 만들 수 없습니다.");
    return list(hits);
  },
});
