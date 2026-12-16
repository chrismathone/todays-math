import { mark, read } from "../m1Medium/shared";
import type { MethodMark, ReasoningCase, ReasoningFamily } from "../types";

type Point = readonly [number, number];
type Axis = "x" | "y";
type Crossing = { axis: Axis; point: Point };
const tex = String.raw;
const point = ([x, y]: Point) => `$(${x},${y})$`;
const axisName = (axis: Axis) => `$${axis}$축`;
const record = ({ axis, point: cross }: Crossing) =>
  `${axisName(axis)}의 ${point(cross)}`;
const records = (crossings: Crossing[]) => crossings.map(record).join(", ");

const opening = "좌표평면에서 점";
const question =
  "가로와 세로로 한 번씩 각각 곧게 움직여 도착하려고 한다. 가로로 먼저 움직이는 길과 세로로 먼저 움직이는 길에서 좌표축을 만나는 점을 만나는 순서대로 각각 쓰고, 그 순서가 되는 이유를 설명하시오.";
const prompt = new RegExp(
  tex`^${opening} \$\\mathrm\{A\}\((-?\d+),(-?\d+)\)\$에서 점 \$\\mathrm\{B\}\((-?\d+),(-?\d+)\)\$까지 ${question}$`,
);

function verifyCrossings(content: string, figure?: Record<string, unknown>) {
  const [ax, ay, bx, by] = read(content, figure, prompt).map(Number);
  const trace = (horizontalFirst: boolean) => {
    const current: [number, number] = [ax, ay];
    const crossings: Crossing[] = [];
    const target = [bx, by];
    for (const dimension of horizontalFirst ? [0, 1] : [1, 0]) {
      const step = Math.sign(target[dimension] - current[dimension]);
      while (current[dimension] !== target[dimension]) {
        current[dimension] += step;
        if (current[dimension] === 0)
          crossings.push({
            axis: dimension === 0 ? "y" : "x",
            point: [...current],
          });
      }
    }
    return crossings;
  };
  return [trace(true), trace(false)] as const;
}

const conclusion = (horizontal: Crossing[], vertical: Crossing[]) =>
  `가로 먼저는 ${records(horizontal)}이고, 세로 먼저는 ${records(vertical)}이다.`;

function make(a: Point, b: Point): ReasoningCase {
  const [ax, ay] = a;
  const [bx, by] = b;
  const across = ax * bx < 0;
  const upwardOrDownward = ay * by < 0;
  const crossesYFirst: Crossing[] = across
    ? [{ axis: "y", point: [0, ay] }]
    : [];
  const crossesXSecond: Crossing[] = upwardOrDownward
    ? [{ axis: "x", point: [bx, 0] }]
    : [];
  const crossesXFirst: Crossing[] = upwardOrDownward
    ? [{ axis: "x", point: [ax, 0] }]
    : [];
  const crossesYSecond: Crossing[] = across
    ? [{ axis: "y", point: [0, by] }]
    : [];
  const horizontal = [...crossesYFirst, ...crossesXSecond];
  const vertical = [...crossesXFirst, ...crossesYSecond];
  const describe = (moves: Crossing[], axis: Axis) =>
    moves.length
      ? `${record(moves[0])}을 지난다.`
      : `${axisName(axis)}과 만나지 않는다.`;
  const horizontalFirst = `가로로 먼저 움직이면 $y=${ay}$로 일정하므로 ${describe(crossesYFirst, "y")} 이어서 세로로 움직이면 $x=${bx}$로 일정하므로 ${describe(crossesXSecond, "x")}`;
  const verticalFirst = `세로로 먼저 움직이면 $x=${ax}$로 일정하므로 ${describe(crossesXFirst, "x")} 이어서 가로로 움직이면 $y=${by}$로 일정하므로 ${describe(crossesYSecond, "y")}`;
  const criteria = (
    full: string,
    movement: string,
    alternative: string,
  ): MethodMark =>
    mark(
      full,
      `${movement} 중 한 번의 이동에서 고정되는 좌표를 쓰고, 그 이동에서 축을 만나는지 바르게 판단했다.`,
      alternative,
      "가로로 움직일 때 세로 좌표가 변한다고 보거나, 축 이름과 같은 좌표가 영이라고 판단했다.",
    );
  const answer = conclusion(horizontal, vertical);
  return {
    parameters: { ax, ay, bx, by },
    branch:
      across && upwardOrDownward
        ? "두 축을 지남"
        : across
          ? "세로축만 지남"
          : "가로축만 지남",
    content: tex`${opening} $\mathrm{A}(${ax},${ay})$에서 점 $\mathrm{B}(${bx},${by})$까지 ${question}`,
    answer,
    steps: [
      "가로로 움직일 때는 $y$좌표가 같고 세로로 움직일 때는 $x$좌표가 같다.",
      `$x$좌표는 $${ax}$에서 $${bx}$로, $y$좌표는 $${ay}$에서 $${by}$로 바뀐다. 바뀌는 두 값의 부호가 서로 다를 때만 그 사이에 $0$이 있으므로 좌표축을 만난다.`,
      horizontalFirst,
      verticalFirst,
      answer,
    ],
    methods: [
      criteria(
        horizontalFirst,
        "가로로 먼저 가는 길",
        `꺾이는 점 ${point([bx, ay])}을 표시하고 두 이동이 축을 지나는지 차례로 확인했다.`,
      ),
      criteria(
        verticalFirst,
        "세로로 먼저 가는 길",
        `꺾이는 점 ${point([ax, by])}을 표시하고 두 이동이 축을 지나는지 차례로 확인했다.`,
      ),
    ],
  };
}

export const axisCrossingOrder: ReasoningFamily = {
  id: "reasoning-m1-phase2-axis-crossing-order",
  grade: "중1",
  section: "순서쌍과 좌표평면(기본)",
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "AB",
  prerequisites: ["m1-02-02-c2"],
  title: "꺾이는 순서에 따라 달라지는 좌표축 통과 기록",
  insight:
    "움직이는 좌표가 영을 지나는지부터 판단하고, 그때 움직이지 않는 좌표를 함께 기록해야 두 길을 구별할 수 있다.",
  cases: [2, 3, 4, 5].flatMap((n) =>
    [-1, 1].flatMap((sign) => [
      make([-sign * n, sign * (n + 1)], [sign * (n + 2), -sign]),
      make([-sign * n, sign * (n + 1)], [sign * (n + 2), sign]),
      make([sign * n, sign * (n + 1)], [sign * (n + 2), -sign]),
    ]),
  ),
  solve(content, figure) {
    return conclusion(...verifyCrossings(content, figure));
  },
  methodEvidence(content, figure) {
    return verifyCrossings(content, figure).map((crossings) =>
      crossings.map(({ point: cross }) => point(cross)),
    );
  },
};
