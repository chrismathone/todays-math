import { expression, readExpression, type Linear } from "../m1Depth/linear";
import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /가 모둠 \$(\d+)\$명의 기록 평균은 \$([^$]+)\$이고 나 모둠 \$(\d+)\$명의 기록 평균은 \$([^$]+)\$이다\. 두 모둠의 기록은 같은 단위를 쓴다\. 민서는 두 평균을 더해 \$2\$로 나눈 값을 전체 평균이라고 했다\. 실제 전체 평균을 구하고 민서의 결과에 어떤 식을 더해야 실제 전체 평균이 되는지 구하시오\./u;

function fraction(numerator: Linear, denominator: number) {
  if (denominator === 1) return expression(numerator);
  return `\\frac{${expression(numerator)}}{${denominator}}`;
}

function answerText(correct: string, adjustment: string) {
  return `실제 전체 평균은 $${correct}$이고 더할 식은 $${adjustment}$이다.`;
}

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [nText, first, mText, second] = read(content, figure, prompt);
  const n = Number(nText);
  const m = Number(mText);
  const a = readExpression(first);
  const b = readExpression(second);
  // Build the two averages by putting one entry per member in each group.
  const values = [...Array<Linear>(n).fill(a), ...Array<Linear>(m).fill(b)];
  const coefficients = [0, 1].map((i) =>
    values.reduce((total, term) => total + term[i], 0),
  );
  const total: Linear = [coefficients[0], coefficients[1]];
  if (a.some((v, i) => (v + b[i]) % 2 !== 0))
    throw new Error("두 평균의 합을 확인해야 합니다.");
  const mean: Linear = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const delta: Linear = [
    total[0] - values.length * mean[0],
    total[1] - values.length * mean[1],
  ];
  return {
    total: expression(total),
    mean: expression(mean),
    correct: fraction(total, values.length),
    adjustment: fraction(delta, values.length),
  };
}

function make(n: number, m: number, a: Linear, b: Linear): ReasoningCase {
  const first = expression(a);
  const second = expression(b);
  const firstSum = expression([n * a[0], n * a[1]]);
  const secondSum = expression([m * b[0], m * b[1]]);
  const count = n + m;
  const meanPair: Linear = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const totalPair: Linear = [n * a[0] + m * b[0], n * a[1] + m * b[1]];
  const adjustmentPair: Linear = [
    ((n - m) * (a[0] - b[0])) / 2,
    ((n - m) * (a[1] - b[1])) / 2,
  ];
  const total = expression(totalPair);
  const mean = expression(meanPair);
  const correct = fraction(totalPair, count);
  const adjustment = fraction(adjustmentPair, count);
  const answer = answerText(correct, adjustment);
  const groupTotals = `가 모둠의 기록 합은 $${n}(${first})=${firstSum}$이고, 나 모둠의 기록 합은 $${m}(${second})=${secondSum}$이다.`;
  const rightMean = `두 기록 합을 더하면 $(${firstSum})+(${secondSum})=${total}$이다. 전체 인원은 $${count}$명이므로 실제 전체 평균은 $${correct}$이다.`;
  const meanAsFraction = fraction(
    [count * meanPair[0], count * meanPair[1]],
    count,
  );
  const simpleMean = `민서의 계산은 $\\frac{(${first})+(${second})}{2}=${mean}$이다.`;
  const correction = `실제 전체 평균에서 민서의 결과를 빼면 $${correct}-${meanAsFraction}=${adjustment}$이다.`;
  return {
    parameters: { n, m, first, second },
    branch: n > m ? "가 모둠의 인원이 더 많음" : "나 모둠의 인원이 더 많음",
    content: `가 모둠 $${n}$명의 기록 평균은 $${first}$이고 나 모둠 $${m}$명의 기록 평균은 $${second}$이다. 두 모둠의 기록은 같은 단위를 쓴다. 민서는 두 평균을 더해 $2$로 나눈 값을 전체 평균이라고 했다. 실제 전체 평균을 구하고 민서의 결과에 어떤 식을 더해야 실제 전체 평균이 되는지 구하시오.`,
    answer,
    steps: [
      "평균에 그 모둠의 인원수를 곱하면 모둠의 기록 합이 된다.",
      groupTotals,
      rightMean,
      `${simpleMean} 이 식을 분모가 $${count}$인 분수로 쓰면 $${meanAsFraction}$이다.`,
      `민서의 결과에 더할 식은 실제 전체 평균과 민서의 결과의 차이다. 분자끼리 빼고 동류항을 정리한다. ${correction}`,
      answer,
    ],
    methods: [
      mark(
        groupTotals,
        "한 모둠의 인원수와 평균을 곱하여 기록 합을 구했다.",
        "각 모둠의 평균이 인원수만큼 반복된다고 보아 더했다.",
        "두 평균을 그대로 더하여 전체 기록 합이라고 했다.",
      ),
      mark(
        rightMean,
        "전체 기록 합 또는 전체 인원수를 정확히 구했다.",
        "각 평균에 전체 중 그 모둠의 인원 비율을 각각 곱해 더했다.",
        "전체의 기록 합을 모둠 수로 나눴다.",
      ),
      mark(
        `${simpleMean} ${correction}`,
        "민서의 결과를 구했거나 빼는 순서를 올바르게 정했다.",
        "두 모둠의 가중치 차이를 이용해 두 평균 식 차이의 일정한 배수로 나타냈다.",
        "실제 평균에서 민서의 결과를 빼야 하는데 순서를 거꾸로 했다.",
      ),
    ],
  };
}

export const pooledMeans: ReasoningFamily = {
  id: "reasoning-m1-phase2-pooled-means",
  grade: "중1",
  section: "일차식의 뜻Ⅱ",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-01-c3", "m1-03-02-c2"],
  title: "모둠 평균의 단순 평균을 바로잡는 식",
  insight:
    "인원수가 다른 모둠의 평균을 합칠 때는 각각의 기록 합을 복원하고, 분수 꼴 일차식을 빼서 계산 결과의 차를 구한다.",
  cases: [
    make(2, 3, [2, 12], [4, 6]),
    make(3, 2, [6, 8], [4, 14]),
    make(3, 4, [5, 6], [7, 12]),
    make(4, 3, [7, 10], [5, 4]),
    make(4, 5, [6, 13], [2, 9]),
    make(5, 4, [4, 7], [8, 15]),
    make(2, 5, [3, 7], [5, 3]),
    make(5, 2, [9, 5], [7, 11]),
  ],
  solve(content, figure) {
    const { correct, adjustment } = fromPage(content, figure);
    return answerText(correct, adjustment);
  },
  methodEvidence(content, figure) {
    const { total, mean, correct, adjustment } = fromPage(content, figure);
    return [
      ["가 모둠의 기록 합", "나 모둠의 기록 합"],
      [`=${total}$`, `$${correct}$`],
      [`=${mean}$`, `=${adjustment}$`],
    ];
  },
};
