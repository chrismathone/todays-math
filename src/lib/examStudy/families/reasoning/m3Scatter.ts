import assert from "node:assert/strict";
import { layer, mark, prompt } from "./m3Layers/shared";
import type { ReasoningCase } from "./types";

const section = "산점도와 상관관계";
const m = String.raw;
type Point = [x: number, y: number];
type Figure = Record<string, unknown>;
const pointSlots = (count: number) =>
  Array<string>(count).fill("(#,#)").join(", ");
const list = (values: readonly number[]) => `$${values.join(",")}$`;
const sets = (rows: number[][]) =>
  rows.map((row) => m`$\{${row.join(",")}\}$`).join(", ");

function scatter(points: Point[]) {
  return {
    version: "elem-1",
    kind: "scatterPlot",
    points,
    xMin: 0,
    xMax: 14,
    xStep: 2,
    xLabel: "x",
    yMin: 0,
    yMax: 4 * Math.ceil((Math.max(...points.map(([, y]) => y)) + 1) / 4),
    yStep: 4,
    yLabel: "y",
  };
}

function readPoints(data: number[], figure?: Figure) {
  const points: Point[] = [];
  for (let i = 0; i < data.length; i += 2) points.push([data[i], data[i + 1]]);
  assert(points.every(([x], i) => i === 0 || points[i - 1][0] < x));
  if (figure) {
    assert(figure.version === "elem-1" && figure.kind === "scatterPlot");
    assert.deepEqual(figure.points, points);
  }
  return points;
}

const deletionQuestion = prompt(
  `산점도의 점은 $${pointSlots(6)}$이다. 몇 개의 점을 빼고 남은 점을 가로좌표가 작은 순서로 읽을 때 세로좌표가 매번 더 커지게 하려고 한다. 빼야 하는 점의 최소 개수와, 그 최소 개수를 뺄 수 있는 모든 방법을 뺄 점의 가로좌표로 나타내시오.`,
);

function deletionAnswer(choices: number[][]) {
  return `최소 $${choices[0].length}$개를 빼야 한다. 뺄 점의 가로좌표의 집합은 ${sets(choices)}이다.`;
}

function checkDeletion(text: string, figure?: Figure) {
  const points = readPoints(deletionQuestion.read(text), figure);
  const conflicts: Point[] = [];
  for (const [i, [x, y]] of points.entries())
    for (const [laterX, laterY] of points.slice(i + 1))
      if (y >= laterY) conflicts.push([x, laterX]);
  let choices: number[][] = [];
  let fewest = points.length;
  // Enumerate retained subsequences directly; the student solution uses the two conflicting pairs.
  for (let mask = 0; mask < 2 ** points.length; mask++) {
    const kept = points.filter((_, i) => (mask & (1 << i)) !== 0);
    if (kept.some(([, y], i) => i !== 0 && kept[i - 1][1] >= y)) continue;
    const removed = points
      .filter((_, i) => (mask & (1 << i)) === 0)
      .map(([x]) => x);
    if (removed.length > fewest) continue;
    if (removed.length < fewest) choices = [];
    fewest = removed.length;
    choices.push(removed);
  }
  choices.sort((left, right) => {
    const i = left.findIndex((value, j) => value !== right[j]);
    return i === -1 ? 0 : left[i] - right[i];
  });
  return {
    answer: deletionAnswer(choices),
    facts: [conflicts.map(([x, y]) => `(${x},${y})`), [sets(choices)]],
  };
}

function deletionCase(
  firstX: number,
  stride: number,
  low: number,
  shared: boolean,
): ReasoningCase {
  const ordered = Array.from(
    { length: 6 },
    (_, i) => low + 2 * i + Math.floor(i / 2),
  );
  const rank = [0, 1, 2, 3, 4, 5];
  const at = firstX % 2;
  if (shared) rank.splice(at, 3, at + 2, at, at + 1);
  else {
    rank.splice(at, 2, at + 1, at);
    rank.splice(at + 3, 2, at + 4, at + 3);
  }
  const points: Point[] = rank.map((r, i) => [firstX + stride * i, ordered[r]]);
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const first = [xs[at], xs[at + 1]];
  const second = shared ? [xs[at], xs[at + 2]] : [xs[at + 3], xs[at + 4]];
  const conflictLabel = `$(${first.join(",")})$, $(${second.join(",")})$`;
  const choices = shared
    ? [[xs[at]]]
    : first.flatMap((x) => second.map((y) => [x, y]));
  const argument = shared
    ? `두 짝에 공통으로 들어 있는 가로좌표는 $${first[0]}$이다. 이 점만 빼면 두 위반이 모두 사라진다. 다른 점 하나만 빼면 두 위반 중 하나가 남으므로 최소 $1$개를 뺄 수 있는 방법은 하나뿐이다.`
    : "두 짝에는 공통으로 들어 있는 점이 없다. 두 위반을 모두 없애려면 각 짝에서 적어도 하나씩 빼야 하므로 최소 두 점이 필요하다. 각 짝에서 한 점씩 고르면 어떤 조합이든 두 위반이 모두 사라진다.";
  const answer = deletionAnswer(choices);
  return {
    parameters: { points },
    branch: shared ? "같은 점을 포함한 두 위반" : "서로 겹치지 않는 두 위반",
    content: deletionQuestion.print(...points.flat()),
    figureSpec: scatter(points),
    answer,
    steps: [
      `가로좌표 ${list(xs)} 순서로 놓으면 세로좌표는 ${list(ys)}이다. 가로좌표가 앞선 점의 세로좌표가 뒤 점의 세로좌표보다 작지 않은 짝이 하나라도 남으면 조건을 만족할 수 없다.`,
      shared
        ? `세 점의 세로좌표 ${list(ys.slice(at, at + 3))} 중 맨 앞 값이 뒤의 두 값보다 크다. 세 점의 앞에 다른 점이 있으면 그 값은 세 값보다 모두 작고 뒤에 있는 값은 세 값보다 모두 크다. 뒤의 두 값과 나머지 점도 각각 증가하므로 문제가 되는 두 짝의 가로좌표는 ${conflictLabel}이다.`
        : `가로좌표 ${conflictLabel}로 짝지은 두 곳에서는 세로좌표가 각각 $${ys[at]}>${ys[at + 1]}$, $${ys[at + 3]}>${ys[at + 4]}$로 내려간다. 각 두 점을 한 묶음으로 보면 앞 묶음의 모든 값이 뒤 묶음의 모든 값보다 작고, 나머지 점들도 묶음 사이에서 크기 순서에 맞으므로 이 두 짝만 위반한다.`,
      argument,
      "원래 순서를 유지하고 위반이던 짝을 모두 없앴으므로 남은 점을 가로좌표 순서대로 읽으면 세로좌표는 계속 커진다.",
      answer,
    ],
    methods: [
      mark(
        `가로좌표 순서로 세로좌표를 비교해 위반하는 짝 ${conflictLabel}을 빠짐없이 찾는다.`,
        "조건에 어긋나는 짝 하나를 올바르게 찾는다.",
        "가로좌표 순서대로 비교표를 만들어 두 위반을 확인한다.",
        "세로좌표가 내려간 앞뒤 두 점을 모두 빼야 한다고 판단한다.",
      ),
      mark(
        `두 위반을 동시에 없애기 위한 최소 개수가 $${choices[0].length}$개임을 증명하고 가능한 집합 ${sets(choices)}을 모두 구한다.`,
        "가능한 한 가지 제거 방법과 남은 점의 증가 순서를 확인한다.",
        "한 점 제거부터 시험해 가장 작은 제거 개수에서 가능한 방법을 모두 확인한다.",
        "최소 개수를 만족하지 않는 제거 방법도 답에 넣는다.",
      ),
    ],
  };
}

const deletions: ReasoningCase[] = [];
for (const first of [1, 2, 3])
  for (const stride of [1, 2])
    for (const low of [2, 5])
      for (const shared of [true, false])
        deletions.push(deletionCase(first, stride, low, shared));

export const scatterMinimumDeletion = layer({
  id: "reasoning-m3-scatter-minimum-deletion",
  section,
  title: "산점도에서 증가 순서를 만들기 위한 최소 관측 제거",
  difficulty: "심화중",
  insight:
    "가로좌표 순서를 위반하는 두 짝을 찾고, 공통점을 갖는지에 따라 최소 삭제와 가능한 모든 집합을 구한다.",
  cases: deletions,
  solve: (text, figure) => checkDeletion(text, figure).answer,
  methodEvidence: (text) => checkDeletion(text).facts,
});

const stripQuestion = prompt(
  `산점도의 점은 $${pointSlots(5)}$이다. 기울기가 $1$ 또는 $2$인 직선 $y=ax+b$를 고르되 $b$는 정수로 한다. 각 점에서 같은 가로좌표를 갖는 직선 위의 점까지 세로 방향으로 잰 거리 중 가장 큰 값을 구한다. 이 가장 큰 값이 가질 수 있는 최솟값과, 그때 가능한 직선의 식을 모두 구하시오.`,
);

function lines(options: Point[]) {
  return options
    .map(
      ([a, b]) => `$y=${a === 1 ? "" : a}x${b < 0 ? b : b > 0 ? "+" + b : ""}$`,
    )
    .join(", ");
}

function stripAnswer(radius: number, options: Point[]) {
  return `세로 거리의 최댓값은 최소 $${radius}$이고 이때의 직선은 ${lines(options)}이다.`;
}

function checkStrip(text: string, figure?: Figure) {
  const points = readPoints(stripQuestion.read(text), figure);
  const candidates: { line: Point; radius: number }[] = [];
  const smallB = -2 * Math.max(...points.map(([x]) => x));
  const largeB = Math.max(...points.map(([, y]) => y));
  // Outside these bounds moving b toward the data strictly improves all distances.
  for (const a of [1, 2])
    for (let b = smallB; b <= largeB; b++) {
      const radius = Math.max(
        ...points.map(([x, y]) => Math.abs(y - (a * x + b))),
      );
      candidates.push({ line: [a, b], radius });
    }
  const radius = Math.min(...candidates.map((row) => row.radius));
  const possible = candidates
    .filter((row) => row.radius === radius)
    .map((row) => row.line);
  const best = [1, 2].map((a) =>
    Math.min(
      ...candidates
        .filter(({ line }) => line[0] === a)
        .map((row) => row.radius),
    ),
  );
  return {
    answer: stripAnswer(radius, possible),
    facts: [
      best.map((value, i) => `$a=${i + 1}$일 때 $${value}$`),
      [lines(possible)],
    ],
  };
}

type StripKind = "integerCenter" | "halfCenter" | "sameWidth";

function stripCase(
  start: number,
  offset: number,
  shift: number,
  kind: StripKind,
): ReasoningCase {
  const points: Point[] = Array.from({ length: 5 }, (_, i) => {
    const x = start + 2 * i;
    if (kind === "sameWidth")
      return [x, offset + 3 * i + [0, -1, -1, shift - 1, 0][i]];
    const bump = kind === "integerCenter" ? 2 : 3;
    return [x, (shift + 1) * x + offset + (i === 2 ? bump : 0)];
  });
  const perSlope = [1, 2].map((a) => {
    const intercepts = points.map(([x, y]) => y - a * x);
    const min = Math.min(...intercepts),
      max = Math.max(...intercepts);
    const width = Math.ceil((max - min) / 2);
    const low = max - width,
      high = min + width;
    return { a, intercepts, min, max, width, low, high };
  });
  const radius = Math.min(...perSlope.map(({ width }) => width));
  const choices: Point[] = perSlope
    .filter(({ width }) => width === radius)
    .flatMap(({ a, low, high }) =>
      Array.from({ length: high - low + 1 }, (_, i): Point => [a, low + i]),
    );
  const answer = stripAnswer(radius, choices);
  const comparison = perSlope
    .map(({ a, width }) => `$a=${a}$일 때 $${width}$`)
    .join(", ");
  return {
    parameters: { points },
    branch: {
      integerCenter: "한 기울기와 정수 중앙값 하나",
      halfCenter: "한 기울기에서 양옆 정수 둘",
      sameWidth: "두 기울기가 같은 최소 거리",
    }[kind],
    content: stripQuestion.print(...points.flat()),
    figureSpec: scatter(points),
    answer,
    steps: [
      m`점 $(x,y)$의 세로 거리는 $|y-(ax+b)|=|(y-ax)-b|$이다. 기울기 $a$를 정하고 $y-ax$의 최솟값을 $L$, 최댓값을 $U$라 하면 나머지 값은 모두 그 사이에 있다. 따라서 가장 먼 점의 거리는 $L$, $U$와 $b$ 사이의 두 거리 중 큰 값이다.`,
      m`최대 거리를 $r$ 이하로 만들려면 $b$가 두 끝값에서 모두 $r$ 이하만큼 떨어져야 하므로 $U-r\le b\le L+r$여야 한다. 따라서 $2r\ge U-L$이다. 거리는 모두 정수이므로 가능한 최소 $r$은 이 부등식을 만족하는 가장 작은 정수이다.`,
      ...perSlope.map(
        ({ a, intercepts, min, max, width, low, high }) =>
          m`$a=${a}$이면 $y-ax$는 ${list(intercepts)}이다. 그러므로 $U-L=${max}-(${min})=${max - min}$이고, 가능한 최소 거리는 $${width}$이다. 이 거리에서 $b$의 범위는 $${max}-${width}\le b\le ${min}+${width}$, 즉 $${low}\le b\le ${high}$이다.`,
      ),
      `두 기울기별 최소 거리는 각각 ${comparison}이다. 이 중 $${radius}$를 얻는 기울기에 대해서만 위 범위에 있는 정수 절편을 모두 고른다. ${answer}`,
    ],
    methods: [
      mark(
        `세로 거리의 최댓값을 양 끝의 $y-ax$만으로 비교해 최소 거리가 ${comparison}임을 구한다.`,
        "한 기울기에서 편차에 해당하는 값과 가능한 최소 거리를 올바르게 구한다.",
        "기울기마다 위아래 경계선 사이의 세로 간격과 정수 절편을 직접 비교한다.",
        "세로 거리의 평균이나 점에서 직선에 내린 수선의 길이를 계산한다.",
      ),
      mark(
        `두 기울기를 비교해 최소 거리 $${radius}$를 만들고 그때 가능한 모든 직선 ${lines(choices)}을 구한다.`,
        "최소 거리를 올바르게 구하거나 가능한 직선을 하나 확인한다.",
        "각 기울기에서 가장 먼 점까지의 거리를 직접 구해 후보 직선을 확인한다.",
        "두 기울기의 최소 거리가 같을 때 한 기울기의 직선만 답한다.",
      ),
    ],
  };
}

const strips: ReasoningCase[] = [];
for (const start of [1, 2, 3])
  for (const offset of [3, 5])
    for (const shift of [0, 1])
      for (const kind of ["integerCenter", "halfCenter", "sameWidth"] as const)
        strips.push(stripCase(start, offset, shift, kind));

export const scatterMinimumStrip = layer({
  id: "reasoning-m3-scatter-minimum-strip",
  section,
  title: "산점도에서 가장 먼 점의 세로 거리를 최소로 만드는 직선",
  difficulty: "심화상",
  insight:
    "기울기마다 끝 편차로 세로 거리의 하한을 정하고 정수 절편 및 두 기울기의 동률까지 판정한다.",
  cases: strips,
  solve: (text, figure) => checkStrip(text, figure).answer,
  methodEvidence: (text) => checkStrip(text).facts,
});

export const m3ScatterFamilies = [scatterMinimumDeletion, scatterMinimumStrip];
