import { josa, n } from "@/lib/elementary/format";
import { degrees, range } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const across = ["가", "나", "다", "라", "마"];
const down = ["빨강", "노랑", "초록", "파랑", "보라"];
type Chart = readonly (readonly number[])[];
// Each row lists the vertical lines at its dots. Removing even one dot
// must change the collection of smallest covers, tested exhaustively.
const charts: readonly Chart[] = [
  [[0, 1], [3], [2, 3]],
  [[1], [0, 3], [2, 3]],
  [
    [2, 3],
    [0, 1],
    [0, 1],
  ],
  [[0, 2], [0], [1, 3], [1, 2, 3]],
  [[0, 1], [3], [1, 2], [1, 2, 3]],
  [
    [1, 3],
    [0, 2],
    [1, 3],
    [0, 2, 3],
  ],
  [[1, 4], [0, 3], [2, 3], [2]],
  [
    [0, 4],
    [2, 3],
    [1, 3],
    [1, 3],
  ],
  [[2, 4], [0, 2], [1], [2, 3]],
  [[2], [1, 3], [0, 2], [4], [4]],
  [[4], [1], [0, 3], [1], [2]],
  [[3], [2, 4], [0, 1], [3], [2, 4]],
];
type Dot = readonly [row: number, column: number];
const position = ([i, j]: Dot) => `(${across[i]}, ${down[j]})`;

// A set of dots with no row or column in common proves a lower bound.
// A matching cover below certifies that bound without a graph theorem.
function separated(rows: Chart) {
  let longest: Dot[] = [];
  function visit(i: number, subset: Dot[]) {
    if (i === rows.length) {
      if (subset.length > longest.length) longest = subset;
      return;
    }
    for (const j of rows[i])
      if (!subset.some(([, v]) => v === j)) visit(i + 1, [...subset, [i, j]]);
    visit(i + 1, subset);
  }
  visit(0, []);
  return longest;
}

function cover(rows: Chart): ReasoningCase {
  const selected = separated(rows),
    total = selected.length;
  const points = rows.flatMap((line, i) => line.map((j) => [i, j] as const));
  const table = rows
    .map((r, i) => `${across[i]}에서 ${r.map((j) => down[j]).join("·")}`)
    .join(", ");
  const examples = selected.map(position).join(", ");
  const trials = range(0, (1 << total) - 1).map((mask) => {
    const horizontal: number[] = [],
      vertical: number[] = [],
      changed: string[] = [];
    selected.forEach(([i, j], k) => {
      if ((mask >> k) & 1) {
        vertical.push(j);
        changed.push(across[i]);
      } else horizontal.push(i);
    });
    const lines = [
      ...horizontal.map((i) => across[i]),
      ...vertical.sort((a, b) => a - b).map((j) => down[j]),
    ].join("·");
    const miss = points.find(
      ([i, j]) => !horizontal.includes(i) && !vertical.includes(j),
    );
    return { changed, lines, miss };
  });
  const hits = trials
    .filter((t) => !t.miss)
    .map((t) => t.lines)
    .sort();
  check(hits.length >= 2);
  const wrong = trials.find((t) => t.miss)!;
  const results = range(0, total).map((k) => {
    const items = trials.filter((t) => t.changed.length === k);
    const decisions = items.map(({ changed, miss, lines }) => {
      const what =
        k === 0 ? "모두 가로줄로 그으면" : `${changed.join("·")}에서 바꾸면`;
      return miss
        ? `${what} ${position(miss)}의 점을 지나지 않는다.`
        : `${what} 그은 줄은 ${lines}이고 모든 점을 지난다.`;
    });
    return `세로줄을 ${n(k)}개 고르는 경우는 다음과 같다. ${decisions.join(" ")}`;
  });
  const answer = `가장 적은 수는 ${n(total)}개이고, 가능한 모음은 ${hits.join(", ")}`;
  const [row, col] = selected[0];
  const sample = trials.find(
    (t) => !t.miss && t.changed.length > 0 && t.changed.length < total,
  )!;
  check(sample);
  const sampleObject = sample.lines + josa(sample.lines, "을", "를");
  const extra = points.filter(
    ([i, j]) => !selected.some(([u, v]) => u === i && v === j),
  );
  const proof = extra.map(
    ([i, j]) =>
      `${position([i, j])}의 점은 ${sample.lines.split("·").includes(across[i]) ? `가로줄 ${across[i]}` : `세로줄 ${down[j]}`} 위에 있다.`,
  );
  return {
    parameters: { rows },
    branch:
      rows.length > total
        ? "가로줄을 전부 쓰면 지나치게 많음"
        : rows.length === new Set(rows.flat()).size
          ? "가로줄과 세로줄 수가 같음"
          : "가로줄이 세로줄보다 적음",
    content: `모눈종이의 맨 위 가로줄과 맨 왼쪽 세로줄을 기준선으로 정했다. 나머지 가로줄은 글자로, 세로줄은 색으로 구별한다. 각 가로줄에서 다음 색의 세로줄과 만나는 곳에만 점을 찍었다.\n${table}\n\n두 기준선 중 한 선의 수선만 그을 수 있다. 어느 기준선을 택할지는 그을 때마다 정한다. 모든 점을 지나도록 그을 때 가장 적은 직선의 수와 이때 그을 수 있는 직선의 모음을 모두 구하고, 그 이유를 설명하시오.`,
    answer,
    steps: [
      `모눈의 가로줄과 세로줄은 ${degrees(90)}로 만난다. 기준선 밖의 한 점을 지나며 한 기준선에 수직인 직선은 하나뿐이다. 따라서 각 점을 지나려면 그 점의 가로줄이나 세로줄을 그어야 한다. 예를 들어 ${position(selected[0])}에서는 가로줄 ${across[row]} 또는 세로줄 ${down[col]}뿐이다.`,
      `쓸 수 있는 수선 하나로는 두 점을 함께 지날 수 없도록 점을 고르면 꼭 필요한 직선 수를 알 수 있다. ${examples}의 ${n(total)}개 점은 모두 가로줄이 다르고 세로줄도 다르다. 어느 두 점을 골라도 한 가로줄이나 한 세로줄 위에 놓이지 않으므로 직선이 적어도 ${n(total)}개 필요하다.`,
      `정확히 ${n(total)}개를 쓴다면 방금 고른 점마다 가로줄과 세로줄 중 하나씩을 골라야 한다. 한 점에 둘을 쓰거나 이 점들을 하나도 지나지 않는 직선을 쓰면 다른 점 하나에 쓸 직선이 모자란다.`,
      `처음에는 고른 점마다 가로줄을 택하고 그중 몇 곳을 세로줄로 바꾼다. 바꾸는 곳은 그 점의 가로줄 이름으로 표시한다. 예를 들어 ${across[row]}에서 바꾸면 ${position(selected[0])}에서 가로줄 ${across[row]} 대신 세로줄 ${down[col]}${josa(down[col], "을", "를")} 긋는다.`,
      ...results,
      `이를테면 ${sampleObject} 그으면 처음에 고른 ${n(total)}개 점을 하나씩 지난다. ${proof.join(" ")} 따라서 ${n(total)}개로 충분하다.`,
      `세로줄을 하나도 고르지 않는 경우부터 모두 고르는 경우까지 살폈으므로 빠진 모음은 없다. 따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${position(selected[0])}의 점을 지나는 수선이 ${across[row]}, ${down[col]}뿐인 까닭을 설명하고 모든 점에 적용했다.`,
        `${position(selected[0])}의 점을 지나는 가로줄 ${across[row]}가 왼쪽 기준선과 직각을 이룬다고 밝혔다.`,
        `위 기준선에 그은 수선은 세로줄이고 왼쪽 기준선에 그은 수선은 가로줄임을 이용해 ${position(selected[1])}에서도 다른 선을 쓸 수 없다고 설명했다.`,
        `${position(selected[0])}, ${position(selected[1])}의 두 점을 한 번에 잇는 비스듬한 선도 수선으로 보았다.`,
      ),
      mark(
        `${examples}처럼 한 수선이 두 점을 함께 지날 수 없는 ${n(total)}개 점으로 필요한 수를 설명했다.`,
        `${position(selected[0])}, ${position(selected[1])}의 두 점은 반드시 따로 지나야 함을 밝혔다.`,
        `가로줄을 고르는 방법마다 남는 점이 요구하는 세로줄을 전부 세어 합이 ${n(total - 1)}개로는 부족함을 보였다.`,
        `${sampleObject} 그어 점을 모두 지났다는 것만으로 더 적게 그을 수 없다고 단정했다.`,
      ),
      mark(
        `${hits.join(", ")}에서 모든 점을 지남을 확인하고 다른 조합은 빠지는 점이 있음을 보였다.`,
        `${sampleObject} 그어 모든 점을 지났지만 나머지 모음을 찾지 않았다.`,
        `가로줄로 지나지 않은 각 점의 세로줄을 중복 없이 더해 합이 ${n(total)}개인 모음만 골랐다. 이때 ${hits.join(", ")}${josa(hits.at(-1)!, "이", "가")} 남았다.`,
        `${wrong.lines}만 그어도 충분하다고 하여 ${position(wrong.miss!)}에 있는 점을 빠뜨렸다.`,
      ),
    ],
  };
}

export const gridLines: ReasoningFamily = {
  id: "reasoning-g4-reach-grid-lines",
  grade: "초4",
  difficulty: "심화상",
  section: "2-4-1 수직과 수선",
  title: "모눈종이에 찍은 점",
  insight:
    "한 점을 지나는 수선을 두 기준선에 대해 각각 정한다. 같은 수선에 놓일 수 없는 점들로 필요한 수를 밝히고 그 수로 나머지 점까지 지나는 방법을 가린다.",
  cases: charts.map(cover),
  solve(content, figure) {
    const [list] = read(
      content,
      /^모눈종이의 맨 위 가로줄과 맨 왼쪽 세로줄을 기준선으로 정했다\. 나머지 가로줄은 글자로, 세로줄은 색으로 구별한다\. 각 가로줄에서 다음 색의 세로줄과 만나는 곳에만 점을 찍었다\.\n([가나다라마]에서 [가-힣·]{2,14}(?:, [가나다라마]에서 [가-힣·]{2,14}){2,4})\n\n두 기준선 중 한 선의 수선만 그을 수 있다\. 어느 기준선을 택할지는 그을 때마다 정한다\. 모든 점을 지나도록 그을 때 가장 적은 직선의 수와 이때 그을 수 있는 직선의 모음을 모두 구하고, 그 이유를 설명하시오\.$/,
      figure,
    );
    const cells = list.split(", ").flatMap((line, i) => {
      const [label, names] = line.split("에서 ");
      const colors = names.split("·");
      check(
        label === across[i] &&
          colors.every((v) => down.includes(v)) &&
          new Set(colors).size === colors.length,
      );
      return colors.map((v) => [label, v]);
    });
    const lines = [...across, ...down].filter((v) =>
      cells.some((pair) => pair.includes(v)),
    );
    let least = Infinity;
    const ways: string[] = [];
    // Check every subset of printed lines, without choosing witness dots.
    for (let mask = 1; mask < 1 << lines.length; mask++) {
      const chosen = lines.filter((_, i) => (mask >> i) & 1);
      if (
        chosen.length > least ||
        !cells.every(([h, v]) => chosen.includes(h) || chosen.includes(v))
      )
        continue;
      if (chosen.length < least) {
        least = chosen.length;
        ways.length = 0;
      }
      ways.push(chosen.join("·"));
    }
    check(ways.length);
    return `가장 적은 수는 ${n(least)}개이고, 가능한 모음은 ${ways.sort().join(", ")}`;
  },
};
