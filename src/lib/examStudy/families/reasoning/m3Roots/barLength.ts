import { eulReul } from "@/lib/middle/m2Josa";
import type { ReasoningCase } from "../types";
import { list, mark, pairs, read, root, roots, signed } from "./shared";

const settings = [
  ["product", 2, 96],
  ["product", 3, 45],
  ["product", 4, -64],
  ["product", 5, -36],
  ["difference", 52, 49],
  ["difference", 165, 81],
  ["difference", 160, -63],
  ["difference", 123, -25],
  ["quotient", 192, 48],
  ["quotient", 325, 56],
  ["quotient", 288, -32],
  ["quotient", 576, -80],
] as const;

function make([form, p, change]: (typeof settings)[number]): ReasoningCase {
  const product = form === "product";
  const quotient = form === "quotient";
  const base = product ? `${p}n` : quotient ? `\\frac{${p}}{n}` : `${p}-n`;
  const delta = signed(change);
  const d = Math.abs(change);
  const positive = change > 0;
  const large = positive ? "y" : "x",
    small = positive ? "x" : "y";
  const factors: number[][] = [],
    discarded: number[][] = [];
  const work: string[] = [],
    checks: string[] = [],
    hits: number[] = [];
  for (let i = 1; i * i <= d; i++) {
    if (d % i) continue;
    const j = d / i;
    factors.push([i, j]);
    if ((i + j) % 2) {
      discarded.push([i, j]);
      continue;
    }
    const u = (j + i) / 2,
      v = (j - i) / 2;
    const x = positive ? v : u,
      y = positive ? u : v;
    const square = x * x;
    const n = product ? square / p : quotient ? p / square : p - square;
    const expr = product
      ? `${square}\\div ${p}`
      : quotient
        ? `${p}\\div ${square}`
        : `${p}-${square}`;
    const result = Number.isInteger(n)
      ? `$n=${expr}=${n}$${n > 0 ? "이다" : "이므로 자연수가 아니다"}.`
      : `$n=${expr}$에서 나머지가 $${product ? square % p : p % square}$이므로 자연수 $n$은 없다.`;
    work.push(
      `$(${i},${j})$에서는 $${large}=(${j}+${i})\\div 2=${u}$, $${small}=(${j}-${i})\\div 2=${v}$이다. $${base}=${x}^2=${square}$이다. ${result}`,
    );
    if (!(Number.isInteger(n) && n > 0)) continue;
    hits.push(n);
    const value = product
      ? `${p}\\times ${n}`
      : quotient
        ? `${p}\\div ${n}`
        : `${p}-${n}`;
    checks.push(
      `$n=${n}$이면 $${value}=${square}$이다. 근호가 긴 식의 값은 $${root(square + delta)}=${root(y * y)}=${y}$이고 근호가 짧은 식의 값은 $${root(square)}${delta}=${x}${delta}=${x + change}$이다.`,
    );
  }
  const answer = list(hits.sort((a, b) => a - b));
  const last = factors.at(-1)!;
  return {
    parameters: { form, p, change },
    branch: product
      ? "제곱을 나누기"
      : quotient
        ? "제곱으로 나누기"
        : "제곱을 빼기",
    content: `근호의 가로줄을 길게 그으면 $${root(base + delta)}$, 짧게 그으면 $${root(base)}${delta}$이다. 두 식의 값이 모두 정수가 되는 자연수 $n$을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `근호가 짧은 식에서 근호 밖의 수 $${change}$은 정수이다. 따라서 그 식이 정수이려면 근호로 나타낸 수 $x=${root(base)}$도 정수여야 한다.`,
      `근호가 긴 식의 값을 $y$라 하면 두 근호의 값 $x,y$는 모두 $0$ 이상의 정수이다. $x^2=${base}$, $y^2=x^2${delta}$이므로 $${large}>${small}$이다.`,
      `두 제곱의 차가 정해졌으므로 합과 차의 곱으로 바꾸면 $(${large}-${small})(${large}+${small})=${d}$이다. 두 수의 차는 양수이고 합보다 클 수 없으며 $${small}=0$일 때에만 합과 같다.`,
      `작은 쪽을 먼저 쓰면 곱이 $${d}$인 자연수의 짝은 ${pairs(factors)}뿐이다. 첫 수가 $${Math.floor(Math.sqrt(d)) + 1}$ 이상이면 곱이 $${Math.floor(Math.sqrt(d)) + 1}^2=${(Math.floor(Math.sqrt(d)) + 1) ** 2}$ 이상이어서 $${d}$을 넘는다.`,
      `각 짝의 두 수를 더하면 $2${large}$이고 뒤에서 앞을 빼면 $2${small}$이다. 따라서 둘 다 홀수이거나 둘 다 짝수여야 한다.${discarded.length ? ` 한 수만 홀수인 ${pairs(discarded)}${eulReul(discarded.at(-1)![1])} 제외한다.` : ` $${d}$이 홀수이므로 모든 짝이 이 조건에 맞는다.`}`,
      ...work,
      ...checks,
      `두 값이 모두 정수임을 확인했으므로 가능한 $n$은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `근호 밖의 $${change}$을 분리하고 $${large}^2-${small}^2=${d}$을 얻었다.`,
        `$${root(base)}$의 값도 정수여야 함을 밝혔다.`,
        `짧은 식의 값에서 $${change}$을 빼고 제곱하여 긴 식의 제곱과 비교했다.`,
        `짧은 식도 제곱하면 $${base}${delta}$가 된다고 보았다.`,
      ),
      mark(
        `곱이 $${d}$인 모든 짝에서 합과 차가 짝수인지 확인했다.`,
        `$(${last.join(",")})$에서 두 근호의 값을 구했다.`,
        `큰 수가 $${Math.floor((d + 1) / 2)}$ 이하임을 보이고 두 제곱의 차를 조사했다.`,
        last[0] === last[1]
          ? `$${small}=0$을 허용하지 않아 $(${last.join(",")})$를 버렸다.`
          : `곱이 $${d}$이면 두 수의 순서를 바꾸어도 된다고 보았다.`,
      ),
      mark(
        `$${base}=x^2$에서 자연수만 남기고 두 식에 대입하여 확인했다.`,
        `$n=${hits[0]}$에서 두 값이 모두 정수임을 보였다.`,
        `식 $${base}$의 값이 될 수 있는 제곱수부터 찾고 $${change}$을 더한 값도 확인했다.`,
        product
          ? `$x^2$이 $${p}$의 배수인지 확인하지 않았다.`
          : quotient
            ? `$${p}$을 $x^2$으로 나누는 대신 거꾸로 나누었다.`
            : `$x^2>${p}$여서 $n$이 음수인 경우도 포함했다.`,
      ),
    ],
  };
}

export const barLength = roots({
  id: "reasoning-m3-bar-length",
  title: "근호가 덮는 범위가 달라도 두 값이 모두 정수인 경우",
  difficulty: "심화중",
  insight:
    "근호 밖으로 나온 정수를 분리한 뒤 두 제곱의 차를 이용해 후보를 찾고 원래 식에서 자연수만 남겨야 한다.",
  cases: settings.map(make),
  solve(line) {
    const [, multiplier, numerator, start, shift] = read(
      line,
      /^근호의 가로줄을 길게 그으면 \$\\sqrt\{(([2-9])n|\\frac\{([1-9]\d{0,2})\}\{n\}|([1-9]\d{0,2})-n)([+-][1-9]\d?)\}\$, 짧게 그으면 \$\\sqrt\{\1\}\5\$이다\. 두 식의 값이 모두 정수가 되는 자연수 \$n\$을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    // Consecutive squares differ by 2k-1 at the larger root k.
    // A fraction below 1 or a negative radicand cannot work either.
    const shiftValue = Number(shift);
    const limit = multiplier
      ? (Math.abs(shiftValue) + 1) ** 2 / 4
      : Number(numerator || start);
    const hits: number[] = [];
    for (let n = 1; n <= limit; n++) {
      const value = multiplier
        ? Number(multiplier) * n
        : numerator
          ? Number(numerator) / n
          : Number(start) - n;
      if (
        Number.isInteger(Math.sqrt(value) + shiftValue) &&
        Number.isInteger(Math.sqrt(value + shiftValue))
      )
        hits.push(n);
    }
    if (!hits.length) throw new Error("두 정수를 만드는 자연수가 없습니다.");
    return list(hits);
  },
});
