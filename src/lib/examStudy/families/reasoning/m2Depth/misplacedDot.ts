import { gcd, tuples } from "../middle/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { readNumbers } from "./shared";

// Last digit in the (unsigned) difference, reduced denominator of y.
// Observing either one alone leaves additional digit pairs.
const clues = [
  [1, 90],
  [6, 15],
  [4, 45],
  [3, 30],
  [7, 90],
  [2, 15],
  [8, 45],
  [1, 30],
  [3, 90],
  [4, 15],
  [2, 45],
  [6, 45],
] as const;

function make([digit, den]: (typeof clues)[number]): ReasoningCase {
  const cancel = 90 / den;
  const even = digit % 2 === 0;
  const three = cancel % 3 === 0;
  const bs = three ? [3, 6] : [1, 2, 4, 5, 7, 8];
  const options = [digit, -digit].map((delta) => {
    const larger = delta > 0 ? "x" : "y";
    const all = bs.map((b) => b + delta);
    const valid = bs.flatMap((b, i) =>
      all[i] < 0 || all[i] > 9 ? [] : [[all[i], b]],
    );
    const [a, b] = valid[0];
    const num = 9 * a + b;
    const list = tuples(valid);
    return {
      label: `$${larger}$가 클 때 ${list}`,
      working: `$${larger}$가 크면 $a=b${delta > 0 ? "+" : ""}${delta}$이다. 위의 $b$를 차례대로 넣으면 $a$의 값은 $${all.join(",")}$이다. 이 중 한 자리 숫자만 남기면 $(a,b)$는 ${list}이다.`,
      check: `$(${a},${b})$에서는 $y=\\frac{9\\times${a}+${b}}{90}=\\frac{${num}}{90}${cancel === 1 ? "" : `=\\frac{${num / cancel}}{${den}}`}$이고 $990(x-y)=${a}-${b}=${delta}$이다.`,
      list,
    };
  });
  const answer = options.map((o) => o.label).join(", ");
  const role = three ? "한 번만 약분되어야" : "전혀 약분되지 않아야";
  return {
    parameters: { digit, den },
    branch: three
      ? even
        ? "two-and-three"
        : "only-three"
      : even
        ? "only-two"
        : "already-reduced",
    content: `$a$, $b$는 각각 한 자리 숫자이다. $x=0.ababab\\ldots$는 처음부터 $a$, $b$를 번갈아 쓰고, $y=0.abbb\\ldots$는 $a$ 다음에 $b$만 끝없이 쓴 수이다. 두 수 중 큰 수에서 작은 수를 뺀 값은 $0.0\\dot{0}\\dot{${digit}}$이다. $y$를 기약분수로 나타낸 분모는 $${den}$이다. 이 정보로 어느 수가 더 큰지 정할 수 있는지 판단하고, 큰 수에 따라 가능한 $(a,b)$를 빠짐없이 구하시오.`,
    answer,
    steps: [
      `두 수는 소수점 아래 두 자리까지 같으므로 거기까지만 비교하면 큰 쪽을 알 수 없다. 반복되는 부분을 각각 없앤 뒤 분모를 맞추어 차를 구한다.`,
      `$100x$에서 $x$를 빼면 반복되는 부분이 사라져 $99x=10a+b$이다. $100y$와 $10y$에서 똑같이 붙은 $0.bbb\\ldots$를 빼면 $90y=(10a+b)-a=9a+b$이다.`,
      `차로 주어진 수를 $z$라 하면 $1000z=${digit}.0${digit}0${digit}\\ldots$, $10z=0.0${digit}0${digit}\\ldots$이므로 $990z=${digit}$이다. 한편 $990(x-y)=10(10a+b)-11(9a+b)=100a+10b-99a-11b=a-b$이다.`,
      `따라서 $x$가 크면 $a-b=${digit}$이고 $y$가 크면 $b-a=${digit}$이다. 어느 쪽이든 $y$의 분자 $9a+b$는 $10a+${digit}$ 또는 $10a-${digit}$이다.`,
      `기약분수의 분모가 $${den}$이 되려면 분자와 $90$의 최대공약수가 $90\\div${den}=${cancel}$이어야 한다. $90=2\\times3^2\\times5$이고, $10a$에 $${digit}$을 더하거나 빼면 ${even ? "짝수" : "홀수"}가 되며 $5$의 배수는 되지 않는다. 따라서 $2$는 ${even ? "한 번 약분된다" : "약분되지 않는다"}.`,
      `남은 소인수 $3$은 ${role} 한다. $9a$가 $9$의 배수이므로 $9a+b$가 $3$이나 $9$의 배수인지는 $b$만 보면 된다. ${three ? "$3$의 배수 중 $9$의 배수를 빼면" : "$0$도 $3$의 배수이므로 $0$, $3$, $6$, $9$를 제외하면"} 가능한 숫자는 $b=${bs.join(",")}$이다.`,
      ...options.map((o) => o.working),
      `남긴 짝은 모두 분모와 차의 조건을 함께 만족한다. 각 방향에서 한 짝씩 확인하면 ${options.map((o) => o.check).join(" ")}`,
      `두 방향 모두 실제로 가능하므로 어느 수가 더 큰지는 정할 수 없다. 가능한 짝을 정리하면 ${answer}이다.`,
    ],
    methods: [
      {
        full: `소수 부분을 맞추어 $99x=10a+b$, $90y=9a+b$, $990z=${digit}$을 얻고 두 숫자의 차를 구했다.`,
        partial: `반복 시작점이 다른 두 수 중 $y$에 대해 $100y-10y=9a+b$를 바르게 구했다.`,
        alternative: `$10x$와 $10y$에서 첫 자리 $a$를 공통으로 빼고 남는 두 순환소수를 각각 분수로 계산해 $990(x-y)=a-b$를 얻었다.`,
        error: `$a$가 반복되지 않는 $y$에서도 $99y=10a+b$라고 써서 주어진 차 $0.0\\dot{0}\\dot{${digit}}$를 설명하지 못했다.`,
      },
      {
        full: `기약분수의 분모가 $${den}$이려면 분자와 $90$의 최대공약수가 $${cancel}$이어야 함을 보이고 가능한 값이 $b=${bs.join(",")}$뿐임을 확인했다.`,
        partial: `$9a+b$와 $90$의 최대공약수가 $${cancel}$이어야 함을 구했다.`,
        alternative: `분모가 $${den}$인 기약분수의 나눗셈에서 첫째 자리 이후 같은 숫자가 반복되는 경우를 모두 찾아 차의 조건을 적용했다.`,
        error: `분모가 $${den}$인 분수로 쓸 수만 있으면 된다고 보아 분자와 분모에 공약수가 남는지 확인하지 않았다.`,
      },
      {
        full: `$a=b+${digit}$과 $a=b-${digit}$에서 각각 숫자의 범위를 지키는 모든 짝을 구하고 어느 쪽도 배제할 수 없음을 보였다.`,
        partial: `$x$가 더 큰 경우의 짝 ${options[0].list}만 찾아냈다.`,
        alternative: `가능한 $b$마다 $a$를 한 자리씩 대입하여 두 분수의 차가 $\\frac{${digit}}{990}$인 짝을 크기 순서별로 분류했다.`,
        error: `주어진 차를 $x-y$로만 읽어 ${options[1].list}에서 $y$가 더 커질 수 있음을 놓쳤다.`,
      },
    ],
  };
}

export const misplacedDot: ReasoningFamily = {
  id: "reasoning-m2-misplaced-dot",
  grade: "중2",
  section: "순환소수의 분수 표현",
  title: "순환이 시작되는 자리가 다를 때의 차와 기약분수",
  difficulty: "심화상",
  insight:
    "서로 다른 자리에서 순환하는 두 수를 같은 분모로 표현하면 분자의 차가 숫자 두 개의 차로 줄어든다. 약분 뒤의 분모가 어느 숫자를 제한하는지도 따져야 한다.",
  cases: clues.map(make),
  solve(content, figure) {
    const [digit, d] = readNumbers(
      content,
      figure,
      /^\$a\$, \$b\$는 각각 한 자리 숫자이다\. \$x=0\.ababab\\ldots\$는 처음부터 \$a\$, \$b\$를 번갈아 쓰고, \$y=0\.abbb\\ldots\$는 \$a\$ 다음에 \$b\$만 끝없이 쓴 수이다\. 두 수 중 큰 수에서 작은 수를 뺀 값은 \$0\.0\\dot\{0\}\\dot\{(\d+)\}\$이다\. \$y\$를 기약분수로 나타낸 분모는 \$(\d+)\$이다\. 이 정보로 어느 수가 더 큰지 정할 수 있는지 판단하고, 큰 수에 따라 가능한 \$\(a,b\)\$를 빠짐없이 구하시오\.$/,
    );
    if (digit > 9)
      throw new Error("순환마디의 끝에는 한 자리 숫자가 필요합니다.");
    const answer: string[] = [];
    // Enumerate reduced y. Move from y by the given gap in both directions.
    // Check x by long division: its remainder must return after two digits.
    for (const sign of [1, -1]) {
      const found: number[][] = [];
      for (let num = 0; num <= d; num++) {
        if (gcd(num, d) !== 1) continue;
        const top = 990 * num + sign * digit * d,
          bot = 990 * d;
        if (top <= 0 || top >= bot || (100 * top) % bot !== top) continue;
        const digits = Math.floor((100 * top) / bot),
          a = Math.floor(digits / 10),
          b = digits % 10;
        // Removing the first digit from y must leave a tail fixed by
        // shifting once and subtracting b. This also covers 0 and 9 tails.
        const tail = 10 * num - a * d;
        if (10 * tail - b * d === tail) found.push([a, b]);
      }
      if (found.length)
        answer.push(`$${sign === 1 ? "x" : "y"}$가 클 때 ${tuples(found)}`);
    }
    if (!answer.length)
      throw new Error("차와 기약분수의 분모를 함께 만족하는 짝이 없습니다.");
    return answer.join(", ");
  },
};
