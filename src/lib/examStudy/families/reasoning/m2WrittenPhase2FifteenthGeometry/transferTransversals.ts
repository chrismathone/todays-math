import { printedNumbers } from "./printedNumbers";
import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  checkFigure,
  frac,
  givens,
  m,
  mark,
  middleTwo,
  point,
  s,
  tex,
} from "../m2WrittenPhase2ThirteenthSimilarity/common";

const [ab, bc, de, ef, gh, hi, aj, cj] = [
  "AB",
  "BC",
  "DE",
  "EF",
  "GH",
  "HI",
  "AJ",
  "CJ",
].map(s);
const gi = s("GI");

function prompt(
  first: number,
  left: number,
  middleLow: number,
  middleHigh: number,
  right: number,
  last: number,
) {
  return tex`그림의 다섯 가로선은 서로 평행하다. 왼쪽 직선은 첫째, 둘째, 셋째, 다섯째 가로선과 각각 ${point("A")}, ${point("B")}, ${point("C")}, ${point("J")}에서 만난다. 가운데 직선은 둘째부터 넷째 가로선과 차례로 ${point("D")}, ${point("E")}, ${point("F")}에서 만나고, 오른쪽 직선은 셋째부터 다섯째 가로선과 차례로 ${point("G")}, ${point("H")}, ${point("I")}에서 만난다. ${m(ab)}, ${m(bc)}, ${m(de)}, ${m(ef)}, ${m(gh)}, ${m(hi)}의 길이는 순서대로 ${m(first)}, ${m(left)}, ${m(middleLow)}, ${m(middleHigh)}, ${m(right)}, ${m(last)}이다. ${m(aj)}의 길이를 구하고 풀이를 쓰시오.`;
}

function figure(gaps: number[]) {
  const width = 455;
  const total = gaps.reduce((a, b) => a + b, 0);
  const y = [0];
  for (const gap of gaps) y.push(y[y.length - 1] + (260 * gap) / total);
  const left = (row: number) => [27 + (y[row] * 5) / 12, y[row]];
  const middle = (row: number) => [205, y[row]];
  const right = (row: number) => [369 - ((y[row] - y[2]) * 3) / 4, y[row]];
  const edges = y.map((height, i) => ({
    points: { [`L${i}`]: [0, height], [`R${i}`]: [width, height] },
    segments: { [`rail${i}`]: [`L${i}`, `R${i}`] },
  }));
  return {
    version: 2,
    style: { padding: 19, font_size: 16 },
    points: {
      ...Object.assign({}, ...edges.map((edge) => edge.points)),
      A: left(0),
      B: left(1),
      C: left(2),
      J: left(4),
      D: middle(1),
      E: middle(2),
      F: middle(3),
      G: right(2),
      H: right(3),
      I: right(4),
    },
    labels: {
      A: { text: "A", dx: -20, dy: -17 },
      B: { text: "B", dx: -20, dy: -17 },
      C: { text: "C", dx: -20, dy: -17 },
      J: { text: "J", dx: -9, dy: 11 },
      D: { text: "D", dx: 25, dy: -17 },
      E: { text: "E", dx: 25, dy: -17 },
      F: { text: "F", dx: 10, dy: 11 },
      G: { text: "G", dx: 25, dy: -17 },
      H: { text: "H", dx: 25, dy: -17 },
      I: { text: "I", dx: 10, dy: 11 },
    },
    segments: {
      ...Object.assign({}, ...edges.map((edge) => edge.segments)),
      AJ: ["A", "J"],
      DF: ["D", "F"],
      GI: ["G", "I"],
    },
  };
}

function conclusion(length: number) {
  return tex`${m(aj)}의 길이는 ${m(length)}이다.`;
}

function midpointPrompt(
  first: number,
  left: number,
  middleLow: number,
  middleHigh: number,
  rightTotal: number,
) {
  return tex`그림의 다섯 가로선은 서로 평행하다. 왼쪽 직선은 첫째, 둘째, 셋째, 다섯째 가로선과 각각 ${point("A")}, ${point("B")}, ${point("C")}, ${point("J")}에서 만난다. 가운데 직선은 둘째부터 넷째 가로선과 차례로 ${point("D")}, ${point("E")}, ${point("F")}에서 만나고, 오른쪽 직선은 셋째부터 다섯째 가로선과 차례로 ${point("G")}, ${point("H")}, ${point("I")}에서 만난다. ${point("H")}는 ${m(gi)}의 중점이다. ${m(ab)}, ${m(bc)}, ${m(de)}, ${m(ef)}, ${m(gi)}의 길이는 순서대로 ${m(first)}, ${m(left)}, ${m(middleLow)}, ${m(middleHigh)}, ${m(rightTotal)}이다. ${m(aj)}의 길이를 구하고 풀이를 쓰시오.`;
}

function build(
  first: number,
  second: number,
  third: number,
  fourth: number,
): ReasoningCase {
  const left = second * 13;
  const middleLow = second * 12;
  const middleHigh = third * 12;
  const right = third * 15;
  const last = fourth * 15;
  const lowerMiddle = (third + fourth) * 12;
  const lowerLeft = (third + fourth) * 13;
  const total = (first + second + third + fourth) * 13;
  const middleToRight = tex`가운데 직선에서 넷째와 다섯째 가로선 사이의 길이는 ${m(ef)}에 ${m(hi)}와 ${m(gh)}의 길이의 비를 곱한 값이다. 따라서 가운데 직선에서 셋째부터 다섯째 가로선까지의 길이는 ${m(tex`${middleHigh}+${middleHigh}\times${frac(last, right)}=${lowerMiddle}`)}이다.`;
  const leftToMiddle = tex`왼쪽과 가운데 직선에서 둘째와 셋째 가로선 사이의 길이는 ${m(bc)}, ${m(de)}이므로 길이의 비는 ${m(tex`${left}:${middleLow}`)}이다. 이 비는 셋째부터 다섯째 가로선까지의 길이에도 적용되므로 ${m(tex`${cj}=${lowerMiddle}\times${frac(left, middleLow)}=${lowerLeft}`)}이다.`;
  const assemble = tex`왼쪽 직선에서 점은 ${point("A")}, ${point("B")}, ${point("C")}, ${point("J")}의 순서로 놓인다. 따라서 ${m(tex`${aj}=${ab}+${bc}+${cj}=${first * 13}+${left}+${lowerLeft}=${total}`)}이다.`;
  const answer = conclusion(total);
  return {
    parameters: { first, second, third, fourth },
    branch:
      fourth > third
        ? "마지막 구간이 직전 구간보다 김"
        : "마지막 구간이 직전 구간보다 짧음",
    content: prompt(first * 13, left, middleLow, middleHigh, right, last),
    figureSpec: figure([first, second, third, fourth]),
    answer,
    steps: [
      tex`같은 평행선 사이의 길이끼리 짝지으면 가로지르는 직선 두 개 사이의 길이 비는 어느 구간에서나 일정하다. 오른쪽에서 왼쪽으로 길이를 옮기려면 각 직선과 가운데 직선에 공통으로 표시된 구간을 기준으로 삼는다.`,
      middleToRight,
      leftToMiddle,
      assemble,
      answer,
    ],
    methods: [
      mark(
        middleToRight,
        "오른쪽과 가운데 직선에서 셋째와 넷째 가로선 사이의 구간을 대응시켰다.",
        "오른쪽의 셋째부터 다섯째까지 전체를 가운데 직선의 대응 구간 길이로 환산했다.",
        "오른쪽 직선에서 서로 다른 두 구간의 길이를 합치기 전에 대응을 뒤바꾸었다.",
      ),
      mark(
        leftToMiddle,
        "왼쪽과 가운데 직선에서 둘째와 셋째 가로선 사이의 길이 비를 세웠다.",
        "두 직선 사이의 환산비를 먼저 곱하고 구간마다 적용했다.",
        "오른쪽에서 가운데로 바꾼 길이를 왼쪽 길이로 그대로 사용했다.",
      ),
      mark(
        assemble,
        "왼쪽의 셋째부터 다섯째까지와 앞의 두 길이 중 하나 이상을 더했다.",
        "왼쪽 직선의 네 이웃 구간을 각각 구해 합했다.",
        "서로 다른 직선 위에 있는 길이를 그대로 더했다.",
      ),
    ],
  };
}

function buildMidpoint(
  first: number,
  second: number,
  last: number,
): ReasoningCase {
  const old = build(first, second, last, last);
  const [left, middleLow, middleHigh, rightTotal] = [
    second * 13,
    second * 12,
    last * 12,
    2 * last * 15,
  ];
  const middleTotal = 2 * middleHigh;
  const middle = tex`${point("H")}가 ${m(gi)}의 중점이므로 ${m(tex`${gh}=${hi}=${rightTotal}\div2=${rightTotal / 2}`)}이다. 평행선 사이에서 길이의 비가 같으므로, 가운데 직선에서도 넷째 가로선의 위아래 구간 길이가 같다. 따라서 가운데 직선에서 셋째부터 다섯째까지의 길이는 ${m(tex`${middleHigh}\times2=${middleTotal}`)}이다.`;
  return {
    ...old,
    parameters: { first, second, last, midpoint: true },
    branch: "중점에서 두 구간 길이의 같음을 옮김",
    content: midpointPrompt(
      first * 13,
      left,
      middleLow,
      middleHigh,
      rightTotal,
    ),
    steps: [
      "평행선 사이의 대응하는 두 길이의 비를 옮기면 다른 직선의 두 구간 길이 관계를 알 수 있다.",
      middle,
      ...old.steps.slice(2),
    ],
    methods: [
      mark(
        middle,
        "오른쪽에서 중점 양쪽 구간이 같음을 밝히거나 가운데 직선의 두 구간 길이가 같음을 바르게 설명했다.",
        "오른쪽과 가운데의 셋째부터 넷째까지를 기준으로 비를 구한 뒤 오른쪽의 전체 길이를 가운데 길이로 환산했다.",
        "중점이 오른쪽 직선에 있으므로 다른 직선에는 같은 평행선 간격 비를 옮길 수 없다고 판단했다.",
      ),
      old.methods[1],
      old.methods[2],
    ],
  };
}

const hasMidpoint = (content: string) =>
  content.includes(tex`${point("H")}는 ${m(gi)}의 중점이다.`);

export const transferAcrossThreeTransversals: ReasoningFamily = {
  ...middleTwo,
  id: "reasoning-m2-phase2-transfer-three-transversals",
  section: "평행선 사이의 선분의 길이의 비",
  title: "공통 측정 구간을 이어 세 직선 사이 길이 옮기기",
  insight:
    "세 직선에 공통으로 잰 한 구간이 없으므로 같은 두 평행선에 끼인 구간을 쌍별로 찾아 환산비를 이어 간다.",
  geometryPoints: "ABCDEFGHIJ",
  prerequisites: ["m2-07-01-c2"],
  practiceOrder: [4, 3, 13, 10, 9, 0, 5, 8, 1, 6, 12, 11, 2, 7],
  cases: [
    ...[
      [2, 3, 2, 5],
      [3, 2, 5, 2],
      [3, 5, 3, 4],
      [4, 2, 5, 3],
      [4, 3, 2, 4],
      [2, 5, 4, 2],
      [5, 3, 2, 4],
      [3, 4, 5, 2],
      [2, 4, 3, 5],
      [4, 5, 4, 2],
      [5, 4, 2, 3],
      [5, 2, 4, 3],
    ].map(([a, b, c, d]) => build(a, b, c, d)),
    buildMidpoint(2, 3, 3),
    buildMidpoint(4, 2, 5),
  ],
  solve(content, spec) {
    if (hasMidpoint(content)) {
      const [first, left, middleLow, middleHigh] = givens(
        content,
        midpointPrompt,
        5,
      );
      checkFigure(
        spec,
        figure([(first * middleLow) / left, middleLow, middleHigh, middleHigh]),
      );
      return conclusion(first + left + (2 * middleHigh * left) / middleLow);
    }
    const [first, left, middleLow, middleHigh, right, last] = givens(
      content,
      prompt,
      6,
    );
    const commonFirst = (first * middleLow) / left;
    const commonLast = (last * middleHigh) / right;
    checkFigure(spec, figure([commonFirst, middleLow, middleHigh, commonLast]));
    return conclusion(
      first + left + ((middleHigh + commonLast) * left) / middleLow,
    );
  },
  methodEvidence(content) {
    if (hasMidpoint(content)) {
      const [first, left, middleLow, middleHigh, rightTotal] =
        printedNumbers(content);
      const combined = 2 * middleHigh;
      const leftTotal = (combined * left) / middleLow;
      return [
        [tex`=${rightTotal / 2}$`, tex`=${combined}$`],
        [m(tex`${left}:${middleLow}`), tex`=${leftTotal}$`],
        [tex`=${first + left + leftTotal}$`],
      ];
    }
    const [first, left, middleLow, middleHigh, right, last] =
      printedNumbers(content);
    const middleTotal = middleHigh + (middleHigh * last) / right;
    const leftTotal = (middleTotal * left) / middleLow;
    return [
      [tex`=${middleTotal}$`],
      [m(tex`${left}:${middleLow}`), tex`=${leftTotal}$`],
      [tex`=${first + left + leftTotal}$`],
    ];
  },
};
