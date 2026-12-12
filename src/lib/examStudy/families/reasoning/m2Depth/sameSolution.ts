import type { ReasoningCase, ReasoningFamily } from "../types";
import { coefficient, factor, ratio, readNumbers, signed } from "./shared";

// In order: p x + q y = m, (k+r)x + (h k + a)y = d k + c.
// The two values of k are intentionally unknown.
const systems = [
  [2, 3, 20, 3, 2, 13, 15],
  [2, 7, 16, 3, 3, 7, 21],
  [2, 5, 37, 3, 2, 16, 43],
  [2, 7, 31, 4, 4, 17, 53],
  [3, 5, 35, 2, 4, 21, 42],
  [3, 8, 39, 3, 3, 14, 48],
  [3, 5, 43, 4, 2, 16, 39],
  [4, 6, 34, 5, 2, 10, 50],
  [3, 7, 25, 6, 2, 8, 47],
  [4, 2, 34, 5, 5, 31, 65],
  [5, 7, 37, 2, 5, 11, 22],
  [4, 6, 40, 3, 2, 13, 57],
  [5, 4, 38, 7, 3, 12, 62],
  [6, 8, 52, 3, 2, 12, 36],
  [6, 8, 46, 2, 2, 11, 32],
] as const;

function make([p, q, m, r, h, d, c]: (typeof systems)[number]): ReasoningCase {
  const slope = p * h - q;
  const y = (p * d - m) / slope,
    x = d - h * y;
  const a = (c - r * x) / y;
  const extra = p * a - q * r;
  const k = -extra / slope,
    first = k + r,
    second = h * k + a,
    rhs = d * k + c;
  const equation = `${coefficient(slope)}k${signed(extra)}`;
  const dependent =
    first === 0
      ? `이때 둘째 식은 $0x+0y=0$이어서 어떤 $x$, $y$를 넣어도 참이다.`
      : `이때 둘째 식은 $${coefficient(first)}x${second > 0 ? "+" : ""}${coefficient(second)}y=${rhs}$이다. 첫 식의 양변에 $${ratio(first, p)}$를 곱하면 이 식이 되므로 두 식의 해는 같다.`;
  const answer = `공통인 해는 $(${x},${y})$이고 $a=${a}$이며, 해가 무수히 많은 경우는 오직 $k=${k}$일 때`;
  return {
    parameters: { p, q, m, r, h, d, c },
    branch:
      first === 0
        ? "zero-row"
        : first > 0
          ? "positive-multiple"
          : "negative-multiple",
    content: `상수 $a$를 고정한 연립방정식은 $${p}x+${q}y=${m}$, $(k+${r})x+(${h}k+a)y=${d}k+${c}$이다. 서로 다른 두 수를 $k$에 각각 넣었더니 두 경우 모두 해가 한 쌍이고 그 해도 같았다. 서연이는 해가 같았으므로 어떤 $k$에서도 그 해만 나온다고 주장했다. 공통인 해와 $a$를 구하고, 서연이의 주장에 어긋나는 $k$를 모두 찾아 그때 해가 몇 쌍인지 설명하시오.`,
    answer,
    steps: [
      `서로 다른 두 수를 $t$, $u$라 하자. 해가 같으므로 같은 $x$, $y$를 두 경우의 둘째 식에 넣을 수 있다. 두 식을 빼면 $k$와 관계없는 부분이 사라진다.`,
      `$k$가 있는 항을 모아 둘째 식을 정리하면 $k(x+${h}y)+${r}x+ay=${d}k+${c}$이다. $k=t$인 식에서 $k=u$인 식을 빼면 $(t-u)(x+${h}y)=${d}(t-u)$이다. $t-u$가 $0$이 아니므로 $x+${h}y=${d}$이다.`,
      `이 식을 $${p}$배 하면 $${p}x+${p * h}y=${p * d}$이다. 여기서 첫 식 $${p}x+${q}y=${m}$을 빼면 $(${p * h}-${q})y=${p * d}-${m}$이다. 따라서 $y=${p * d - m}\\div${factor(slope)}=${y}$, $x=${d}-${h}\\times${y}=${x}$이다.`,
      `$x+${h}y=${d}$를 둘째 식에 넣으면 양변의 $${d}k$가 없어져 $${r}x+ay=${c}$이다. 따라서 $${r}\\times${x}+${coefficient(y)}a=${c}$에서 $a=(${c}-${r * x})\\div${y}=${a}$이다.`,
      `검산하면 $${p}\\times${x}+${q}\\times${y}=${m}$이고 둘째 식의 왼쪽은 $(${x}+${h}\\times${y})k+${r}\\times${x}+${a}\\times${y}=${d}k+${c}$이다. 이 해는 모든 $k$에서 성립하므로 해가 없는 경우는 없다.`,
      `서연이의 주장이 맞으려면 다른 해가 없어야 한다. $x$를 없앤 뒤 $y$가 하나로 정해지는지 확인한다. 둘째 식을 $${p}$배 한 식에서 첫 식을 $(k+${r})$배 한 식을 뺀다. 남는 식은 $\\{${p}(${h}k+${a})-${q}(k+${r})\\}y=${p}(${d}k+${c})-${m}(k+${r})$이다.`,
      `왼쪽에서 $y$의 계수는 $(${p * h}-${q})k+${p * a}-${q * r}=${equation}$이다. 이 값이 $0$이 아니면 $y$가 하나로 정해지고 첫 식에서 $x$도 하나로 정해진다. 따라서 나머지 경우는 $${equation}=0$, 즉 $k=${-extra}\\div${factor(slope)}=${k}$뿐이다.`,
      `이 값을 대입하면 $k+${r}=${k}+${r}=${first}$, $${h}k+${a}=${h}\\times${factor(k)}+${a}=${second}$, $${d}k+${c}=${d}\\times${factor(k)}+${c}=${rhs}$이다. ${dependent}`,
      `결국 이때는 $y$를 아무 수로 정해도 $x=\\frac{${m}-${q}y}{${p}}$로 놓으면 되므로 해가 무수히 많다. 서연이는 공통인 해가 늘 성립한다는 사실만으로 다른 해가 생길 가능성까지 배제했다. $k=${k}$를 피하여 서로 다른 두 수를 택하면 처음 조건도 만족한다. 따라서 ${answer}이다.`,
    ],
    methods: [
      {
        full: `서로 다른 두 경우의 공통인 해를 둘째 식에 넣어 뺄 때 $t-u$가 $0$이 아님을 이용하여 $x+${h}y=${d}$를 얻었다.`,
        partial: `둘째 식에서 $k$가 있는 항끼리 모아 $k(x+${h}y-${d})=${c}-${r}x-ay$로 정리했다.`,
        alternative: `$x+${h}y-${d}$가 $0$이 아니면 $k$를 한 값으로만 정할 수 있어 서로 다른 두 수라는 조건에 어긋남을 보였다.`,
        error: `두 해가 같다는 사실을 쓰지 않고 $k$에 임의로 고른 두 수를 바로 넣어 풀었다. 예외인 $k=${k}$가 들어갈 수도 있다.`,
      },
      {
        full: `상수 $a$가 없는 두 식에서 해가 $(${x},${y})$임을 보이고 $${r}x+ay=${c}$를 써서 $a=${a}$를 정한 뒤 모든 $k$에서 확인했다.`,
        partial: `$x=${d}-${h}y$를 첫 식에 대입하여 공통인 해를 구할 일차방정식을 세웠다.`,
        alternative: `첫 식에서 $x$를 없앤 둘째 식의 양변을 $k$에 따라 정리한 다음 두 값에서 같은 $y$가 나오는 조건으로 $y$와 $a$를 차례로 구했다.`,
        error: `$${r}x+ay=${c}$에서 $${r}x$를 빼지 않고 $a=${c}\\div${y}$로 계산했다.`,
      },
      {
        full: `$x$를 없앤 뒤 $${equation}$이 $0$인 때만 한 쌍으로 정해지지 않으며 그때 첫 식의 모든 해가 성립함을 확인했다.`,
        partial: `$k=${k}$를 찾고 이때 한 쌍의 해만 갖지 않음을 대입으로 확인했다.`,
        alternative: `둘째 식의 $x$의 계수에 맞춰 첫 식을 $\\frac{k+${r}}{${p}}$배 한 후 $y$의 계수와 상수항까지 같아지는 때를 조사했다.`,
        error: `공통인 해 $(${x},${y})$의 존재만으로 $k=${k}$일 때에도 다른 해가 없다고 판단했다.`,
      },
    ],
  };
}

export const sameSolution: ReasoningFamily = {
  id: "reasoning-m2-same-solution",
  grade: "중2",
  section: "연립방정식의 풀이의 응용",
  title: "두 번 같은 해가 나온 연립방정식의 예외 찾기",
  difficulty: "심화상",
  insight:
    "어떤 두 수인지 몰라도 같은 해를 넣어 뺄 수 있다. 그 해가 늘 성립한다는 사실과 해가 언제나 한 쌍이라는 주장을 구별하고 다른 해가 가능한 때를 직접 확인해야 한다.",
  cases: systems.map(make),
  solve(content, figure) {
    const [p, q, m, r, h, d, c] = readNumbers(
      content,
      figure,
      /^상수 \$a\$를 고정한 연립방정식은 \$(\d+)x\+(\d+)y=(\d+)\$, \$\(k\+(\d+)\)x\+\((\d+)k\+a\)y=(\d+)k\+(\d+)\$이다\. 서로 다른 두 수를 \$k\$에 각각 넣었더니 두 경우 모두 해가 한 쌍이고 그 해도 같았다\. 서연이는 해가 같았으므로 어떤 \$k\$에서도 그 해만 나온다고 주장했다\. 공통인 해와 \$a\$를 구하고, 서연이의 주장에 어긋나는 \$k\$를 모두 찾아 그때 해가 몇 쌍인지 설명하시오\.$/,
    );
    // Eliminate x first. The coefficient of y and the right hand side are
    // linear in k; equal y at two k's makes them proportional. Start from
    // the zero of the right hand side, before computing any common solution.
    if (p * h === q || p * d === m)
      throw new Error("공통인 해와 예외를 한 가지로 정할 수 없습니다.");
    const kn = r * m - p * c,
      kd = p * d - m;
    const an = q * (kn + r * kd) - p * h * kn,
      ad = p * kd;
    // At one ordinary k solve the two equations as printed, clearing a's
    // denominator. Avoid assuming that zero must be an ordinary k.
    const test = kn === 0 ? 1 : 0;
    const i = (test + r) * ad,
      j = h * test * ad + an,
      u = (d * test + c) * ad;
    const div = p * j - q * i;
    const x = ratio(m * j - q * u, div),
      y = ratio(p * u - m * i, div);
    return `공통인 해는 $(${x},${y})$이고 $a=${ratio(an, ad)}$이며, 해가 무수히 많은 경우는 오직 $k=${ratio(kn, kd)}$일 때`;
  },
};
