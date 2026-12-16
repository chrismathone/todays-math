import type { ReasoningCase } from "../types";
import { mark, numbers, read, tex, written } from "./shared";

const prompt =
  /두 자리 자연수의 십의 자리 숫자와 일의 자리 숫자는 모두 홀수이고 합은 \$(\d+)\$이다\. 두 숫자의 자리를 바꾼 수에서 처음 수를 뺀 값이 \$(\d+)\$ (이상|초과)이다\. 이 조건을 만족하는 처음 수 중 가장 큰 수를 부등식을 세워 구하시오\./u;
const answer = (value: number) => tex`처음 수의 최댓값은 $${value}$이다.`;

function make(sum: number, offset: number): ReasoningCase {
  const tens = 2 * Math.floor((sum - 4) / 4) + 1;
  const limit = 9 * (sum - 2 * tens) + offset;
  const closed = offset === 0;
  const units = sum - tens;
  const original = 10 * tens + units;
  const reversed = 10 * units + tens;
  const next = tens + 2;
  const nextUnits = sum - next;
  const nextDifference = 9 * (nextUnits - next);
  const digits = tex`십의 자리 숫자를 $x$라 하면 일의 자리 숫자는 $${sum}-x$이다. 두 자리 숫자는 각각 $1$부터 $9$까지의 홀수여야 한다.`;
  const expressions = tex`처음 수는 $10x+(${sum}-x)=9x+${sum}$이다. 자리를 바꾼 수는 $10(${sum}-x)+x=${10 * sum}-9x$이다. 따라서 자리를 바꾼 수에서 처음 수를 빼면 $${9 * sum}-18x$이다.`;
  const inequality = tex`차가 $${limit}$ ${closed ? "이상" : "초과"}이므로 $${9 * sum}-18x${closed ? "\\ge " : ">"}${limit}$이다. 양변에 $18x$를 더하고 $${limit}$를 빼면 $18x${closed ? "\\le " : "<"}${9 * sum - limit}$이다.`;
  const boundary = tex`$x=${tens}$이면 두 숫자는 $${tens}$와 $${units}$이고 $${reversed}-${original}=${reversed - original}$이므로 조건에 맞는다. 다음으로 큰 홀수 $${next}$를 쓰면 두 숫자는 $${next}$와 $${nextUnits}$이고 그 차는 $${nextDifference}$로 기준보다 작다. $18x$는 $x$가 클수록 커지므로 그보다 큰 홀수도 모두 제외된다.`;
  const final = tex`처음 수는 $9x+${sum}$이므로 가능한 $x$ 중 가장 큰 값 $${tens}$에서 처음 수도 가장 크다. ${answer(original)}`;
  return {
    parameters: { sum, offset },
    branch: closed ? "차가 경계와 같음" : "차가 경계를 넘음",
    content: tex`두 자리 자연수의 십의 자리 숫자와 일의 자리 숫자는 모두 홀수이고 합은 $${sum}$이다. 두 숫자의 자리를 바꾼 수에서 처음 수를 뺀 값이 $${limit}$ ${closed ? "이상" : "초과"}이다. 이 조건을 만족하는 처음 수 중 가장 큰 수를 부등식을 세워 구하시오.`,
    answer: answer(original),
    steps: [digits, expressions, inequality, boundary, final],
    methods: [
      mark(
        digits + " " + expressions,
        "한 자리 숫자를 다른 자리 숫자로 표현하고 처음 수를 바르게 썼다.",
        "자리 바꿈으로 생기는 차를 일의 자리와 십의 자리 숫자 차의 아홉 배로 설명했다.",
        "십의 자리가 나타내는 자릿값을 곱하지 않았다.",
      ),
      mark(
        inequality,
        "차와 기준값을 비교하는 부등식에서 등호 포함 여부를 바르게 썼다.",
        "십의 자리 숫자가 커질 때 자리 바꿈 전후의 차가 얼마나 줄어드는지 식으로 설명하고 기준과 비교했다.",
        "처음 수에서 바꾼 수를 빼거나 초과를 이상으로 바꾸었다.",
      ),
      mark(
        boundary + " " + final,
        "조건에 맞는 가장 큰 십의 자리 숫자를 찾았으나, 더 큰 수가 불가능한 이유를 쓰지 않았다.",
        "큰 두 자리 홀수에서부터 두 자리 숫자가 모두 홀수이고 합이 맞는 수만 남겨, 처음으로 차의 부등식을 만족하는 수를 골랐다.",
        "십의 자리 숫자가 홀수여야 한다는 조건을 빠뜨렸다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const [digitSum, bound, mode] = read(content, figure, prompt);
  const sum = Number(digitSum);
  const limit = Number(bound);
  const closed = mode === "이상";
  for (let n = 99; n >= 11; n--) {
    const tens = Math.floor(n / 10);
    const units = n % 10;
    const reversed = 10 * units + tens;
    const difference = reversed - n;
    if (
      tens % 2 === 1 &&
      units % 2 === 1 &&
      tens + units === sum &&
      (closed ? difference >= limit : difference > limit)
    )
      return { n, sum, limit, reversed, closed };
  }
  throw Error("자리 조건에 맞는 수가 없습니다.");
}

export const reversedOddDigits = written({
  id: "reasoning-m2-phase2-reversed-odd-digits",
  section: numbers,
  title: "홀수 자리 숫자를 바꾼 뒤의 차를 만족하는 가장 큰 수",
  insight:
    "자리 바꿈 전후의 차를 십의 자리 숫자의 식으로 나타내고, 차의 조건과 홀수 자릿수 조건을 함께 적용해 최댓값을 검산한다.",
  prerequisites: ["m2-02-02-c1"],
  cases: [8, 10, 12, 14, 16].flatMap((sum) =>
    [-8, -4, -1, 0].map((offset) => make(sum, offset)),
  ),
  solve(content, figure) {
    return answer(solvePrinted(content, figure).n);
  },
  methodEvidence(content, figure) {
    const { n, sum, limit, reversed, closed } = solvePrinted(content, figure);
    return [
      [tex`$${9 * sum}-18x$`],
      [tex`$${9 * sum}-18x${closed ? "\\ge " : ">"}${limit}$`],
      [tex`$${reversed}-${n}=${reversed - n}$`, answer(n)],
    ];
  },
});
