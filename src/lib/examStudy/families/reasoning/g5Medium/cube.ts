import type { ReasoningCase } from "../types";
import { fifth, mark, list, range, read } from "../g5Depth/common";
import { stableStringify } from "../../../identity";

type Cell = [number, number];
function net(
  row: number[],
  top: number,
  bottom: number,
  up: number,
  down: number,
) {
  const points: Record<string, Cell> = {},
    segments: Record<string, [string, string]> = {},
    labels: Record<string, { text: string }> = {};
  const key = (x: number, y: number) => {
    const id = `P${x}${y}`;
    points[id] = [x * 80, y * 80];
    return id;
  };
  const cells: Cell[] = [
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 1],
    [up, 0],
    [down, 2],
  ];
  for (const [i, [x, y]] of cells.entries()) {
    const center = `N${i}`;
    points[center] = [x * 80 + 40, y * 80 + 40];
    labels[center] = { text: `$${[...row, top, bottom][i]}$` };
    const path = [key(x, y), key(x + 1, y), key(x + 1, y + 1), key(x, y + 1)];
    for (let j = 0; j < 4; j++) {
      const ends: [string, string] = [path[j], path[(j + 1) % 4]];
      segments[ends.sort().join("_")] = ends;
    }
  }
  return { version: 2, style: { font_size: 22 }, points, labels, segments };
}
const inputs = [
  [1, 6, 4, 11, 9, 3],
  [7, 12, 8, 13, 1, 5],
  [9, 2, 11, 7, 4, 14],
  [12, 6, 16, 3, 10, 2],
  [6, 4, 2, 13, 8, 9],
  [14, 10, 12, 4, 9, 5],
  [7, 14, 5, 2, 16, 10],
  [8, 17, 3, 14, 12, 5],
  [16, 3, 14, 8, 12, 6],
  [10, 13, 2, 15, 8, 6],
  [13, 8, 19, 4, 7, 18],
  [16, 9, 17, 7, 5, 12],
  [6, 13, 1, 17, 14, 9],
  [15, 9, 17, 3, 6, 18],
  [9, 17, 3, 12, 18, 15],
  [17, 12, 13, 2, 9, 8],
];
function make([a, b, c, d, e, f]: number[], i: number): ReasoningCase {
  const row = [a, b, c, d],
    up = (3 * i + 1) % 4,
    down = (Math.floor(i / 4) + i) % 4;
  const large = i % 2 === 0,
    cmp = large ? Math.max : Math.min;
  const x = cmp(a, c),
    y = cmp(b, d),
    z = cmp(e, f),
    goal = large ? "가장 큰" : "가장 작은";
  const naive = [a, b, c, d, e, f]
    .sort((u, v) => (large ? v - u : u - v))
    .slice(0, 3);
  const pair = [
    [a, c],
    [b, d],
    [e, f],
  ].find((p) => p.every((n) => naive.includes(n)));
  if (!pair) throw Error("맞은편 제약을 써야 하는 조건만 허용합니다.");
  const answer = `$${x + y + z}$`;
  return {
    parameters: { a, b, c, d, e, f, up, down, large },
    branch: goal,
    content: `그림의 정육면체 전개도에서 가로로 이은 네 칸의 수는 왼쪽부터 차례로 ${list(row)}이다. 위로 나온 칸의 수는 $${e}$이고 아래로 나온 칸의 수는 $${f}$이다. 수가 바깥쪽에 보이도록 전개도를 접는다.\n\n한 꼭짓점에서 만나는 세 면에 적힌 수의 합 중 ${goal} 값을 구하고, 그 값이 실제로 나오는 까닭을 설명하세요.`,
    figureSpec: net(row, e, f, up, down),
    answer,
    steps: [
      `가로로 이은 네 칸을 차례로 앞면, 오른쪽 면, 뒷면, 왼쪽 면이 되도록 접는다. 첫째 면과 셋째 면은 마주 보고, 둘째 면과 넷째 면도 마주 본다. 따라서 $${a}$과 $${c}$이 한 쌍, $${b}$과 $${d}$이 한 쌍이다.`,
      `위로 나온 칸과 아래로 나온 칸은 각각 윗면과 아랫면을 덮는다. 그러므로 $${e}$과 $${f}$도 서로 마주 본다.`,
      `수의 크기만 보면 ${list(naive)}을 고르게 된다. 그러나 $${pair[0]}$과 $${pair[1]}$이 적힌 두 면은 마주 보므로 한 꼭짓점에서 만날 수 없다.`,
      `한 꼭짓점에는 앞뒤에서 한 면, 좌우에서 한 면, 위아래에서 한 면이 모인다. 합이 ${goal} 경우에는 세 쌍에서 각각 더 ${large ? "큰" : "작은"} 수를 골라야 한다. 앞뒤에서는 $${x}$, 좌우에서는 $${y}$, 위아래에서는 $${z}$이다.`,
      `${x === a ? "앞면" : "뒷면"}과 ${y === b ? "오른쪽 면" : "왼쪽 면"}이 만나는 모서리의 ${z === e ? "위쪽" : "아래쪽"} 끝이 바로 세 면의 공통 꼭짓점이다. 따라서 $${x}+${y}+${z}=${x + y + z}$이 실제로 가능하고 이보다 더 ${large ? "큰" : "작은"} 합은 없다.`,
    ],
    methods: [
      mark(
        `접은 뒤 서로 마주 보는 세 쌍 $${a}$과 $${c}$, $${b}$과 $${d}$, $${e}$과 $${f}$를 찾아 한 쌍에서 한 면만 만남을 설명한다.`,
        "마주 보는 면을 한 쌍 이상 찾았으나 나머지 쌍이나 선택 조건을 빠뜨렸다.",
        "접은 모형에서 각 면의 맞은편을 직접 확인한다.",
        "전개도에서 멀리 떨어진 두 면은 언제나 마주 본다고 여긴다.",
      ),
      mark(
        `각 쌍에서 $${x}$, $${y}$, $${z}$를 골라 이보다 더 ${large ? "큰" : "작은"} 합이 없고, 세 면은 한 꼭짓점에서 만남을 보인다.`,
        "마주 보는 면을 피해서 세 면을 골랐으나 최선이거나 실현 가능하다는 근거가 빠졌다.",
        "옆면 두 개가 만나는 네 모서리마다 위아래 두 끝의 합을 따져 모두 비교한다.",
        "수의 크기만 보고 세 수를 뽑아 마주 보는 두 면을 함께 골랐다.",
      ),
    ],
  };
}
export const cube = fifth({
  id: "reasoning-g5-net-vertex",
  difficulty: "심화중",
  section: "2-5-5 정육면체의 전개도",
  title: "전개도를 접었을 때 한 꼭짓점에서 만나는 세 면",
  insight:
    "평면에 놓인 칸의 위치로 맞은편을 짝짓고, 얻은 한계가 실제로 한 꼭짓점에서 이루어지는지 확인한다.",
  cases: inputs.map(make),
  solve(text, figure) {
    const m = read(
      text,
      /^그림의 정육면체 전개도에서 가로로 이은 네 칸의 수는 왼쪽부터 차례로 \$(\d+)\$, \$(\d+)\$, \$(\d+)\$, \$(\d+)\$이다\. 위로 나온 칸의 수는 \$(\d+)\$이고 아래로 나온 칸의 수는 \$(\d+)\$이다\. 수가 바깥쪽에 보이도록 전개도를 접는다\.\n\n한 꼭짓점에서 만나는 세 면에 적힌 수의 합 중 가장 (큰|작은) 값을 구하고, 그 값이 실제로 나오는 까닭을 설명하세요\.$/,
    );
    const side = m.slice(0, 4).map(Number),
      upper = +m[4],
      lower = +m[5];
    if (
      !figure ||
      new Set([...side, upper, lower]).size !== 6 ||
      m.slice(0, 6).some((t) => +t < 1 || +t > 99)
    )
      throw Error("전개도 확인");
    const points = figure.points as Record<string, Cell>,
      up = (points.N4[0] - 40) / 80,
      down = (points.N5[0] - 40) / 80;
    if (
      ![up, down].every((v) => Number.isInteger(v) && 0 <= v && v < 4) ||
      stableStringify(figure) !==
        stableStringify(net(side, upper, lower, up, down))
    )
      throw Error("그림과 발문 불일치");
    // Visit the upper and lower endpoint of each vertical edge, wrapping round at the seam.
    const values = range(0, 3).flatMap((i) =>
      [upper, lower].map((cap) => side[i] + side[(i + 1) % 4] + cap),
    );
    return `$${(m[6] === "큰" ? Math.max : Math.min)(...values)}$`;
  },
});
