import { fraction } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { coefficient, mark, operand, read, roots, signed } from "./shared";

// The two reflected candidates must give DIFFERENT sums even after the
// signs are taken into account. Here p*t < m < q*t, so only x changes sign.
const settings = [
  [1, 3, 2, 1, 1],
  [1, 2, 3, 2, 1],
  [3, 5, 4, 1, 1],
  [2, 3, 5, 2, 1],
  [1, 3, 5, 2, 1],
  [1, 4, 5, 2, 1],
  [1, 4, 2, 1, -1],
  [2, 5, 3, 1, -1],
  [2, 7, 3, 1, -1],
  [1, 2, 5, 3, -1],
  [1, 6, 5, 1, -1],
  [1, 7, 6, 1, -1],
] as const;

function make([p, q, m, t, sign]: (typeof settings)[number]): ReasoningCase {
  const k = p + q,
    h = p * q;
  const x = -m - q * t,
    u = -m + p * t,
    y = sign * u;
  const linear = p * x + sign * q * y,
    squares = p * x * x + q * y * y;
  const delta = k * t,
    other = -m + q * t;
  const c = coefficient(p);
  const op = sign === 1 ? "+" : "-";
  const answer = `$y=${y}$, 음의 제곱근의 합 $${x + u}$`;
  return {
    parameters: { p, q: sign * q, linear, squares },
    branch:
      sign === 1
        ? "둘째 제곱근을 그대로 더하기"
        : "둘째 제곱근의 부호를 바꾸기",
    content: `양수 $a$의 음의 제곱근을 $x$, 양수 $b$의 제곱근 중 하나를 $y$라 한다. $${c}x${op}${q}y=${linear}$이고 $${c}a+${q}b=${squares}$이다. $y$의 값과 $a,b$의 음의 제곱근의 합을 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `$x<0$이지만 $y$의 부호는 아직 정해지지 않았다. 두 식에서 같은 계수를 이용하기 위해 $u=${sign === 1 ? "y" : "-y"}$로 놓으면 $x^2=a$, $u^2=b$이다.`,
      `따라서 $${c}x+${q}u=${linear}$, $${c}x^2+${q}u^2=${squares}$이다. 첫 식을 제곱하면 $${2 * h}xu$가 생긴다. 이를 빼서 $${h}(x-u)^2$을 만들면 두 수의 차를 알 수 있다.`,
      `첫 식을 제곱하면 $x^2$의 계수는 $${p * p}$이다. 차의 제곱에서 이 계수가 $${h}$이 되려면 빼기 전에는 $${p * p}+${h}=${k * p}$이어야 한다.`,
      `이에 따라 둘째 식에 $${k * p}\\div ${p}=${k}$을 곱하면 $${k * p}x^2+${k * q}u^2=${k}\\times ${squares}=${k * squares}$이다. 첫 식을 제곱하면 $${coefficient(p * p)}x^2+${2 * h}xu+${q * q}u^2=${operand(linear)}^2=${linear ** 2}$이다.`,
      `앞의 결과에서 뒤의 결과를 빼면 우변은 $${k * squares}-${linear ** 2}=${k * squares - linear ** 2}$이므로 $${h}x^2-${2 * h}xu+${h}u^2=${k * squares - linear ** 2}$이다. 양변을 $${h}$로 나누면 $x^2-2xu+u^2=${delta ** 2}$, 곧 $(x-u)^2=${delta ** 2}$이다.`,
      `$${delta}^2=(-${delta})^2=${delta ** 2}$이므로 $x-u=\\pm ${delta}$이다. $${c}x+${q}u=${linear}$의 양변에 $${q}(x-u)$를 더하면 $${k}x=${linear}+${q}(x-u)$이다.`,
      `$x-u=${delta}$이면 $${k}x=${linear}+${q}\\times ${delta}=${k * other}$이다. 이때 $x=${k * other}\\div ${k}=${other}>0$이므로 음의 제곱근이라는 조건에 어긋난다.`,
      `$x-u=-${delta}$이면 $${k}x=${linear}-${q}\\times ${delta}=${k * x}$이다. 따라서 $x=${k * x}\\div ${k}=${x}$이고 $u=x+${delta}=${x}+${delta}=${u}$이다.`,
      `이때 $y=${sign === 1 ? "u" : "-u"}=${y}$이다. $a=(${x})^2=${x * x}$, $b=${operand(y)}^2=${y * y}$이므로 두 수는 모두 양수이다.`,
      `실제로 $${c ? c + "\\times " + operand(x) : x}${op}${q}\\times ${operand(y)}=${p * x}${signed(sign * q * y)}=${linear}$이고 $${c ? c + "\\times " : ""}${x * x}+${q}\\times ${y * y}=${squares}$이다. $x$는 음수이고 ${sign === 1 ? "$y$도 음수이므로 $y$가" : "$y$는 양수이므로 $-y$가"} $b$의 음의 제곱근이다.`,
      `두 음의 제곱근을 더하면 $${x}+(${u})=${x + u}$이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$u=${sign === 1 ? "y" : "-y"}$로 놓고 $${c}x^2+${q}u^2=${squares}$로 바꾸었다.`,
        `$x^2=a$와 $y^2=b$를 이용해 $${c}x^2+${q}y^2=${squares}$을 썼다.`,
        `$${q}y=${sign === 1 ? linear : -linear}${sign === 1 ? "-" : "+"}${c}x$를 제곱해 $b$를 나타냈다.`,
        `$x<0$이라는 이유로 $-${c}x^2+${q}y^2=${squares}$로 잘못 바꾸었다.`,
      ),
      mark(
        `두 식으로 $(x-u)^2=${delta ** 2}$을 만들고 두 부호를 모두 남겼다.`,
        `$${c}x+${q}u$의 제곱에서 $${2 * h}xu$를 구했다.`,
        `한 문자를 없애고 남은 식을 $(x-${other})(x+${-x})=0$으로 고쳤다.`,
        `차의 제곱을 풀 때 $x-u=${delta}$만 남겼다.`,
      ),
      mark(
        `$x=${other}$을 제외하고 $x=${x}$, $y=${y}$를 검산해 음의 제곱근을 정했다.`,
        `$x=${other}$이 음수가 아님을 지적했다.`,
        `$a=${x * x}$, $b=${y * y}$에서 각각 음의 제곱근을 다시 구했다.`,
        `$x=${other}$도 받아들여 합 $${-other - m - p * t}$까지 답했다.`,
      ),
    ],
  };
}

export const negativeTotal = roots({
  id: "reasoning-m3-negative-total",
  title: "두 조건에서 음의 제곱근의 합 되찾기",
  difficulty: "심화중",
  insight:
    "계수가 같은 두 식으로 차의 제곱을 만든 뒤 한 제곱근의 부호로 후보를 가리고 다른 쪽도 음의 제곱근으로 바꾸어야 한다.",
  cases: settings.map(make),
  solve(line) {
    const [first, op, second, sum, total] = read(
      line,
      /^양수 \$a\$의 음의 제곱근을 \$x\$, 양수 \$b\$의 제곱근 중 하나를 \$y\$라 한다\. \$([2-9]?)x([+-])([2-9])y=(-?[1-9]\d?)\$이고 \$\1a\+\3b=([1-9]\d{0,2})\$이다\. \$y\$의 값과 \$a,b\$의 음의 제곱근의 합을 구하고 그 이유를 설명하시오\.$/,
    );
    const p = Number(first || 1),
      q = Number(second),
      d = Number(sum);
    // Eliminate y directly using q*y = ±(d-p*x). Solve the resulting
    // quadratic in x, retaining exact numerator/denominator pairs.
    const a = p * p + p * q,
      b = -2 * p * d,
      c = d * d - q * Number(total);
    const radical = Math.sqrt(b * b - 4 * a * c);
    if (!Number.isInteger(radical))
      throw new Error("유리수인 후보가 없습니다.");
    const denominator = 2 * a * q,
      sums = new Set<string>();
    for (const r of [-radical, radical]) {
      const x = (-b + r) * q;
      const y = ((op === "+" ? 1 : -1) * (d * denominator - p * x)) / q;
      if (x < 0 && y !== 0)
        sums.add(
          `$y=${fraction(y, denominator)}$, 음의 제곱근의 합 $${fraction(x - Math.abs(y), denominator)}$`,
        );
    }
    if (sums.size !== 1)
      throw new Error("음의 제곱근의 합이 정해지지 않습니다.");
    return [...sums][0];
  },
});
