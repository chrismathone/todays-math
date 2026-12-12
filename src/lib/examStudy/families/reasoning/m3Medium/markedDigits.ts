import type { ReasoningCase } from "../types";
import { coefficient, mark, medium, operand, read, signed } from "./shared";

const patterns = {
  first: "각 묶음의 첫 자리만 표시한다.",
  exceptLast: "각 묶음에서 마지막 자리만 빼고 나머지 자리를 모두 표시한다.",
  odd: "홀수 번째 묶음의 자리를 모두 표시한다.",
};

// Digits of x and y at marked positions, then at ordinary positions.
const decimals = [
  ["first", 1, 6, 7, 4, "x+ky"],
  ["first", 3, 2, 1, 6, "kx+y"],
  ["first", 8, 3, 2, 1, "x-ky"],
  ["first", 2, 1, 4, 7, "kx-y"],
  ["exceptLast", 8, 2, 4, 3, "x+ky"],
  ["exceptLast", 4, 7, 5, 2, "kx+y"],
  ["exceptLast", 2, 3, 6, 5, "x-ky"],
  ["exceptLast", 5, 7, 4, 3, "kx-y"],
  ["odd", 5, 2, 2, 3, "x+ky"],
  ["odd", 2, 8, 4, 2, "kx+y"],
  ["odd", 7, 6, 3, 4, "x-ky"],
  ["odd", 6, 8, 3, 2, "kx-y"],
] as const;

function ninths(n: number) {
  if (n % 9 === 0) return String(n / 9);
  const divisor = n % 3 === 0 ? 3 : 1;
  return `${n < 0 ? "-" : ""}\\frac{${Math.abs(n) / divisor}}{${9 / divisor}}`;
}

function make([
  pattern,
  s,
  t,
  x,
  y,
  expression,
]: (typeof decimals)[number]): ReasoningCase {
  const dx = s - x,
    dy = t - y;
  const timesX = expression.startsWith("k");
  const plus = expression.includes("+");
  const op = plus ? "+" : "-";
  const slope = timesX ? dx : plus ? dy : -dy;
  const constant = timesX ? (plus ? dy : -dy) : dx;
  const k = -constant / slope;
  const sum = (timesX ? k * x : x) + (plus ? 1 : -1) * (timesX ? y : k * y);
  const linear = `${coefficient(slope)}k${signed(constant)}`;
  const marked = pattern === "exceptLast";
  const run = marked ? 1 : 0;
  const growth =
    pattern === "first"
      ? "묶음의 첫 자리 다음에는 표시하지 않은 자리가 묶음마다 하나씩 늘어난다."
      : marked
        ? "묶음마다 마지막 한 자리만 제외했으므로 연달아 표시한 자리 수가 하나씩 늘어난다."
        : "짝수 번째 묶음에는 표시가 하나도 없고 그 길이는 두 자리씩 늘어난다.";
  const combine = (a: number, b: number, scale: string) =>
    timesX
      ? `${scale}\\times ${operand(a)}${op}${operand(b)}`
      : `${a}${op}${scale}\\times ${operand(b)}`;
  const answer = `$k=${k}$이고 식의 값은 $${ninths(sum)}$`;
  return {
    parameters: { pattern, marked: [s, t], ordinary: [x, y], expression },
    branch:
      pattern === "first"
        ? "첫 자리 뒤의 영이 늘어남"
        : marked
          ? "묶음마다 끝 자리만 영"
          : "짝수 번째 묶음 전체가 영",
    content: `소수점 아래 첫째 자리부터 차례로 $1$자리, $2$자리, $3$자리, $\\ldots$와 같이 한 묶음의 길이를 한 자리씩 늘려 가며 묶는다. ${patterns[pattern]} 두 소수 $x$, $y$의 정수 부분은 모두 $0$이다. 표시한 자리에서 두 수의 숫자는 각각 $${s}$, $${t}$이고 나머지 자리에서는 각각 $${x}$, $${y}$이다. 식 $${expression}$의 값이 유리수가 되게 하는 자연수 $k$와 그때의 식의 값을 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `같은 자리의 숫자끼리 바로 계산하면 받아올림이나 받아내림을 따져야 한다. 두 수의 공통된 자리 규칙을 이용하여 표시한 자리에만 $1$을 쓰고 나머지에는 $0$을 쓴 소수 $z$를 만든다. 정수 부분은 $0$이다.`,
      `${growth} 따라서 $z$에는 $${run}$이 아무리 길게 연달아 나와도 그 뒤에 다시 $${1 - run}$이 나온다.`,
      `순환마디가 있으면 그 안에 $${1 - run}$이 적어도 하나 있어야 하므로 순환이 시작된 뒤에는 순환마디의 길이만큼 $${run}$만 이어질 수 없다. 따라서 $z$는 순환하지 않는 무한소수이므로 무리수이다.`,
      `$1\\div 9=0.111\\ldots$이므로 소수점 아래에 $1$이 계속 이어지는 수는 $\\frac{1}{9}$이다. 따라서 소수점 아래 모든 자리에 $${x}$를 쓰면 $\\frac{${x}}{9}$이고 $${y}$를 쓰면 $\\frac{${y}}{9}$이다.`,
      `표시한 자리에서만 숫자를 바꾸면 된다. $${s}-${x}=${dx}$, $${t}-${y}=${dy}$이므로 $x=\\frac{${x}}{9}${dx > 0 ? "+" : ""}${coefficient(dx)}z$, $y=\\frac{${y}}{9}${dy > 0 ? "+" : ""}${coefficient(dy)}z$이다. 바꾼 숫자도 한 자리라서 이 식에서는 자리 사이에 올림이나 내림이 없다.`,
      `$${expression}$에서 $z$가 없는 부분은 $\\frac{${combine(x, y, "k")}}{9}$이고 $z$의 계수는 $${combine(dx, dy, "k")}=${linear}$이다.`,
      `계수가 영이 아닌데 식의 값이 유리수라면 유리수인 부분을 빼고 계수로 나누어 $z$를 유리수로 나타낼 수 있다. 이는 불가능하므로 $${linear}=0$이다. ${slope === 1 ? `따라서 $k=${k}$이다.` : `$${coefficient(slope)}k=${-constant}$에서 $k=${-constant}\\div ${operand(slope)}=${k}$이다.`}`,
      `실제로 $k=${k}$는 자연수이고 $${combine(dx, dy, String(k))}=0$이다. 따라서 $z$가 든 항이 사라지고 $${combine(x, y, String(k))}=${sum}$이다. 표시한 자리의 두 숫자로 계산해도 $${combine(s, t, String(k))}=${sum}$이므로 올림이나 내림을 하기 전의 계산 결과는 어느 자리에서나 같다.`,
      `$${sum}\\times \\frac{1}{9}=\\frac{${sum}}{9}${sum % 3 === 0 || sum < 0 ? `=${ninths(sum)}` : ""}$이므로 조건을 만족하는 값은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${run}$이 연달아 나오는 길이와 $${1 - run}$의 반복으로 $z$가 무리수임을 보인다.`,
        `표시한 자리에만 $1$을 쓴 소수 $z$를 만든다.`,
        `$x$에서 숫자 $${marked ? s : x}$가 이어지는 길이로 바로 순환하지 않음을 보인다.`,
        "소수점 아래가 끝나지 않기만 하면 무리수라고 한다.",
      ),
      mark(
        `두 소수를 $z$로 나타내어 $${expression}$에서 $z$의 계수가 $${linear}$임을 구한다.`,
        `표시한 자리의 숫자가 각각 $${dx}$, $${dy}$만큼 달라짐을 찾는다.`,
        `표시하지 않은 자리에만 $1$을 쓴 소수를 기준으로 두 식을 정리한다.`,
        "서로 다른 자릿값을 고려하지 않고 두 소수에서 숫자만 더한다.",
      ),
      mark(
        `계수가 영이어야 하는 이유와 $k=${k}$일 때의 유리수 값을 모두 확인한다.`,
        `$${linear}=0$을 풀어 $k=${k}$를 구한다.`,
        `서로 다른 두 자연수가 가능하다고 가정하고 두 식을 빼서 모순을 보인다.`,
        `$k=${k}$일 때만 계산한 뒤 다른 자연수를 제외하지 않는다.`,
      ),
    ],
  };
}

export const markedDigits = medium({
  id: "reasoning-m3-marked-digits",
  section: "무리수와 실수",
  title: "같은 자리에 표시한 두 무한소수에서 유리수 만들기",
  insight:
    "끊임없이 길어지는 숫자 묶음으로 순환할 수 없음을 보이고, 두 소수에서 그 부분만 사라지는 조건을 찾아야 한다.",
  cases: decimals.map(make),
  solve(content, figure) {
    const [, u, v, a, b, form] = read(
      content,
      figure,
      /^소수점 아래 첫째 자리부터 차례로 \$1\$자리, \$2\$자리, \$3\$자리, \$\\ldots\$와 같이 한 묶음의 길이를 한 자리씩 늘려 가며 묶는다\. (각 묶음의 첫 자리만 표시한다|각 묶음에서 마지막 자리만 빼고 나머지 자리를 모두 표시한다|홀수 번째 묶음의 자리를 모두 표시한다)\. 두 소수 \$x\$, \$y\$의 정수 부분은 모두 \$0\$이다\. 표시한 자리에서 두 수의 숫자는 각각 \$([0-9])\$, \$([0-9])\$이고 나머지 자리에서는 각각 \$([0-9])\$, \$([0-9])\$이다\. 식 \$(x\+ky|x-ky|kx\+y|kx-y)\$의 값이 유리수가 되게 하는 자연수 \$k\$와 그때의 식의 값을 구하고 그 이유를 설명하시오\.$/,
    );
    if (u === a || v === b) throw Error("바뀌지 않는 소수 자리가 있습니다.");
    // In all three patterns the indicator is aperiodic. For a rational
    // total the two positional contributions must therefore coincide.
    // The ratio of two nonzero digit differences can be at most nine.
    for (let k = 1; k <= 9; k++) {
      const contribution = (i: number, j: number) => {
        switch (form) {
          case "x+ky":
            return i + k * j;
          case "x-ky":
            return i - k * j;
          case "kx+y":
            return k * i + j;
          case "kx-y":
            return k * i - j;
          default:
            throw Error("식이 올바르지 않습니다.");
        }
      };
      const value = contribution(+u, +v);
      if (value === contribution(+a, +b))
        return `$k=${k}$이고 식의 값은 $${ninths(value)}$`;
    }
    throw Error("조건에 맞는 자연수가 없습니다.");
  },
});
