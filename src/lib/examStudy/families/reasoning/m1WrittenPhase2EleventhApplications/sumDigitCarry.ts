import { list, mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const stem =
  /^두 자리 자연수 두 개의 십의 자리 숫자는 각각 \$(\d+)\$, \$(\d+)\$이고, 두 수의 일의 자리 숫자는 같다\. 두 수를 더한 값에서 십의 자리 숫자와 일의 자리 숫자의 차는 \$(\d+)\$이며, 어느 자리의 숫자가 더 큰지는 적혀 있지 않다\. 두 수의 공통인 일의 자리 숫자로 가능한 값을 모두 구하고 풀이를 쓰시오\.$/u;

function answerText(digits: number[]) {
  return digits.length
    ? `가능한 일의 자리 숫자는 ${list(digits)}이다.`
    : "조건을 만족하는 일의 자리 숫자가 없다.";
}

function sumExpression(a: number, b: number) {
  return `$(${10 * a}+x)+(${10 * b}+x)=${10 * (a + b)}+2x$`;
}

function place(carry: number, tens: number) {
  return `십의 자리 숫자는 $${tens}$, 일의 자리 숫자는 $${carry ? "2x-10" : "2x"}$이다.`;
}

function make([a, b, gap]: number[]): ReasoningCase {
  const base = `두 수의 공통인 일의 자리 숫자를 $x$라 하면 두 수의 합은 ${sumExpression(a, b)}이다. $x$는 $0$부터 $9$까지의 정수이므로 일의 자리에서 올림은 없거나 한 번이다.`;
  const found: number[] = [];
  const checks = [0, 1].map((carry) => {
    const first = 5 * carry;
    const last = first + 4;
    const tens = (a + b + carry) % 10;
    const head = carry
      ? "일의 자리에서 올림이 한 번이면"
      : "일의 자리에서 올림이 없으면";
    const digit = carry ? "2x-10" : "2x";
    const unitOptions = [tens - gap, tens + gap];
    const trials = unitOptions.map((n) => {
      const result = n / 2 + 5 * carry;
      if (result >= first && result <= last && Number.isInteger(result)) {
        found.push(result);
        return `$${digit}=${n}$에서 $x=${result}$이며 이 범위의 정수이다.`;
      }
      return `$${digit}=${n}$에서 $x=${result}$이며 이 범위의 정수가 아니다.`;
    });
    return `${head} $${first}$ 이상 $${last}$ 이하의 정수만 가능하다. 이때 ${place(carry, tens)} ${trials.join(" ")}`;
  });
  found.sort((a, b) => a - b);
  const answer = answerText(found);
  const verify = found.length
    ? found
        .map((digit) => {
          const sum = 10 * (a + b) + 2 * digit;
          return `$x=${digit}$일 때 두 수의 합이 $${sum}$이고, 그 십의 자리 숫자와 일의 자리 숫자의 차는 $${gap}$이다.`;
        })
        .join(" ")
    : "올림이 없을 때와 한 번 있을 때 모두 가능한 숫자가 남지 않는다.";
  return {
    parameters: { a, b, gap },
    branch: `가능한 숫자 ${found.length}개`,
    content: `두 자리 자연수 두 개의 십의 자리 숫자는 각각 $${a}$, $${b}$이고, 두 수의 일의 자리 숫자는 같다. 두 수를 더한 값에서 십의 자리 숫자와 일의 자리 숫자의 차는 $${gap}$이며, 어느 자리의 숫자가 더 큰지는 적혀 있지 않다. 두 수의 공통인 일의 자리 숫자로 가능한 값을 모두 구하고 풀이를 쓰시오.`,
    answer,
    steps: [
      base,
      "십의 자리 숫자보다 주어진 차만큼 작거나 큰 값이 일의 자리 숫자가 될 수 있다.",
      ...checks,
      verify,
      answer,
    ],
    methods: [
      mark(
        base,
        "두 자리 자연수 중 하나를 자릿값과 공통인 일의 자리 숫자로 나타냈다.",
        "두 수의 일의 자리 숫자를 더하면 같은 숫자의 두 배가 됨을 이용하여 합을 나타냈다.",
        "십의 자리의 숫자에 십을 곱하지 않고 두 수의 합을 나타냈다.",
      ),
      mark(
        checks.join(" "),
        "올림이 있거나 없는 한 가지 경우에 합의 두 자리 숫자를 바르게 나타냈다.",
        "각 경우에서 합의 일의 자리 숫자를 먼저 찾고 두 수의 공통인 일의 자리 숫자를 역산했다.",
        "십의 자리에서 백의 자리로 올림이 있을 때도 십의 자리 숫자를 두 자리 수로 두었다.",
      ),
      mark(
        `${verify} ${answer}`,
        "남은 숫자 하나를 대입하여 합의 두 자리 숫자의 차를 확인했다.",
        "가능한 공통 숫자 전부에서 합을 구해 두 자리 숫자의 차를 확인했다.",
        "한 자리가 다른 자리보다 큰 방향만 검사했다.",
      ),
    ],
  };
}

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [a, b, gap] = read(content, figure, stem).map(Number);
  const digits = Array.from({ length: 10 }, (_, i) => i).filter((digit) => {
    const first = Number(`${a}${digit}`);
    const second = Number(`${b}${digit}`);
    const [units, tens] = (first + second)
      .toString()
      .split("")
      .reverse()
      .map(Number);
    return Math.abs(tens - units) === gap;
  });
  return { a, b, digits };
}

export const sumDigitCarry: ReasoningFamily = {
  id: "reasoning-m1-phase2-sum-digit-carry",
  grade: "중1",
  section: "일차방정식의 활용(수)",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c5"],
  title: "합의 두 자리 차이와 올림을 이용한 공통 숫자 복원",
  insight:
    "일의 자리에서 올림이 생기는지에 따라 합의 자리 숫자를 다르게 쓰고, 두 자리의 차가 맞는 정수 후보를 역산한다.",
  cases: [
    [2, 4, 2],
    [3, 4, 2],
    [4, 5, 3],
    [5, 7, 2],
    [7, 8, 4],
    [1, 2, 3],
    [4, 8, 5],
    [3, 9, 1],
  ].map(make),
  solve(content, figure) {
    return answerText(fromPage(content, figure).digits);
  },
  methodEvidence(content, figure) {
    const { a, b, digits } = fromPage(content, figure);
    const tens = (digit: number) =>
      Number(String(10 * a + digit + 10 * b + digit).at(-2));
    return [
      [sumExpression(a, b)],
      [place(0, tens(0)), place(1, tens(5))],
      [answerText(digits)],
    ];
  },
};
