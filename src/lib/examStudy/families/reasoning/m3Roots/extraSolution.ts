import { fraction } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { mark, operand, read, roots, signed } from "./shared";

// Start with the two coefficients, then print only the two reported solutions.
// Both possible orders of the solutions occur for each sign of the right side.
const settings = [
  [2, 3, 15, "+"],
  [3, -1, 16, "+"],
  [4, -5, 18, "+"],
  [5, -7, -36, "+"],
  [6, -1, -35, "+"],
  [7, 9, -32, "+"],
  [8, 16, 72, "-"],
  [9, -5, 28, "-"],
  [10, -16, 78, "-"],
  [11, -15, -52, "-"],
  [12, -3, -45, "-"],
  [13, 17, -60, "-"],
] as const;

function make([r, b, rhs, sign]: (typeof settings)[number]): ReasoningCase {
  const hi = b + r,
    lo = b - r;
  const [u, v] = [rhs / hi, rhs / lo].sort((m, n) => m - n);
  const original = sign === "+" ? hi : lo;
  const keep = rhs / original;
  const drop = keep === u ? v : u;
  const answer = `$a=${r * r}$, $b=${b}$, $x=${keep}$`;
  return {
    parameters: { sign, rhs, u, v },
    branch: sign === "+" ? "큰 계수를 택하는 경우" : "작은 계수를 택하는 경우",
    content: `방정식 $(b${sign}\\sqrt{a})x=${rhs}$에서 ‘제곱근 $a$’를 ‘$a$의 제곱근’으로 잘못 읽어 $x=${u}$, $x=${v}$ 두 해를 얻었다. 양수 $a$와 실수 $b$, 원래 방정식의 해를 구하고 한 해를 버리는 이유를 설명하시오.`,
    answer,
    steps: [
      `우변의 값이 $${rhs}$으로 일정하므로 두 해를 각각 대입하면 잘못 읽은 두 경우의 계수를 거꾸로 구할 수 있다.`,
      `$x=${u}$일 때 계수는 $${rhs}\\div ${operand(u)}=${rhs / u}$이고, $x=${v}$일 때는 $${rhs}\\div ${operand(v)}=${rhs / v}$이다.`,
      `$a$의 제곱근은 $\\pm\\sqrt{a}$이다. $r=\\sqrt{a}$로 놓으면 $r>0$이므로 두 계수 중 큰 것은 $b+r$, 작은 것은 $b-r$이다.`,
      `따라서 $b+r=${hi}$, $b-r=${lo}$이다. 두 식을 더하면 $2b=${hi}${signed(lo)}=${2 * b}$이므로 $b=${b}$이다.`,
      `앞 식에서 뒤 식을 빼면 $2r=${hi}-${operand(lo)}=${2 * r}$이다. 양변을 $2$로 나누면 $r=${r}$이고 $a=${r}^2=${r * r}$이다.`,
      `‘제곱근 $a$’는 양수 $${r}$ 하나만 가리킨다. 원래 계수는 $${b}${sign}${r}=${original}$이므로 $x=${rhs}\\div ${operand(original)}=${keep}$이다.`,
      `실제로 $${original}\\times ${operand(keep)}=${rhs}$이다. 반면 $${original}\\times ${operand(drop)}=${original * drop}\\ne ${rhs}$이므로 $x=${drop}$은 원래 방정식의 해가 아니다.`,
      `따라서 구하는 값은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 해에서 계수 $${rhs / u}$, $${rhs / v}$를 복원하고 $b+r=${hi}$임을 설명했다.`,
        `$x=${u}$에서 계수 $${rhs / u}$를 구했다.`,
        `$b+r$에 두 해를 차례로 대응시켜 $r<0$이 되는 쪽을 버렸다.`,
        `$r>0$인데도 작은 계수 $${lo}$를 $b+r$로 두었다.`,
      ),
      mark(
        `두 계수의 합과 차에서 $b=${b}$, $r=${r}$을 구하고 제곱하여 $a$를 정했다.`,
        `계수의 평균이 $b=${b}$임을 밝혔다.`,
        `$b=${hi}-r$을 $b-r=${lo}$에 대입하여 $r$부터 구했다.`,
        `계수의 차 $${2 * r}$를 그대로 $\\sqrt{a}$의 값으로 썼다.`,
      ),
      mark(
        `근호의 값이 양수이므로 계수 $${original}$만 쓰고 $x=${drop}$을 배제했다.`,
        `원래 식에 $x=${keep}$을 넣어 $${rhs}$을 얻었다.`,
        `$x=${drop}$에서 근호의 값이 $-${r}$이어야 하는 모순을 보였다.`,
        `‘제곱근 $${r * r}$’에도 $-${r}$이 포함된다고 보았다.`,
      ),
    ],
  };
}

export const extraSolution = roots({
  id: "reasoning-m3-extra-solution",
  title: "잘못 읽어서 얻은 두 해로 원래 방정식 복원하기",
  difficulty: "심화중",
  insight:
    "보고된 두 해로 서로 다른 계수를 복원한 뒤 근호 앞의 부호와 양의 제곱근의 뜻으로 원래 식을 가려야 한다.",
  cases: settings.map(make),
  solve(line) {
    const [sign, right, first, second] = read(
      line,
      /^방정식 \$\(b([+-])\\sqrt\{a\}\)x=(-?[1-9]\d{0,2})\$에서 ‘제곱근 \$a\$’를 ‘\$a\$의 제곱근’으로 잘못 읽어 \$x=(-?[1-9]\d?)\$, \$x=(-?[1-9]\d?)\$ 두 해를 얻었다\. 양수 \$a\$와 실수 \$b\$, 원래 방정식의 해를 구하고 한 해를 버리는 이유를 설명하시오\.$/,
    );
    const d = Number(right),
      u = Number(first),
      v = Number(second);
    if (u === v) throw new Error("두 해가 서로 같을 수 없습니다.");
    // Try the two assignments to the original equation. Eliminate b by
    // cross multiplication so even non-integral coefficients are exact.
    for (const [x, y] of [
      [u, v],
      [v, u],
    ]) {
      const denominator = 2 * x * y;
      const delta = d * (y - x);
      if (delta * denominator > 0 !== (sign === "+")) continue;
      const a = fraction(delta ** 2, denominator ** 2);
      const b = fraction(
        d * (x + y) * Math.sign(denominator),
        Math.abs(denominator),
      );
      return `$a=${a}$, $b=${b}$, $x=${x}$`;
    }
    throw new Error("양의 제곱근에 맞는 해가 없습니다.");
  },
});
