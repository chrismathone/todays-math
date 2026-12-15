import { stableStringify } from "../../identity";
import { mark, only, requireCondition } from "./foundations/shared";
import { response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "산점도와 상관관계";
const tex = String.raw;
type Point = [x: number, y: number];
type Axis = "x" | "y";
type Group = "가" | "나";
type Direction = "양" | "음";
const coordinate = ([x, y]: Point) => tex`$(${x},${y})$`;
const values = (list: readonly number[]) => tex`$${list.join(", ")}$`;
const axisName = (axis: Axis) => (axis === "x" ? "가로좌표" : "세로좌표");
const otherGroup = (group: Group): Group => (group === "가" ? "나" : "가");
const directionText = (direction: Direction) =>
  direction === "양" ? "양의 상관관계" : "음의 상관관계";

function scatter(points: Point[], xStep: number, yStep: number) {
  return {
    version: 2,
    kind: "scatterPlot",
    points,
    xMin: 0,
    xMax: 8 * xStep,
    xStep,
    xLabel: "x",
    yMin: 0,
    yMax: 8 * yStep,
    yStep,
    yLabel: "y",
  };
}

function readScatter(figure: Record<string, unknown> | undefined) {
  const { points, xStep, yStep } = figure ?? {};
  requireCondition(
    (xStep === 1 || xStep === 2) &&
      (yStep === 2 || yStep === 3) &&
      Array.isArray(points),
  );
  requireCondition(
    points.every(
      (p, i) =>
        Array.isArray(p) &&
        p.length === 2 &&
        typeof p[0] === "number" &&
        typeof p[1] === "number" &&
        Number.isInteger(p[0] / xStep) &&
        Number.isInteger(p[1] / yStep) &&
        p[0] >= xStep &&
        p[0] < 8 * xStep &&
        p[1] >= yStep &&
        p[1] < 8 * yStep &&
        (i === 0 ||
          p[0] > points[i - 1][0] ||
          (p[0] === points[i - 1][0] && p[1] > points[i - 1][1])),
    ) &&
      stableStringify(figure) ===
        stableStringify(scatter(points, xStep, yStep)),
  );
  return { points: points as Point[], xStep, yStep };
}

function repeatedPrompt(
  low: number,
  high: number,
  xStep: number,
  yStep: number,
) {
  return tex`산점도의 가로축 $x$와 세로축 $y$의 한 눈금 간격은 각각 $${xStep}$, $${yStep}$이다. $${low}\leq x\leq ${high}$인 점들만 살펴보자. 학생 가는 ‘이 범위에서 서로 다른 두 점의 가로좌표는 항상 다르다.’라고 했고, 학생 나는 ‘이 범위에서 서로 다른 두 점의 세로좌표는 항상 다르다.’라고 했다. 그림과 맞지 않는 주장을 고르고, 그 주장을 반박하는 두 점의 좌표를 써서 어떤 좌표가 같은지 설명하시오.`;
}

function repeatedAnswer(axis: Axis, a: Point, b: Point) {
  const group = axis === "x" ? "가" : "나";
  return tex`학생 ${group}의 주장이 맞지 않는다. 점 ${coordinate(a)}와 점 ${coordinate(b)}의 ${axisName(axis)}는 $${axis === "x" ? a[0] : a[1]}$로 같다.`;
}

function readRepeated(
  content: string,
  figure: Record<string, unknown> | undefined,
) {
  const { points, xStep, yStep } = readScatter(figure);
  const [, lowText, highText] =
    /\$(\d+)\\leq x\\leq (\d+)\$/.exec(content) ?? [];
  const low = Number(lowText);
  const high = Number(highText);
  requireCondition(
    low < high && content === repeatedPrompt(low, high, xStep, yStep),
  );
  requireCondition(points.length === 6);
  const selected = points.filter(([x]) => low <= x && x <= high);
  const sameCoordinates: { axis: Axis; a: Point; b: Point }[] = [];
  for (const [i, a] of selected.entries()) {
    for (const b of selected.slice(i + 1)) {
      if (a[0] === b[0]) sameCoordinates.push({ axis: "x", a, b });
      if (a[1] === b[1]) sameCoordinates.push({ axis: "y", a, b });
    }
  }
  const { axis, a, b } = only(sameCoordinates);
  const remaining = selected.map((p) => p[axis === "x" ? 1 : 0]);
  return { axis, a, b, remaining };
}

function repeatedCase(
  xStep: number,
  yStep: number,
  tieAt: number,
  offset: number,
  axis: Axis,
) {
  const index = axis === "x" ? 0 : 1;
  const points: Point[] = Array.from({ length: 6 }, (_, i) => [
    (i + 1 + offset) * xStep,
    (i + 1 + offset) * yStep,
  ]);
  const a = points[tieAt - 1]!;
  const b = points[tieAt]!;
  b[index] = a[index];
  const low = a[0];
  const high = low + (axis === "x" ? 2 : 3) * xStep;
  const remaining = points
    .filter(([x]) => low <= x && x <= high)
    .map((p) => p[1 - index]!);
  const otherAxis = axis === "x" ? "y" : "x";
  const student = axis === "x" ? "가" : "나";
  const answer = repeatedAnswer(axis, a, b);
  return {
    parameters: { points, xStep, yStep, low, high },
    branch: axis === "x" ? "같은 가로좌표를 찾음" : "같은 세로좌표를 찾음",
    content: repeatedPrompt(low, high, xStep, yStep),
    figureSpec: scatter(points, xStep, yStep),
    ...response(
      answer,
      tex`가로좌표가 $${low}$ 이상 $${high}$ 이하인 점을 고른 뒤 가로축 눈금과 세로축 눈금을 순서대로 읽는다.`,
      mark(
        tex`점 ${coordinate(a)}와 점 ${coordinate(b)}는 서로 다른 점이지만 ${axisName(axis)}가 $${a[index]}$로 같다. 따라서 서로 다른 두 점의 ${axisName(axis)}가 항상 다르다는 학생 ${student}의 주장에 어긋난다.`,
        "두 점의 좌표를 바르게 읽었으나 어느 값이 같은지 설명하지 못했다.",
        "두 점이 같은 행이나 열에 놓인다는 점을 좌표와 함께 설명해도 된다.",
        "가로좌표와 세로좌표를 바꾸어 읽었다.",
      ),
      mark(
        tex`범위에 속한 점의 ${axisName(otherAxis)}를 왼쪽에서 오른쪽으로, 가로좌표가 같으면 아래에서 위로 읽으면 ${values(remaining)}이다. 이 값들은 모두 다르므로 학생 ${otherGroup(student)}의 주장은 이 범위의 점들과 맞는다.`,
        "나머지 좌표에 같은 값이 없다고 밝혔으나 눈금에서 읽은 값을 제시하지 않았다.",
        "해당 축에 모든 점을 비추어 같은 눈금에 닿는 점이 없는지 확인해도 된다.",
        "한 쌍의 값만 확인하고 다른 모든 점의 값을 비교하지 않았다.",
      ),
      "점들이 대체로 오른쪽 위로 향해도, 이 그림처럼 같은 값을 갖는 점들이 있을 수 있다.",
      answer,
    ),
  };
}

const coordinateCounterexample: ReasoningFamily = {
  id: "reasoning-m3-basic-scatter-coordinate-counterexample",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "같은 좌표를 읽어 산점도 해석의 반례 찾기",
  insight:
    "오른쪽 위를 향하는 배열에서 같은 가로좌표와 같은 세로좌표를 구분해, 전체 경향만으로 알 수 없는 관측을 확인한다.",
  cases: [1, 2].flatMap((xStep) =>
    [2, 3].flatMap((yStep) =>
      [2, 4].flatMap((tieAt) =>
        [0, 1].flatMap((offset) =>
          (["x", "y"] as const).map((axis) =>
            repeatedCase(xStep, yStep, tieAt, offset, axis),
          ),
        ),
      ),
    ),
  ),
  solve(content, figure) {
    const { axis, a, b } = readRepeated(content, figure);
    return repeatedAnswer(axis, a, b);
  },
  methodEvidence(content, figure) {
    const { axis, a, b, remaining } = readRepeated(content, figure);
    return [
      [coordinate(a), coordinate(b), axisName(axis)],
      [axisName(axis === "x" ? "y" : "x"), values(remaining)],
    ];
  },
};

function groupsPrompt(
  cutoff: number,
  checkX: number,
  left: Group,
  xStep: number,
  yStep: number,
) {
  return tex`산점도의 가로축 $x$와 세로축 $y$의 한 눈금 간격은 각각 $${xStep}$, $${yStep}$이다. ${left} 모둠은 $x\leq ${cutoff}$인 점들, ${otherGroup(left)} 모둠은 $x>${cutoff}$인 점들이다. $x=${cutoff}$인 점과 $x=${checkX}$인 점의 좌표와 각 점이 속한 모둠을 쓰시오. 각 모둠에서 가로좌표가 작은 점부터 세로좌표를 읽어 상관관계의 방향을 설명하시오.`;
}

function groupsAnswer(
  boundary: Point,
  checked: Point,
  left: Group,
  leftDirection: Direction,
  rightDirection: Direction,
) {
  const ga = left === "가" ? leftDirection : rightDirection;
  const na = left === "나" ? leftDirection : rightDirection;
  return tex`경계의 점 ${coordinate(boundary)}는 ${left} 모둠, 점 ${coordinate(checked)}는 ${otherGroup(left)} 모둠에 속한다. 가 모둠은 ${directionText(ga)}, 나 모둠은 ${directionText(na)}이다.`;
}

function groupDirection(points: Point[]): Direction {
  const deltas = points.slice(1).map((p, i) => p[1] - points[i]![1]);
  if (deltas.every((difference) => difference > 0)) return "양";
  requireCondition(deltas.every((difference) => difference < 0));
  return "음";
}

function readGroups(
  content: string,
  figure: Record<string, unknown> | undefined,
) {
  const match = /([가나]) 모둠은 \$x\\leq (\d+)\$/.exec(content);
  const left = match?.[1];
  const cutoff = Number(match?.[2]);
  const checkX = Number(/인 점과 \$x=(\d+)\$인 점의 좌표/.exec(content)?.[1]);
  const { points, xStep, yStep } = readScatter(figure);
  requireCondition(
    (left === "가" || left === "나") &&
      checkX > cutoff &&
      content === groupsPrompt(cutoff, checkX, left, xStep, yStep),
  );
  requireCondition(
    points.length === 7 &&
      new Set(points.map(([x]) => x)).size === points.length,
  );
  const leftPoints = points.filter(([x]) => x <= cutoff);
  const rightPoints = points.filter(([x]) => x > cutoff);
  requireCondition(leftPoints.length >= 3 && rightPoints.length >= 3);
  const boundary = only(points.filter(([x]) => x === cutoff));
  const checked = only(rightPoints.filter(([x]) => x === checkX));
  return { left, boundary, checked, leftPoints, rightPoints } as const;
}

function groupCase(
  xStep: number,
  yStep: number,
  leftCount: number,
  left: Group,
  rising: boolean,
) {
  const rightStart = left === "가" ? 7 : 6;
  const points: Point[] = Array.from({ length: 7 }, (_, i) => {
    const level = i < leftCount ? i + 1 : rightStart - (i - leftCount);
    return [(i + 1) * xStep, (rising ? level : 8 - level) * yStep];
  });
  const boundary = points[leftCount - 1]!;
  const checked = points[leftCount + (rising ? 0 : 1)]!;
  const cutoff = boundary[0];
  const leftPoints = points.slice(0, leftCount);
  const rightPoints = points.slice(leftCount);
  const leftDirection = rising ? "양" : "음";
  const rightDirection = rising ? "음" : "양";
  const answer = groupsAnswer(
    boundary,
    checked,
    left,
    leftDirection,
    rightDirection,
  );
  return {
    parameters: { points, xStep, yStep, cutoff, checkX: checked[0], left },
    branch: rising
      ? "왼쪽 모둠은 상승하고 오른쪽 모둠은 하강함"
      : "왼쪽 모둠은 하강하고 오른쪽 모둠은 상승함",
    content: groupsPrompt(cutoff, checked[0], left, xStep, yStep),
    figureSpec: scatter(points, xStep, yStep),
    ...response(
      answer,
      "모둠을 가르는 기준은 세로좌표가 아니라 가로좌표이다. 기준에 맞춰 점을 모둠에 넣은 뒤 각 모둠 안에서 변화 방향을 살핀다.",
      mark(
        tex`경계의 점 ${coordinate(boundary)}는 $x\leq ${cutoff}$를 만족하므로 ${left} 모둠이다. 점 ${coordinate(checked)}는 $x>${cutoff}$를 만족하므로 ${otherGroup(left)} 모둠이다. ${left} 모둠의 가로좌표는 ${values(leftPoints.map(([x]) => x))}이고, ${otherGroup(left)} 모둠의 가로좌표는 ${values(rightPoints.map(([x]) => x))}이다.`,
        "두 점 중 한 점의 좌표와 모둠을 바르게 확인했다.",
        "가로축의 경계 눈금을 표시하여 각 점이 어느 모둠에 들어가는지 보여도 된다.",
        "경계의 점을 초과 조건으로 정한 모둠에 넣었다.",
      ),
      "한 모둠에서 점들이 오른쪽 위로 향하면 양의 상관관계, 오른쪽 아래로 향하면 음의 상관관계이다.",
      mark(
        tex`각 모둠에서 가로좌표가 작은 점부터 읽는다. ${left} 모둠의 세로좌표는 ${values(leftPoints.map(([, y]) => y))} 순으로 계속 ${rising ? "커지므로 양" : "작아지므로 음"}의 상관관계이다. ${otherGroup(left)} 모둠의 세로좌표는 ${values(rightPoints.map(([, y]) => y))} 순으로 계속 ${rising ? "작아지므로 음" : "커지므로 양"}의 상관관계이다.`,
        "한 모둠에서 세로좌표의 변화와 상관관계 방향을 바르게 연결했다.",
        "한 모둠씩 점들이 오른쪽 위나 오른쪽 아래를 향하는 모습을 좌표와 함께 설명해도 된다.",
        "모둠 경계를 넘어 이어 읽은 방향을 각 모둠의 방향으로 보았다.",
      ),
      answer,
    ),
  };
}

const directionsByGroup: ReasoningFamily = {
  id: "reasoning-m3-basic-scatter-directions-by-group",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "한 산점도의 두 모둠에서 변화 방향 비교하기",
  insight:
    "가로좌표의 경계에 놓인 점부터 모둠에 넣고, 각 모둠의 점만 골라 서로 다른 변화 방향을 설명한다.",
  cases: [1, 2].flatMap((xStep) =>
    [2, 3].flatMap((yStep) =>
      [3, 4].flatMap((leftCount) =>
        (["가", "나"] as const).flatMap((left) =>
          [true, false].map((rising) =>
            groupCase(xStep, yStep, leftCount, left, rising),
          ),
        ),
      ),
    ),
  ),
  solve(content, figure) {
    const { left, boundary, checked, leftPoints, rightPoints } = readGroups(
      content,
      figure,
    );
    return groupsAnswer(
      boundary,
      checked,
      left,
      groupDirection(leftPoints),
      groupDirection(rightPoints),
    );
  },
  methodEvidence(content, figure) {
    const { left, boundary, checked, leftPoints, rightPoints } = readGroups(
      content,
      figure,
    );
    return [
      [
        coordinate(boundary),
        coordinate(checked),
        tex`x\leq ${boundary[0]}`,
        left,
      ],
      [
        values(leftPoints.map(([, y]) => y)),
        values(rightPoints.map(([, y]) => y)),
      ],
    ];
  },
};

export const m3BasicScatterplot = [coordinateCounterexample, directionsByGroup];
