import { mark, read, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "순환소수의 분수 표현";
const tex = String.raw;

function subtractionAnswer(numerator: number) {
  return tex`바르게 뺀 결과는 $9x=${numerator}$이다. 약분하기 전의 분수는 $\dfrac{${numerator}}{9}$이다.`;
}

function readSubtraction(content: string) {
  const [whole, digits, shifted, shiftedDigits, recorded] = read(
    content,
    /^어떤 학생의 계산 기록에 \$x=(\d+)\.(\d{3})\\cdots\$, \$10x=(\d+)\.(\d{3})\\cdots\$가 쓰여 있다\. 그 아래에 적힌 두 식의 뺄셈 결과는 \$9x=(\d+)\$이다\. 소수 부분이 없어지는 이유를 설명하고, 뺄셈 결과를 고쳐 \$x\$를 약분하기 전의 분수로 나타내시오\.$/,
  );
  const first = Number(whole);
  const digit = Number(digits[0]);
  requireCondition(
    first > 0 &&
      digit > 0 &&
      digit < 9 &&
      digits === String(digit).repeat(3) &&
      digits === shiftedDigits &&
      Number(shifted) === 10 * first + digit &&
      recorded === shifted,
  );
  return {
    first,
    digit,
    shifted: Number(shifted),
    numerator: 9 * first + digit,
  };
}

const transitionStem =
  /^어떤 학생이 순환소수 \$x=(\d+)\.(\d)(\d{3})\\cdots\$를 분수로 바꾸면서 \$10x-x\$를 계산하려 한다\. 두 소수 부분이 바로 없어지는지 판단하시오\. 필요한 두 배수를 골라 빼고, 약분하기 전의 분수로 나타내시오\.$/;

function transitionAnswer(numerator: number) {
  return tex`$10x-x$로는 소수 부분이 없어지지 않는다. 바르게 뺀 결과는 $90x=${numerator}$이고, 약분하기 전의 분수는 $\dfrac{${numerator}}{90}$이다.`;
}

function transitionEdition(whole: number, prefix: number, digit: number) {
  const tail = String(digit).repeat(3);
  const low = 10 * whole + prefix;
  const high = 10 * low + digit;
  const numerator = high - low;
  const answer = transitionAnswer(numerator);
  return {
    parameters: { whole, prefix, digit },
    branch: "순환하지 않는 자리까지 옮긴 뒤 같은 꼬리를 소거",
    content: tex`어떤 학생이 순환소수 $x=${whole}.${prefix}${tail}\cdots$를 분수로 바꾸면서 $10x-x$를 계산하려 한다. 두 소수 부분이 바로 없어지는지 판단하시오. 필요한 두 배수를 골라 빼고, 약분하기 전의 분수로 나타내시오.`,
    ...response(
      answer,
      tex`$x$의 소수점 아래 첫 숫자 $${prefix}$는 뒤에서 반복되는 숫자 $${digit}$와 다르다.`,
      mark(
        tex`$10x=${low}.${tail}\cdots$이다. 원래 $x$의 소수점 아래 첫 숫자는 $${prefix}$이고 $10x$의 첫 숫자는 $${digit}$이므로 바로 빼면 소수 부분이 없어지지 않는다.`,
        "두 소수의 소수점 아래 첫 숫자를 올바르게 비교했다.",
        "두 수를 세로로 쓴 뒤 소수점 바로 다음 자리부터 값이 달라짐을 보였다.",
        "반복되는 숫자가 같다는 이유만으로 소수 부분 전체가 같다고 보았다.",
      ),
      tex`한 자리 더 옮기면 $100x=${high}.${tail}\cdots$이므로 $10x$와 $100x$는 소수 부분이 모두 같다.`,
      mark(
        tex`뺄셈은 $100x-10x$로 한다. 두 정수 부분의 차는 $${high}-${low}=${numerator}$이므로 $90x=${numerator}$가 남는다.`,
        "두 소수 부분이 같은 배수들을 골랐거나, 두 정수 부분의 차를 올바르게 계산했다.",
        "먼저 $10x$를 하나의 수로 보고 그 수의 열 배에서 원래 값을 뺐다.",
        "같은 소수 부분을 가진 두 배수가 아닌 $100x$와 $x$를 바로 뺐다.",
      ),
      answer,
    ),
  };
}

function checkTransition(content: string) {
  const [whole, prefix, tail] = read(content, transitionStem);
  const digit = tail[0];
  requireCondition(
    prefix !== digit && tail === digit.repeat(3) && !["0", "9"].includes(digit),
  );
  const low = Number(whole + prefix);
  const high = Number(whole + prefix + digit);
  // x is whole + prefix/10 + digit/90 from the place values of its tail.
  const numerator = 90 * Number(whole) + 9 * Number(prefix) + Number(digit);
  return {
    answer: transitionAnswer(numerator),
    methods: [
      [tex`$10x=${low}.${tail}\cdots$`],
      [`${high}-${low}=${numerator}`],
    ],
  };
}

const integerParts: ReasoningFamily = {
  id: "reasoning-m2-basic-repeating-subtract-integer-parts",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "같은 순환 부분을 없앨 때 남는 정수 부분",
  insight:
    "계산 기록에 있는 두 소수의 꼬리가 같음을 확인한다. 양쪽에서 같은 소수 부분을 뺀 뒤 남는 두 정수의 차로 분자를 바로잡는다.",
  cases: [
    ...range(1, 8).flatMap((whole) =>
      [2, 3, 5, 7].map((digit) => {
        const tail = String(digit).repeat(3);
        const shifted = 10 * whole + digit;
        const numerator = shifted - whole;
        return {
          parameters: { whole, digit },
          branch: "같은 소수 부분과 두 정수 부분 구별",
          content: tex`어떤 학생의 계산 기록에 $x=${whole}.${tail}\cdots$, $10x=${shifted}.${tail}\cdots$가 쓰여 있다. 그 아래에 적힌 두 식의 뺄셈 결과는 $9x=${shifted}$이다. 소수 부분이 없어지는 이유를 설명하고, 뺄셈 결과를 고쳐 $x$를 약분하기 전의 분수로 나타내시오.`,
          ...response(
            subtractionAnswer(numerator),
            tex`$x$와 $10x$를 소수점에 맞추어 놓으면 정수 부분은 각각 $${whole}$, $${shifted}$이다.`,
            mark(
              tex`두 수의 소수 부분은 모두 $0.${tail}\cdots$로, $${digit}$가 처음 자리부터 끝없이 반복된다. 같은 소수 부분끼리 빼면 그 차는 $0$이다.`,
              "두 식의 소수 부분이 같다는 사실을 적었다.",
              "두 식을 세로로 써서 소수점 아래의 각 자리가 같음을 보여도 된다.",
              "처음 한 자리만 같으면 소수 부분이 없어진다고 보았다.",
            ),
            tex`소수 부분이 없어지고 두 정수 부분의 차만 남는다.`,
            mark(
              tex`$10x-x=9x$이고 정수 부분의 차는 $${shifted}-${whole}=${numerator}$이다. 계산 기록에서 $x$의 정수 부분 $${whole}$도 빼어 $9x=${numerator}$로 고쳐야 한다.`,
              "정수 부분 두 개를 올바른 순서로 빼는 식을 세웠다.",
              "두 수에서 공통인 소수 부분을 각각 제외한 뒤 남은 정수를 빼도 된다.",
              "큰 수의 정수 부분을 그대로 적고 작은 수의 정수 부분을 빼지 않았다.",
            ),
            tex`$9x=${numerator}$의 양변을 $9$로 나누면 약분하기 전의 분수는 $x=\dfrac{${numerator}}{9}$이다.`,
          ),
        };
      }),
    ),
    ...range(1, 4).flatMap((whole) =>
      range(1, 8).map((prefix) =>
        transitionEdition(whole, prefix, (prefix % 8) + 1),
      ),
    ),
  ],
  solve(content, figure) {
    requireCondition(figure === undefined);
    if (transitionStem.test(content)) return checkTransition(content).answer;
    return subtractionAnswer(readSubtraction(content).numerator);
  },
  methodEvidence(content) {
    if (transitionStem.test(content)) return checkTransition(content).methods;
    const { digit, shifted, first, numerator } = readSubtraction(content);
    return [
      [tex`0.${String(digit).repeat(3)}\cdots`],
      [`${shifted}-${first}=${numerator}`],
    ];
  },
};

function shiftAnswer(multiplier: number, head: string, repeatedDigits: string) {
  return tex`$x$와 소수 부분이 같은 것 중 가장 작은 배수는 $${multiplier}x$이다. 소수로 쓰면 $${head}.${repeatedDigits}\cdots$이다.`;
}

function readShift(content: string) {
  const [printed] = read(
    content,
    /^순환소수 \$x=0\.(\d{4}|\d{6})\\cdots\$를 분수로 고치기 위해 같은 소수 부분끼리 빼려고 한다\. \$10x\$, \$100x\$, \$1000x\$ 중에서 \$x\$와 소수 부분이 같은 식을 찾아 그중 배수가 가장 작은 것을 고르시오\. 고른 식을 소수로 나타내고, 소수점을 옮겼을 때의 반복되는 숫자를 근거로 설명하시오\.$/,
  );
  const size = printed.length / 2;
  const cycle = printed.slice(0, size);
  requireCondition(
    printed === cycle.repeat(2) &&
      new Set(cycle).size === size &&
      !cycle.includes("0"),
  );
  const digits = cycle.repeat(5);
  const shift = [1, 2, 3].find(
    (places) => digits.slice(places, places + size) === cycle,
  );
  requireCondition(shift !== undefined);
  return {
    multiplier: 10 ** shift,
    head: digits.slice(0, shift),
    repeated: printed,
    size,
  };
}

const firstShift: ReasoningFamily = {
  id: "reasoning-m2-basic-repeating-match-first-shift",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "원래 소수 부분과 처음 일치하는 배수 찾기",
  insight:
    "두 자리 또는 세 자리 순환마디에서 소수점 아래 첫 숫자를 비교한다. 한 마디만큼 옮기면 원래와 같은 순서로 이어지므로, 처음 가능한 배수를 고른다.",
  cases: range(1, 8).flatMap((first) =>
    [1, 2].flatMap((step) =>
      [2, 3].map((size) => {
        const second = 1 + ((first - 1 + step) % 8);
        const third = 1 + ((first - 1 + 2 * step) % 8);
        const cycle =
          size === 2 ? `${first}${second}` : `${first}${second}${third}`;
        const repeated = cycle.repeat(2);
        const multiplier = 10 ** size;
        return {
          parameters: { cycle },
          branch: size === 2 ? "두 자리 순환마디" : "세 자리 순환마디",
          content: tex`순환소수 $x=0.${repeated}\cdots$를 분수로 고치기 위해 같은 소수 부분끼리 빼려고 한다. $10x$, $100x$, $1000x$ 중에서 $x$와 소수 부분이 같은 식을 찾아 그중 배수가 가장 작은 것을 고르시오. 고른 식을 소수로 나타내고, 소수점을 옮겼을 때의 반복되는 숫자를 근거로 설명하시오.`,
          ...response(
            shiftAnswer(multiplier, cycle, repeated),
            tex`$x$의 소수점 아래에는 $${cycle}$이 순서대로 반복되며 첫 자리는 $${first}$이다.`,
            mark(
              size === 2
                ? tex`$10$배 하면 소수점이 한 자리 오른쪽으로 이동한다. $10x$의 소수점 아래 첫 자리는 $${second}$이므로 $x$의 소수 부분과 다르다.`
                : tex`$10$배와 $100$배를 하면 소수점이 각각 한 자리, 두 자리 오른쪽으로 이동한다. $10x$의 소수점 아래 첫 자리는 $${second}$이고 $100x$의 첫 자리는 $${third}$이다. 둘 다 $x$의 첫 자리인 $${first}$과 다르다.`,
              "더 작은 배수 중 하나의 소수점 이동이나 이동 뒤 첫 자리를 바르게 설명했다.",
              "더 작은 배수의 소수 부분을 몇 자리 적어 비교해도 된다.",
              "소수점 이동 뒤에도 소수 부분의 첫 자리가 그대로라고 보았다.",
            ),
            tex`소수점을 오른쪽으로 $${size}$자리 옮기면 순환마디 한 번이 정수 부분으로 넘어간다.`,
            mark(
              tex`$${multiplier}x=${cycle}.${repeated}\cdots$이다. 소수점 아래에 다시 $${cycle}$이 같은 순서로 끝없이 이어지므로 $x$와 소수 부분이 같다.`,
              "해당 배수를 찾아 소수점 아래에 원래 순환마디가 이어진다는 점을 설명했다.",
              "처음 순환마디를 표시한 뒤 소수점이 놓이는 자리를 보여도 된다.",
              "소수점이 한 순환마디만큼 이동한 뒤에도 다른 숫자부터 반복된다고 했다.",
            ),
            shiftAnswer(multiplier, cycle, repeated),
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { multiplier, head, repeated } = readShift(content);
    return shiftAnswer(multiplier, head, repeated);
  },
  methodEvidence(content) {
    const { multiplier, head, size, repeated } = readShift(content);
    return [
      [size === 2 ? "$10x$" : "$100x$"],
      [tex`${multiplier}x=${head}.${repeated}\cdots`],
    ];
  },
};

export const m2BasicRepeatingDecimals = [integerParts, firstShift];
