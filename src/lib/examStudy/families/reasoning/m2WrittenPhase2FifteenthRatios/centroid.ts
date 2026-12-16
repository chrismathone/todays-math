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

const [A, B, G, X, Y] = [..."ABGXY"].map(point);
const [ad, be, ag, bg, ax, by] = ["AD", "BE", "AG", "BG", "AX", "BY"].map(s);
const abc = m(tri("ABC"));

function centroidFigure(first: number, second: number, sum: number) {
  const scale = 340 / Math.max(first, second);
  const a = (scale * first) / 3;
  const b = (scale * second) / 3;
  const remain = 1 - (3 * sum) / (2 * (first + second));
  return {
    version: 2,
    style: { padding: 21, font_size: 16 },
    points: {
      A: [0, -2 * a],
      B: [-2 * b, 0],
      C: [2 * b, 2 * a],
      D: [0, a],
      E: [b, 0],
      G: [0, 0],
      X: { x: 0, y: -2 * a * remain, dot: true },
      Y: { x: -2 * b * remain, y: 0, dot: true },
    },
    labels: {
      A: { text: "A", dx: 0, dy: -14 },
      B: { text: "B", dx: -11, dy: 6 },
      C: { text: "C", dx: 12, dy: 6 },
      D: { text: "D", dx: 0, dy: 13 },
      E: { text: "E", dx: 12, dy: -4 },
      G: { text: "G", dx: 13, dy: 7 },
      X: { text: "X", dx: 11, dy: -1 },
      Y: { text: "Y", dx: 0, dy: -17 },
    },
    segments: {
      AB: ["A", "B"],
      AC: ["A", "C"],
      BC: ["B", "C"],
      AD: ["A", "D"],
      BE: ["B", "E"],
    },
  };
}

const prompt = (first: number, second: number, sum: number) =>
  tex`${abc}에서 두 중선 ${m(ad)}와 ${m(be)}의 교점을 ${G}라 한다. 선분 ${m(ag)}와 ${m(bg)}의 내부에서 각각 점 ${X}, ${Y}를 잡아 ${m(tri("ABX"))}와 ${m(tri("ABY"))}의 넓이가 같게 했다. ${m(ad)}와 ${m(be)}의 길이는 각각 ${m(first)}, ${m(second)}이고 ${m(ax)}와 ${m(by)}의 길이의 합은 ${m(sum)}이다. 이때, 두 넓이가 같다는 조건을 이용하여 ${m(ax)}와 ${m(by)}의 길이를 각각 구하시오.`;

const answerOf = (left: string, right: string) =>
  tex`${m(tex`${ax}=${left}`)}, ${m(tex`${by}=${right}`)}이다.`;

function centroidCase(
  a: number,
  b: number,
  numerator: number,
  denominator: number,
): ReasoningCase {
  const first = a * 3;
  const second = b * 3;
  const sum = ((a + b) * numerator) / denominator;
  const left = frac(a * numerator, denominator);
  const right = frac(b * numerator, denominator);
  const centre = tex`두 중선의 교점 ${G}는 ${abc}의 무게중심이다. 무게중심은 중선을 꼭짓점에서부터 ${m("2:1")}로 나누므로 ${m(tex`${ag}=${2 * a}`)}이고 ${m(tex`${bg}=${2 * b}`)}이다.`;
  const shares = tex`${m(tri("ABX"))}와 ${m(tri("ABG"))}에서 ${A}에서 시작하는 선분 ${m(ax)}, ${m(ag)}를 밑변으로 잡으면 ${B}에서 그 직선까지의 높이가 같다. 따라서 두 넓이의 비는 ${m(tex`${ax}:${ag}`)}이다. 마찬가지로 ${m(tri("ABY"))}와 ${m(tri("ABG"))}에서 ${m(by)}, ${m(bg)}를 밑변으로 잡으면 ${A}에서 그 직선까지의 높이가 같다. 따라서 두 넓이의 비는 ${m(tex`${by}:${bg}`)}이다. 두 작은 삼각형의 넓이가 같으므로 ${m(tex`${ax}:${ag}=${by}:${bg}`)}이다.`;
  const split = tex`이 비례식에서 ${m(tex`${ax}:${by}=${2 * a}:${2 * b}`)}이다. 길이의 합이 ${m(sum)}이므로 ${m(ax)}는 ${m(tex`${sum}\times${frac(a, a + b)}=${left}`)}, ${m(by)}는 ${m(tex`${sum}\times${frac(b, a + b)}=${right}`)}로 정해진다. 각각 ${m(ag)}, ${m(bg)}보다 짧은 양수이므로 두 내부점에서 실제로 같은 넓이를 만들 수 있다.`;
  const answer = answerOf(left, right);
  return {
    parameters: { first, second, sum },
    branch: a < b ? "첫 중선이 짧을 때" : "둘째 중선이 짧을 때",
    content: prompt(first, second, sum),
    figureSpec: centroidFigure(first, second, sum),
    answer,
    steps: [
      centre,
      shares,
      split,
      tex`같은 비례식이 거꾸로 두 작은 삼각형의 넓이 비를 정하므로 이 두 길이를 쓰면 두 넓이는 서로 같다.`,
      answer,
    ],
    methods: [
      mark(
        centre,
        "두 중선의 교점이 무게중심임을 밝히고 분할비의 방향을 썼거나 길이 하나를 구했다.",
        "꼭짓점에서 무게중심까지가 중선의 삼분의 이라는 성질을 이용했다.",
        "꼭짓점에서 무게중심까지를 중선의 삼분의 일로 보았다.",
      ),
      mark(
        shares,
        "높이가 같은 삼각형 한 쌍에서 밑변 길이와 넓이의 비를 연결했다.",
        "같은 밑변을 두고 높이의 비가 각 중선 위의 길이 비와 같음을 증명했다.",
        "서로 다른 직선에서 잰 높이가 같다고 가정했다.",
      ),
      mark(
        split,
        "두 길이의 비를 정확히 구했거나 그 비로 한 길이를 구했다.",
        "두 넓이의 공통 비율을 미지수로 놓고 길이의 합 조건에서 답을 구했다.",
        "두 넓이가 같으므로 두 선분의 길이도 같다고 판단했다.",
      ),
    ],
  };
}

function printed(content: string, figure?: Record<string, unknown>) {
  const [first, second, sum] = givens(content, prompt, 3);
  if (3 * sum >= 2 * (first + second))
    throw Error("두 점이 중선의 내부에 놓이지 않습니다.");
  checkFigure(figure, centroidFigure(first, second, sum));
  return { first, second, sum };
}

export const centroidEqualAreas: ReasoningFamily = {
  ...middleTwo,
  section: "삼각형의 무게중심",
  id: "reasoning-m2-phase2-centroid-equal-area-splits",
  geometryPoints: "ABCDEGXY",
  title: "두 중선 위에서 같은 넓이를 만드는 길이 찾기",
  insight:
    "서로 다른 두 중선 위의 길이를 공통 기준 삼각형과 비교한 넓이 비로 연결한다. 무게중심이 나눈 길이의 비를 이용해 주어진 합을 나눈다.",
  prerequisites: ["m2-05-02-c2"],
  cases: [
    [6, 9, 1, 1],
    [8, 6, 1, 1],
    [9, 12, 4, 3],
    [10, 8, 1, 1],
    [6, 12, 2, 3],
    [10, 6, 5, 4],
    [8, 12, 6, 5],
    [12, 9, 1, 1],
    [8, 10, 4, 3],
    [12, 8, 4, 5],
    [10, 14, 1, 1],
    [14, 10, 4, 3],
  ].map(([a, b, top, bottom]) => centroidCase(a, b, top, bottom)),
  solve(content, figure) {
    const { first, second, sum } = printed(content, figure);
    return answerOf(
      frac(first * sum, first + second),
      frac(second * sum, first + second),
    );
  },
  methodEvidence(content, figure) {
    const { first, second, sum } = printed(content, figure);
    return [
      [tex`${ag}=${(2 * first) / 3}`, tex`${bg}=${(2 * second) / 3}`],
      [tex`${ax}:${ag}=${by}:${bg}`],
      [
        tex`${ax}:${by}=${(2 * first) / 3}:${(2 * second) / 3}`,
        tex`=${frac(first * sum, first + second)}`,
        tex`=${frac(second * sum, first + second)}`,
      ],
    ];
  },
};
