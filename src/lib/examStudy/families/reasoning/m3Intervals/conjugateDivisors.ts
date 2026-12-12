import type { ReasoningCase } from "../types";
import { real, read, mark, sequence, list, operand } from "./shared";

const givens = [
  [3, 5, true],
  [3, 7, false],
  [4, 7, true],
  [4, 9, false],
  [5, 9, true],
  [5, 11, false],
  [6, 11, true],
  [6, 13, false],
  [7, 13, true],
  [8, 17, false],
  [9, 17, true],
  [9, 19, false],
  [10, 19, true],
  [11, 23, false],
  [13, 25, true],
  [14, 29, false],
] as const;

function write([k, a, plus]: (typeof givens)[number]): ReasoningCase {
  const op = plus ? "+" : "-",
    reverse = plus ? "-" : "+";
  const square = k * k,
    two = 2 * a * k;
  const divisors = sequence(1, two).filter((d) => two % d === 0);
  const candidates = divisors
    .map((d) => square + (plus ? -d : d))
    .filter((n) => n > 0)
    .sort((x, y) => x - y);
  const squares = candidates.filter((n) => Number.isInteger(Math.sqrt(n)));
  const answers = candidates.filter((n) => !squares.includes(n));
  const last = answers.at(-1)!;
  const d = last - square;
  const x = `\\frac{${a}}{\\sqrt{n}-${k}}`;
  const y = `\\frac{${a}}{\\sqrt{n}+${k}}`;
  const formula = `x^2${op}tx`;
  const answer = `$${answers.length}$개, 최댓값은 $${last}$`;
  return {
    parameters: { a, k, plus },
    branch: plus ? "분모의 차가 음수" : "분모의 차가 양수",
    content: `자연수 $n$에 대하여 $x=${x}$는 무리수이다. 어떤 자연수 $t$에 대하여 $${formula}$의 값이 유리수가 될 때, 가능한 $n$의 개수와 그중 가장 큰 수를 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `$n=${square}$이면 분모가 $0$이고, 다른 제곱수이면 $x$가 유리수이다. 거꾸로 $x$가 유리수라면 $\\sqrt{n}=${k}+\\frac{${a}}{x}$도 유리수이다. 따라서 제곱수가 아닌 자연수 $n$만 살피면 된다.`,
      `$${formula}=x(x${op}t)$이다. 두 분모 $\\sqrt{n}-${k}$와 $\\sqrt{n}+${k}$를 곱하면 가운데 두 항 $${k}\\sqrt{n}$과 $-${k}\\sqrt{n}$이 없어져 $n-${square}$이 된다. 그래서 $x$와 곱할 때 근호가 사라지는 수 $y=${y}$를 이용한다.`,
      `두 분모를 유리화하면 $x=\\frac{${a}(\\sqrt{n}+${k})}{n-${square}}$이고 $y=\\frac{${a}(\\sqrt{n}-${k})}{n-${square}}$이다. 두 식을 빼면 분자에 $${a}\\times ${2 * k}=${two}$만 남으므로 $x-y=\\frac{${two}}{n-${square}}$이다.`,
      `따라서 $x${op}t=y+\\left(\\frac{${two}}{n-${square}}${op}t\\right)$이다. 양변에 $x$를 곱하고 $xy=\\frac{${a * a}}{n-${square}}$이라는 관계를 이용하면 $${formula}=\\frac{${a * a}}{n-${square}}+\\left(\\frac{${two}}{n-${square}}${op}t\\right)x$이다.`,
      "첫 항과 괄호 안의 수는 유리수이다. 만약 괄호 안의 수가 $0$이 아니면 전체 값에서 첫 항을 뺀 뒤 괄호 안의 수로 나누어 무리수인 $x$를 유리수로 나타내게 된다. 따라서 괄호 안의 수는 $0$이어야 하고, 그때는 실제로 첫 항만 남는다.",
      `$\\frac{${two}}{n-${square}}${op}t=0$에서 $t=\\frac{${two}}{${plus ? square + "-n" : "n-" + square}}$이다. $t$가 자연수이려면 분모 $${plus ? square + "-n" : "n-" + square}$ 역시 $${two}$의 양의 약수여야 한다. 이 약수를 $d$라 하면 $n=${square}${reverse}d$이다.`,
      `$${two}$의 양의 약수는 ${list(divisors)}이다. ${plus ? `$n>0$이므로 $d<${square}$인 것만 사용한다.` : "어느 약수를 더해도 양수이므로 모든 약수를 사용한다."} 이렇게 얻은 $n$의 후보는 ${list(candidates)}이다.`,
      `이 중 제곱수는 ${squares.map((n) => `$${n}=${Math.sqrt(n)}^2$`).join(", ")}이다. 이를 제외한 ${list(answers)}에서는 $t=${two}\\div d$가 자연수이고 $x$도 무리수이므로 모두 성립한다.`,
      `가장 큰 후보 $n=${last}$에서는 $t=${two}\\div ${Math.abs(d)}=${two / Math.abs(d)}$이다. 이때 $x${op}${two / Math.abs(d)}=y$이므로 $${formula}=xy=${a * a}\\div ${operand(d)}$로 유리수가 된다.`,
      `따라서 조건에 맞는 자연수는 $${candidates.length}-${squares.length}=${answers.length}$개이고 최댓값은 $${last}$이다.`,
    ],
    methods: [
      mark(
        "분모에서 두 항 사이의 부호를 바꾼 짝을 이용해 식을 유리수 부분과 무리수가 든 항으로 나누었다.",
        "주어진 분수의 분모를 올바르게 유리화했다.",
        "분수를 직접 제곱한 뒤 근호가 남는 항끼리 모았다.",
        "분모만 유리화하고 분자에는 같은 수를 곱하지 않음",
      ),
      mark(
        "무리수 항의 계수가 없어져야 하는 이유와 역을 설명하고 자연수 조건을 양의 약수로 바꾸었다.",
        "근호가 든 항의 계수가 $0$이 되는 식을 세웠다.",
        "두 식의 차를 이용해 자연수가 될 분수의 분모와 부호를 결정했다.",
        "약수의 부호를 구별하지 않아 음수인 $t$까지 허용함",
      ),
      mark(
        "모든 양의 약수에서 자연수 후보를 구하고 제곱수를 제외한 뒤 성립 여부를 확인했다.",
        "양의 약수를 빠짐없이 찾거나 제곱수를 제외해야 할 이유를 설명했다.",
        "가능한 $t$를 먼저 나열한 뒤 식에 대입해 조건을 확인했다.",
        "분모가 $0$이 아닌 제곱수까지 허용함",
      ),
    ],
  };
}
export const conjugateDivisors = real(
  {
    id: "reasoning-m3-conjugate-divisors",
    title: "분수의 제곱에서 무리수 항이 사라질 때",
    difficulty: "심화상",
    insight:
      "유리화한 두 식의 차와 곱을 이용해 계수가 사라질 조건을 구하고, 자연수와 무리수 조건으로 가능한 약수를 다시 거른다.",
    cases: givens.map(write),
    solve(content, figure) {
      const [a0, k0, op] = read(
        content,
        figure,
        /^자연수 \$n\$에 대하여 \$x=\\frac\{(\d{1,2})\}\{\\sqrt\{n\}-(\d{1,2})\}\$는 무리수이다\. 어떤 자연수 \$t\$에 대하여 \$x\^2([+-])tx\$의 값이 유리수가 될 때, 가능한 \$n\$의 개수와 그중 가장 큰 수를 구하고 그 이유를 설명하시오\.$/,
      );
      const k = +k0,
        a = +a0;
      if (!a || !k) throw new Error("분수의 조건을 확인해야 합니다.");
      // Expand x² +/- t x directly as (u + v sqrt(n))/(n-k²)².
      // For larger n, even t=1 contributes a term of greater magnitude
      // than the radical part of the square. Never enumerate divisors.
      let count = 0,
        largest = 0;
      for (let n = 1; n <= k * k + 2 * a * k; n++) {
        if (Number.isInteger(Math.sqrt(n))) continue;
        const squareCoefficient = 2 * a * a * k;
        const multiplier = (op === "+" ? 1 : -1) * a * (n - k * k);
        const t = -squareCoefficient / multiplier;
        if (!Number.isInteger(t) || t < 1) continue;
        if (squareCoefficient + t * multiplier === 0) {
          largest = n;
          count++;
        }
      }
      if (!count) throw new Error("조건에 맞는 자연수가 없습니다.");
      return `$${count}$개, 최댓값은 $${largest}$`;
    },
  },
  "근호를 포함한 식의 계산",
);
