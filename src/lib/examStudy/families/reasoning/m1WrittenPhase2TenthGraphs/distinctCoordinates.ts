import { mark } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { grid, nameOf, plotted, pointOf, type Point } from "./grid";

const names = ["A", "B", "C", "D"];
const content = `좌표평면에 표시된 네 점 중에서, 어느 두 점도 같은 $x$좌표나 같은 $y$좌표를 갖지 않도록 점을 고른다. 고를 수 있는 최대 점의 수와 그 수만큼 고르는 방법을 모두 쓰고, 판단한 까닭을 설명하시오.`;
const bundle = (group: string[]) => group.map(nameOf).join(", ");
const choices = (groups: string[][]) =>
  groups.map((g) => `(${bundle(g)})`).join(", ");
const conclusion = (groups: string[][]) =>
  `최대 $${groups[0].length}$개이며, 가능한 점의 묶음은 ${choices(groups)}이다.`;

function make(points: readonly Point[], chain: boolean): ReasoningCase {
  const dots = Object.fromEntries(names.map((name, i) => [name, points[i]]));
  const [a, , c] = points;
  const shared = `${nameOf("A")}와 ${nameOf("B")}의 $x$좌표는 $${a[0]}$로 같고, ${nameOf("B")}와 ${nameOf("C")}의 $y$좌표는 $${c[1]}$로 같다.`;
  const upper = `점 ${nameOf("B")}를 고르면 점 ${nameOf("A")}와 점 ${nameOf("C")}는 고를 수 없다.`;
  const derivation = chain
    ? `점 ${nameOf("C")}와 점 ${nameOf("D")}도 $x$좌표가 $${c[0]}$로 같다. 점 ${nameOf("B")}를 고르는 경우에는 ${choices([["B", "D"]])}까지 고를 수 있다. 점 ${nameOf("B")}를 빼면 점 ${nameOf("A")}와 함께 점 ${nameOf("C")}와 점 ${nameOf("D")} 중 하나만 고를 수 있다.`
    : `점 ${nameOf("B")}를 고르는 경우에는 점 ${nameOf("D")}를 함께 골라도 두 점뿐이다. 점 ${nameOf("B")}를 빼면 나머지 세 점의 $x$좌표가 서로 다르고 $y$좌표도 서로 다르므로 세 점을 모두 고를 수 있다.`;
  const groups = chain
    ? [
        ["A", "C"],
        ["A", "D"],
        ["B", "D"],
      ]
    : [["A", "C", "D"]];
  const answer = conclusion(groups);
  return {
    parameters: { positions: points.map((p) => p.join(",")).join("/"), chain },
    branch: chain ? "세 쌍 중 하나" : "한 가지 세 점",
    content,
    figureSpec: grid([-4, 4], [-4, 4], dots),
    answer,
    steps: [
      `가로 눈금부터 읽으면 ${names.map((name) => `${nameOf(name)}의 좌표는 ${pointOf(dots[name])}`).join(", ")}이다.`,
      `같은 $x$좌표에 있으면 한 세로줄에 놓이고, 같은 $y$좌표에 있으면 한 가로줄에 놓인다. ${shared}`,
      upper,
      derivation,
      answer,
    ],
    methods: [
      mark(
        shared,
        "함께 고를 수 없는 한 쌍과 그 쌍의 공통 좌표를 밝혔다.",
        "한 세로줄 또는 한 가로줄에 놓인 점을 그림에서 모두 짝지었다.",
        "같은 세로줄에 놓인 점에서 세로 좌표가 같다고 판단했다.",
      ),
      mark(
        `${upper} ${derivation}`,
        "한 경우에서 함께 고를 수 있는 최대 수와 그 근거를 바르게 밝혔다.",
        "큰 묶음부터 비교하여 중복 좌표가 없는 모든 묶음을 남겼다.",
        "가능한 묶음 하나만 확인한 뒤 그보다 큰 묶음이 없다고 판단했다.",
      ),
    ],
  };
}

function readGroups(
  prompt: string,
  figure: Record<string, unknown> | undefined,
) {
  if (prompt !== content) throw Error("점 선택 조건을 확인해야 합니다.");
  const points = names.map((name) => plotted(figure, name, true));
  const groups: string[][] = [];
  for (let mask = 1; mask < 16; mask++) {
    const indices = names.flatMap((_, i) => (mask & (1 << i) ? [i] : []));
    if (
      [0, 1].every(
        (axis) =>
          new Set(indices.map((i) => points[i][axis])).size === indices.length,
      )
    )
      groups.push(indices.map((i) => names[i]));
  }
  const size = Math.max(...groups.map((g) => g.length));
  return {
    points,
    best: groups
      .filter((g) => g.length === size)
      .sort((a, b) => a.join("").localeCompare(b.join(""))),
  };
}

export const distinctCoordinates: ReasoningFamily = {
  id: "reasoning-m1-phase2-distinct-coordinates",
  grade: "중1",
  section: "순서쌍과 좌표평면(기본)",
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCD",
  title: "가로와 세로 좌표가 겹치지 않는 최대 선택",
  insight:
    "좌표가 겹치는 두 관계에 동시에 걸린 점의 포함 여부로 나누면 최대 선택과 가능한 묶음을 모두 설명할 수 있다.",
  cases: [-1, 1].flatMap((sx) =>
    [-1, 1].flatMap((sy) =>
      [1, 2].flatMap((n) =>
        [false, true].map((chain) =>
          make(
            [
              [-n * sx, (n + 1) * sy],
              [-n * sx, 0],
              [(n + 1) * sx, 0],
              [chain ? (n + 1) * sx : 0, -n * sy],
            ],
            chain,
          ),
        ),
      ),
    ),
  ),
  solve(prompt, figure) {
    return conclusion(readGroups(prompt, figure).best);
  },
  methodEvidence(prompt, figure) {
    const { points, best } = readGroups(prompt, figure);
    return [
      [`$x$좌표는 $${points[0][0]}$`, `$y$좌표는 $${points[2][1]}$`],
      [
        best[0].length === 3
          ? "세 점을 모두 고를 수 있다"
          : choices([["B", "D"]]),
      ],
    ];
  },
};
