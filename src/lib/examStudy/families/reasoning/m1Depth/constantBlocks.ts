import { eulReul, iGa } from "@/lib/middle/m2Josa";
import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  expression,
  linearSection,
  readCards,
  writeCards,
  type Linear,
} from "./linear";
import { operand, read, total } from "./shared";

// Distinct sets of qualifying blocks, including nested and crossing blocks.
// Every row has an interior block. Its complement is an otherwise valid
// noncontiguous selection, so the consecutive-card rule always matters.
const rows: readonly Linear[][] = [
  [
    [1, 4],
    [1, 3],
    [1, -1],
    [3, 5],
    [-2, -4],
  ],
  [
    [4, -1],
    [3, -1],
    [-6, -2],
    [6, 3],
    [-1, -3],
  ],
  [
    [4, 3],
    [5, 3],
    [-2, -4],
    [5, 2],
    [-6, 6],
  ],
  [
    [-5, 4],
    [2, -3],
    [-1, 6],
    [1, 2],
    [5, -2],
  ],
  [
    [4, -3],
    [-4, -5],
    [5, 5],
    [-1, -6],
    [6, -6],
  ],
  [
    [4, -2],
    [-3, -6],
    [-1, -2],
    [3, -3],
    [-5, 1],
  ],
  [
    [-5, -3],
    [3, -5],
    [1, -6],
    [-3, -2],
    [6, 1],
    [6, 2],
  ],
  [
    [-5, -5],
    [2, 5],
    [-3, -2],
    [-4, -1],
    [3, -6],
    [5, -4],
  ],
  [
    [-4, 4],
    [6, 2],
    [-3, 6],
    [-4, 3],
    [3, 5],
  ],
  [
    [4, -6],
    [6, -2],
    [-1, 4],
    [-6, 2],
    [6, 4],
    [1, -3],
  ],
  [
    [6, -6],
    [3, 1],
    [-1, 5],
    [5, -4],
    [3, -3],
    [-2, 5],
  ],
  [
    [1, 3],
    [1, 6],
    [2, 1],
    [-6, 4],
    [3, 6],
    [5, -1],
  ],
  [
    [3, 6],
    [1, 5],
    [-5, 4],
    [2, 1],
    [1, -2],
    [-4, 1],
  ],
  [
    [-2, -4],
    [-2, -6],
    [-1, 6],
    [2, 5],
    [2, 3],
    [3, 1],
  ],
  [
    [-6, -1],
    [-2, -5],
    [-2, 3],
    [-2, -6],
    [-2, 2],
    [6, 2],
  ],
  [
    [1, -3],
    [3, 3],
    [3, -1],
    [-2, 3],
    [5, 6],
    [-4, -4],
  ],
];

function position(start: number, end: number): string {
  return start === end ? `$${start}$번` : `$${start}$번부터 $${end}$번까지`;
}

function make(cards: Linear[]): ReasoningCase {
  const a = cards.map(([coefficient]) => coefficient);
  const b = cards.map(([, constant]) => constant);
  const coefficient = total(a),
    constant = total(b);
  const need = coefficient / 2;
  const sums = [0];
  for (const value of a) sums.push(sums[sums.length - 1] + value);
  // A block after card i ending at j contributes sums[j] - sums[i].
  const targets = sums.slice(0, -1).map((value) => value + need);
  const blocks = targets.flatMap((target, i) =>
    sums.flatMap((sum, j) => {
      if (j <= i || sum !== target) return [];
      const chosen = b.slice(i, j),
        amount = total(chosen);
      return [
        {
          start: i + 1,
          end: j,
          chosen,
          amount,
          rest: constant - amount,
          value: constant - 2 * amount,
        },
      ];
    }),
  );
  const [first, second] = blocks;
  const branch =
    first.start === 1
      ? "complements"
      : first.start === second.start || first.end >= second.end
        ? "nested"
        : first.end >= second.start
          ? "overlap"
          : "separate";
  const answer = blocks
    .map(
      (block) => `${position(block.start, block.end)} 선택 시 $${block.value}$`,
    )
    .join(", ");
  const excluded = a.findIndex((x) => x !== need);
  const verification = blocks.map(
    ({ start, end, chosen, amount, rest, value }) => {
      const added =
        chosen.length === 1
          ? `$${amount}$`
          : `$${chosen.map(operand).join("+")}=${amount}$`;
      return `${position(start, end)} 고르면 고른 식의 상수항의 합은 ${added}이고 남은 쪽은 $${constant}-${operand(amount)}=${rest}$이다. 두 쪽의 $x$의 계수는 모두 $${need}$이므로 실제로 $(${expression([need, rest])})-(${expression([need, amount])})=${rest}-${operand(amount)}=${value}$이다.`;
    },
  );
  return {
    parameters: { cards },
    branch,
    content: `카드를 왼쪽부터 ${writeCards(cards)} 순서로 놓았다. 연속한 카드를 한 장 이상 골라, 남은 카드에 적힌 식의 합에서 고른 카드에 적힌 식의 합을 뺀다. $x$에 어떤 수를 넣어도 결과가 같아지는 선택과 그때의 값을 모두 구하고, 빠짐없이 찾은 이유를 설명하시오.`,
    answer,
    steps: [
      `$x$의 값이 달라져도 결과가 같으려면 정리한 식에서 $x$의 계수가 $0$이어야 한다. 고른 식의 합을 빼므로 고른 쪽과 남은 쪽에서 $x$의 계수가 같아야 한다.`,
      `모든 카드에서 $x$의 계수의 합은 $${a.map(operand).join("+")}=${coefficient}$이다. 두 쪽이 똑같이 나누어 가지려면 고른 쪽의 계수의 합은 $${operand(coefficient)}\\div2=${need}$이어야 한다.`,
      `연속한 부분의 합은 그 끝까지의 합에서 시작 직전까지의 합을 빼면 된다. 왼쪽에서부터 계수를 더하면 ${a.map((x, i) => `$${sums[i]}+${operand(x)}=${sums[i + 1]}$`).join(", ")}이다.`,
      `처음부터 더한 카드 수가 $0$장부터 $${cards.length}$장일 때의 합은 차례로 $${sums.join(",")}$이다. 고르기 직전까지의 합에 $${need}$${eulReul(need)} 더하면 끝에서 찾아야 하는 합이 된다. 시작을 왼쪽부터 한 칸씩 옮기면 그 값은 차례로 $${targets.join(",")}$이다.`,
      `각 시작 위치에서 그 자리나 그 뒤에 해당하는 끝을 모두 찾으면 ${blocks.map(({ start, end }) => `$${start}$번에서 시작해 $${end}$번에서 끝나는 경우에는 $${sums[end]}-${operand(sums[start - 1])}=${need}$`).join(", ")}이다. 나머지는 필요한 합이 뒤에 나타나지 않는다.`,
      `상수항을 모두 더하면 $${b.map(operand).join("+")}=${constant}$이다. 여기서 고른 쪽의 상수항의 합을 빼면 남은 쪽의 상수항의 합을 구할 수 있다.`,
      ...verification,
      `이 경우들은 모두 $x$가 있는 항이 없어지므로 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `양쪽의 계수가 같아야 하므로 계수의 전체 합 $${coefficient}$의 절반인 $${need}$${iGa(need)} 필요함을 보였다.`,
        partial: `모든 식을 더한 뒤 $x$의 계수 $${coefficient}$${eulReul(coefficient)} 구했다.`,
        alternative: `고른 식은 더하는 대신 빼게 되므로 원래 계수 합 $${coefficient}$에서 고른 계수 합의 두 배를 빼야 함을 이용했다.`,
        error: `고른 카드만의 계수 합을 $0$으로 두어 남은 쪽에 $${coefficient}$만큼의 계수가 남았다.`,
      },
      {
        full: `연속한 부분의 계수 합이 $${need}$인 선택 $${blocks.length}$가지를 시작 위치별로 빠짐없이 찾았다.`,
        partial: `${position(first.start, first.end)} 고를 때 두 쪽의 계수 합이 $${need}$${iGa(need)} 됨을 확인했다.`,
        alternative: `고르는 카드 수를 한 장부터 $${cards.length}$장까지 늘려 가며 길이가 같은 모든 구간을 직접 비교했다.`,
        error: `$${excluded + 1}$번 한 장을 골랐으나 계산하면 $x$의 계수가 $${coefficient}-2\\times${operand(a[excluded])}=${coefficient - 2 * a[excluded]}$ 남는다.`,
      },
      {
        full: `전체 상수항의 합 $${constant}$에서 두 쪽의 상수항 합을 구한 뒤 남은 쪽에서 고른 쪽을 빼고 각 결과를 검산했다.`,
        partial: `${position(first.start, first.end)} 고를 때 고른 쪽의 상수항 합 $${first.amount}$${eulReul(first.amount)} 구했다.`,
        alternative: `각 선택에서 $x$의 계수가 사라짐을 확인한 뒤 $x=0$을 대입하여 각 카드의 값을 더하고 뺐다.`,
        error: `${position(first.start, first.end)} 고를 때 빼는 순서를 뒤집어 $${first.amount}-${operand(first.rest)}=${-first.value}$${eulReul(-first.value)} 얻었다.`,
      },
    ],
  };
}

export const constantBlocks: ReasoningFamily = {
  id: "reasoning-m1-constant-blocks",
  grade: "중1",
  section: linearSection,
  title: "빼는 카드를 연속으로 골라 문자 없애기",
  difficulty: "심화상",
  insight:
    "빼는 쪽의 계수 합을 전체의 절반으로 맞추어야 한다. 연속한 구간을 빠짐없이 찾은 뒤 상수항까지 같은 부호 규칙으로 처리한다.",
  cases: rows.map(make),
  solve(content, figure) {
    const [list] = read(
      content,
      figure,
      /^카드를 왼쪽부터 ([\d$x+ ,-]+) 순서로 놓았다\. 연속한 카드를 한 장 이상 골라, 남은 카드에 적힌 식의 합에서 고른 카드에 적힌 식의 합을 뺀다\. \$x\$에 어떤 수를 넣어도 결과가 같아지는 선택과 그때의 값을 모두 구하고, 빠짐없이 찾은 이유를 설명하시오\.$/,
    );
    const cards = readCards(list);
    if (cards.length < 2 || cards.length > 10)
      throw new Error("카드 수가 범위를 벗어납니다.");
    // The result has degree at most one. Evaluate the stated operation at
    // two distinct arguments for every interval, without building prefix sums.
    const answers: string[] = [];
    for (let i = 0; i < cards.length; i++) {
      for (let j = i; j < cards.length; j++) {
        const value = (x: number) =>
          cards.reduce(
            (sum, [a, b], k) => sum + (i <= k && k <= j ? -1 : 1) * (a * x + b),
            0,
          );
        if (value(1) === value(0))
          answers.push(`${position(i + 1, j + 1)} 선택 시 $${value(0)}$`);
      }
    }
    if (!answers.length) throw new Error("문자가 사라지는 선택이 없습니다.");
    return answers.join(", ");
  },
};
