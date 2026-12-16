import { mark } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { grid, nameOf, plotted, pointOf, type Point } from "./grid";

const names = ["A", "B", "C"];
const axes = ["x", "y"] as const;
type Axis = (typeof axes)[number];
type Repair = { axis: Axis; point: Point };
const tex = String.raw;
const content = tex`좌표평면에 서로 다른 점 네 개를 표시한 뒤 그중 한 점만 지웠더니 그림과 같이 점 $\mathrm{A}$, $\mathrm{B}$, $\mathrm{C}$가 남았다. 원래는 네 점을 모두 같은 좌표축에 대하여 대칭이동하면 원래의 네 위치와 일치하였다. 어느 축을 기준으로 했는지는 알려져 있지 않다. 가능한 축과 지워진 점의 좌표를 짝지어 모두 쓰고 그 까닭을 설명하시오.`;
const axisName = (axis: Axis) => `$${axis}$축`;
const conclusion = (repairs: Repair[]) =>
  `가능한 짝은 ${repairs.map(({ axis, point }) => `${axisName(axis)}과 ${pointOf(point)}`).join(", ")}이다.`;

function make(a: number, b: number, layout: number): ReasoningCase {
  const points: Point[] = [
    [a, b],
    ...(
      [
        [
          [a, -b],
          [-a, b],
        ],
        [
          [2, 0],
          [-2, 0],
        ],
        [
          [2, 0],
          [3, 0],
        ],
        [
          [0, -2],
          [0, -3],
        ],
      ] satisfies Point[][]
    )[layout],
  ];
  const dots = Object.fromEntries(names.map((name, i) => [name, points[i]]));
  const readings = `그림의 가로 눈금과 세로 눈금을 차례로 읽으면 ${names.map((name) => `${nameOf(name)}의 좌표는 ${pointOf(dots[name])}`).join(", ")}이다.`;
  const repairs: Repair[] = [];
  const analysis = axes.map((axis) => {
    const mirrored = points.map(([x, y]): Point =>
      axis === "x" ? [x, -y] : [-x, y],
    );
    const missing = mirrored.filter(
      ([x, y]) => !points.some(([u, v]) => x === u && y === v),
    );
    const flip = axis === "x" ? "세로" : "가로";
    const observed = `${axisName(axis)}에 대하여 대칭이면 ${flip} 좌표의 부호가 바뀐다. 세 점의 대칭인 위치를 ${names.map(nameOf).join(", ")} 순서로 쓰면 ${mirrored.map(pointOf).join(", ")}이다.`;
    if (missing.length === 1) {
      repairs.push({ axis, point: missing[0] });
      return `${observed} 세 위치 중 ${pointOf(missing[0])}만 그림에 없으므로 그곳을 채운다. 새 점을 다시 대칭이동하면 그 점에 대응하던 원래 점으로 돌아가므로 네 점은 조건을 만족한다.`;
    }
    return `${observed} ${missing.map(pointOf).join(", ")}의 세 위치가 모두 그림에 없다. 한 점을 채워 세 위치를 모두 표시할 수 없으므로 이 축은 불가능하다.`;
  });
  const answer = conclusion(repairs);
  return {
    parameters: { a, b, layout },
    branch: [
      "두 축에서 같은 자리",
      "축에 따라 다른 자리",
      "가로축만 가능",
      "세로축만 가능",
    ][layout],
    content,
    figureSpec: grid([-4, 4], [-4, 4], dots),
    answer,
    steps: [
      readings,
      "어떤 축이 기준이라면, 현재 남은 점을 그 축에 대하여 대칭이동한 위치도 원래 네 점에 포함되어야 한다.",
      ...analysis,
      answer,
    ],
    methods: [
      mark(
        analysis[0],
        "가로축에 대하여 남은 점 한 곳을 바르게 대칭시키고 그 위치에 점이 있는지 확인했다.",
        "가로 눈금이 같은 점끼리 세로 눈금의 부호를 비교하여 짝이 없는 위치를 찾았다.",
        "가로축 위에 놓인 점과 대칭인 위치를 별도로 채워야 한다고 판단했다.",
      ),
      mark(
        analysis[1],
        "세로축에 대하여 남은 점 한 곳을 바르게 대칭시키고 그 위치에 점이 있는지 확인했다.",
        "세로 눈금이 같은 점끼리 가로 눈금의 부호를 비교하여 짝이 없는 위치를 찾았다.",
        "가능한 경우 하나를 찾은 뒤 다른 축을 비교하지 않았다.",
      ),
    ],
  };
}

function checkRepairs(
  prompt: string,
  figure: Record<string, unknown> | undefined,
) {
  if (prompt !== content) throw Error("점의 대칭 조건을 확인해야 합니다.");
  const points = names.map((name) => plotted(figure, name, true));
  const has = (list: readonly Point[], x: number, y: number) =>
    list.some(([u, v]) => u === x && v === y);
  // Reflection preserves the absolute coordinate bounds, so any missing
  // partner is inside this grid. Try completing the set at each position.
  const bound = Math.max(...points.flat().map(Math.abs));
  const repairs = axes.flatMap((axis) => {
    const result: Repair[] = [];
    for (let x = -bound; x <= bound; x++) {
      for (let y = -bound; y <= bound; y++) {
        if (has(points, x, y)) continue;
        const completed: Point[] = [...points, [x, y]];
        if (
          completed.every(([u, v]) =>
            axis === "x" ? has(completed, u, -v) : has(completed, -u, v),
          )
        )
          result.push({ axis, point: [x, y] });
      }
    }
    return result;
  });
  return { points, repairs };
}

export const symmetryRecord: ReasoningFamily = {
  id: "reasoning-m1-phase2-symmetry-record-repair",
  grade: "중1",
  section: "순서쌍과 좌표평면(응용)",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-04-01-c7"],
  geometryPoints: "ABC",
  title: "남은 세 점으로 찾는 대칭의 기준과 빠진 위치",
  insight:
    "두 좌표축을 각각 기준으로 이미 표시된 점들의 대칭 짝을 찾는다. 빠진 위치가 꼭 하나일 때 그 자리를 채우면 대칭 기록이 복원된다.",
  cases: [-1, 1].flatMap((sx) =>
    [-1, 1].flatMap((sy) =>
      [0, 1, 2, 3].map((layout) => make(sx, 2 * sy, layout)),
    ),
  ),
  solve(prompt, figure) {
    return conclusion(checkRepairs(prompt, figure).repairs);
  },
  methodEvidence(prompt, figure) {
    const { points, repairs } = checkRepairs(prompt, figure);
    const [x, y] = points[0];
    return axes.map((axis) => {
      const repair = repairs.find((r) => r.axis === axis);
      return [
        pointOf(axis === "x" ? [x, -y] : [-x, y]),
        repair ? pointOf(repair.point) : "세 위치가 모두 그림에 없다",
      ];
    });
  },
};
