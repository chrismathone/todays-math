import type { ReasoningCase, ReasoningFamily } from "../types";
import { readNumbers } from "./shared";

// Exponents in the two printed differences. Neither gap divides the other.
const shifts = [
  [5, 2, 6, 4],
  [19, 9, 8, 2],
  [8, 2, 25, 10],
  [18, 2, 16, 4],
  [11, 4, 7, 3],
  [13, 3, 23, 15],
  [12, 3, 22, 16],
  [26, 6, 15, 3],
  [9, 4, 7, 5],
  [14, 4, 31, 17],
  [27, 15, 13, 4],
  [16, 4, 18, 10],
  [8, 5, 12, 7],
  [22, 16, 13, 5],
  [20, 5, 27, 21],
  [17, 5, 32, 12],
] as const;

function make([p, q, r, s]: (typeof shifts)[number]): ReasoningCase {
  const [early, a, late, b] =
    q < s ? [q, p - q, s, r - s] : [s, r - s, q, p - q];
  const jumps = Math.ceil((late - early) / a),
    align = early + jumps * a;
  const reductions: string[] = [];
  let small = Math.min(a, b),
    large = Math.max(a, b);
  while (large % small !== 0) {
    const diff = large - small;
    reductions.push(
      `$R_{${early}}=R_{${early + small}}$에서 두 위치를 $${diff}$자리씩 뒤로 옮기면 $R_{${early + diff}}=R_{${early + large}}$이다. 그런데 $R_{${early + large}}=R_{${early}}$이므로 간격 $${large}-${small}=${diff}$도 쓸 수 있다.`,
    );
    [small, large] = [Math.min(small, diff), Math.max(small, diff)];
  }
  const period = small;
  const unit = 10 ** period - 1,
    n = unit * 10 ** early;
  const digits = "0".repeat(period - 1) + "1";
  const recurring =
    period === 1 ? "\\dot{1}" : `\\dot{0}${digits.slice(1, -1)}\\dot{1}`;
  const example = `0.${"0".repeat(early)}${recurring}`;
  const answer = `$N=${n}$, 가장 작은 $x$는 $\\frac{1}{${n}}$`;
  const chain = Array.from(
    { length: jumps + 1 },
    (_, i) => `R_{${early + i * a}}`,
  ).join("=");
  const offset = Array.from(
    { length: jumps + 1 },
    (_, i) => `R_{${early + b + i * a}}`,
  ).join("=");
  return {
    parameters: { p, q, r, s },
    branch: jumps === 1 ? "one-repeat" : "several-repeats",
    content: `양수 $x$에 대하여 $10^{${p}}x-10^{${q}}x$와 $10^{${r}}x-10^{${s}}x$의 값이 모두 정수이다. 이 조건을 만족하는 모든 $x$에 대하여 $Nx$가 정수가 되도록 하는 가장 작은 자연수 $N$을 구하시오. 조건에 맞는 가장 작은 $x$도 분수로 구하고, 그 수의 소수 표현을 이용하여 두 답이 가장 작은 이유를 설명하시오.`,
    answer,
    steps: [
      `두 수를 빼서 정수가 되려면 두 수의 소수 부분이 같아야 하고, 소수 부분이 같으면 차는 정수이다. $10^{j}x$에서 정수 부분을 뺀 값을 $R_j$로 나타낸다. 조건은 $R_{${q}}=R_{${p}}$, $R_{${s}}=R_{${r}}$이다.`,
      `소수 부분이 같은 두 수에서 소수점을 오른쪽으로 같은 자릿수만큼 옮기면 새로 얻은 두 수의 소수 부분도 같다. 따라서 $${early}$자리 옮긴 곳부터는 $${a}$자리 간격으로, $${late}$자리 옮긴 곳부터는 $${b}$자리 간격으로 같은 소수 부분이 나타난다.`,
      `두 간격을 같은 곳에서 비교하려고 먼저 $${a}$자리씩 $${jumps}$번 옮기면 $${chain}$이다. $${align}$자리 옮긴 곳에서는 나중에 시작하는 간격도 쓸 수 있다. $${late}$자리에서 $${align - late}$자리 더 옮기면 $R_{${align}}=R_{${align + b}}$이다.`,
      `한편 $${chain}$의 각 위치를 $${b}$자리씩 뒤로 옮기면 $${offset}$이다. 양쪽 끝을 앞의 결과와 이어 보면 $R_{${early}}=R_{${early + b}}$이다. 이제 $${early}$자리 옮긴 곳부터 두 간격 $${a}$, $${b}$를 모두 쓸 수 있다.`,
      ...reductions,
      `결국 $R_{${early}}=R_{${early + period}}$이다. 두 수에서 소수 부분이 같으므로 빼면 $(10^{${early + period}}-10^{${early}})x=10^{${early}}\\times${unit}x=${n}x$가 정수가 된다. $x$가 양수이므로 이 정수는 적어도 $1$이다. 따라서 $x$는 $\\frac{1}{${n}}$보다 작을 수 없다.`,
      `실제로 $y=${example}$로 놓으면 $10^{${early}}y=0.${digits}${digits}\\ldots$이고 $10^{${early + period}}y=1.${digits}${digits}\\ldots$이다. 빼면 $${n}y=1$이므로 $y=\\frac{1}{${n}}$이다.`,
      `이 수는 소수점 아래 처음 $${early}$자리가 지난 뒤 $${period}$자리씩 반복된다. 두 식에서 시작 위치 $${q}$, $${s}$는 모두 그만큼 옮긴 뒤이고 $${p}-${q}=${(p - q) / period}\\times${period}$, $${r}-${s}=${(r - s) / period}\\times${period}$이므로 두 차는 실제로 모두 정수이다.`,
      `이 $y$에 대해서도 $Ny=\\frac{N}{${n}}$이 정수여야 하므로 자연수 $N$은 $${n}$의 배수이다. 앞에서 $${n}x$가 항상 정수임을 보였으므로 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 정수 조건을 소수 부분의 일치로 바꾸고 $${align}$자리 옮긴 곳을 거쳐 $${early}$자리부터 두 간격을 함께 쓸 수 있음을 보였다.`,
        partial: `두 식에서 소수 부분이 일치하는 간격 $${a}$, $${b}$와 각각의 시작 위치를 구별했다.`,
        alternative: `두 차를 각각 정수배하여 $10^{${align}}x$를 기준으로 비교한 뒤 $10^{${early + b}}x-10^{${early}}x$가 정수임을 얻었다.`,
        error: `$${late}$자리 옮긴 곳에서의 일치를 근거 없이 앞당겼다. 뒤로 옮기면서 버린 숫자는 거꾸로 복구할 수 없다.`,
      },
      {
        full: `두 간격의 차를 이용해서 $${period}$자리 간격에서도 소수 부분이 같음을 보이고 정수 $${n}x$를 얻었다.`,
        partial: `두 간격이 공통으로 시작하는 곳에서 간격 $${Math.abs(a - b)}$도 쓸 수 있음을 설명했다.`,
        alternative: `두 식에서 $x$의 계수인 두 자연수의 최대공약수를 큰 수에서 작은 수의 배수를 빼는 방법으로 구하고, 뺄 때마다 그 계수와 $x$의 곱이 정수임을 확인했다.`,
        error: `처음 $${early}$자리를 건너뛰어야 한다는 사실을 잊고 $${unit}x$가 항상 정수라고 판단했다.`,
      },
      {
        full: `$${example}$을 분수로 고쳐 원래 두 식을 확인하고, 그 수 하나로 더 작은 자연수 $N$이 모두 안 됨을 보였다.`,
        partial: `$${n}x$가 양의 정수인 데서 가장 작은 $x$의 후보를 구했다.`,
        alternative: `두 계수가 모두 $${n}$으로 나누어떨어짐을 보이고 $\\frac{1}{${n}}$의 나눗셈에서 같은 나머지가 돌아오는 자리로 두 조건과 최소성을 확인했다.`,
        error: `$${n}x$가 정수라는 사실만으로 더 작은 자연수를 쓸 수 없는 이유까지 증명되었다고 보았다.`,
      },
    ],
  };
}

export const matchingTails: ReasoningFamily = {
  id: "reasoning-m2-matching-tails",
  grade: "중2",
  section: "순환소수의 분수 표현",
  title: "소수 부분이 두 번 맞아떨어지는 수의 최솟값",
  difficulty: "심화상",
  insight:
    "서로 다른 자리에서 시작하는 소수 부분의 일치를 같은 자리에서 비교한 다음, 더 짧은 간격의 일치를 얻어야 한다. 그 간격으로 순환소수를 직접 만들어야 최소성까지 입증된다.",
  cases: shifts.map(make),
  solve(content, figure) {
    const [p, q, r, s] = readNumbers(
      content,
      figure,
      /^양수 \$x\$에 대하여 \$10\^\{(\d+)\}x-10\^\{(\d+)\}x\$와 \$10\^\{(\d+)\}x-10\^\{(\d+)\}x\$의 값이 모두 정수이다\. 이 조건을 만족하는 모든 \$x\$에 대하여 \$Nx\$가 정수가 되도록 하는 가장 작은 자연수 \$N\$을 구하시오\. 조건에 맞는 가장 작은 \$x\$도 분수로 구하고, 그 수의 소수 표현을 이용하여 두 답이 가장 작은 이유를 설명하시오\.$/,
    );
    if (q >= p || s >= r)
      throw new Error("소수점을 옮기는 자릿수를 확인하세요.");
    // The denominator in lowest terms must divide both *actual*
    // coefficients. Use exact integers, not decimal expansions or logs.
    const power = (i: number) => BigInt("1" + "0".repeat(i));
    let u = power(p) - power(q),
      v = power(r) - power(s);
    while (v !== BigInt(0)) [u, v] = [v, u % v];
    return `$N=${u}$, 가장 작은 $x$는 $\\frac{1}{${u}}$`;
  },
};
