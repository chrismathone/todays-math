import { mark, requireCondition } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

type Point = [number, number];

const list = (values: number[]) => `$${values.join(", ")}$`;
const pair = ([x, y]: Point) => `(${x},${y})`;
const pairs = (values: Point[]) => `$${values.map(pair).join(", ")}$`;
const term = (constant: number) =>
  constant < 0 ? `t-${-constant}` : constant > 0 ? `t+${constant}` : "t";

function prompt(
  levels: number[],
  columns: number[],
  rows: number[],
  equal?: number,
) {
  return reasoningJosa(
    `한 학생의 두 점수 $x,y$를 산점도에 점 하나로 나타냈다. 여러 학생의 점이 겹치면 그림에는 점 하나만 보인다. 가로좌표 ${list(levels)}에서 학생 수는 차례로 ${list(columns)}명이고, 세로좌표 ${list(levels)}에서 학생 수는 차례로 ${list(rows)}명이다. 다른 좌표값을 갖는 학생은 없다. ${equal === undefined ? "" : `두 점수가 같은 학생은 모두 $${equal}$명이다. `}$y>x$인 학생 수를 $u$, $y<x$인 학생 수를 $v$라 할 때 가능한 $(u,v)$를 모두 구하고, 어느 쪽 학생이 더 많은지가 그림과 조건만으로 정해지는지 설명하시오.`,
  );
}

function figure(points: Point[]) {
  const limit = 2 * Math.ceil((Math.max(...points.flat()) + 1) / 2);
  return {
    version: 2,
    kind: "scatterPlot",
    points,
    xMin: 0,
    xMax: limit,
    xStep: 2,
    xLabel: "x",
    yMin: 0,
    yMax: limit,
    yStep: 2,
    yLabel: "y",
  };
}

function answerFor(counts: Point[]) {
  const directions = new Set(counts.map(([u, v]) => Math.sign(u - v)));
  const relations = ["$u<v$", "$u=v$", "$u>v$"].filter((_, i) =>
    directions.has(i - 1),
  );
  const conclusion =
    directions.size === 1
      ? `항상 ${relations[0]}이다.`
      : `경우에 따라 ${relations.join(", ")}가 나오므로 두 학생 수의 대소 관계는 하나로 정해지지 않는다.`;
  return reasoningJosa(`가능한 $(u,v)$는 ${pairs(counts)}이다. ${conclusion}`);
}

function fromOffsets(
  levels: number[],
  columns: number[],
  offsets: number[],
  shift: 1 | 2,
  knownEqual = false,
) {
  const next = (i: number) => (i + shift) % 3;
  const other: Point[] = levels.map((x, i) => [x, levels[next(i)]]);
  const points: Point[] = levels.flatMap((x, i): Point[] => [[x, x], other[i]]);
  const rows = columns.map(
    (n, i) => n - offsets[i] + offsets[(i + 3 - shift) % 3],
  );
  const low = Math.max(...offsets.map((offset) => 1 - offset));
  const high = Math.min(...columns.map((n, i) => n - 1 - offsets[i]));
  const exact = low + 1;
  const total = columns.reduce((sum, n) => sum + n, 0);
  const offsetTotal = offsets.reduce((sum, n) => sum + n, 0);
  const equal = knownEqual ? total - (3 * exact + offsetTotal) : undefined;
  const counts: Point[] = (knownEqual ? [exact] : range(low, high)).map((t) =>
    other.reduce<Point>(
      (sum, [x, y], i) => {
        sum[y > x ? 0 : 1] += t + offsets[i];
        return sum;
      },
      [0, 0],
    ),
  );
  const answer = answerFor(counts);
  const propagation = [next(0), next(next(0))].map((i, j) => {
    const previous = j === 0 ? 0 : next(0);
    return `세로좌표 $${levels[i]}$의 기록 수는 $${rows[i]}$명이므로 점 $(${levels[i]},${levels[i]})$에는 $${rows[i]}-(${term(offsets[previous])})$명이 있다. 가로좌표 $${levels[i]}$의 기록은 모두 $${columns[i]}$명이어서 점 $${pair(other[i])}$에는 $${term(offsets[i])}$명이 있다.`;
  });
  return {
    parameters: { levels, columns, rows, points, ...(knownEqual && { equal }) },
    branch: knownEqual
      ? "대각선 위 학생 수의 합으로 겹친 점의 배치 확정"
      : new Set(counts.map(([u, v]) => Math.sign(u - v))).size === 1
        ? "대소 관계가 고정됨"
        : "대소 관계가 달라짐",
    content: prompt(levels, columns, rows, equal),
    figureSpec: figure(points),
    ...response(
      answer,
      "한 점에는 한 명 이상이 있으므로 가로와 세로의 학생 수를 이용하면 겹친 점의 학생 수도 제한된다.",
      mark(
        `그림에서 두 점수가 다른 점은 ${pairs(other)}이다. 이 가운데 점 $${pair(other[0])}$의 학생 수를 $t$명이라 하면, 같은 가로좌표의 나머지 점에는 $${columns[0]}-t$명이 있다. ${propagation.join(" ")} 마지막으로 세로좌표 $${levels[0]}$에서 두 점의 학생 수를 더하면 $${rows[0]}$명이므로 처음 세로좌표의 조건도 만족한다.`,
        "그림에서 두 점수가 다른 점을 바르게 읽고 하나의 점에 놓인 학생 수를 $t$로 놓아 같은 가로좌표의 두 학생 수를 나타냈다.",
        "가로좌표별 합과 세로좌표별 합을 표로 나타내어 빈칸을 번갈아 채워도 된다.",
        "같은 점에 겹칠 수 있는데도 보이는 점마다 학생이 한 명씩이라고 생각했다.",
      ),
      mark(
        knownEqual
          ? `전체 학생은 $${total}$명이고 서로 점수가 같은 학생이 $${equal}$명이므로 대각선 밖 세 점의 학생 수 합은 $${total}-${equal}=${total - equal!}$이다. 그 세 점의 학생 수에서 얻는 식은 $t+(${term(offsets[1])})+(${term(offsets[2])})=${total - equal!}$이다. 따라서 $t=${exact}$이다. 이 값은 양쪽 축의 합을 만족하고 여섯 점의 학생 수를 모두 양수로 만든다.`
          : `각 가로좌표에서 두 점이 모두 보이므로 한 점의 학생 수는 $1$명 이상, 그 가로좌표의 전체 학생 수보다 $1$명 적은 수 이하이다. 두 점수가 다른 점을 왼쪽부터 읽으면 $1\\leq t\\leq ${columns[0] - 1}$, $1\\leq ${term(offsets[1])}\\leq ${columns[1] - 1}$, $1\\leq ${term(offsets[2])}\\leq ${columns[2] - 1}$이다. 이 세 조건을 함께 만족하는 정수는 ${list(range(low, high))}이다. 이 가운데 어느 값을 써도 여섯 점에 양의 정수만 들어가며 앞에서 쓴 가로와 세로의 합이 모두 맞는다.`,
        "보이는 점마다 한 명 이상이라는 조건으로 $t$의 상한이나 하한 중 하나를 바르게 구했다.",
        "한 가로좌표에서 가능한 양의 정수 배치를 하나씩 놓고 나머지 가로와 세로 합을 모두 검사해도 된다.",
        "가로좌표별 합이 맞기만 하면 점에 학생이 한 명도 없어도 된다고 보았다.",
      ),
      mark(
        `$y=x$ 위의 세 점은 두 점수가 같은 학생을 나타낸다. 직선보다 위쪽 점의 학생 수를 더하면 $u$, 아래쪽 점의 학생 수를 더하면 $v$이다. 가능한 $t$를 작은 값부터 넣으면 $(u,v)$는 ${pairs(counts)}가 된다. 각 쌍의 두 수를 비교하면 다음과 같다. ${answer}`,
        "직선 위의 점을 제외하고 위쪽과 아래쪽을 바르게 구별했거나, 가능한 정수 하나에 대해 $(u,v)$를 바르게 구했다.",
        "각 점에서 좌표의 두 수를 직접 비교해 $y>x$인 학생과 $y<x$인 학생을 따로 더해도 된다.",
        "같은 점수의 학생을 한쪽에 포함했거나 점의 개수를 학생 수로 사용했다.",
      ),
      "두 점수가 다른 학생 수의 비교에는 점의 위치와 그 위치에 겹친 학생 수가 함께 쓰인다.",
    ),
  };
}

function inspect(content: string, spec?: Record<string, unknown>) {
  const groups = [...content.matchAll(/\$(\d+, \d+, \d+)\$/g)].map(([, text]) =>
    text.split(", ").map(Number),
  );
  const [levels, columns, repeated, rows] = groups;
  const rawEqual = /두 점수가 같은 학생은 모두 \$(\d+)\$명이다\./.exec(
    content,
  )?.[1];
  const equal = rawEqual === undefined ? undefined : Number(rawEqual);
  const points = spec?.points;
  requireCondition(
    groups.length === 4 &&
      levels.join() === repeated.join() &&
      levels.every((n, i) => n > (levels[i - 1] ?? 0) && n <= 12) &&
      [...columns, ...rows].every((n) => n >= 2 && n <= 16) &&
      content === prompt(levels, columns, rows, equal) &&
      spec?.kind === "scatterPlot" &&
      Array.isArray(points) &&
      points.length === 6 &&
      points.every(
        (p): p is Point =>
          Array.isArray(p) &&
          p.length === 2 &&
          p.every((x) => levels.includes(x)),
      ) &&
      new Set(points.map(pair)).size === 6,
  );
  const byColumn = levels.map((x) => points.filter(([cx]) => cx === x));
  requireCondition(
    byColumn.every((ps) => ps.length === 2 && ps.some(([x, y]) => x === y)),
  );
  const off = byColumn.map((ps) => ps.find(([x, y]) => x !== y)!);
  requireCondition(new Set(off.map(([, y]) => y)).size === 3);

  const firstCounts: number[] = [];
  const counts: Point[] = [];
  for (const a of range(1, columns[0] - 1)) {
    for (const b of range(1, columns[1] - 1)) {
      for (const c of range(1, columns[2] - 1)) {
        const cells = [a, b, c];
        if (
          equal !== undefined &&
          columns.reduce((sum, n) => sum + n, 0) - a - b - c !== equal
        )
          continue;
        const sums = columns.map((n, i) => n - cells[i]);
        off.forEach(([, y], i) => {
          sums[levels.indexOf(y)] += cells[i];
        });
        if (sums.some((n, i) => n !== rows[i])) continue;
        firstCounts.push(a);
        const up = cells
          .filter((_, i) => off[i][1] > off[i][0])
          .reduce((sum, n) => sum + n, 0);
        counts.push([up, a + b + c - up]);
      }
    }
  }
  requireCondition(
    (equal === undefined ? counts.length > 1 : counts.length === 1) &&
      new Set(firstCounts).size === counts.length,
  );
  return proof(
    answerFor(counts),
    [pairs(off), `$${columns[0]}-t$`],
    equal === undefined ? list(firstCounts) : `$t=${firstCounts[0]}$`,
    pairs(counts),
  );
}

export const scatterMultiplicity: ReasoningFamily = {
  id: "reasoning-m3-high-scatter-marginal-multiplicities",
  grade: "중3",
  section: "산점도와 상관관계",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m1-04-01-c6", "m2-02-02-c2"],
  title: "겹친 산점도에서 가로와 세로의 학생 수로 관측 복원하기",
  insight:
    "가로와 세로의 합을 번갈아 이용해 점 여섯 곳의 관측 수를 한 정수로 나타내고, 가능한 배치마다 대각선 양쪽의 관측 수를 비교한다.",
  cases: [
    fromOffsets([1, 4, 7], [5, 6, 7], [0, 1, -1], 1),
    fromOffsets([2, 5, 9], [7, 4, 6], [0, -1, 2], 2),
    fromOffsets([2, 4, 8], [7, 6, 8], [0, 0, 3], 1),
    fromOffsets([1, 3, 9], [7, 7, 6], [0, -2, -2], 2),
    fromOffsets([3, 5, 8], [6, 8, 5], [0, 2, 1], 1),
    fromOffsets([1, 4, 8], [8, 8, 5], [0, 3, -2], 2),
    fromOffsets([3, 6, 9], [8, 5, 8], [0, -1, 4], 1),
    fromOffsets([1, 4, 7], [5, 6, 7], [0, 1, -1], 1, true),
    fromOffsets([2, 5, 9], [7, 4, 6], [0, -1, 2], 2, true),
    fromOffsets([2, 4, 8], [7, 6, 8], [0, 0, 3], 1, true),
    fromOffsets([1, 3, 9], [7, 7, 6], [0, -2, -2], 2, true),
    fromOffsets([2, 6, 8], [4, 9, 9], [0, 6, 4], 2),
  ].map((item) => ({ ...item, steps: item.steps.map(reasoningJosa) })),
  solve: (content, spec) => inspect(content, spec).answer,
  methodEvidence: (content, spec) => inspect(content, spec).methods,
};
