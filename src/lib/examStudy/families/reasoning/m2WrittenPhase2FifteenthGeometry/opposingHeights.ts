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
  tri,
} from "../m2WrittenPhase2ThirteenthSimilarity/common";

const [E, F] = ["E", "F"].map(point);
const [ab, cd, ef] = ["AB", "CD", "EF"].map(s);
const abe = m(tri("ABE"));
const cdf = m(tri("CDF"));
const cm = tex`\,\mathrm{cm}`;
const sq = tex`\,\mathrm{cm}^{2}`;

function prompt(top: number, bottom: number, height: number, sum: number) {
  return tex`그림의 사다리꼴 ${point("ABCD")}에서 ${m(tex`${ab}\parallel${ef}\parallel${cd}`)}이고, 점 ${E}, ${F}는 각각 변 ${m(s("AD"))}, ${m(s("BC"))}의 내부에 있다. 두 밑변 ${m(ab)}, ${m(cd)}의 길이는 각각 ${m(top)}, ${m(bottom)} 센티미터이고 두 밑변 사이의 거리는 ${m(height)} 센티미터이다. ${abe}와 ${cdf}의 넓이의 합은 ${m(sum)} 제곱센티미터이다. ${m(ab)}와 ${m(ef)} 사이의 거리 및 ${abe}의 넓이를 구하고 풀이를 쓰시오.`;
}

function figure(top: number, bottom: number, height: number, upper: number) {
  const proportion = upper / height;
  return {
    version: 2,
    style: { padding: 24, font_size: 17 },
    points: {
      A: [45, 0],
      B: [45 + top * 10, 0],
      C: [bottom * 10, 155],
      D: [0, 155],
      E: [45 * (1 - proportion), 155 * proportion],
      F: [
        (45 + top * 10) * (1 - proportion) + bottom * 10 * proportion,
        155 * proportion,
      ],
    },
    labels: {
      A: { text: "A", dx: -8, dy: -11 },
      B: { text: "B", dx: 7, dy: -11 },
      C: { text: "C", dx: 8, dy: 12 },
      D: { text: "D", dx: -8, dy: 12 },
      E: { text: "E", dx: -13, dy: 0 },
      F: { text: "F", dx: 13, dy: 0 },
    },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      DA: ["D", "A"],
      EF: ["E", "F"],
      BE: ["B", "E"],
      DF: ["D", "F"],
    },
  };
}

function conclusion(distance: string | number, area: string | number) {
  return tex`거리는 ${m(tex`${distance}${cm}`)}이고, ${abe}의 넓이는 ${m(tex`${area}${sq}`)}이다.`;
}

function build(
  top: number,
  bottom: number,
  upper: number,
  lower: number,
): ReasoningCase {
  const height = upper + lower;
  const sum = (top * upper + bottom * lower) / 2;
  const area = (top * upper) / 2;
  const heights = tex`${m(ab)}와 ${m(ef)} 사이의 거리를 ${m("x")} 센티미터라 하면 두 밑변 사이의 거리가 ${m(height)} 센티미터이므로 ${m(ef)}와 ${m(cd)} 사이의 거리는 ${m(tex`${height}-x`)} 센티미터이다. 이 두 거리가 각각 ${abe}와 ${cdf}의 높이이다.`;
  const areas = tex`두 삼각형의 넓이 공식을 더하고 양변을 두 배 하면 ${m(tex`${top}x+${bottom}(${height}-x)=${2 * sum}`)}이다.`;
  const result = tex`식을 정리하면 ${m(tex`(${top}-${bottom})x=${2 * sum}-${bottom * height}`)}이므로 ${m(tex`x=${upper}`)}이다. 이를 ${abe}의 넓이 공식에 넣으면 ${m(tex`${top}\times${upper}\div 2=${area}`)} 제곱센티미터이다.`;
  const answer = conclusion(upper, area);
  return {
    parameters: { top, bottom, upper, lower },
    branch: top > bottom ? "윗변이 더 긴 사다리꼴" : "아랫변이 더 긴 사다리꼴",
    content: prompt(top, bottom, height, sum),
    answer,
    figureSpec: figure(top, bottom, height, upper),
    steps: [
      tex`${m(ab)}와 ${m(cd)}에 수직인 한 직선은 세 평행선을 차례로 지나므로 두 높이의 합은 사다리꼴의 높이와 같다.`,
      heights,
      areas,
      result,
      answer,
    ],
    methods: [
      mark(
        heights,
        "두 삼각형의 높이 중 하나를 두 평행선 사이의 거리로 올바르게 잡았다.",
        "두 높이를 각각 문자로 놓고 합을 식으로 나타냈다.",
        "빗변인 옆변을 높이로 삼았다.",
      ),
      mark(
        areas,
        "두 삼각형 중 하나의 넓이를 알맞은 밑변과 높이로 나타냈다.",
        "두 높이를 그대로 두고 넓이의 합 식과 높이의 합 식을 함께 사용했다.",
        "밑변의 합과 높이의 합을 바로 곱했다.",
      ),
      mark(
        result,
        "높이를 구했거나 앞에서 구한 높이를 넓이 공식에 바르게 대입했다.",
        "아랫부분의 높이와 넓이를 먼저 구하고 전체에서 각각 뺐다.",
        "구한 높이 대신 사다리꼴 전체 높이를 넓이 공식에 사용했다.",
      ),
    ],
  };
}

export const opposingTriangleHeights: ReasoningFamily = {
  ...middleTwo,
  id: "reasoning-m2-phase2-opposing-triangle-heights",
  section: "평행선과 삼각형의 넓이",
  title: "두 삼각형의 넓이 합에서 높이 나누기",
  insight:
    "세 평행선 사이의 두 높이는 합이 일정하지만 서로 다른 밑변에 곱해진다. 넓이의 합과 높이의 합을 함께 써서 각각의 높이를 복원한다.",
  prerequisites: ["m2-05-08-c1"],
  geometryPoints: "ABCDEF",
  cases: [
    [12, 20, 5, 8],
    [22, 14, 8, 6],
    [10, 18, 9, 6],
    [24, 16, 7, 11],
    [14, 22, 7, 9],
    [20, 10, 9, 10],
    [16, 24, 10, 7],
    [26, 18, 9, 7],
    [12, 24, 5, 11],
    [24, 12, 11, 8],
    [18, 26, 7, 10],
    [22, 16, 11, 6],
  ].map(([top, bottom, upper, lower]) => build(top, bottom, upper, lower)),
  solve(content, spec) {
    const [top, bottom, height, sum] = givens(content, prompt, 4);
    const lower = (2 * sum - top * height) / (bottom - top);
    const upper = height - lower;
    if (!Number.isInteger(upper) || upper <= 0 || lower <= 0)
      throw Error("두 삼각형의 높이 조건이 잘못되었습니다.");
    checkFigure(spec, figure(top, bottom, height, upper));
    return conclusion(upper, frac(top * upper, 2));
  },
  methodEvidence(content) {
    const [top, bottom, height, sum] = printedNumbers(content);
    const upper = height - (2 * sum - top * height) / (bottom - top);
    return [
      [m(tex`${height}-x`)],
      [tex`=${2 * sum}$`],
      [m(tex`x=${upper}`), tex`=${(top * upper) / 2}$`],
    ];
  },
};
