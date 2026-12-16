import { printedNumbers } from "./printedNumbers";
import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  checkFigure,
  frac,
  givens,
  m,
  mark,
  middleTwo,
  tex,
} from "../m2WrittenPhase2ThirteenthSimilarity/common";

function prompt(redA: number, blueA: number, redB: number, blueB: number) {
  return tex`가 상자에는 빨간 공 ${m(redA)}개와 파란 공 ${m(blueA)}개, 나 상자에는 빨간 공 ${m(redB)}개와 파란 공 ${m(blueB)}개가 있다. 각 상자에서 공을 한 개씩 두 번 뽑고 뽑은 공을 되넣지 않는다. 매번 그 상자에 남은 공은 모두 뽑힐 가능성이 같고, 두 상자의 뽑기 결과는 서로 영향을 주지 않는다. 두 상자에서 뽑힌 빨간 공의 개수가 서로 같을 확률을 구하시오. 빨간 공의 개수가 서로 같은 경우를 그 공통 개수에 따라 나누었을 때, 어느 개수에 해당하는 경우의 확률이 가장 큰지도 풀이와 함께 쓰시오.`;
}

function counts(red: number, blue: number) {
  return [blue * (blue - 1), 2 * red * blue, red * (red - 1)];
}

function conclusion(probability: string, most: number) {
  return tex`두 상자에서 빨간 공의 개수가 같을 확률은 ${m(probability)}이다. 두 상자 모두 빨간 공을 ${m(most)}개 뽑는 경우의 확률이 가장 크다.`;
}

function build(
  redA: number,
  blueA: number,
  redB: number,
  blueB: number,
): ReasoningCase {
  const pairsA = (redA + blueA) * (redA + blueA - 1);
  const pairsB = (redB + blueB) * (redB + blueB - 1);
  const waysA = counts(redA, blueA);
  const waysB = counts(redB, blueB);
  const joint = waysA.map((n, i) => n * waysB[i]);
  const total = pairsA * pairsB;
  const numerator = joint.reduce((a, b) => a + b, 0);
  const largest = Math.max(...joint);
  const most = joint.indexOf(largest);
  const perBox = tex`가 상자의 순서 있는 전체 뽑기는 ${m(pairsA)}가지, 나 상자는 ${m(pairsB)}가지이다. 같은 색 두 개를 뽑을 때는 첫 공을 빼고 둘째 공을 세며, 한 개씩 뽑을 때는 두 색의 순서가 둘이다. 빨간 공이 ${m(0)}, ${m(1)}, ${m(2)}개인 뽑기의 수는 가 상자가 각각 ${waysA.map(m).join(", ")}가지, 나 상자가 각각 ${waysB.map(m).join(", ")}가지이다.`;
  const match = tex`두 상자의 결과가 서로 영향을 주지 않으므로, 같은 개수를 뽑는 각 경우의 확률은 두 상자의 해당 확률을 곱해 구한다. 곱을 계산하면 공통 개수가 ${m(0)}, ${m(1)}, ${m(2)}일 때의 확률은 차례로 ${joint.map((n) => m(tex`\frac{${n}}{${total}}`)).join(", ")}이다.`;
  const combine = tex`세 경우가 겹치지 않으므로 확률을 더하면 ${m(tex`\frac{${joint.join("+")}}{${total}}=${frac(numerator, total)}`)}이다. 세 확률의 분모가 같고 ${m(largest)}가 가장 큰 분자이므로, 공통 개수가 ${m(most)}개인 경우의 확률이 가장 크다.`;
  const answer = conclusion(frac(numerator, total), most);
  return {
    parameters: { redA, blueA, redB, blueB },
    branch: `공통 개수 ${most}개가 가장 자주 나옴`,
    content: prompt(redA, blueA, redB, blueB),
    answer,
    steps: [
      "두 상자가 같은 개수를 뽑으려면 두 상자 모두 빨간 공이 없거나, 모두 한 개이거나, 모두 두 개여야 한다.",
      perBox,
      match,
      combine,
      answer,
    ],
    methods: [
      mark(
        perBox,
        "한 상자에서 공을 되넣지 않는다는 조건과 두 색의 순서를 반영해 한 개수의 경우를 올바르게 셌다.",
        "순서를 구별하지 않고 각 상자에서 고를 수 있는 두 공의 쌍을 모두 같은 가능성으로 세었다.",
        "같은 색을 연속으로 뽑을 때 처음과 둘째에 남은 공의 수를 같게 셌다.",
      ),
      mark(
        match,
        "양쪽 상자에서 같은 개수가 나오는 확률 한 쌍 이상을 바르게 곱했다.",
        "두 상자의 결과를 표로 나타내고 같은 개수가 나오는 칸의 경우의 수를 곱해 계산했다.",
        "다른 개수끼리 짝짓거나 두 상자의 확률을 더했다.",
      ),
      mark(
        combine,
        "세 경우의 확률을 모두 더했거나 가장 큰 경우를 올바르게 비교했다.",
        "같은 개수인 세 경우의 수를 먼저 합한 후 전체 경우의 수로 나누었다.",
        "세 경우가 같은 가능성이라고 보고 가장 큰 경우를 비교하지 않았다.",
      ),
    ],
  };
}

// Count ordered outcomes with distinguishable balls and exclude the one already drawn.
function enumerate(red: number, blue: number) {
  const distribution = [0, 0, 0];
  const size = red + blue;
  if (red < 2 || blue < 2 || size > 20)
    throw Error("상자에 든 공의 수를 확인해야 합니다.");
  for (let first = 0; first < size; first++)
    for (let second = 0; second < size; second++)
      if (first !== second)
        distribution[Number(first < red) + Number(second < red)]++;
  return distribution;
}

export const equalRedCounts: ReasoningFamily = {
  ...middleTwo,
  id: "reasoning-m2-phase2-equal-red-counts",
  section: "확률의 계산",
  title: "두 상자에서 뽑은 빨간 공의 개수가 같을 확률",
  insight:
    "각 상자의 복원 없는 뽑기에서 색의 개수 분포를 따로 만든 다음, 개수가 일치하는 항만 곱해서 더하고 그 항들의 크기를 비교한다.",
  prerequisites: ["m2-09-03-c2"],
  cases: [
    [2, 7, 2, 6],
    [7, 2, 6, 2],
    [3, 4, 3, 5],
    [2, 8, 3, 8],
    [8, 2, 8, 3],
    [4, 3, 5, 2],
    [3, 9, 2, 8],
    [9, 3, 8, 2],
    [4, 5, 6, 3],
    [2, 6, 2, 5],
    [6, 2, 5, 2],
    [5, 6, 3, 7],
  ].map(([a, b, c, d]) => build(a, b, c, d)),
  solve(content, figure) {
    checkFigure(figure);
    const [redA, blueA, redB, blueB] = givens(content, prompt, 4);
    const a = enumerate(redA, blueA);
    const b = enumerate(redB, blueB);
    const matching = a.map((count, i) => count * b[i]);
    const largest = Math.max(...matching);
    if (matching.indexOf(largest) !== matching.lastIndexOf(largest))
      throw Error("가장 가능성이 큰 공통 개수가 하나여야 합니다.");
    const sum = (values: number[]) => values.reduce((x, y) => x + y, 0);
    return conclusion(
      frac(sum(matching), sum(a) * sum(b)),
      matching.indexOf(largest),
    );
  },
  methodEvidence(content) {
    const [redA, blueA, redB, blueB] = printedNumbers(content);
    const a = enumerate(redA, blueA);
    const b = enumerate(redB, blueB);
    const sum = (values: number[]) => values.reduce((x, y) => x + y, 0);
    const joint = a.map((count, i) => count * b[i]);
    const total = sum(a) * sum(b);
    return [
      [...a.map(m), ...b.map(m)],
      joint.map((n) => m(tex`\frac{${n}}{${total}}`)),
      [m(Math.max(...joint))],
    ];
  },
};
