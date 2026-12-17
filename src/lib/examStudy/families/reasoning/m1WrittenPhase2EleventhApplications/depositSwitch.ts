import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const stem =
  /^저금 기록을 검토하고 있다\. 처음 통장 잔액은 \$(\d+)\$만 원이다\. 첫 달부터 \$(\d+)\$개월 동안 매달 말에 한 번씩 돈을 넣었다\. 처음에는 매달 \$(\d+)\$만 원씩 넣고, 어느 달부터는 매달 \$(\d+)\$만 원씩 넣었다\. 두 금액으로 각각 적어도 한 달씩 저금하였고, 이자와 인출은 없었다고 한다\. 마지막 달에 돈을 넣은 직후의 잔액이 \$(\d+)\$만 원이라는 기록이 가능한지 판단하시오\. 가능하면 바뀐 금액을 처음 넣은 달이 몇 번째 달인지 구하시오\. 풀이를 쓰시오\.$/u;

function answerText(month?: number) {
  return month === undefined
    ? "조건에 맞는 저금 기록이 없다."
    : `바뀐 금액을 처음 넣은 달은 $${month}$번째 달이다.`;
}

function balance(
  start: number,
  months: number,
  first: number,
  second: number,
  end: number,
) {
  return `$${start}+${first}t+${second}(${months}-t)=${end}$`;
}

function reduced(
  start: number,
  months: number,
  first: number,
  second: number,
  end: number,
) {
  return `$(${first - second})t=${end - start - second * months}$`;
}

function make([start, months, first, second, end]: number[]): ReasoningCase {
  const difference = first - second;
  const excess = end - start - second * months;
  const t = excess / difference;
  const valid = Number.isInteger(t) && t >= 1 && t < months;
  const answer = valid ? answerText(t + 1) : answerText();
  const equation = `처음 금액을 넣은 달 수를 $t$로 두면 바뀐 금액을 넣은 달 수는 $(${months}-t)$이다. 월말에 한 번씩 넣으므로 처음 잔액에 두 기간의 입금액을 더하면 마지막 잔액이 되어 ${balance(start, months, first, second, end)}이다.`;
  const tValue = Number.isInteger(t)
    ? t
    : `\\frac{${excess * Math.sign(difference)}}{${Math.abs(difference)}}`;
  const solution = `괄호를 풀고 상수항을 이항하면 ${reduced(start, months, first, second, end)}이다. 이 식의 해는 $t=${tValue}$이다.`;
  const range = `두 금액을 각각 적어도 한 달씩 넣었으므로 $t$는 $1$ 이상 $${months - 1}$ 이하의 정수여야 한다.`;
  const check = valid
    ? `구한 값은 이 범위에 있다. 처음 금액으로 $${t}$개월 동안 $${first * t}$만 원, 바뀐 금액으로 $${months - t}$개월 동안 $${second * (months - t)}$만 원을 넣으므로 처음 잔액을 더하면 $${end}$만 원이다. 바뀐 금액을 처음 넣는 달은 처음 금액을 넣은 마지막 달의 다음 달이다.`
    : `구한 값은 이 조건에 맞지 않는다.`;
  return {
    parameters: { start, months, first, second, end },
    branch: valid
      ? first > second
        ? "입금액 줄어듦"
        : "입금액 늘어남"
      : Number.isInteger(t)
        ? "입금 횟수 범위 밖"
        : "입금 횟수가 정수 아님",
    content: `저금 기록을 검토하고 있다. 처음 통장 잔액은 $${start}$만 원이다. 첫 달부터 $${months}$개월 동안 매달 말에 한 번씩 돈을 넣었다. 처음에는 매달 $${first}$만 원씩 넣고, 어느 달부터는 매달 $${second}$만 원씩 넣었다. 두 금액으로 각각 적어도 한 달씩 저금하였고, 이자와 인출은 없었다고 한다. 마지막 달에 돈을 넣은 직후의 잔액이 $${end}$만 원이라는 기록이 가능한지 판단하시오. 가능하면 바뀐 금액을 처음 넣은 달이 몇 번째 달인지 구하시오. 풀이를 쓰시오.`,
    answer,
    steps: [equation, solution, range, check, answer],
    methods: [
      mark(
        equation,
        "두 기간 중 하나의 입금 횟수와 그 기간의 입금 합계를 구하는 식을 썼다.",
        "모든 달에 바뀐 금액을 넣었다고 가정한 뒤, 처음 금액을 넣은 횟수만큼 차이를 보정했다.",
        "처음 입금액과 바뀐 입금액을 같은 월말에 모두 넣었다고 계산했다.",
      ),
      mark(
        solution,
        "괄호를 풀어 같은 미지수의 항을 합했다.",
        "잔액의 차를 두 입금액의 차로 나누어 처음 금액으로 입금한 횟수를 구했다.",
        "두 입금액의 합을 해를 구할 때 나누는 수로 사용했다.",
      ),
      mark(
        `${range} ${check} ${answer}`,
        "횟수가 정수인지 또는 두 기간이 모두 남도록 범위에 있는지 한 조건을 바르게 검사했다.",
        "한 달씩 입금 순서를 재현하여 두 입금액을 모두 써야 한다는 조건과 잔액을 확인했다.",
        "처음 금액을 넣은 달 수를 바뀐 금액을 처음 넣은 달의 번호로 답했다.",
      ),
    ],
  };
}

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [start, months, first, second, end] = read(content, figure, stem).map(
    Number,
  );
  for (let month = 2; month <= months; month++) {
    let total = start;
    for (let i = 1; i <= months; i++) total += i < month ? first : second;
    if (total === end)
      return { start, months, first, second, end, answer: answerText(month) };
  }
  return { start, months, first, second, end, answer: answerText() };
}

export const depositSwitch: ReasoningFamily = {
  id: "reasoning-m1-phase2-deposit-rate-switch",
  grade: "중1",
  section: "일차방정식의 활용(나이, 과부족, 예금)",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c5"],
  title: "마지막 잔액으로 입금액을 바꾼 달 복원",
  insight:
    "총 입금 횟수를 두 금액을 넣은 기간으로 나누고, 횟수의 해가 각 기간을 실제로 만들 수 있는지 확인한다.",
  cases: [
    [5, 8, 2, 5, 36],
    [8, 7, 6, 2, 26],
    [4, 6, 3, 7, 26],
    [7, 9, 5, 2, 35],
    [6, 8, 3, 6, 53],
    [9, 8, 4, 7, 41],
    [8, 6, 6, 3, 23],
    [12, 7, 7, 4, 43],
  ].map(make),
  solve(content, figure) {
    return fromPage(content, figure).answer;
  },
  methodEvidence(content, figure) {
    const { start, months, first, second, end, answer } = fromPage(
      content,
      figure,
    );
    return [
      [balance(start, months, first, second, end)],
      [reduced(start, months, first, second, end)],
      [answer],
    ];
  },
};
