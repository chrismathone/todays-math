import { tuples } from "../middle/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { factor, readNumbers } from "./shared";

// Only the printed sum in lowest terms. The two tails can produce a carry.
const sums = [
  [277, 330],
  [59, 110],
  [131, 165],
  [929, 990],
  [631, 495],
  [299, 330],
  [157, 165],
  [689, 495],
  [497, 495],
  [59, 55],
  [283, 330],
  [25, 22],
  [193, 165],
  [529, 330],
  [179, 165],
] as const;

function make([num, den]: (typeof sums)[number]): ReasoningCase {
  const n = num * (990 / den),
    rem = n % 11;
  const differences = [rem, rem - 11];
  const trials = differences.map((t) => {
    const total = (n - 100 * t) / 11;
    const c = Math.floor(total / 19),
      a = total % 19,
      b = c + t;
    const why =
      a > 9
        ? `나머지 $${a}$는 한 자리 숫자가 아니므로 이때는 불가능하다.`
        : c > 9
          ? `몫 $${c}$가 한 자리가 아니므로 이때는 불가능하다.`
          : b < 0 || b > 9
            ? `$b=${c}+${factor(t)}=${b}$는 한 자리 숫자가 아니므로 제외한다.`
            : `$a=${a}$, $c=${c}$이고 $b=${c}+${factor(t)}=${b}$이므로 세 숫자가 모두 가능하다.`;
    return {
      a,
      b,
      c,
      working: `$t=${t}$이면 $a+19c=(${n}-100\\times${factor(t)})\\div11=${total}$이다. $${total}=19\\times${c}+${a}$이다. ${why}`,
    };
  });
  const valid = trials
    .filter(({ a, b, c }) => a <= 9 && b >= 0 && b <= 9 && c <= 9)
    .sort((l, r) => l.a - r.a);
  const answer = tuples(valid.map((t) => [t.a, t.b, t.c]));
  return {
    parameters: { num, den },
    branch:
      valid.length === 2
        ? "both-differences"
        : trials.some((t) => t.a > 9)
          ? "large-remainder"
          : "other-digit-outside",
    content: `한 자리 숫자 $a$, $b$, $c$로 두 소수를 만든다. $x=0.bcaca\\ldots$에서는 $b$ 뒤에 $c$, $a$가 번갈아 나오고, $y=0.cabab\\ldots$에서는 $c$ 뒤에 $a$, $b$가 번갈아 나온다. $x+y=\\frac{${num}}{${den}}$일 때 가능한 $(a,b,c)$를 모두 찾고 다른 짝이 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `각 소수에서 첫 자리 뒤의 두 숫자가 반복되므로 소수점을 한 자리와 세 자리 옮긴 두 식에서 소수 부분을 맞춘다. 이렇게 하면 주어진 합을 숫자에 대한 식으로 바꿀 수 있다.`,
      `$x$에서는 $1000x-10x=(100b+10c+a)-b$이므로 $990x=99b+10c+a$이다. $y$에서는 $1000y-10y=(100c+10a+b)-c$이므로 $990y=99c+10a+b$이다.`,
      `두 식을 더하면 $11a+100b+109c=990\\times\\frac{${num}}{${den}}=${990 / den}\\times${num}=${n}$이다. $a$의 계수가 $11$이므로 다른 두 계수에서도 $11$의 배수를 떼어 낸다.`,
      `$100=11\\times9+1$, $109=11\\times10-1$에서 $${n}=11(a+9b+10c)+(b-c)$이다. 두 숫자의 차 $t=b-c$는 $-9$부터 $9$까지만 가능하다.`,
      `$${n}=11\\times${Math.floor(n / 11)}+${rem}$이므로 $t$는 $${rem}$에서 $11$의 배수만큼 차이 나는 수이다. $11$을 더하면 $${rem + 11}$, 두 번 빼면 $${rem - 22}$로 범위를 벗어난다. 남는 값은 $${rem}$과 $${rem}-11=${rem - 11}$이다.`,
      `$b=c+t$를 처음 식에 넣으면 $11a+100(c+t)+109c=11a+209c+100t=${n}$이다. 따라서 $a+19c=(${n}-100t)\\div11$이다. $a$는 $19$보다 작은 한 자리 숫자이므로 우변을 $19$로 나눈 몫이 $c$, 나머지가 $a$여야 한다.`,
      ...trials.map((t) => t.working),
      ...valid.map(({ a, b, c }) => {
        const left = 99 * b + 10 * c + a,
          right = 99 * c + 10 * a + b;
        return `$(${a},${b},${c})$의 경우 원래 두 소수에서 $990x=${100 * b + 10 * c + a}-${b}=${left}$, $990y=${100 * c + 10 * a + b}-${c}=${right}$이다. 따라서 $x+y=\\frac{${left}+${right}}{990}=\\frac{${n}}{990}${den === 990 ? "" : `=\\frac{${num}}{${den}}`}$로 주어진 합과 같다.`;
      }),
      `두 숫자의 차를 빠짐없이 조사했고 각 차에서 몫과 나머지는 하나씩 정해진다. 따라서 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 소수에서 각각 반복되지 않는 첫 자리를 빼서 $11a+100b+109c=${n}$을 얻었다.`,
        partial: `한 소수에서 $1000x-10x=99b+10c+a$를 구하는 등 정수 부분의 차를 바르게 계산했다.`,
        alternative: `첫째 자리의 합 $\\frac{b+c}{10}$에 두 순환 부분의 합 $\\frac{10c+a+10a+b}{990}$을 더해 $\\frac{${num}}{${den}}$와 같다고 두었다.`,
        error: `$x$를 분수로 바꿀 때 분자에서 첫 자리 $b$를 빼지 않아 $990x$에서 $b$의 계수를 $100$으로 놓았다.`,
      },
      {
        full: `$11$의 배수를 분리한 뒤 $b-c$가 음수일 때까지 고려하여 $${rem}$과 $${rem - 11}$을 모두 찾았다.`,
        partial: `합에 $990$을 곱한 값 $${n}$을 $11$로 나눈 나머지를 바르게 구했다.`,
        alternative: `$b+c$를 고정하면 $11a+100(b+c)+9c=${n}$이 됨을 이용해 가능한 합마다 숫자의 범위 안에서 $a$, $c$를 빠짐없이 조사했다.`,
        error: `$${n}$을 $11$로 나눈 나머지가 $${rem}$이므로 $b-c$가 반드시 양수라고 단정했다.`,
      },
      {
        full: `두 후보마다 $19$로 나눈 몫과 나머지로 숫자들을 결정하고 한 자리가 되는지와 주어진 합을 확인했다.`,
        partial: `$b-c=${valid[0].b - valid[0].c}$인 경우 $a+19c=${valid[0].a + 19 * valid[0].c}$를 얻었다.`,
        alternative: `두 후보별로 $c$에 한 자리 숫자를 모두 넣고 $a$, $b$도 한 자리이며 두 수의 합이 $\\frac{${num}}{${den}}$인 짝만 남겼다.`,
        error: `$a+19c$를 $19$로 나눈 몫과 나머지를 바꾸어 $a=${valid[0].c}$, $c=${valid[0].a}$로 적었다.`,
      },
    ],
  };
}

export const rotatedSum: ReasoningFamily = {
  id: "reasoning-m2-rotated-sum",
  grade: "중2",
  section: "순환소수의 분수 표현",
  title: "합만 남은 두 순환소수에서 세 숫자 찾기",
  difficulty: "심화상",
  insight:
    "첫 자리를 제외한 순환 부분을 없앤 뒤 한 숫자의 계수에 맞춰 다른 두 계수를 나누면 두 숫자의 차가 드러난다. 음의 차와 한 자리 숫자의 범위를 함께 확인해야 한다.",
  cases: sums.map(make),
  solve(content, figure) {
    const [num, den] = readNumbers(
      content,
      figure,
      /^한 자리 숫자 \$a\$, \$b\$, \$c\$로 두 소수를 만든다\. \$x=0\.bcaca\\ldots\$에서는 \$b\$ 뒤에 \$c\$, \$a\$가 번갈아 나오고, \$y=0\.cabab\\ldots\$에서는 \$c\$ 뒤에 \$a\$, \$b\$가 번갈아 나온다\. \$x\+y=\\frac\{(\d+)\}\{(\d+)\}\$일 때 가능한 \$\(a,b,c\)\$를 모두 찾고 다른 짝이 없는 이유를 설명하시오\.$/,
    );
    // Long-divide the sum, then add two-digit blocks with their carry.
    // Once a block repeats, the carry out must equal the carry in.
    // A block of 99 is the terminating expansion with one extra carry.
    const initial = Math.floor((10 * num) / den),
      remainder = (10 * num) % den;
    if ((100 * remainder) % den !== remainder)
      throw new Error("합의 소수 부분이 두 자리마다 돌아오지 않습니다.");
    const block = Math.floor((100 * remainder) / den);
    const found = [];
    for (let a = 0; a <= 9; a++)
      for (let b = 0; b <= 9; b++)
        for (let c = 0; c <= 9; c++) {
          const carry = initial - b - c;
          if (carry < 0 || carry > 2) continue;
          if (10 * c + a + (10 * a + b) + carry === 100 * carry + block)
            found.push([a, b, c]);
        }
    if (!found.length) throw new Error("합에 맞는 숫자가 없습니다.");
    return tuples(found);
  },
};
