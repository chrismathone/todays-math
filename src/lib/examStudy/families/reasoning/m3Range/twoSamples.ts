import type { ReasoningCase } from "../types";
import { mark, questions, rangeFamily } from "./shared";

const clauses = {
  above: "직선 $y=x$의 위쪽에 있는 점이 $#$개이다.",
  below: "직선 $y=x$의 아래쪽에 있는 점이 $#$개이다.",
  on: "직선 $y=x$ 위에 있는 점이 $#$개이다.",
  lead: "직선 $y=x$의 위쪽에 있는 점이 아래쪽에 있는 점보다 $#$개 많다.",
};
const prompt = questions(
  ["seven", "eight", "nine"],
  ["above", "below", "on", "lead"],
  ["sets"],
  (size, rule) => {
    const text = Array({ seven: 7, eight: 8, nine: 9 }[size])
      .fill("$(#,#)$")
      .join(", ");
    return `두 모둠 가, 나의 관측값 $(x,y)$를 합치면 ${text}이다. 두 변량의 단위는 같다. 각 모둠 안에서 $x$가 작은 순서로 보면 $y$는 계속 커지거나 계속 작아진다. 가 모둠의 산점도에는 점이 $#$개 있고 그중 ${clauses[rule]} 가능한 가 모둠의 $x$값들을 경우별로 모두 쓰고 그 이유를 두 모둠의 상관관계와 관련지어 설명하시오.`;
  },
);
type RecordPair = readonly [number, number];
type Sample = readonly [readonly RecordPair[], number, number];
const samples: Sample[] = [
  [
    [
      [7, 13],
      [8, 17],
      [9, 15],
      [10, 6],
      [11, 12],
      [13, 9],
      [15, 3],
    ],
    4,
    2,
  ],
  [
    [
      [7, 13],
      [10, 11],
      [12, 14],
      [15, 10],
      [18, 6],
      [21, 8],
      [22, 7],
    ],
    3,
    2,
  ],
  [
    [
      [5, 6],
      [7, 7],
      [9, 4],
      [12, 12],
      [14, 14],
      [17, 10],
      [19, 17],
    ],
    4,
    2,
  ],
  [
    [
      [5, 13],
      [7, 7],
      [10, 10],
      [13, 20],
      [15, 16],
      [17, 17],
      [18, 23],
    ],
    4,
    2,
  ],
  [
    [
      [5, 11],
      [7, 6],
      [8, 9],
      [11, 16],
      [14, 19],
      [16, 13],
      [19, 24],
      [21, 21],
    ],
    4,
    3,
  ],
  [
    [
      [2, 17],
      [5, 16],
      [7, 20],
      [9, 13],
      [12, 10],
      [13, 14],
      [16, 6],
      [19, 8],
    ],
    4,
    2,
  ],
  [
    [
      [3, 10],
      [6, 6],
      [8, 8],
      [10, 15],
      [13, 11],
      [14, 13],
      [15, 19],
      [17, 17],
    ],
    4,
    2,
  ],
  [
    [
      [5, 21],
      [6, 20],
      [8, 24],
      [10, 15],
      [12, 12],
      [13, 17],
      [15, 7],
      [16, 9],
    ],
    4,
    2,
  ],
  [
    [
      [5, 21],
      [7, 18],
      [8, 15],
      [10, 22],
      [12, 13],
      [14, 14],
      [17, 6],
      [20, 12],
      [22, 9],
    ],
    4,
    2,
  ],
  [
    [
      [3, 5],
      [5, 4],
      [7, 11],
      [8, 8],
      [10, 9],
      [11, 19],
      [13, 14],
      [16, 15],
      [17, 18],
    ],
    4,
    1,
  ],
  [
    [
      [2, 8],
      [5, 5],
      [6, 12],
      [8, 15],
      [11, 11],
      [13, 21],
      [16, 24],
      [18, 26],
      [19, 18],
    ],
    5,
    1,
  ],
  [
    [
      [4, 20],
      [5, 25],
      [7, 22],
      [10, 14],
      [12, 19],
      [13, 11],
      [16, 16],
      [17, 6],
      [19, 9],
    ],
    5,
    1,
  ],
];

const show = (xs: readonly number[]) => `$\\{${xs.join(",")}\\}$`;
const compare = (a: number[], b: number[]) => {
  const index = a.findIndex((x, i) => x !== b[i]);
  return index === -1 ? 0 : a[index] - b[index];
};
const answerOf = (sets: number[][]) => {
  if (!sets.length) throw Error("두 모둠으로 나눌 수 없습니다.");
  return sets.sort(compare).map(show).join(", ");
};

function make([rows, count, target]: Sample, index: number): ReasoningCase {
  const { b: rule, print } = prompt.at(index);
  const xs = rows.map(([x]) => x),
    ys = rows.map(([, y]) => y);
  const growing = ys[0] < ys[ys.length - 1],
    sign = growing ? 1 : -1;
  const direction = growing ? "양" : "음",
    wrong = growing ? "작아" : "커",
    right = growing ? "커" : "작아";
  const ordered = (indices: number[]) =>
    indices.map((i) => ys[i]).join(growing ? "<" : ">");
  const names = (indices: number[]) => indices.map((i) => xs[i]);
  const indices = rows.map((_, i) => i);
  // Build the forced opposite pairs, not a table of selected samples.
  const clashes = indices.flatMap((i) =>
    indices
      .filter((j) => i < j && sign * (ys[j] - ys[i]) < 0)
      .map((j) => [i, j]),
  );
  const groups: number[][][] = [];
  const colour: number[] = [];
  for (const start of indices) {
    if (colour[start] !== undefined) continue;
    const sides: number[][] = [[], []],
      queue = [start];
    colour[start] = 0;
    for (const i of queue) {
      sides[colour[i]].push(i);
      for (const edge of clashes) {
        if (!edge.includes(i)) continue;
        const j = edge[0] + edge[1] - i;
        if (colour[j] === colour[i])
          throw Error("같은 모둠에 들어갈 수 없는 점이 겹칩니다.");
        if (colour[j] !== undefined) continue;
        colour[j] = 1 - colour[i];
        queue.push(j);
      }
    }
    groups.push(sides.map((a) => a.sort((x, y) => x - y)));
  }
  const lines = [0, 1].map((side) => indices.filter((i) => colour[i] === side));
  if (
    lines.some((row) =>
      row.some((i, j) => j && sign * (ys[i] - ys[row[j - 1]]) <= 0),
    )
  )
    throw Error("단조성을 확인할 수 없습니다.");
  const ways = groups.reduce<number[][][]>(
    (states, parts) => states.flatMap((s) => parts.map((p) => [...s, p])),
    [[]],
  );
  const totals = new Set<string>();
  const options = ways.flatMap((parts) => {
    const chosen = parts.flat().sort((i, j) => i - j);
    totals.add(`$${parts.map((p) => p.length).join("+")}=${chosen.length}$`);
    return chosen.length === count ? [chosen] : [];
  });
  const valid: number[][] = [];
  const checks = options.map((a) => {
    const up = a.filter((i) => ys[i] > xs[i]).length,
      down = a.filter((i) => ys[i] < xs[i]).length;
    const value = {
      above: up,
      below: down,
      on: count - up - down,
      lead: up - down,
    }[rule];
    if (value === target) valid.push(a);
    return `${show(names(a))}에서 $${rule === "lead" ? `${up}-${down}=` : ""}${value}$`;
  });
  const what = {
    above: "위쪽 점의 수",
    below: "아래쪽 점의 수",
    on: "직선 위의 점 수",
    lead: "위쪽 점 수에서 아래쪽 점 수를 뺀 값",
  }[rule];
  const subject = what + (rule === "lead" ? "이" : "가"),
    object = what + (rule === "lead" ? "을" : "를");
  const confirms = valid.map((a) => {
    const b = indices.filter((i) => !a.includes(i));
    return `가 모둠이 ${show(names(a))}이면 작은 $x$부터 가 모둠의 $y$는 $${ordered(a)}$, 나 모둠의 $y$는 $${ordered(b)}$이다.`;
  });
  const answer = answerOf(valid.map(names));
  const pointChecks = rows
    .map(([x, y]) => `$${y}${y > x ? ">" : y < x ? "<" : "="}${x}$`)
    .join(", ");
  const opposed = clashes
    .map(
      ([i, j]) =>
        `$${xs[i]},${xs[j]}$에서 $${ys[i]}${growing ? ">" : "<"}${ys[j]}$`,
    )
    .join(", ");
  const choices = groups
    .map(
      ([a, b]) =>
        `${show(names(a))} 또는 ${b.length ? show(names(b)) : "선택하지 않음"}`,
    )
    .join(", ");
  return {
    parameters: { observations: rows, count, [rule]: target },
    content: print(...rows.flat(), count, target),
    answer,
    branch: growing
      ? "오른쪽 위로 향하는 두 모둠"
      : "오른쪽 아래로 향하는 두 모둠",
    steps: [
      `두 모둠에는 각각 $${count}$개, $${rows.length}-${count}=${rows.length - count}$개의 점이 있다. 작은 $x$부터 본 $y$를 순서를 유지하면서 두 줄 $${ordered(lines[0])}$, $${ordered(lines[1])}$로 나눌 수 있다. 이 두 줄은 방향을 정하기 위한 것으로 실제 모둠과 같을 필요는 없다.`,
      `각 모둠의 점이 적어도 세 개이므로 어느 모둠이든 같은 줄에서 두 점 이상을 가져온다. 그 두 점에서 $y$가 ${right}지므로 계속 ${wrong}질 수는 없다. 두 모둠 모두 ${direction}의 상관관계이다.`,
      `각 점을 $x$값으로 부른다. $y$의 순서가 어긋나는 두 점과 그때의 $y$를 쓰면 ${opposed}이다. 각 쌍의 두 점은 다른 모둠에 들어간다.`,
      `같은 점과 짝을 이룬 점들은 한 모둠이 된다. 이 관계를 이어 가면 각 묶음의 양쪽을 정할 수 있다.${groups.some((g) => !g[1].length) ? " 짝이 없는 점은 어느 모둠이든 가능하다." : ""} 가 모둠의 선택은 묶음마다 각각 ${choices}이다.`,
      `묶음별 개수를 더하면 ${[...totals].join(", ")}이다. 합이 $${count}$인 선택만 남긴다.`,
      `제시된 순서로 $y$와 $x$를 비교하면 ${pointChecks}이다. 더 크면 위쪽, 더 작으면 아래쪽이며 같으면 직선 위에 있다.`,
      `가 모둠의 ${object} 구하면 ${checks.join(", ")}이다. 이 중 $${target}$인 경우만 조건에 맞는다.`,
      ...confirms,
      `어느 경우든 남은 점이 모두 나 모둠에 들어가고 두 모둠에서 각각 $y$가 계속 ${right}진다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 줄 $${ordered(lines[0])}$, $${ordered(lines[1])}$을 이용해 두 모둠 모두 ${direction}의 상관관계임을 밝혔다.`,
        `나 모둠에도 점이 $${rows.length - count}$개 있어 한 줄에서 두 점 이상을 택해야 함을 밝혔다.`,
        `어느 세 점도 반대 방향으로 이어지지 않음을 직접 확인했다.`,
        `두 모둠을 합친 자료에서 눈에 띄는 방향을 두 모둠에 그대로 적용했다.`,
      ),
      mark(
        `같은 모둠에 들어갈 수 없는 점을 연결해 크기가 $${count}$인 후보 $${options.length}$개를 모두 구했다.`,
        `$x$가 $${xs[clashes[0][0]]}$, $${xs[clashes[0][1]]}$인 두 점을 다른 모둠으로 나누었다.`,
        `작은 $x$부터 어느 모둠의 끝에 붙을 수 있는지 살펴 불가능한 배치를 지웠다.`,
        `가 모둠의 순서만 맞춘 뒤 남은 점을 확인하지 않았다.`,
      ),
      mark(
        `후보별로 ${subject} $${target}$인지 살피고 두 모둠의 실제 순서를 검산했다.`,
        `${show(names(valid[0]))}에서 ${object} 확인했다.`,
        `각 후보와 남은 자료의 산점도를 따로 그려 점의 개수와 순서를 확인했다.`,
        rule === "on"
          ? `직선의 위쪽과 직선 위를 구별하지 않았다.`
          : rule === "lead"
            ? `직선 위의 점도 위쪽에 넣어 차를 구했다.`
            : `나 모둠의 점까지 합쳐 가 모둠의 개수로 썼다.`,
      ),
    ],
  };
}
export const twoSamples = rangeFamily({
  id: "reasoning-m3-range-two-samples",
  section: "산점도와 상관관계",
  difficulty: "심화상",
  title: "두 모둠의 관측 기록",
  insight:
    "전체 자료에서 두 모둠의 상관 방향을 따로 확정하고, 서로 다른 모둠에 들어갈 점들을 연이어 찾아 두 자료를 동시에 복원해야 한다.",
  cases: samples.map(make),
  solve(content, figure) {
    const { b, values } = prompt.read(content, figure);
    const [count, target] = values.slice(-2),
      n = values.length / 2 - 1;
    const data = Array.from({ length: n }, (_, i) => [
      values[2 * i],
      values[2 * i + 1],
    ]).sort(([x], [t]) => x - t);
    if (
      new Set(data.map(([x]) => x)).size !== n ||
      Math.min(count, n - count) < 2
    )
      throw Error("두 모둠의 순서를 정할 수 없습니다.");
    const monotone = (ys: number[]) =>
      [1, -1].some((d) => ys.every((y, i) => !i || d * (y - ys[i - 1]) > 0));
    const found: number[][] = [];
    // Try each subset directly, independently testing both groups' orders.
    for (let mask = 0; mask < 2 ** n; mask++) {
      const a = data.filter((_, i) => mask & (1 << i));
      if (a.length !== count) continue;
      const rest = data.filter((_, i) => !(mask & (1 << i)));
      if (!monotone(a.map((t) => t[1])) || !monotone(rest.map((t) => t[1])))
        continue;
      const score = a.reduce((v, [x, y]) => {
        if (b === "lead") return v + Math.sign(y - x);
        return v + Number(b === "on" ? y === x : b === "above" ? y > x : y < x);
      }, 0);
      if (score === target) found.push(a.map(([x]) => x));
    }
    return answerOf(found);
  },
});
