import { tuples } from "../middle/shared";
import { read, signSection } from "../m1Depth/shared";
import { list, mark, medium } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

const givens = [
  [2, 3, 1, "양수"],
  [3, 5, 3, "음수"],
  [4, 7, 1, "음수"],
  [4, 7, 5, "양수"],
  [2, 9, 3, "음수"],
  [3, 11, 7, "양수"],
  [2, 4, 2, "음수"],
  [4, 6, 2, "양수"],
  [3, 8, 6, "양수"],
  [5, 8, 4, "음수"],
  [3, 10, 6, "음수"],
  [2, 12, 4, "양수"],
] as const;

function make([
  same,
  opposite,
  gap,
  sign,
]: (typeof givens)[number]): ReasoningCase {
  const low = (opposite - gap) / 2,
    high = low + gap;
  const parity = sign === "양수" ? "짝수" : "홀수";
  const possibilities = Array.from({ length: same + 1 }, (_, i) => i);
  const rows: number[][] = [];
  const splits = [low, high].map((upper) => {
    const lower = opposite - upper;
    const used = possibilities.filter(
      (t) => (t + upper) % 2 === Number(sign === "음수"),
    );
    const answers = used.map((t) => [upper + t, lower + t]);
    rows.push(...answers);
    return `서로 부호가 다른 열에서 윗줄에 음수가 $${upper}$개, 아랫줄에 $${lower}$개 있으면 두 줄에서 음수의 개수는 위에서부터 차례로 $${upper}+t$, $${lower}+t$이다. $${upper}+t$가 ${parity}이므로 가능한 $t$는 ${list(used)}이다. 이에 해당하는 순서쌍은 ${tuples(answers)}이다.`;
  });
  rows.sort(([a, b], [c, d]) => a - c || b - d);
  const answer = tuples(rows);
  const [x, y] = rows[0];
  const shared = (x + y - opposite) / 2;
  return {
    parameters: { same, opposite, gap, sign },
    branch:
      gap % 2
        ? "어느 줄이 더 많은지에 따라 허용되는 열 수가 달라짐"
        : "두 배치에서 같은 열 수가 허용됨",
    content: `두 줄로 된 표의 각 칸에 $1$ 또는 $-1$을 하나씩 썼다. 각 열의 두 수를 곱하면 양수인 열이 $${same}$개, 음수인 열이 $${opposite}$개이다. 두 줄 중 한 줄에는 다른 줄보다 음수가 $${gap}$개 더 많다. 윗줄의 수를 모두 곱한 값이 ${sign}일 때, 윗줄과 아랫줄의 음수 개수를 이 순서로 짝지어 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `곱이 양수인 $${same}$개 열에서는 두 수가 모두 $1$이거나 모두 $-1$이다. 이 열들은 두 줄에 같은 수만큼의 음수를 보태므로 개수의 차에 영향을 주지 않는다.`,
      `곱이 음수인 $${opposite}$개 열에는 음수가 하나씩만 있다. 이 열들에서 음수 개수의 합은 $${opposite}$이고 차는 $${gap}$이다. 큰 쪽에서 차를 빼면 두 쪽이 같아지므로 작은 쪽은 $(${opposite}-${gap})\\div 2=${low}$개, 큰 쪽은 $${low}+${gap}=${high}$개이다.`,
      `곱이 양수인 열 중 두 수가 모두 $-1$인 열을 $t$개라 하면 $t$는 ${list(possibilities)} 중 하나이다. 윗줄에서 $-1$을 두 개씩 짝지어 곱하면 한 쌍의 곱은 $1$이다. 남는 $-1$이 없으면 양수이고 하나 남으면 음수이므로, 윗줄의 곱이 ${sign}이려면 음수 개수가 ${parity}여야 한다.`,
      ...splits,
      `예를 들어 $(${x},${y})$에서는 두 수가 모두 음수인 열이 $${shared}$개이고, 두 수가 모두 양수인 열이 $${same}-${shared}=${same - shared}$개이다. 윗줄에만 음수가 있는 열은 $${x}-${shared}=${x - shared}$개, 아랫줄에만 있는 열은 $${y}-${shared}=${y - shared}$개로 합이 $${opposite}$개이다.`,
      `어느 쌍이든 서로 부호가 다른 열의 음수를 두 줄에 $${low}$개와 $${high}$개로 나누고, 나머지 열 중 $t$개는 두 칸 모두 $-1$, 남은 $${same}-t$개는 두 칸 모두 $1$로 채우면 된다. 차는 $${high}-${low}=${gap}$로 유지되고 윗줄의 음수가 ${parity} 개라서 곱도 ${sign}이다.`,
      `음수가 더 많은 줄을 바꾸는 경우까지 모두 조사했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `곱이 양수인 열에서는 음수 개수의 차가 생기지 않음을 보이고, 나머지 열에서 $${low}$개와 $${high}$개로 나누었다.`,
        `곱이 음수인 $${opposite}$개 열에 음수가 하나씩 있음을 밝혔다.`,
        `윗줄에만 음수가 있는 열을 하나씩 늘려 가며 아랫줄에만 음수가 있는 열과 개수 차가 $${gap}$인 두 배치를 찾았다.`,
        `곱이 양수인 $${same}$개 열에서는 한 줄에만 음수가 있을 수 있다고 보았다.`,
      ),
      mark(
        `윗줄의 음수 개수가 $${low}+t$ 또는 $${high}+t$인 각 경우에 ${parity}인 값만 골랐다.`,
        `윗줄의 곱이 ${sign}이므로 음수가 ${parity} 개임을 밝혔다.`,
        `두 줄의 개수 차가 $${gap}$이므로 아랫줄의 음수가 ${(gap + Number(sign === "음수")) % 2 ? "홀수" : "짝수"} 개임을 이용해 두 배치를 걸러 냈다.`,
        `처음부터 윗줄의 음수가 $${gap}$개 더 많은 경우만 따졌다.`,
      ),
      mark(
        `각 배치를 실제 부호로 채울 수 있음을 보이고 음수 개수의 순서쌍 $${rows.length}$개를 모두 제시했다.`,
        `두 칸이 모두 음수인 열을 $${shared}$개로 하여 음수 개수의 순서쌍이 $(${x},${y})$인 배치를 만들었다.`,
        `각 순서쌍의 합에서 $${opposite}$을 빼고 $2$로 나누어 얻은 수만큼 두 칸을 모두 음수로 채워 검산했다.`,
        `두 수가 모두 음수인 열을 $${same + 1}$개로 놓아 곱이 양수인 열의 수를 초과했다.`,
      ),
    ],
  };
}

export const signRows = medium({
  id: "reasoning-m1-bridge-sign-rows",
  section: signSection,
  title: "두 줄의 음수 개수와 세로로 곱한 부호",
  insight:
    "같은 부호의 두 수가 한 열에 놓이면 두 줄의 음수 개수 차가 변하지 않는다. 나머지 열에서 차를 맞춘 뒤 윗줄의 음수 개수가 홀수인지 짝수인지로 배치를 가린다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [p, q, d, sign] = read(
      content,
      figure,
      /^두 줄로 된 표의 각 칸에 \$1\$ 또는 \$-1\$을 하나씩 썼다\. 각 열의 두 수를 곱하면 양수인 열이 \$([1-9]\d*)\$개, 음수인 열이 \$([1-9]\d*)\$개이다\. 두 줄 중 한 줄에는 다른 줄보다 음수가 \$([1-9]\d*)\$개 더 많다\. 윗줄의 수를 모두 곱한 값이 (양수|음수)일 때, 윗줄과 아랫줄의 음수 개수를 이 순서로 짝지어 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const n = Number(p) + Number(q);
    const result: number[][] = [];
    // Reconstruct the overlap from proposed row totals. The other cells
    // must give four nonnegative whole numbers of columns.
    for (let top = sign === "양수" ? 0 : 1; top <= n; top += 2) {
      for (const bottom of [top - Number(d), top + Number(d)]) {
        const both = (top + bottom - Number(q)) / 2;
        const neither = n - top - bottom + both;
        if (
          Number.isInteger(both) &&
          Math.min(both, neither, top - both, bottom - both) >= 0
        )
          result.push([top, bottom]);
      }
    }
    if (!result.length) throw Error("가능한 표가 없습니다.");
    return tuples(result);
  },
});
