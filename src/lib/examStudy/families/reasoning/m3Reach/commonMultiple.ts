import { primeFactors } from "../m1Depth/shared";
import { gcd } from "../middle/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase } from "../types";
import { algebra, coefficient, mark, read, signed } from "./shared";

const givens = [
  [9, 1, 15, 2, 36],
  [8, 1, 20, 2, 49],
  [12, 1, 20, 2, 9],
  [6, 1, 15, 2, 9],
  [15, 7, 25, 8, 100],
  [12, 4, 30, 4, 4],
  [18, 7, 30, 7, 4],
  [10, 7, 25, 8, 25],
  [6, 1, 10, 2, 25],
  [12, 3, 16, 3, 100],
  [4, 2, 10, 3, 25],
  [18, 2, 24, 3, 25],
  [16, 5, 20, 5, 36],
  [12, 7, 18, 8, 81],
  [6, 3, 8, 4, 9],
  [24, 7, 30, 8, 9],
] as const;

function powers(n: number) {
  const fs = primeFactors(n);
  return [...new Set(fs)]
    .map((p) => {
      const times = fs.filter((t) => t === p).length;
      return times === 1 ? String(p) : `${p}^{${times}}`;
    })
    .join("\\times ");
}

function make([m, r, n, s, c]: (typeof givens)[number]): ReasoningCase {
  const h = gcd(m, n),
    b = Math.sqrt(c),
    d = gcd(h, 2 * b);
  const u = h / d,
    v = (2 * b) / d,
    base = h * d,
    odd = u % 2 === 1 && v % 2 === 1;
  const best = odd ? 2 * base : base;
  const shift = (r + s - b) / h;
  const t = `${m / h}a+${n / h}b${shift ? signed(shift) : ""}`;
  const after = `${coefficient(u)}t+${v}`;
  const trials = [
    [r, s],
    [r + m, s],
    [r, s + n],
  ].map(([x, y]) => ({ x, y, value: (x + y) ** 2 - c }));
  const witness = trials
    .flatMap((a, i) => trials.slice(i + 1).map((b) => [a, b]))
    .find(([a, b]) => gcd(Math.abs(a.value), Math.abs(b.value)) === best)!;
  const [first, last] = witness.map((w) => Math.abs(w.value));
  const answer = `$${best}$`;
  return {
    parameters: { m, r, n, s, c },
    branch: odd
      ? shift < 0
        ? "음수도 포함하는 홀짝 비교"
        : "남은 두 인수의 홀짝 비교"
      : shift === 0
        ? "영이 되는 처음 값"
        : "각 인수에서 공약수를 분리",
    content: reasoningJosa(
      `두 자연수 $x,y$를 각각 $${m}$, $${n}$으로 나눈 나머지는 차례로 $${r}$, $${s}$이다. 이러한 모든 $x,y$에 대하여 $x^2+2xy+y^2-${c}$의 값이 항상 자연수 $k$의 정수배일 때 $k$의 최댓값을 구하고 그 이유를 설명하시오.`,
    ),
    answer,
    steps: [
      `어떤 $x,y$에서도 나누어떨어지는 수를 찾으려면 먼저 식을 곱으로 바꾸는 것이 편리하다. 앞의 세 항은 $(x+y)^2$이고 $${c}=${b}^2$이므로 주어진 식은 $(x+y-${b})(x+y+${b})$이다.`,
      `각각의 몫을 $a,b$로 놓으면 $x=${m}a+${r}$, $y=${n}b+${s}$이다. 몫이 $0$일 수도 있다. 따라서 $x+y-${b}=${m}a+${n}b${r + s !== b ? signed(r + s - b) : ""}$이다.`,
      `$${m}$와 $${n}$의 최대공약수는 $${h}$이고 $${r}+${s}-${b}=${r + s - b}$이다. 따라서 $t=${t}$로 놓으면 $t$는 정수이고 $x+y-${b}=${h}t$이다. 다른 인수는 이보다 $2\\times ${b}=${2 * b}$ 크다.`,
      `주어진 식은 $${h}t(${h}t+${2 * b})$이다. ${d === 1 ? `$${h}$와 $${2 * b}$는 서로소이다.` : `둘째 괄호에서 $${d}$를 묶으면 $${h}t+${2 * b}=${d}(${after})$이다.`} 따라서 전체는 $${base}t(${after})$이다.`,
      odd
        ? `$t$가 짝수이면 곱 $t(${after})$도 짝수이다. $t$가 홀수이면 $${coefficient(u)}t$와 $${v}$가 모두 홀수이므로 $${after}$가 짝수이다. 따라서 항상 $${base}\\times 2=${best}$의 배수이다.`
        : `$t$와 $${after}$가 정수이므로 항상 $${base}$의 배수이다. ${shift === 0 ? "처음 두 몫이 모두 $0$이면 식의 값도 $0$이므로 이때도 성립한다." : shift < 0 ? "처음 두 몫이 모두 $0$이면 $t=-1$이다. 식의 값이 음수여도 같은 수의 정수배이다." : "두 몫이 어떻게 바뀌어도 이 인수는 그대로 남는다."}`,
      `이보다 큰 수가 항상 약수가 되려면 어떤 두 경우를 골라도 두 값의 공약수여야 한다. 원래 나머지 조건을 지키면서 두 몫을 작게 택해 확인한다.`,
      ...witness.map(
        ({ x, y, value }) =>
          `몫이 차례로 $${(x - r) / m},${(y - s) / n}$이면 $(x,y)=(${x},${y})$이다. 합은 $${x}+${y}=${x + y}$이므로 두 인수의 곱은 $(${x + y}-${b})(${x + y}+${b})=${x + y - b}\\times ${x + y + b}=${value}$이다.`,
      ),
      `부호를 빼고 소인수분해하면 $${first}=${powers(first)}$, $${last}=${powers(last)}$이다. 공통인 소인수마다 두 지수 중 작은 쪽을 택해 곱하면 $${powers(best)}=${best}$이다.`,
      `두 값의 최대공약수보다 큰 자연수는 이 중 적어도 한쪽을 나누지 못한다. 모든 경우에 가능함도 보였으므로 $k$의 최댓값은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `인수분해한 식 $(x+y-${b})(x+y+${b})$에서 두 인수의 차를 찾았다.`,
        `앞 세 항을 $(x+y)^2$으로 묶었다.`,
        `$x+y=${h}t+${b}$를 먼저 대입해 상수항 $${c}$가 빠지는 것을 보였다.`,
        `$2xy$를 빼고 $x^2+y^2$만을 합의 제곱으로 보았다.`,
      ),
      mark(
        `몫으로 $x+y-${b}=${h}t$를 나타내고 주어진 식이 $${base}t(${after})$임을 보였다.`,
        `$x=${m}a+${r}$, $y=${n}b+${s}$로 놓았다.`,
        `$x+y+${b}$와 $x+y-${b}$에서 항상 나오는 인수를 따로 찾았다.`,
        `몫이 모두 $0$일 때에도 두 수의 합을 $0$으로 보고 나머지의 합 $${r + s}$을 뺐다.`,
      ),
      mark(
        odd
          ? `두 인수의 홀짝으로 $${best}$의 배수임을 증명했다.`
          : `남은 곱이 정수임을 밝혀 $${best}$이 가능함을 증명했다.`,
        `몫을 특정하지 않고 $${h}$의 배수임을 설명했다.`,
        `$t^2=t(t-1)+t$로 풀고 연속한 두 정수의 곱이 짝수임을 썼다.`,
        odd
          ? `$${base}$을 묶은 뒤 남은 곱에서 항상 나오는 $2$를 놓쳤다.`
          : `$t$가 늘 짝수라고 보고 $${2 * best}$을 답으로 삼았다.`,
      ),
      mark(
        `실제 두 값의 절댓값 $${first},${last}$의 최대공약수로 더 큰 수를 배제했다.`,
        `한 쌍의 식의 값이 $${witness[0].value}$임을 확인했다.`,
        `두 값에서 큰 수를 작은 수로 나눈 나머지를 계속 이용해 최대공약수를 구했다.`,
        `$${first}$의 약수가 모든 경우에 통한다고 단정했다.`,
      ),
    ],
  };
}

export const commonMultiple = algebra({
  id: "reasoning-m3-reach-common-multiple",
  section: "인수분해의 응용",
  title: "두 나머지가 주어진 식의 값",
  difficulty: "심화상",
  insight:
    "네 항을 묶어 어떤 몫에서도 없어지지 않는 인수를 찾고, 실제로 가능한 두 값을 만들어 그보다 큰 공약수가 남지 않음을 증명해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [m, n, r, s, c] = read(
      content,
      figure,
      /^두 자연수 \$x,y\$를 각각 \$([1-9]\d?)\$, \$([1-9]\d?)\$(?:으)?로 나눈 나머지는 차례로 \$([1-9]\d?)\$, \$([1-9]\d?)\$이다\. 이러한 모든 \$x,y\$에 대하여 \$x\^2\+2xy\+y\^2-([1-9]\d{0,2})\$의 값이 항상 자연수 \$k\$의 정수배일 때 \$k\$의 최댓값을 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    if (r >= m || s >= n || reasoningJosa(content) !== content)
      throw Error("나머지 조건을 확인해야 합니다.");
    // In each quotient separately the original expression is quadratic.
    // Three consecutive multiples force the next via constant second
    // differences. Extend the 3x3 block across every row, then every column.
    let common = 0;
    for (let x = r; x <= r + 2 * m; x += m)
      for (let y = s; y <= s + 2 * n; y += n) {
        common = gcd(common, Math.abs(x * x + 2 * x * y + y * y - c));
      }
    if (!common) throw Error("공약수를 정할 수 없습니다.");
    return `$${common}$`;
  },
});
