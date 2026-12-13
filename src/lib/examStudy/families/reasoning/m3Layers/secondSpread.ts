import type { ReasoningCase } from "../types";
import { layer, mark, pairs, prompt, samples } from "./shared";

const question = prompt(
  "다섯 학생이 두 경기에 한 번씩 참가했다. 첫 경기 점수는 $#,#,#,#,#$점이고 둘째 경기 점수는 순서 없이 $#,#,#,#,#$점이다. 학생별로 두 점수를 더해 그 합계의 표준편차를 구한다. 가능한 표준편차를 작은 것부터 중복 없이 나열할 때 두 번째 값을 구하시오. 이때 첫 경기 점수가 낮은 학생부터 둘째 경기 점수를 적은 나열을 모두 구하고 그 이유를 설명하시오.",
);

const scores = [
  [
    [2, 6, 16, 22, 23],
    [6, 15, 17, 23, 25],
  ],
  [
    [2, 10, 11, 17, 22],
    [5, 6, 11, 13, 23],
  ],
  [
    [7, 19, 26, 34, 35],
    [5, 7, 15, 16, 46],
  ],
  [
    [16, 23, 33, 38, 39],
    [5, 28, 29, 32, 47],
  ],
  [
    [4, 8, 13, 43, 45],
    [4, 8, 16, 22, 27],
  ],
  [
    [12, 14, 20, 36, 40],
    [19, 21, 38, 43, 47],
  ],
  [
    [6, 11, 18, 23, 29],
    [22, 24, 25, 43, 44],
  ],
  [
    [6, 37, 40, 43, 44],
    [1, 21, 24, 27, 47],
  ],
  [
    [20, 21, 23, 35, 37],
    [5, 25, 45, 46, 48],
  ],
  [
    [9, 13, 20, 22, 24],
    [14, 16, 18, 19, 20],
  ],
  [
    [2, 4, 6, 19, 23],
    [11, 12, 24, 26, 28],
  ],
  [
    [7, 13, 17, 19, 23],
    [8, 10, 14, 16, 23],
  ],
] as const;
const sum = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0);
function compareRows(a: number[], b: number[]) {
  for (const [i, x] of a.entries()) if (x !== b[i]) return x - b[i];
  return 0;
}
function result(s: number, rows: number[][]) {
  return `표준편차는 $${s}$점이고 가능한 나열은 ${pairs(rows.sort(compareRows))}이다.`;
}

function make([a, b]: (typeof scores)[number]): ReasoningCase {
  const high = [...b].reverse();
  const total = sum(a) + sum(b),
    mean = total / 5,
    initial = a.map((v, i) => v + high[i]);
  const base = initial.map((x) => x - mean),
    squared = base.map((x) => x * x),
    minimum = sum(squared);
  const changes = [0, 1, 2, 3].map((i) => ({
    i,
    d: a[i + 1] - a[i],
    e: high[i] - high[i + 1],
  }));
  const first = Math.min(...changes.map(({ d, e }) => 2 * d * e));
  const second = minimum + first,
    sd = Math.sqrt(second / 5);
  if (!Number.isInteger(sd) || !Number.isInteger(mean))
    throw Error("경기 점수 검산");
  const rows: number[][] = [],
    checks: string[] = [];
  for (const { i, d, e } of changes) {
    if (2 * d * e !== first) continue;
    const row: number[] = [...high];
    [row[i], row[i + 1]] = [row[i + 1], row[i]];
    rows.push(row);
    const combined = row.map((x, j) => x + a[j]);
    checks.push(
      `$${high[i]}$점과 $${high[i + 1]}$점을 바꾸면 합계는 $${combined.join(",")}$점이다. 편차는 $${combined.map((x) => x - mean).join(",")}$이므로 제곱합은 $${combined.map((x) => (x - mean) ** 2).join("+")}=${second}$이다.`,
    );
  }
  const answer = result(sd, rows);
  return {
    parameters: { first: a, second: b },
    content: question.print(...a, ...b),
    answer,
    branch:
      rows.length === 1
        ? "한 곳에서만 최소 증가"
        : rows.length === 2
          ? "두 곳에서 동률"
          : "세 곳에서 동률",
    steps: [
      `두 경기 점수의 합은 각각 $${a.join("+")}=${sum(a)}$, $${b.join("+")}=${sum(b)}$이다. 짝을 바꿔도 합계의 평균은 $(${sum(a)}+${sum(b)})\\div 5=${mean}$점이다. 편차의 제곱합을 $5$로 나눈 뒤 음이 아닌 제곱근을 구하므로 제곱합이 작은 순서와 표준편차가 작은 순서는 같다.`,
      "첫 경기 점수가 낮은 순서로 놓는다. 이웃한 두 학생의 둘째 점수도 뒤가 더 높다면 이를 맞바꾸어 두 합계의 차를 줄일 수 있다.",
      "두 경기의 점수 차를 각각 $d>0$, $e>0$이라 한다. 앞 학생의 편차가 $h$이면 뒤는 $h+d+e$이다. 서로 바꾸면 앞은 $h+e$, 뒤는 $h+d$가 된다.",
      "바꾸기 전 두 제곱의 합은 $h^2+(h+d+e)^2$이고 바꾼 뒤는 $(h+e)^2+(h+d)^2$이다. 전개하면 공통인 $2h^2+2h(d+e)$가 없어져 줄어든 양은 $(d+e)^2-d^2-e^2=2de>0$이다.",
      `둘째 점수가 내림차순이 아니면 뒤가 큰 이웃이 있다. 나열은 유한하고 바꿀 때마다 제곱합이 줄므로 결국 $${high.join(",")}$에 이른다. 이때만 최소이다.`,
      `이때 합계는 $${initial.join(",")}$점이고 $${mean}$을 뺀 편차는 $${base.join(",")}$이다. 최소 제곱합은 $${squared.join("+")}=${minimum}$이다.`,
      "두 번째로 작은 값에서 뒤가 큰 이웃을 바꾸면 제곱합이 줄어 반드시 최솟값이 된다. 거꾸로 내림차순에서 이웃한 두 자리를 바꾼 경우만 비교하면 된다.",
      `왼쪽부터 두 점수 차 $(d,e)$는 ${pairs(changes.map(({ d, e }) => [d, e]))}이다. 제곱합은 차례로 ${changes.map(({ d, e }) => `$2\\times ${d}\\times ${e}=${2 * d * e}$`).join(", ")}만큼 늘어난다.`,
      `가장 작은 증가량은 $${first}$이므로 두 번째 제곱합은 $${minimum}+${first}=${second}$이다. 이 증가량을 주는 이웃을 각각 맞바꾸어 확인한다.`,
      ...checks,
      `분산은 $${second}\\div 5=${second / 5}$이고 $\\sqrt{${second / 5}}=${sd}$이다. 따라서 ${answer}`,
    ],
    methods: [
      mark(
        `평균 $${mean}$을 기준으로 이웃한 두 점수의 교환이 제곱합을 $2de$만큼 바꿈을 증명했다.`,
        `합계의 평균이 $${mean}$점으로 일정함을 밝혔다.`,
        "합계의 제곱합을 전개해 두 점수의 곱만 비교했다.",
        "합계의 평균이 일정하므로 표준편차도 일정하다고 보았다.",
      ),
      mark(
        `둘째 점수가 내림차순일 때만 제곱합이 최소 $${minimum}$이 되는 이유를 설명했다.`,
        "둘째 점수를 큰 것부터 대응시켜 보았다.",
        "가장 낮은 첫 점수의 짝을 가장 높은 둘째 점수로 차례로 바꾸며 제곱합을 줄였다.",
        "두 경기의 점수가 모두 커지는 순서가 합계의 차를 줄인다고 보았다.",
      ),
      mark(
        `이웃한 자리의 교환만 조사해도 충분함을 밝히고 증가량 $${first}$인 모든 나열을 검산했다.`,
        "최솟값에서 이웃한 자리를 바꾼 후보를 구했다.",
        "모든 짝짓기에서 제곱합을 구하고 같은 값끼리 묶어 두 번째 묶음을 확인했다.",
        rows.length > 1
          ? "같은 증가량이 나왔을 때 나열도 같다고 보았다."
          : "다른 나열이 그 사이의 값을 주지 않음을 확인하지 않았다.",
      ),
    ],
  };
}

export const secondSpread = layer({
  id: "reasoning-m3-layers-second-spread",
  section: samples,
  difficulty: "심화상",
  title: "두 경기의 점수와 학생별 합계",
  insight:
    "두 점수를 바꿀 때 편차의 제곱합이 변하는 양을 구하고 가장 작은 값 바로 다음에 올 수 있는 나열을 빠짐없이 한정해야 한다.",
  cases: scores.map(make),
  solve(text, figure) {
    const all = question.read(text, figure),
      first = all.slice(0, 5),
      scores = all.slice(5);
    if (
      first.some((x, i) => i > 0 && first[i - 1] >= x) ||
      new Set(scores).size !== 5
    )
      throw Error("점수 기록 재확인");
    const bySpread = new Map<number, number[][]>();
    function assign(row: number[], rest: number[]) {
      if (rest.length) {
        rest.forEach((v, i) =>
          assign(
            [...row, v],
            rest.filter((_, j) => j !== i),
          ),
        );
        return;
      }
      const totals = first.map((x, i) => x + row[i]);
      const squares = totals.reduce((s, x) => s + x * x, 0);
      const scaled = 5 * squares - totals.reduce((s, x) => s + x, 0) ** 2;
      const rows = bySpread.get(scaled) ?? [];
      rows.push(row);
      bySpread.set(scaled, rows);
    }
    assign([], scores);
    const second = [...bySpread.keys()].sort((a, b) => a - b)[1];
    const sd = Math.sqrt(second) / 5;
    if (!Number.isInteger(sd)) throw Error("표준편차의 정확한 값 재확인");
    return result(sd, bySpread.get(second)!);
  },
});
