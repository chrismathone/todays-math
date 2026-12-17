import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /공장에서 월요일 아침에 부품 재고를 셌다\. 오전에 처음 재고의 \$(\d+)\\%\$를 출고했고, 점심에 \$(\d+)\$개를 들여왔다\. 오후에는 점심 입고 직후 재고의 \$(\d+)\\%\$만큼 더 들여왔더니 월요일 아침과 같은 개수가 되었다\. 다른 입고나 출고는 없었다\. 처음 재고와 점심 입고 직후의 재고를 각각 구하고, 세 번의 변화가 처음 재고를 회복시키는지 식으로 설명하시오\./u;
const answer = (start: number, noon: number) =>
  `처음 재고는 $${start}$개, 점심 입고 직후의 재고는 $${noon}$개이다.`;

function make(loss: number, gain: number, start: number): ReasoningCase {
  const morning = (start * (100 - loss)) / 100;
  const noon = (start * 100) / (100 + gain);
  const delivery = noon - morning;
  const remainingRate = 100 - loss;
  const finalRate = 100 + gain;
  const coefficient = 10000 - finalRate * remainingRate;
  const before = `처음 재고를 $x$개라 하면 오전 출고 뒤에는 처음의 $${remainingRate}\\%$가 남는다. 점심 입고 직후에는 $\\frac{${remainingRate}}{100}x+${delivery}$개가 된다.`;
  const equation = `오후 입고량의 기준은 점심 입고 직후의 재고이다. 월요일 아침의 개수로 돌아왔으므로 $\\frac{${finalRate}}{100}\\left(\\frac{${remainingRate}}{100}x+${delivery}\\right)=x$이다.`;
  const solve = `양변에 $10000$을 곱하여 정리하면 $${coefficient}x=${finalRate * 100 * delivery}$이므로 $x=${start}$이다.`;
  const check = `오전에 $${start}-${morning}=${start - morning}$개가 나가고 점심에 $${delivery}$개를 들여와 $${morning}+${delivery}=${noon}$개가 된다. 오후에는 $${noon}$개의 $${gain}\\%$인 $${start - noon}$개가 들어오므로 $${noon}+${start - noon}=${start}$개로 돌아온다.`;
  return {
    parameters: { loss, delivery, gain },
    branch: "감소와 증가 사이의 입고량",
    content: `공장에서 월요일 아침에 부품 재고를 셌다. 오전에 처음 재고의 $${loss}\\%$를 출고했고, 점심에 $${delivery}$개를 들여왔다. 오후에는 점심 입고 직후 재고의 $${gain}\\%$만큼 더 들여왔더니 월요일 아침과 같은 개수가 되었다. 다른 입고나 출고는 없었다. 처음 재고와 점심 입고 직후의 재고를 각각 구하고, 세 번의 변화가 처음 재고를 회복시키는지 식으로 설명하시오.`,
    answer: answer(start, noon),
    steps: [before, equation, solve, check, answer(start, noon)],
    methods: [
      mark(
        before,
        "오전 출고 뒤 남은 개수를 바르게 나타냈다.",
        "오전 출고량을 처음 재고에서 빼고 점심 입고량을 더했다.",
        "점심에 들어온 부품도 오전에 출고한 것으로 계산했다.",
      ),
      mark(
        equation + " " + solve,
        "점심 직후 재고에 오후 증가율을 적용한 식을 세웠다.",
        "점심 직후 재고를 미지수로 놓고 처음 재고를 오후 입고 뒤의 양으로 나타냈다.",
        "오후 입고량을 처음 재고의 일정 비율로 계산했다.",
      ),
      mark(
        check,
        "처음 또는 점심 재고에 알맞은 비율을 적용하여 입고량이나 출고량을 하나 바르게 검산했다.",
        "오전 출고량이 점심과 오후의 입고량 합과 같음을 확인했다.",
        "두 변화율의 차만큼 처음 재고가 줄었다고 판단했다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const [loss, delivery, gain] = read(content, figure, prompt).map(Number);
  const net = loss * (100 + gain) - 100 * gain;
  const start = (100 * delivery * (100 + gain)) / net;
  const noon = (10000 * delivery) / net;
  if (
    loss >= 100 ||
    loss === 0 ||
    gain === 0 ||
    delivery === 0 ||
    net <= 0 ||
    ![start, noon, (start * loss) / 100].every(Number.isSafeInteger)
  )
    throw Error("재고가 회복되는 조건을 확인해야 합니다.");
  return { start, noon, delivery, loss, gain, morning: noon - delivery };
}

export const restoredStock: ReasoningFamily = {
  id: "reasoning-m1-phase2-restored-stock",
  grade: "중1",
  section: "일차방정식의 활용(증가와 감소, 원가와 정가)",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c2", "m1-03-06-c7"],
  title: "서로 다른 재고를 기준으로 출고율과 입고율 적용하기",
  insight:
    "두 변화율이 가리키는 재고를 구별하고, 사이에 더한 일정량까지 증가율의 적용을 받는다는 점을 처음 재고의 회복 조건으로 연결한다.",
  cases: [
    make(30, 25, 500),
    make(20, 10, 550),
    make(18, 20, 600),
    make(40, 50, 750),
    make(25, 20, 480),
    make(35, 25, 400),
    make(12, 10, 550),
    make(35, 50, 900),
  ],
  solve(content, figure) {
    const { start, noon } = solvePrinted(content, figure);
    return answer(start, noon);
  },
  methodEvidence(content, figure) {
    const { start, noon, delivery, loss, gain, morning } = solvePrinted(
      content,
      figure,
    );
    return [
      [`\\frac{${100 - loss}}{100}x+${delivery}`],
      [
        `\\frac{${100 + gain}}{100}\\left(\\frac{${100 - loss}}{100}x+${delivery}\\right)=x`,
      ],
      [`${morning}+${delivery}=${noon}`, `${noon}+${start - noon}=${start}`],
    ];
  },
};
