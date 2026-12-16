import { stableStringify } from "../../../identity";
import { mark, requireCondition, variants } from "../foundations/shared";
import { response } from "../lessons/shared";
import { roman, segment } from "../m2Plane/common";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";
import { readGivens } from "./readGivens";

const firstNames = "ABCDEF";
const secondNames = "GHIJKL";
const [D, I, C, E, H, J, A, F, G] = [
  "D",
  "I",
  "C",
  "E",
  "H",
  "J",
  "A",
  "F",
  "G",
].map(roman);
const [CD, DE, BC, EF, HI, IJ, GH] = [
  "CD",
  "DE",
  "BC",
  "EF",
  "HI",
  "IJ",
  "GH",
].map(segment);

function prompt(
  notchAcross: number,
  notchUp: number,
  side: number,
  top: number,
  before: number,
  after: number,
) {
  return `그림의 두 육각형은 서로 닮은 도형이다. 그림은 두 도형의 실제 크기를 나타내지 않는다. 각 도형에는 안으로 들어간 꼭짓점이 하나씩 있고 나머지 내각은 모두 직각이다. 선분 $${CD}$, $${DE}$, $${BC}$, $${EF}$의 길이는 각각 $${notchAcross}$, $${notchUp}$, $${side}$, $${top}$ 센티미터이다. 선분 $${HI}$와 $${IJ}$의 길이는 각각 $${before}$, $${after}$ 센티미터이다. 첫째 도형의 $${A}$에서 $${F}$까지에 대응하는 둘째 도형의 꼭짓점을 차례로 쓰고, 첫째 도형과 둘째 도형의 닮음비와 선분 $${GH}$의 길이를 구하시오. 꼭짓점의 순서를 그렇게 정한 이유를 설명하시오.`;
}

type Position = readonly [number, number];

function figure(
  across: number,
  up: number,
  side: number,
  top: number,
  reversed: boolean,
) {
  const width = across + top;
  const height = up + side;
  const factor = 150 / Math.max(width, height);
  const corners: Position[] = [
    [0, height],
    [width, height],
    [width, up],
    [top, up],
    [top, 0],
    [0, 0],
  ];
  const first = corners.map(([x, y]): Position => [x * factor, y * factor]);
  const secondIndices = reversed ? [5, 4, 3, 2, 1, 0] : [1, 2, 3, 4, 5, 0];
  const second = secondIndices.map((index): Position => {
    const [x, y] = first[index];
    return [202 + y, reversed ? x : width * factor - x];
  });
  const names = firstNames + secondNames;
  const firstOffsets: Position[] = [
    [-12, 9],
    [12, 9],
    [12, -8],
    [10, -10],
    [11, -8],
    [-12, -8],
  ];
  const secondOffsets = secondIndices.map((index): Position => {
    const [dx, dy] = firstOffsets[index];
    return [dy, reversed ? dx : -dx];
  });
  const offsets = [...firstOffsets, ...secondOffsets];
  const edges = [firstNames, secondNames].flatMap((polygon) =>
    [...polygon].map((letter, i) => [
      letter,
      polygon[(i + 1) % polygon.length],
    ]),
  );
  return {
    version: 2,
    style: { padding: 20, font_size: 16 },
    points: Object.fromEntries(
      [...names].map((name, i) => [name, [...first, ...second][i]]),
    ),
    labels: Object.fromEntries(
      [...names].map((name, i) => [
        name,
        { text: name, dx: offsets[i][0], dy: offsets[i][1] },
      ]),
    ),
    segments: Object.fromEntries(edges.map(([a, b]) => [a + b, [a, b]])),
  };
}

function printOrder(order: string) {
  return [...order].map((label) => `$${roman(label)}$`).join(", ");
}

function answerFor(order: string, scale: number, length: number) {
  return `대응하는 꼭짓점은 차례로 ${printOrder(order)}이다. 닮음비는 $1:${scale}$이고 선분 $${GH}$의 길이는 $${length}$ 센티미터이다.`;
}

function make(
  across: number,
  up: number,
  side: number,
  top: number,
  scale: number,
  reversed: boolean,
) {
  const [before, after] = (reversed ? [up, across] : [across, up]).map(
    (length) => length * scale,
  );
  const order = reversed ? "LKJIHG" : "LGHIJK";
  const sourceSide = reversed ? EF : BC;
  const sourceLength = reversed ? top : side;
  const length = sourceLength * scale;
  const answer = answerFor(order, scale, length);
  return {
    parameters: { across, up, side, top, before, after },
    branch: reversed ? "반대 순서로 대응" : "같은 순서로 대응",
    content: reasoningJosa(prompt(across, up, side, top, before, after)),
    figureSpec: figure(across, up, side, top, reversed),
    ...response(
      answer,
      "두 육각형의 대응은 각과 변이 둘레에서 놓인 순서를 함께 보아야 한다.",
      mark(
        `안으로 들어간 꼭짓점의 내각은 $180^\\circ$보다 크다. 닮은 두 도형에서 대응각의 크기는 같으므로 첫째 도형의 $${D}$는 둘째 도형의 $${I}$와 대응한다. 이 꼭짓점 양쪽의 변 $${CD}$, $${DE}$는 $${HI}$, $${IJ}$와 어느 한 순서로 대응해야 한다.`,
        `그림에서 안으로 들어간 꼭짓점 $${D}$와 $${I}$를 찾았다.`,
        "오목한 꼭짓점은 도형을 확대하거나 줄이고 뒤집어도 서로 포개져야 한다고 설명해도 된다.",
        "직각끼리만 아무 순서로 짝지어 안으로 들어간 꼭짓점의 대응을 놓쳤다.",
      ),
      mark(
        `닮은 도형에서는 같은 비로 변의 길이가 바뀌므로 안으로 들어간 꼭짓점에 닿는 두 변 중 짧은 쪽끼리, 긴 쪽끼리 대응한다. 길이가 각각 $${across}$, $${up}$인 $${CD}$와 $${DE}$는 길이가 각각 $${reversed ? after : before}$, $${reversed ? before : after}$인 $${reversed ? IJ : HI}$와 $${reversed ? HI : IJ}$에 대응한다. 따라서 $${C}$는 $${reversed ? J : H}$와, $${E}$는 $${reversed ? H : J}$와 대응한다. $${D}$와 $${I}$의 대응에서 이 방향으로 둘레를 따라가면 대응 순서는 ${printOrder(order)}로 하나로 정해진다.`,
        "오목한 꼭짓점 옆의 짧은 변끼리 올바르게 대응시켰다.",
        "가능한 두 짝의 길이 비를 각각 비교하고, 양쪽 비가 같은 짝만 남겨도 된다.",
        "꼭짓점의 알파벳 순서가 같다고 보고 오목한 꼭짓점에 닿는 긴 변과 짧은 변을 서로 대응시켰다.",
      ),
      mark(
        `선분 $${CD}$의 길이가 $${across}$ 센티미터이고 그 대응변의 길이가 $${across * scale}$ 센티미터이므로 닮음비는 $${across}:${across * scale}=1:${scale}$이다. $${G}$와 $${H}$에 대응하는 두 꼭짓점을 찾으면 $${GH}$에 대응하는 변은 $${sourceSide}$이다. 따라서 $${GH}$의 길이는 $${sourceLength}\\times ${scale}=${length}$ 센티미터이다.`,
        `대응하는 한 쌍의 길이에서 닮음비를 구했거나 $${GH}$에 대응하는 변을 찾았다.`,
        "안으로 들어간 꼭짓점에 닿는 나머지 한 변의 길이 비로 같은 닮음비를 구해도 된다.",
        "첫째 도형에서 둘째 도형으로 갈 때 배율을 곱하는 대신 나누었다.",
      ),
      answer,
    ),
  };
}

function inspect(content: string, spec?: Record<string, unknown>) {
  const [across, up, side, top, before, after] = readGivens(content, prompt);
  requireCondition(
    [across, up, side, top, before, after].every((value) => value > 0) &&
      across !== up,
  );
  // All possible correspondences must preserve both polygon adjacency and
  // the unique non-right angle. Enumerate the dihedral orders before using the lengths.
  const proposals = [...secondNames].flatMap((_, start) =>
    [1, -1].map((direction) =>
      [...firstNames]
        .map((_, i) => secondNames[(start + direction * i + 6) % 6])
        .join(""),
    ),
  );
  const edgeLengths = new Map([
    ["HI", before],
    ["IJ", after],
  ]);
  const choices = proposals.filter((order) => {
    if (order[3] !== "I") return false;
    const first = edgeLengths.get([order[2], order[3]].sort().join(""));
    const second = edgeLengths.get([order[3], order[4]].sort().join(""));
    return (
      first !== undefined &&
      second !== undefined &&
      first * up === second * across
    );
  });
  requireCondition(choices.length === 1);
  const [order] = choices;
  const reversed = order[2] === "J";
  requireCondition(
    stableStringify(spec) ===
      stableStringify(figure(across, up, side, top, reversed)),
  );
  const scale =
    (edgeLengths.get([order[2], "I"].sort().join("")) ?? 0) / across;
  requireCondition(Number.isSafeInteger(scale) && scale > 1);
  const boundary = [top + across, side, across, up, top, side + up];
  const lengths = new Map(
    [...order].map((label, i) => [
      [label, order[(i + 1) % 6]].sort().join(""),
      boundary[i],
    ]),
  );
  const known = lengths.get("GH");
  requireCondition(known !== undefined);
  const length = known * scale;
  return {
    answer: answerFor(order, scale, length),
    methods: [
      ["대응각", "안으로 들어간 꼭짓점"],
      [printOrder(order), "짧은 쪽끼리"],
      [`=1:${scale}$`, `$${known}\\times ${scale}=${length}$`],
    ],
  };
}

export const similarityNotchCorrespondence: ReasoningFamily = {
  id: "reasoning-m2-lower-similarity-notch-correspondence",
  grade: "중2",
  section: "닮은 도형",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-06-01-c2", "m1-06-01-c3"],
  geometryPoints: "ABCDEFGHIJKL",
  title: "안으로 들어간 꼭짓점에서 닮음의 대응 순서 찾기",
  insight:
    "하나뿐인 오목한 각이 출발점을 정한다. 두 이웃변의 길이 순서로 둘레를 어느 방향으로 따라갈지 확정한 뒤, 떨어진 변의 길이에 닮음비를 적용한다.",
  cases: variants((i, reversed) =>
    make(3 + i, 6 + 2 * i, 4 + i, 7 + (i % 3), 2 + (i % 4), reversed),
  ),
  solve: (content, spec) => inspect(content, spec).answer,
  methodEvidence: (content, spec) => inspect(content, spec).methods,
};
