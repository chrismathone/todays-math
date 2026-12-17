import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /가게에서 공책 \$(\d+)\$권의 값을 치르고, 같은 공책 \$(\d+)\$권을 덤으로 받았다\. 공책 한 권의 정가는 값을 치른 한 권의 원가에 그 원가의 \$(\d+)\\%\$를 더해 정했다\. 공책을 모두 정가의 \$(\d+)\\%\$를 할인한 가격에 팔았다\. 판매액에서 공책을 살 때 실제로 낸 돈만 빼니 이익은 \$(\d+)\$원이었다\. 값을 치른 공책 한 권의 원가와 한 권의 정가를 구하고, 실제 지출과 판매액을 각각 계산하여 확인하시오\./u;
const answer = (cost: number, list: number) =>
  `값을 치른 한 권의 원가는 $${cost}$원, 한 권의 정가는 $${list}$원이다.`;

function make(
  paid: number,
  bonus: number,
  markup: number,
  discount: number,
  cost: number,
): ReasoningCase {
  const total = paid + bonus;
  const list = (cost * (100 + markup)) / 100;
  const sale = (list * (100 - discount)) / 100;
  const profit = total * sale - paid * cost;
  const coefficient = total * (100 + markup) * (100 - discount) - 10000 * paid;
  const price = `값을 치른 공책 한 권의 원가를 $x$원이라 하면 정가는 $\\frac{${100 + markup}}{100}x$원이다. 할인은 정가를 기준으로 하므로 판매 가격은 한 권에 $\\frac{${100 - discount}}{100}\\cdot\\frac{${100 + markup}}{100}x$원이다.`;
  const equation = `값을 치른 공책은 $${paid}$권이므로 실제 지출은 $${paid}x$원이다. 덤으로 받은 공책도 팔았으므로 $${total}$권의 판매액에서 이 지출을 빼면 $\\frac{${total}\\times${100 - discount}\\times${100 + markup}}{10000}x-${paid}x=${profit}$이다.`;
  const solve = `양변에 $10000$을 곱해 정리하면 $${coefficient}x=${10000 * profit}$이므로 $x=${cost}$이다. 정가는 $${cost}\\times\\frac{${100 + markup}}{100}=${list}$원이다.`;
  const check = `실제 지출은 $${paid}\\times${cost}=${paid * cost}$원이다. 할인한 가격은 한 권에 $${sale}$원이므로 판매액은 $${total}\\times${sale}=${total * sale}$원이다. 두 금액의 차는 $${total * sale}-${paid * cost}=${profit}$원이다.`;
  return {
    parameters: { paid, bonus, markup, discount, profit },
    branch:
      sale < cost
        ? "판매 단가가 유상 원가보다 낮음"
        : "판매 단가가 유상 원가보다 높음",
    content: `가게에서 공책 $${paid}$권의 값을 치르고, 같은 공책 $${bonus}$권을 덤으로 받았다. 공책 한 권의 정가는 값을 치른 한 권의 원가에 그 원가의 $${markup}\\%$를 더해 정했다. 공책을 모두 정가의 $${discount}\\%$를 할인한 가격에 팔았다. 판매액에서 공책을 살 때 실제로 낸 돈만 빼니 이익은 $${profit}$원이었다. 값을 치른 공책 한 권의 원가와 한 권의 정가를 구하고, 실제 지출과 판매액을 각각 계산하여 확인하시오.`,
    answer: answer(cost, list),
    steps: [price, equation, solve, check, answer(cost, list)],
    methods: [
      mark(
        price,
        "원가에 붙이는 비율로 정가를 바르게 나타냈다.",
        "정가에서 정가에 할인율을 곱한 값을 빼서 판매 단가를 나타냈다.",
        "정가 대신 원가에 할인율을 곱해 할인액을 구했다.",
      ),
      mark(
        equation + " " + solve,
        "값을 치른 수량과 전체 판매 수량을 구분하여 지출 또는 판매액을 바르게 나타냈다.",
        "판매액이 실제 지출과 이익의 합이라는 등식으로 원가를 구했다.",
        "덤으로 받은 공책에도 원가를 지불했다고 계산했다.",
      ),
      mark(
        check,
        "실제 지출과 판매액 중 한 금액을 바르게 확인했다.",
        "판매액에서 이익을 뺀 금액이 실제 지출과 같음을 확인했다.",
        "할인하기 전의 정가로 판매액을 검산했다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const [paid, bonus, markup, discount, profit] = read(
    content,
    figure,
    prompt,
  ).map(Number);
  const effectiveRate = (100 + markup) * (100 - discount);
  const numerator = (paid + bonus) * effectiveRate - 10000 * paid;
  const cost = (10000 * profit) / numerator;
  const list = (cost * (100 + markup)) / 100;
  const sale = (list * (100 - discount)) / 100;
  if (
    [paid, bonus, markup, discount, profit].some((n) => n <= 0) ||
    discount >= 100 ||
    numerator <= 0 ||
    ![cost, list, sale].every(Number.isSafeInteger)
  )
    throw Error("구매 수량과 판매 금액을 확인해야 합니다.");
  return { paid, bonus, markup, discount, profit, cost, list, sale };
}

export const bonusUnits: ReasoningFamily = {
  id: "reasoning-m1-phase2-bonus-units",
  grade: "중1",
  section: "일차방정식의 활용(증가와 감소, 원가와 정가)",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c7", "m1-03-04-c2"],
  title: "덤이 있을 때 판매액과 실제 지출의 수량 구별하기",
  insight:
    "정가에 적용한 할인으로 판매 단가를 정하고, 값을 치른 수량과 실제로 판 수량이 다르다는 조건으로 총이익의 식을 세운다.",
  cases: [
    make(12, 3, 25, 24, 2000),
    make(10, 2, 20, 10, 1500),
    make(15, 3, 40, 30, 2500),
    make(14, 4, 25, 12, 1600),
    make(20, 5, 20, 25, 1800),
    make(16, 2, 50, 20, 2400),
    make(18, 6, 10, 20, 2000),
    make(25, 5, 20, 5, 3500),
  ],
  solve(content, figure) {
    const { cost, list } = solvePrinted(content, figure);
    return answer(cost, list);
  },
  methodEvidence(content, figure) {
    const { paid, bonus, markup, discount, profit, cost, sale } = solvePrinted(
      content,
      figure,
    );
    return [
      [`\\frac{${100 - discount}}{100}\\cdot\\frac{${100 + markup}}{100}x`],
      [`-${paid}x=${profit}`, `x=${cost}`],
      [`${(paid + bonus) * sale}-${paid * cost}=${profit}`],
    ];
  },
};
