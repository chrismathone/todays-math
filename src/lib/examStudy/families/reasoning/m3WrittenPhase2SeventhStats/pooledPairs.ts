import { mark, requireCondition } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { illustrated } from "../m3WrittenPhase2Sixth/geometry";

type Point = [number, number];
const list = (values: number[]) => "$" + values.join(", ") + "$";
const pairs = (points: Point[]) =>
  points.map(([x, y]) => "$(" + x + "," + y + ")$").join(", ");

function prompt(a: Point[], b: Point[]) {
  return (
    "같은 두 변량을 조사했다. 가 모둠의 순서쌍은 " +
    pairs(a) +
    "이고, 나 모둠의 순서쌍은 " +
    pairs(b) +
    "이다. 그림은 여섯 기록을 모둠 구분 없이 표시한 산점도이다. 두 점을 한 쌍으로 골라 왼쪽 점보다 오른쪽 점이 높으면 증가 쌍, 낮으면 감소 쌍으로 센다. 가와 나에서 각각 증가 쌍과 감소 쌍의 개수를 구하고 상관관계의 방향을 설명하시오. 여섯 기록을 한데 모았을 때도 두 개수를 구하여, 어느 쪽 쌍이 더 많은지가 모둠 안에서와 같은지 설명하시오."
  );
}

function figure(a: Point[], b: Point[]) {
  const points = [...a, ...b];
  return {
    version: 2,
    kind: "scatterPlot",
    points,
    xMin: 0,
    xMax: 12,
    xStep: 2,
    xLabel: "x",
    yMin: 0,
    yMax: 16,
    yStep: 2,
    yLabel: "y",
  };
}

function answerFor(up: number, down: number) {
  return (
    "두 모둠 모두 양의 상관관계를 보이고, 각 모둠에서 증가 쌍은 $3$개, 감소 쌍은 $0$개이다. 합쳐서 세면 증가 쌍은 $" +
    up +
    "$개, 감소 쌍은 $" +
    down +
    "$개이므로 " +
    (up > down ? "증가 쌍이 여전히 더 많다." : "감소 쌍이 더 많아진다.")
  );
}

function make(ax: number[], bx: number[], ay: number[], by: number[]) {
  const a: Point[] = ax.map((x, i) => [x, ay[i]]);
  const b: Point[] = bx.map((x, i) => [x, by[i]]);
  const descents = by.map((y) => ay.filter((z) => z > y).length);
  const down = descents.reduce((sum, count) => sum + count, 0);
  const up = 15 - down;
  const answer = answerFor(up, down);
  return {
    parameters: { a, b },
    branch:
      up > down
        ? "다른 모둠과의 비교를 더해도 증가 쌍이 우세"
        : "다른 모둠과의 비교에서 감소 쌍이 우세",
    content: prompt(a, b),
    figureSpec: figure(a, b),
    ...response(
      answer,
      "여섯 점에서 두 점을 고르면 같은 모둠에서 고른 쌍과 다른 모둠에서 하나씩 고른 쌍으로 나뉜다.",
      mark(
        "가로좌표가 작은 기록부터 세로좌표를 읽으면 가는 " +
          list(ay) +
          ", 나는 " +
          list(by) +
          "이다. 각 모둠에서 세로좌표가 계속 커지므로 세 점에서 고르는 세 쌍이 모두 증가 쌍이다. 두 모둠의 산점도에서 모두 점들이 왼쪽 아래에서 오른쪽 위로 놓이므로 양의 상관관계가 있다. 두 모둠 안에서 증가 쌍이 각각 $3$개이고 감소 쌍은 없다.",
        "한 모둠에서 세로좌표의 순서를 바르게 비교하고 세 쌍이 모두 증가 쌍임을 보였다.",
        "각 모둠에서 가능한 세 쌍을 직접 쓰고 어느 방향인지 표시해도 된다.",
        "이어지는 두 쌍만 세고 그 사이를 건너뛴 한 쌍을 빠뜨렸다.",
      ),
      mark(
        "다른 모둠끼리 짝지으면 왼쪽 점은 언제나 가의 점이다. 나의 세로좌표 " +
          list(by) +
          "를 차례로 보면서, 각각보다 위에 있는 가의 점을 세면 감소 쌍의 개수는 " +
          list(descents) +
          "이다. 따라서 다른 모둠끼리 만든 $9$쌍 중 감소는 $" +
          down +
          "$개, 증가는 $" +
          (9 - down) +
          "$개이다. 세로좌표가 같은 기록이 없으므로 나머지 쌍은 모두 증가 쌍이다.",
        "다른 모둠끼리 만든 쌍이 아홉 개임을 구했거나, 나의 점 하나에 대해 감소 쌍의 개수를 바르게 셌다.",
        "가의 점을 하나씩 골라 그 점보다 낮은 나의 점의 개수를 세어도 된다.",
        "모둠 안에서 센 쌍만 더하면 여섯 점 전체의 비교가 된다고 보았다.",
      ),
      mark(
        "같은 모둠끼리의 증가 쌍 $6$개에 다른 모둠끼리의 증가 쌍 $" +
          (9 - down) +
          "$개를 더하면 $" +
          up +
          "$개이다. 감소 쌍은 다른 모둠끼리의 비교에서만 나온 $" +
          down +
          "$개이고, 합은 여섯 점에서 고르는 전체 $15$쌍이다. " +
          (up > down
            ? "다른 모둠과의 비교에서 감소 쌍이 생겨도 증가 쌍의 수를 넘지 못한다."
            : "각 모둠 안에서는 증가 쌍만 있지만, 모둠끼리 비교할 때 생긴 감소 쌍이 전체에서는 더 많다."),
        "같은 모둠끼리의 개수와 다른 모둠끼리의 개수를 더해야 함을 설명했다.",
        "가로좌표가 작은 점부터 자신보다 오른쪽의 점만 하나씩 짝지어 전체 개수를 세어도 된다.",
        "증가 쌍과 감소 쌍의 개수를 비교할 때 같은 쌍을 두 번 셌다.",
      ),
      answer,
    ),
  };
}

export const pooledPairs = illustrated({
  id: "reasoning-m3-lower-scatter-pooled-pairs",
  grade: "중3",
  section: "산점도와 상관관계",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-04-01-c2"],
  title: "모둠을 합치면 새로 생기는 증가 쌍과 감소 쌍",
  insight:
    "모둠 안에서 비교한 쌍은 그대로 두고, 두 모둠에서 하나씩 고르는 교차 비교를 추가해 전체 쌍의 방향을 판단한다.",
  cases: [
    make([1, 2, 4], [6, 8, 10], [10, 12, 14], [2, 4, 8]),
    make([2, 3, 5], [7, 9, 11], [9, 12, 15], [2, 6, 11]),
    make([1, 3, 4], [6, 7, 9], [7, 10, 14], [2, 8, 12]),
    make([2, 4, 5], [6, 8, 10], [8, 11, 15], [3, 9, 14]),
    make([1, 2, 5], [7, 8, 11], [8, 10, 13], [2, 5, 7]),
    make([1, 3, 5], [6, 9, 11], [9, 11, 14], [4, 10, 13]),
    make([2, 3, 4], [7, 8, 9], [9, 13, 15], [2, 5, 7]),
    make([1, 4, 5], [6, 8, 11], [6, 10, 14], [2, 8, 12]),
  ],
  inspect(content) {
    const points: Point[] = [...content.matchAll(/\$\((\d+),(\d+)\)\$/g)].map(
      ([, x, y]) => [Number(x), Number(y)],
    );
    const a = points.slice(0, 3);
    const b = points.slice(3);
    requireCondition(
      points.length === 6 &&
        points.every(
          ([x, y], i) =>
            x > (points[i - 1]?.[0] ?? 0) && x < 12 && y > 0 && y < 16,
        ) &&
        new Set(points.map(([, y]) => y)).size === 6 &&
        [a, b].every(
          (group) => group[0][1] < group[1][1] && group[1][1] < group[2][1],
        ) &&
        content === prompt(a, b),
    );
    const crossDown = [0, 0, 0];
    let up = 0;
    let down = 0;
    for (const [i, [, y]] of points.entries()) {
      for (const [offset, [, other]] of points.slice(i + 1).entries()) {
        if (y < other) {
          up++;
        } else {
          down++;
          crossDown[i + 1 + offset - 3]++;
        }
      }
    }
    return {
      figure: figure(a, b),
      ...proof(
        answerFor(up, down),
        [list(a.map(([, y]) => y)), list(b.map(([, y]) => y)), "$3$"],
        [list(crossDown), "$" + down + "$", "$" + (9 - down) + "$"],
        ["$15$", "$" + up + "$", "$" + down + "$"],
      ),
    };
  },
});
