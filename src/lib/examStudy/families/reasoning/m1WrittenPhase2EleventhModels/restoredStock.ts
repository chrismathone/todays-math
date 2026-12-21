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

const reverseStem =
  /^창고의 아침 재고를 기준으로 오전에 그 재고의 \$(\d+)\\%\$만큼 더 들어왔다\. 점심에는 \$(\d+)\$개를 출고했다\. 오후에는 점심 출고 직후 재고의 \$(\d+)\\%\$가 출고되어 아침과 같은 개수가 되었다\. 아침 재고와 점심 출고 직후 재고를 각각 구하고, 세 변화에 적용할 재고 기준을 설명하시오\.$/u;
const reverseAnswer = (start: number, noon: number) =>
  `아침 재고는 $${start}$개이고, 점심 출고 직후에는 $${noon}$개이다.`;

function reverseCase(gain: number, loss: number, start: number): ReasoningCase {
  const morning = (start * (100 + gain)) / 100;
  const noon = (start * 100) / (100 - loss);
  const sent = morning - noon;
  const before = `아침 재고가 $x$개이면 오전에는 그 $${gain}\\%$가 더해져 $\\frac{${100 + gain}}{100}x$개가 된다.`;
  const balance = `점심 출고 뒤 재고는 $\\frac{${100 + gain}}{100}x-${sent}$이다. 오후에는 이 재고의 $${100 - loss}\\%$가 남고 그 값이 아침과 같으므로 $\\frac{${100 - loss}}{100}\\left(\\frac{${100 + gain}}{100}x-${sent}\\right)=x$이다.`;
  const solve = `양변에 $10000$을 곱하여 $x$가 있는 항을 모으면 $((${100 - loss}\\times${100 + gain})-10000)x=${100 * (100 - loss) * sent}$이므로 $x=${start}$이다. 따라서 점심 출고 직후의 재고는 $${morning}-${sent}=${noon}$개이다.`;
  const answer = reverseAnswer(start, noon);
  return {
    parameters: { gain, loss, sent, reverse: true },
    branch: "증가 후 고정 출고량을 빼고 줄어든 재고를 기준으로 감소",
    content: `창고의 아침 재고를 기준으로 오전에 그 재고의 $${gain}\\%$만큼 더 들어왔다. 점심에는 $${sent}$개를 출고했다. 오후에는 점심 출고 직후 재고의 $${loss}\\%$가 출고되어 아침과 같은 개수가 되었다. 아침 재고와 점심 출고 직후 재고를 각각 구하고, 세 변화에 적용할 재고 기준을 설명하시오.`,
    answer,
    steps: [
      before,
      balance,
      solve,
      `오후에 줄어든 수는 $${noon}-${start}=${noon - start}$이고, 이는 점심 출고 직후 재고의 $${loss}\\%$이다.`,
      answer,
    ],
    methods: [
      mark(
        before,
        "오전 입고 뒤 재고를 처음 수와 변화율로 나타냈다.",
        "원래 재고와 새로 들어온 입고량의 합으로 썼다.",
        "처음 재고 대신 점심 출고 뒤 재고에 입고율을 적용했다.",
      ),
      mark(
        balance,
        "점심 출고량을 뺀 뒤 오후 감소율이 적용되는 재고를 바르게 나타냈다.",
        "회복 뒤 재고를 고정하고 감소 전 재고를 나눗셈으로 나타냈다.",
        "고정으로 출고한 수를 마지막에 빼었다.",
      ),
      mark(
        solve,
        "일차방정식을 풀어 재고를 하나 이상 바르게 구했다.",
        "오전 입고량이 두 출고량의 합과 같음을 이용해 세웠다.",
        "오전과 오후의 비율을 그대로 빼어 재고가 달라진 비율로 처리했다.",
      ),
    ],
  };
}

function checkReverse(content: string, figure?: Record<string, unknown>) {
  const [gain, sent, loss] = read(content, figure, reverseStem).map(Number);
  const coefficient = (100 + gain) * (100 - loss) - 10000;
  const start = (100 * (100 - loss) * sent) / coefficient;
  const morning = start + (start * gain) / 100;
  const noon = morning - sent;
  if (![morning, noon, start].every((n) => Number.isSafeInteger(n) && n > 0))
    throw Error("회복되는 재고 수를 확인해야 합니다.");
  return { start, noon, sent, morning, gain, loss };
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
    ...[
      [50, 20, 400],
      [40, 20, 500],
      [60, 25, 450],
      [50, 25, 600],
      [50, 30, 700],
      [60, 30, 1050],
      [30, 10, 450],
      [25, 10, 720],
    ].map(([gain, loss, start]) => reverseCase(gain, loss, start)),
  ],
  solve(content, figure) {
    if (reverseStem.test(content)) {
      const { start, noon } = checkReverse(content, figure);
      return reverseAnswer(start, noon);
    }
    const { start, noon } = solvePrinted(content, figure);
    return answer(start, noon);
  },
  methodEvidence(content, figure) {
    if (reverseStem.test(content)) {
      const { start, noon, sent, morning, gain, loss } = checkReverse(
        content,
        figure,
      );
      return [
        [`\\frac{${100 + gain}}{100}x`],
        [`\\frac{${100 - loss}}{100}`, `-${sent}`],
        [`x=${start}`, `${morning}-${sent}=${noon}`],
      ];
    }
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
