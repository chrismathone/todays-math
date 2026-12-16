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

const leftNames = ["AB", "BC", "CD"];
const rightNames = ["PQ", "QR", "RS"];
const left = leftNames.map(s);
const right = rightNames.map(s);

function prompt(
  a: number,
  b: number,
  c: number,
  p: number,
  q: number,
  r: number,
) {
  return tex`네 평행선은 그림의 왼쪽 직선과 ${["A", "B", "C", "D"].map(point).join(", ")}에서, 오른쪽 직선과 ${["P", "Q", "R", "S"].map(point).join(", ")}에서 각각 이 순서로 만난다. ${left.map(m).join(", ")}의 실제 길이는 각각 ${m(a)}, ${m(b)}, ${m(c)}이다. ${right.map(m).join(", ")}의 길이 기록은 각각 ${m(p)}, ${m(q)}, ${m(r)}인데, 이 세 기록 중 정확히 한 개만 실제 길이와 다르다. 어느 선분의 기록이 잘못되었는지 밝히고 그 선분의 실제 길이를 구하시오.`;
}

function figure(gaps: number[]) {
  const [a, b, c] = gaps;
  const heights = [0, a, a + b, a + b + c].map((n) => (155 * n) / (a + b + c));
  const rows = heights.map((y, i) => {
    const l = "ABCD"[i];
    const r = "PQRS"[i];
    return {
      points: { [l]: [12, y], [r]: [160 + (3 * y) / 4, y] },
      labels: {
        [l]: { text: l, dx: -10, dy: i === 3 ? 11 : -10 },
        [r]: { text: r, dx: 10, dy: i === 3 ? 11 : -10 },
      },
      segments: { [`rail${i}`]: [l, r] },
    };
  });
  return {
    version: 2,
    style: { padding: 23, font_size: 17 },
    points: Object.assign({}, ...rows.map((row) => row.points)),
    labels: Object.assign({}, ...rows.map((row) => row.labels)),
    segments: {
      ...Object.assign({}, ...rows.map((row) => row.segments)),
      AD: ["A", "D"],
      PS: ["P", "S"],
    },
  };
}

function conclusion(index: number, value: string | number) {
  return tex`잘못된 기록은 ${m(right[index])}이고, 실제 길이는 ${m(value)}이다.`;
}

function build(
  a: number,
  b: number,
  c: number,
  wrong: number,
  error: number,
): ReasoningCase {
  const heights = [a, b, c];
  const exact = heights.map((h) => h * 5);
  const given = heights.map((h) => h * 4);
  const reported = exact.map((n, i) => (i === wrong ? n + error : n));
  const correct = [0, 1, 2].filter((i) => i !== wrong);
  const invariant = tex`평행선 사이에 끼인 길이는 두 직선에서 대응하여 일정한 비를 이룬다. 오른쪽 길이를 왼쪽의 대응 길이로 나눈 세 값은 실제 길이를 사용하면 모두 같다.`;
  const comparisons = tex`기록값을 대응하는 실제 왼쪽 길이로 나누면 ${reported.map((n, i) => m(tex`${frac(n, given[i])}`)).join(", ")}이다. ${correct.map((i) => m(right[i])).join("와 ")}의 기록에서 얻은 두 몫이 모두 ${m(frac(5, 4))}이다. 하나만 틀렸으므로 같게 나온 두 몫이 실제 비이고, 다른 몫이 나온 ${m(right[wrong])}의 기록이 틀렸다.`;
  const restore = tex`따라서 ${m(right[wrong])}의 실제 길이는 ${m(left[wrong])}의 길이에 실제 비를 곱한 ${m(tex`${given[wrong]}\times${frac(5, 4)}=${exact[wrong]}`)}이다.`;
  const answer = conclusion(wrong, exact[wrong]);
  return {
    parameters: { a, b, c, wrong, error },
    branch: rightNames[wrong],
    content: prompt(
      given[0],
      given[1],
      given[2],
      reported[0],
      reported[1],
      reported[2],
    ),
    figureSpec: figure(heights),
    answer,
    steps: [
      tex`각 선분은 양 끝점이 놓인 두 평행선이 같은 선분끼리 대응한다. 대응하는 쌍은 ${left.map((name, i) => tex`${m(name)}와 ${m(right[i])}`).join(", ")}이다.`,
      invariant,
      comparisons,
      restore,
      answer,
    ],
    methods: [
      mark(
        invariant,
        "같은 두 평행선 사이에 끼인 길이 한 쌍 이상을 올바르게 대응시켰다.",
        "왼쪽의 세 길이의 비와 오른쪽의 실제 세 길이의 비가 같음을 사용했다.",
        "두 직선의 위에서부터 잰 길이끼리 같다고 두었다.",
      ),
      mark(
        comparisons,
        "세 몫 중 둘 이상을 구했으나 어떤 몫을 기준으로 삼는지는 밝히지 못했다.",
        "크로스 곱으로 서로 맞는 두 기록을 골라 남은 기록을 찾았다.",
        "가장 큰 몫을 실제 비라고 판단했다.",
      ),
      mark(
        restore,
        "틀린 선분 이름을 밝혔거나 대응 길이에 찾은 비를 곱하는 식을 세웠다.",
        "올바른 두 기록 중 하나와 틀린 기록의 대응 쌍으로 비례식을 세워 고쳤다.",
        "다른 구간의 왼쪽 길이에 실제 비를 곱했다.",
      ),
    ],
  };
}

export const repairParallelMeasure: ReasoningFamily = {
  ...middleTwo,
  id: "reasoning-m2-phase2-repair-parallel-measure",
  section: "평행선 사이의 선분의 길이의 비",
  title: "일치하는 기록 두 개로 평행선 사이의 오기 복원",
  insight:
    "세 대응비 중 두 참값이 같은 비를 준다는 사실로 오기를 식별하고, 참인 공통 배율을 알려진 쪽의 대응 길이에 다시 적용한다.",
  geometryPoints: "ABCDPQRS",
  cases: [
    [2, 3, 4, 0, 3],
    [3, 5, 2, 1, -4],
    [5, 2, 3, 2, 2],
    [4, 3, 5, 0, -3],
    [2, 5, 4, 1, 2],
    [3, 2, 5, 2, -3],
    [5, 4, 3, 0, 4],
    [4, 2, 3, 1, -2],
    [3, 4, 2, 2, 3],
    [2, 4, 5, 0, -2],
    [5, 3, 4, 1, 3],
    [4, 5, 3, 2, -2],
  ].map(([a, b, c, wrong, error]) => build(a, b, c, wrong, error)),
  solve(content, spec) {
    const [a, b, c, p, q, r] = givens(content, prompt, 6);
    checkFigure(spec, figure([a, b, c]));
    if (p * b === q * a && p * c !== r * a)
      return conclusion(2, frac(c * p, a));
    if (p * c === r * a && p * b !== q * a)
      return conclusion(1, frac(b * p, a));
    if (q * c === r * b && p * b !== q * a)
      return conclusion(0, frac(a * q, b));
    throw Error("정확히 하나의 길이 기록이 틀려야 합니다.");
  },
  methodEvidence(content) {
    const values = printedNumbers(content);
    const ratios = values.slice(3).map((value, i) => value / values[i]);
    const wrong = ratios.findIndex(
      (ratio) => ratios.filter((other) => other === ratio).length === 1,
    );
    const correct = ratios.findIndex((_, i) => i !== wrong);
    return [
      ["일정한 비"],
      values.slice(3).map((n, i) => m(frac(n, values[i]))),
      [tex`=${frac(values[wrong] * values[correct + 3], values[correct])}$`],
    ];
  },
};
