import { stableStringify } from "../../../identity";
import { mark, requireCondition } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import type { ReasoningFamily } from "../types";

type Pair = [number, number];
type Grouping = Pair[];
const groupings: Grouping[] = [
  [
    [1, 2],
    [3, 4],
    [5, 6],
  ],
  [
    [1, 2],
    [3, 5],
    [4, 6],
  ],
  [
    [1, 3],
    [2, 4],
    [5, 6],
  ],
];

function figure(values: number[]) {
  return {
    version: 2,
    kind: "scatterPlot",
    points: values.map((y, i) => [i + 1, y]),
    xMin: 0,
    xMax: 7,
    xStep: 1,
    xLabel: "x",
    yMin: 0,
    yMax: 16,
    yStep: 2,
    yLabel: "y",
  };
}

function prompt(first: number) {
  return (
    "산점도에서 $x=1$인 점의 세로좌표는 $" +
    first +
    "$이다. 세로좌표는 모두 정수이다. 여섯 점을 겹치지 않게 두 점씩 세 짝으로 나눈다. 각 짝에서 두 가로좌표의 차가 $2$ 이하여야 한다. 한 짝의 가로좌표 두 개를 평균 낸 값과 세로좌표 두 개를 평균 낸 값을 좌표로 하여 평균점 하나를 얻는다. 세 평균점을 왼쪽부터 읽을 때 세로좌표가 계속 커지거나 계속 작아지는 짝짓기를 모두 구하시오. 각 짝은 원래 두 점의 가로좌표로 나타내고, 그때 세 평균점의 증가 또는 감소 방향을 설명하시오."
  );
}

function format(group: Grouping) {
  return group.map(([a, b]) => "$(" + a + "," + b + ")$").join(", ");
}

function direction(values: number[]) {
  if (values[0] < values[1] && values[1] < values[2]) return "증가";
  if (values[0] > values[1] && values[1] > values[2]) return "감소";
  return "어느 쪽도 아님";
}

function answerFor(groups: Grouping[], orders: string[]) {
  const choices = groups.flatMap((group, i) =>
    orders[i] === "어느 쪽도 아님"
      ? []
      : [format(group) + "는 " + orders[i] + " 방향이다."],
  );
  return choices.length
    ? choices.join(" ")
    : "증가 또는 감소 방향으로 계속 이어지는 짝짓기는 없다.";
}

function sortedSums(group: Grouping, values: number[]) {
  return [...group]
    .sort(([a, b], [c, d]) => a + b - c - d)
    .map(([a, b]) => values[a - 1] + values[b - 1]);
}

function orderedY(sums: number[]) {
  return "$" + sums.map((sum) => sum / 2).join(", ") + "$";
}

function observation(order: string) {
  return order === "어느 쪽도 아님"
    ? "계속 커지지도 작아지지도 않는다."
    : order === "증가"
      ? "계속 커진다."
      : "계속 작아진다.";
}

function make(values: number[]) {
  const sums = groupings.map((group) => sortedSums(group, values));
  const directions = sums.map(direction);
  const answer = answerFor(groupings, directions);
  return {
    parameters: { values },
    branch: directions.join(" / "),
    content: prompt(values[0]),
    figureSpec: figure(values),
    ...response(
      answer,
      "각 점을 한 번씩만 써야 하므로 가장 왼쪽 점의 짝이 정해지면 나머지 짝의 후보도 줄어든다.",
      mark(
        "가로좌표가 $" +
          values.map((_, i) => i + 1).join(", ") +
          "$일 때 그림의 세로좌표는 차례로 $" +
          values.join(", ") +
          "$이다. $x=1$인 점은 $x=2$ 또는 $x=3$인 점과만 짝을 이룰 수 있다. $1$과 $2$를 짝지으면 남은 가장 왼쪽 점 $3$은 $4$ 또는 $5$와 짝을 이룰 수 있고, 각각 남은 두 점의 차가 $2$ 이하이다. $1$과 $3$을 짝지으면 $2$는 $4$하고만 짝을 이루고 $5$와 $6$이 남는다. 따라서 가능한 세 짝짓기는 " +
          groupings.map(format).join(" 또는 ") +
          "이다.",
        "그림의 좌표를 바르게 읽고 한 짝짓기를 찾았거나, 가장 왼쪽 점의 상대를 빠짐없이 제한했다.",
        "가로좌표 차가 $2$ 이하인 두 점을 선으로 잇고, 한 점에 선 하나씩만 쓰는 방법을 모두 찾아도 된다.",
        "한 점을 두 짝에 넣었거나 가로좌표의 차가 $3$ 이상인 짝을 포함했다.",
      ),
      mark(
        "가로좌표 평균은 " +
          format(groupings[0]) +
          "에서 $1.5, 3.5, 5.5$, " +
          format(groupings[1]) +
          "에서 $1.5, 4, 5$, " +
          format(groupings[2]) +
          "에서 $2, 3, 5.5$이다. 각 나열에서 가로좌표가 이미 작은 순서이다. 같은 짝의 세로좌표도 평균 내면 그 순서로 각각 " +
          sums.map(orderedY).join(", ") +
          "이다.",
        "앞에서 고른 짝짓기 중 하나에서 평균점의 가로좌표 순서를 정하고 세로좌표를 바르게 구했다.",
        "두 좌표의 합을 각각 구해 가로 합으로 순서를 정하고, 세로 합의 대소를 비교해도 결론은 같다.",
        "두 점의 좌표를 평균 내는 대신 전체 여섯 점의 평균을 구했다.",
      ),
      mark(
        format(groupings[0]) +
          "에서 세로좌표는 " +
          observation(directions[0]) +
          " " +
          format(groupings[1]) +
          "에서는 " +
          observation(directions[1]) +
          " " +
          format(groupings[2]) +
          "에서는 " +
          observation(directions[2]) +
          " 세 평균점에서 첫 점과 마지막 점만 비교하면 중간에서 방향이 꺾이거나 같은 높이가 되는 경우를 놓치므로 두 번의 변화를 모두 확인한다.",
        "앞에서 계산한 세로좌표로 한 짝짓기의 방향 또는 조건 탈락을 바르게 판단했다.",
        "평균점 세 개를 따로 표시하여 연달아 읽은 두 변화의 방향이 같은지 확인해도 된다.",
        "중간 점을 건너뛰고 첫 점과 마지막 점만 비교했다.",
      ),
      answer,
    ),
  };
}

function inspect(content: string, spec: Record<string, unknown> | undefined) {
  const points = spec?.points;
  requireCondition(Array.isArray(points) && points.length === 6);
  const values = points.map((point, i) => {
    requireCondition(
      Array.isArray(point) &&
        point.length === 2 &&
        point[0] === i + 1 &&
        Number.isInteger(point[1]) &&
        point[1] >= 1 &&
        point[1] < 16,
    );
    return point[1] as number;
  });
  requireCondition(
    content === prompt(values[0]) &&
      stableStringify(spec) === stableStringify(figure(values)),
  );

  // Enumerate the independent graph matchings directly from the printed bound.
  function match(xs: number[]): Grouping[] {
    if (!xs.length) return [[]];
    const [first, ...rest] = xs;
    return rest.flatMap((partner) =>
      partner - first <= 2
        ? match(rest.filter((x) => x !== partner)).map((group) => [
            [first, partner] as Pair,
            ...group,
          ])
        : [],
    );
  }
  const groups = match([1, 2, 3, 4, 5, 6]);
  const sums = groups.map((group) => sortedSums(group, values));
  const orders = sums.map(direction);
  return proof(
    answerFor(groups, orders),
    groups.map(format),
    sums.map(orderedY),
    orders.map(observation),
  );
}

export const pairMidpoints: ReasoningFamily = {
  id: "reasoning-m3-medium-scatter-pair-midpoints",
  grade: "중3",
  section: "산점도와 상관관계",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m1-04-01-c2", "m1-08-01-c3"],
  title: "산점도에서 가능한 짝짓기와 평균점의 방향",
  insight:
    "가로좌표가 가까운 점의 짝짓기를 전부 좁힌 뒤, 각 짝의 평균점 세 개가 놓이는 순서와 방향을 읽는다.",
  cases: [
    [2, 8, 4, 10, 9, 13],
    [14, 11, 5, 7, 4, 3],
    [5, 7, 4, 12, 11, 6],
    [7, 2, 12, 5, 9, 10],
    [9, 4, 13, 1, 12, 2],
    [11, 1, 2, 12, 3, 13],
    [13, 10, 2, 14, 3, 8],
    [15, 11, 13, 6, 9, 1],
  ].map(make),
  solve: (content, spec) => inspect(content, spec).answer,
  methodEvidence: (content, spec) => inspect(content, spec).methods,
};
