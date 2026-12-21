import type { ReasoningCase } from "../types";
import { mark, numbers, read, tex, written } from "./shared";

const prompt =
  /두 자리 자연수의 십의 자리 숫자와 일의 자리 숫자는 모두 홀수이고 합은 \$(\d+)\$이다\. 두 숫자의 자리를 바꾼 수에서 처음 수를 뺀 값이 \$(\d+)\$ (이상|초과)이다\. 이 조건을 만족하는 처음 수 중 가장 큰 수를 부등식을 세워 구하시오\./u;
const answer = (value: number) => tex`처음 수의 최댓값은 $${value}$이다.`;
const bandPrompt =
  /^두 자리 자연수의 십의 자리 숫자와 일의 자리 숫자는 모두 홀수이고 합은 \$(\d+)\$이다\. 두 숫자의 자리를 바꾼 수에서 처음 수를 뺀 값은 \$(-?\d+)\$ 이상 \$(-?\d+)\$ 이하이다\. 두 경계를 함께 만족하는 처음 수를 모두 구하고, 부등식으로 설명하시오\.$/u;
const bandAnswer = (values: number[]) =>
  `조건을 만족하는 수는 $${values.join(",")}$이다.`;

function makeBand(sum: number, low: number, high: number): ReasoningCase {
  const minimum = Math.max(1, sum - 9, Math.ceil((9 * sum - high) / 18));
  const maximum = Math.min(9, sum - 1, Math.floor((9 * sum - low) / 18));
  const candidates = [1, 3, 5, 7, 9].filter(
    (x) => minimum <= x && x <= maximum,
  );
  const values = candidates.map((x) => 9 * x + sum);
  const valuesText = bandAnswer(values);
  const model = tex`십의 자리 숫자를 $x$라 하면 일의 자리 숫자는 $${sum}-x$이다. 처음 수는 $9x+${sum}$이고 바꾼 수는 $${10 * sum}-9x$이므로, 바꾼 수에서 처음 수를 빼면 $${9 * sum}-18x$가 된다.`;
  const limits = tex`주어진 두 경계에서 $${low}\le ${9 * sum}-18x\le ${high}$이다. 따라서 $${9 * sum - high}\le 18x\le ${9 * sum - low}$이고, 각 자리의 숫자가 $1$ 이상 $9$ 이하인 조건까지 적용하면 정수 $x$는 $${minimum}\le x\le ${maximum}$을 만족해야 한다.`;
  const final = tex`$x$도 홀수이므로 가능한 십의 자리 숫자는 $${candidates.join(",")}$이다. 각각 $9x+${sum}$에 대입한다. ${valuesText}`;
  return {
    parameters: { sum, low, high },
    branch: "자리 바꿈 차의 양쪽 경계를 함께 적용",
    content: tex`두 자리 자연수의 십의 자리 숫자와 일의 자리 숫자는 모두 홀수이고 합은 $${sum}$이다. 두 숫자의 자리를 바꾼 수에서 처음 수를 뺀 값은 $${low}$ 이상 $${high}$ 이하이다. 두 경계를 함께 만족하는 처음 수를 모두 구하고, 부등식으로 설명하시오.`,
    answer: valuesText,
    steps: [
      "십의 자리와 일의 자리는 자리값이 서로 다르다.",
      model,
      limits,
      "숫자 합이 짝수이므로 십의 자리 숫자가 홀수일 때 일의 자리 숫자도 홀수이다.",
      final,
    ],
    methods: [
      mark(
        model,
        "처음 수나 바꾼 수 중 한 수를 십의 자리 숫자의 식으로 나타냈다.",
        "바꾼 수에서 처음 수를 뺀 값이 일의 자리와 십의 자리 숫자의 차에 아홉을 곱한 값임을 증명했다.",
        "십의 자리 숫자의 자리값도 일의 자리 숫자와 같은 크기로 계산했다.",
      ),
      mark(
        limits,
        "두 경계 중 하나에서 십의 자리 숫자가 만족하는 부등식을 바르게 세웠다.",
        "바꾼 수와 처음 수의 차가 십의 자리 숫자가 커질수록 줄어든다는 것을 이용해 두 경계를 각각 구했다.",
        "차의 아래쪽 경계를 십의 자리 숫자의 아래쪽 경계로 그대로 옮겼다.",
      ),
      mark(
        final,
        "가능한 홀수 십의 자리 숫자 또는 조건에 맞는 두 자리 수를 하나 이상 바르게 구했다.",
        "두 부등식이 동시에 허용하는 홀수 값들을 두 자리 수로 바꿔 원래 조건을 확인했다.",
        "한 경계만 만족하는 두 자리 수를 답으로 썼다.",
      ),
    ],
  };
}

function verifyBand(content: string, figure?: Record<string, unknown>) {
  const [sum, low, high] = read(content, figure, bandPrompt).map(Number);
  const values: number[] = [];
  for (let integer = 11; integer < 100; integer += 2) {
    const tens = Math.floor(integer / 10);
    const units = integer % 10;
    const difference = 10 * units + tens - integer;
    if (
      tens % 2 &&
      tens + units === sum &&
      low <= difference &&
      difference <= high
    )
      values.push(integer);
  }
  if (!values.length) throw Error("두 경계를 만족하는 수가 있어야 합니다.");
  return { sum, low, high, values };
}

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
  cases: [
    ...[8, 10, 12, 14, 16].flatMap((sum) =>
      [-8, -4, -1, 0].map((offset) => make(sum, offset)),
    ),
    ...[
      [8, -18, 18],
      [8, 10, 55],
      [10, -36, 1],
      [10, 0, 37],
      [10, -54, -17],
      [12, -19, 19],
      [12, 0, 20],
      [14, -37, 18],
      [14, -5, 39],
      [16, -20, 19],
    ].map(([sum, low, high]) => makeBand(sum, low, high)),
  ],
  solve(content, figure) {
    if (bandPrompt.test(content))
      return bandAnswer(verifyBand(content, figure).values);
    return answer(solvePrinted(content, figure).n);
  },
  methodEvidence(content, figure) {
    if (bandPrompt.test(content)) {
      const { sum, low, high, values } = verifyBand(content, figure);
      return [
        [tex`$${9 * sum}-18x$`],
        [tex`$${low}\le ${9 * sum}-18x\le ${high}$`],
        [bandAnswer(values)],
      ];
    }
    const { n, sum, limit, reversed, closed } = solvePrinted(content, figure);
    return [
      [tex`$${9 * sum}-18x$`],
      [tex`$${9 * sum}-18x${closed ? "\\ge " : ">"}${limit}$`],
      [tex`$${reversed}-${n}=${reversed - n}$`, answer(n)],
    ];
  },
});
