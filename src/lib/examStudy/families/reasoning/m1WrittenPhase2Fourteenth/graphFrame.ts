import { fraction } from "../middle/shared";
import { mark } from "../m1Medium/shared";
import {
  grid,
  nameOf,
  plotted,
  pointOf,
  type Point,
} from "../m1WrittenPhase2TenthGraphs/grid";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt = `그림에서 굵은 실선은 점 ${nameOf("P")}를 지나는 정비례 관계의 그래프이다. 굵은 점선으로 둘러싸인 부분과 경계 위의 그래프만 화면에 표시하려고 한다. 화면에 표시되는 직선 부분의 두 끝점의 좌표를 $x$좌표가 작은 것부터 구하시오. 두 끝점이 각각 어느 쪽 경계에 놓이는지 설명하시오.`;
const coordinate = (x: string, y: string) => `$(${x},${y})$`;
const conclusion = ([left, right]: readonly string[]) =>
  `두 점의 좌표는 차례로 ${left}, ${right}이다.`;

function figureFor([p, q]: Point, [left, right]: Point, [bottom, top]: Point) {
  const drawing = grid([-4, 4], [-4, 4], { P: [p, q] });
  const { points, segments } = drawing;
  drawing.labels.P = { text: "P" };
  const at = (x: number, y: number): Point => [
    x * (points.xTick1 as Point)[0],
    y * (points.yTick1 as Point)[1],
  ];
  points.frameSW = at(left, bottom);
  points.frameSE = at(right, bottom);
  points.frameNW = at(left, top);
  points.frameNE = at(right, top);
  const corners = ["frameSW", "frameSE", "frameNE", "frameNW"];
  corners.forEach((name, i) => {
    segments[`frame${i}`] = {
      points: [name, corners[(i + 1) % corners.length]],
      dash: "7 4",
      stroke_width: 2.3,
    };
  });
  const reach = Math.min(4, (4 * p) / Math.abs(q));
  points.lineLeft = at(-reach, (-reach * q) / p);
  points.lineRight = at(reach, (reach * q) / p);
  segments.proportion = { points: ["lineLeft", "lineRight"], stroke_width: 3 };
  return drawing;
}

function make(
  p: number,
  q: number,
  left: number,
  right: number,
  bottom: number,
  top: number,
): ReasoningCase {
  const coefficient = fraction(q, p);
  const rule = `$y=${coefficient}x$`;
  const infer = `눈금에서 점 ${nameOf("P")}의 좌표를 읽으면 ${pointOf([p, q])}이다. 정비례 그래프는 원점을 지나는 직선이므로 $a=${q}\\div${p}=${coefficient}$이고 관계식은 ${rule}이다.`;
  const bounds = `그림의 왼쪽 변과 오른쪽 변은 각각 $x=${left}$, $x=${right}$에 있고, 아래쪽 변과 위쪽 변은 각각 $y=${bottom}$, $y=${top}$에 있다.`;
  const ends = [left, right].map((x, i) => {
    const verticalSide = i === 0 ? "왼쪽" : "오른쪽";
    const y = fraction(q * x, p);
    const test = `$x=${x}$일 때 $y=${y}$이다.`;
    if (bottom * p < q * x && q * x < top * p) {
      const point = coordinate(String(x), y);
      return {
        point,
        branch: "세로",
        proof: `${test} $${bottom}<${y}<${top}$이므로 ${verticalSide} 경계에서 만난다. 그 교점의 좌표는 ${point}이다.`,
      };
    }
    const above = q * x >= top * p;
    const boundaryY = above ? top : bottom;
    const horizontalSide = above ? "위쪽" : "아래쪽";
    if (q * x === p * boundaryY) {
      const point = coordinate(String(x), y);
      return {
        point,
        branch: "꼭짓점",
        proof: `${test} ${verticalSide} 변과 ${horizontalSide} 변이 만나는 꼭짓점 ${point}에 놓이므로 한 점으로 센다.`,
      };
    }
    const boundaryX = fraction(Math.sign(q) * boundaryY * p, Math.abs(q));
    const point = coordinate(boundaryX, String(boundaryY));
    return {
      point,
      branch: "가로",
      proof: `${test} 이 값은 ${horizontalSide} 변의 높이 $${boundaryY}$보다 ${above ? "크다" : "작다"}. 원점에서 그쪽으로 가면 ${verticalSide} 변보다 ${horizontalSide} 변을 먼저 만난다. $${boundaryY}=${coefficient}x$를 풀면 $x=${boundaryX}$이고, $${left}<${boundaryX}<${right}$이므로 교점은 ${point}이다.`,
    };
  });
  const leftProof = ends[0].proof;
  const rightProof = ends[1].proof;
  const answer = conclusion(ends.map((end) => end.point));
  return {
    parameters: { p, q, left, right, bottom, top },
    branch: ends.map((end) => end.branch).join("·"),
    content: prompt,
    figureSpec: figureFor([p, q], [left, right], [bottom, top]),
    answer,
    steps: [
      `${infer} ${bounds}`,
      leftProof,
      rightProof,
      "원점이 표시할 부분 안에 있고 직선은 양쪽에서 한 번씩 경계를 만나므로 이 두 점이 화면에 표시되는 부분의 끝점이다.",
      answer,
    ],
    methods: [
      mark(
        `${infer} ${bounds}`,
        "그림에서 점의 좌표를 바르게 읽거나 정비례 관계식을 바르게 구했다.",
        "원점과 표시된 점 사이의 가로 변화와 세로 변화로 비례상수를 설명하고 네 변의 눈금을 읽었다.",
        "가로 좌표를 세로 좌표로 나누어 비례상수로 삼았다.",
      ),
      mark(
        leftProof,
        "$x$좌표가 작은 쪽의 세로 변에서 그래프의 높이를 바르게 계산했다.",
        "작은 쪽의 가로 변에서 계산을 시작하고, 교점이 해당 변의 범위에 드는지 확인해 필요한 경우 세로 변을 조사했다.",
        "세로 경계의 바깥으로 이어지는 직선 위의 점을 화면에 넣었다.",
      ),
      mark(
        rightProof,
        "$x$좌표가 큰 쪽의 후보 교점 하나를 바르게 계산했다.",
        "큰 쪽의 가로 경계와 세로 경계에서 얻은 후보 중 두 좌표가 화면 범위를 만족하는 점을 골랐다.",
        "꼭짓점을 두 점으로 세거나 큰 쪽 변을 조사하지 않았다.",
      ),
    ],
  };
}

function fromPage(content: string, figure?: Record<string, unknown>) {
  if (content !== prompt) throw Error("화면에 표시할 조건을 확인해야 합니다.");
  const [p, q] = plotted(figure, "P", true);
  const drawing = figure as ReturnType<typeof figureFor>;
  const xUnit = (drawing.points.xTick1 as Point)[0];
  const yUnit = (drawing.points.yTick1 as Point)[1];
  const corners = Object.entries(drawing.segments)
    .filter(([name]) => /^frame[0-3]$/.test(name))
    .flatMap(([, edge]) =>
      edge.points.map((name) => drawing.points[name] as Point),
    );
  const physical = corners.map(([x, y]) => [x / xUnit, y / yUnit]);
  const xs = [...new Set(physical.map(([x]) => x))].sort((a, b) => a - b);
  const ys = [...new Set(physical.map(([, y]) => y))].sort((a, b) => a - b);
  if (
    xs.length !== 2 ||
    ys.length !== 2 ||
    p <= 0 ||
    q === 0 ||
    !drawing.segments.proportion
  )
    throw Error("직사각형과 정비례 그래프를 확인해야 합니다.");
  const [left, right] = xs;
  const [bottom, top] = ys;
  const hits = new Map<string, number>();
  for (const x of xs) {
    const y = x * q;
    if (bottom * p <= y && y <= top * p)
      hits.set(coordinate(String(x), fraction(y, p)), x);
  }
  for (const y of ys) {
    const x = y * p * Math.sign(q);
    if (left * Math.abs(q) <= x && x <= right * Math.abs(q))
      hits.set(
        coordinate(fraction(x, Math.abs(q)), String(y)),
        x / Math.abs(q),
      );
  }
  if (hits.size !== 2) throw Error("둘레와의 두 교점을 확인해야 합니다.");
  const points = [...hits].sort((a, b) => a[1] - b[1]).map(([point]) => point);
  return { rule: `$y=${fraction(q, p)}x$`, points };
}

export const graphFrame: ReasoningFamily = {
  id: "reasoning-m1-lower-graph-frame",
  grade: "중1",
  section: "정비례 관계 y=ax의 그래프",
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "P",
  prerequisites: ["m1-04-01-c6", "m1-03-06-c7"],
  title: "화면에 표시되는 정비례 직선의 두 끝점",
  insight:
    "눈금에서 비례상수와 네 변을 읽는다. 직선과 변의 연장선이 만나는 후보 중 실제 변의 범위에 드는 점을 찾고, 두 변이 만나는 꼭짓점은 한 번 센다.",
  cases: [
    [2, 1, -3, 2, -2, 3],
    [1, 2, -3, 3, -3, 2],
    [2, 1, -2, 3, -3, 1],
    [1, 2, -1, 3, -3, 3],
    [2, -1, -3, 2, -1, 3],
    [2, -3, -3, 2, -2, 3],
    [3, -2, -3, 3, -2, 1],
    [2, 3, -2, 3, -3, 3],
  ].map(([p, q, left, right, bottom, top]) =>
    make(p, q, left, right, bottom, top),
  ),
  solve(content, figure) {
    return conclusion(fromPage(content, figure).points);
  },
  methodEvidence(content, figure) {
    const { rule, points } = fromPage(content, figure);
    return [[rule], [points[0]], [points[1]]];
  },
};
