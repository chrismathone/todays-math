import { eulReul, iGa, waGwa } from "@/lib/middle/m2Josa";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { tuples } from "../middle/shared";
import { read, root, times } from "./shared";

const givens = [
  [1, 2, 54],
  [7, 9, 576],
  [1, 3, 196],
  [2, 3, 245],
  [3, 5, 320],
  [1, 5, 345],
  [1, 4, 160],
  [1, 6, 385],
  [1, 7, 176],
  [3, 4, 364],
  [2, 7, 414],
  [3, 8, 440],
  [1, 8, 132],
  [1, 9, 90],
  [2, 9, 486],
  [4, 7, 448],
] as const;

function factorize(n: number) {
  const primes: number[] = [],
    factors: string[] = [];
  for (let d = 2; d <= n; d++)
    if (n % d === 0) {
      primes.push(d);
      let exponent = 0;
      while (n % d === 0) {
        n /= d;
        exponent++;
      }
      factors.push(exponent === 1 ? String(d) : `${d}^{${exponent}}`);
    }
  return { primes, expression: factors.join("\\times ") };
}

function make([p, q, total]: (typeof givens)[number]): ReasoningCase {
  const equation = `${times(p, "a")}+${q}b=${total}`;
  const left = times(p, "x^2");
  const { primes, expression } = factorize(total);
  let products = [1];
  for (const prime of primes)
    products = products.concat(products.map((m) => m * prime));
  const ds = products
    .filter((d) => d > 1 && d * (p + q) <= total)
    .sort((a, b) => a - b);
  // The case d=1 provides a concrete false positive for every prompt.
  let u = 1;
  while (
    u * u * q < total &&
    !Number.isInteger(Math.sqrt((total - q * u * u) / p))
  )
    u++;
  const b0 = u * u,
    a0 = (total - q * b0) / p,
    wrong = Math.sqrt(a0) + u;

  const good: number[][] = [];
  const options = Array.from(
    { length: Math.floor(Math.sqrt((total / ds[0] - q) / p)) },
    (_, i) => p * (i + 1) ** 2,
  );
  const trials = ds.map((d) => {
    const t = total / d;
    const ys = Array.from(
      { length: Math.floor(Math.sqrt((t - p) / q)) },
      (_, i) => i + 1,
    );
    const rest = ys.map((y) => t - q * y * y);
    const pairs = rest.flatMap((n, i) => {
      const x = options.indexOf(n) + 1;
      if (!x) return [];
      const y = ys[i];
      good.push([x * x * d, y * y * d, (x + y) ** 2 * d, d, x, y]);
      return [[x, y]];
    });
    const outcome = pairs.length
      ? `따라서 $(x,y)$로 가능한 짝은 ${tuples(pairs)}이다.`
      : "앞의 목록에 든 값이 없으므로 가능한 짝이 없다.";
    return `$d=${d}$이면 $${left}+${q}y^2=${t}$이다. $${q}y^2\\le ${t}-${p}=${t - p}$이므로 $y=${ys.join(",")}$만 살핀다. 이 순서대로 $${left}=${t}-${q}y^2$의 값은 $${rest.join(",")}$이다. ${outcome}`;
  });
  good.sort((a, b) => a[0] - b[0]);
  const answer = tuples(good.map((row) => row.slice(0, 3)));
  const verify = good.map(([a, b, n, d, x, y]) => {
    const terms =
      x === 1 && y === 1 ? "" : `${times(x, root(d))}+${times(y, root(d))}=`;
    const line = `${terms}${x + y}${root(d)}`;
    return `$d=${d}$, $(x,y)=(${x},${y})$이면 $(a,b)=(${d}\\times ${x}^2,${d}\\times ${y}^2)=(${a},${b})$이다. $${p}\\times ${a}+${q}\\times ${b}=${p * a}+${q * b}=${total}$이고 $${root(a)}+${root(b)}=${line}$이므로 $n=${x + y}^2\\times ${d}=${n}$이다.`;
  });
  const swap = good.find(([a, b]) => a !== b)!;
  const repeat = new Set(good.map((row) => row[2])).size < good.length;
  return {
    parameters: { p, q, total },
    branch: repeat
      ? "same-sum"
      : good.some(([a, b]) => a === b)
        ? "equal-inputs"
        : "distinct",
    content: `자연수 $a,b,n$이 $${equation}$, $\\sqrt a+\\sqrt b=\\sqrt n$을 만족하고 $\\sqrt n$은 무리수이다. 가능한 $(a,b,n)$을 모두 구하고, 빠진 경우가 없음을 설명하시오.`,
    answer,
    steps: [
      `두 근호를 더한 값의 제곱이 자연수라는 점에 주목한다. 양변을 제곱하고 분배법칙을 쓰면 $n=(\\sqrt a+\\sqrt b)(\\sqrt a+\\sqrt b)=a+\\sqrt{ab}+\\sqrt{ab}+b$이다. 따라서 $\\sqrt{ab}=\\frac{n-a-b}{2}$는 유리수이다.`,
      `기약분수의 분모가 $1$보다 크면 제곱해도 분모의 소인수가 약분되지 않는다. $ab$가 자연수이므로 $\\sqrt{ab}$는 자연수이고 $ab$는 제곱수이다.`,
      `$a,b$를 각각 소인수분해한다. 각 소인수가 $ab$에서 짝수 번 나타나려면 $a$에서 홀수 번 나타난 소인수는 $b$에서도 홀수 번, 짝수 번 나타난 소인수는 $b$에서도 짝수 번 나타나야 한다. 나타나지 않는 경우는 $0$번으로 센다.`,
      `따라서 소인수를 둘씩 짝지어 제곱으로 묶으면 양쪽에 짝 없이 남는 소인수가 같다. 그 곱을 $d$라 하면 $a=dx^2$, $b=dy^2$이고 $x,y$는 자연수이다. 그러면 $\\sqrt a+\\sqrt b=x\\sqrt d+y\\sqrt d=(x+y)\\sqrt d$이다.`,
      `짝 없이 남는 소인수가 없으면 $d=1$이므로 합이 자연수가 된다. 예를 들어 $${p}\\times ${a0}+${q}\\times ${b0}=${total}$이지만 $${root(a0)}+${root(b0)}=${Math.sqrt(a0)}+${u}=${wrong}$이므로 제외한다. $d>1$이면 $d$는 제곱수가 아니므로 $\\sqrt d$는 무리수이다. 이를 $x+y$배 한 수도 유리수라면 $x+y$로 나누어 $\\sqrt d$까지 유리수가 되므로 합은 무리수이다.`,
      `첫 식에 대입하면 $d(${left}+${q}y^2)=${total}$이다. $x,y\\ge 1$이므로 $(${p}+${q})d\\le ${total}$이다. $${total}=${expression}$에서 서로 다른 소인수를 한 번씩만 골라 곱하고 이 범위에 드는 값만 남기면 $d=${ds.join(",")}$이다.`,
      `$d$가 클수록 $${total}\\div d$가 작아지므로 $d$가 가장 작을 때를 기준으로 잡는다. $y\\ge 1$이므로 $${left}\\le ${total}\\div ${ds[0]}-${q}=${total / ds[0] - q}$이다. $x=1$부터 차례로 계산한 $${left}$의 후보는 $${options.join(",")}$이다. 각 $d$에서 $y$를 바꾸며 이 목록과 대조한다.`,
      ...trials,
      ...verify,
      `각 합은 양수이고 제곱하면 구한 $n$이 되므로 $\\sqrt n$과 같다. 또 남은 $d$는 모두 제곱수가 아니므로 합은 무리수이다. 따라서 가능한 $(a,b,n)$은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 근호의 합을 제곱해 $ab$가 제곱수임을 보이고 같은 $d$를 써서 $a=dx^2$, $b=dy^2$로 나타냈다.`,
        partial: `$2\\sqrt{ab}=n-a-b$에서 $\\sqrt{ab}$가 유리수임을 보였다.`,
        alternative: `$\\sqrt a=\\sqrt n-\\sqrt b$를 제곱해 $bn$이 제곱수임을 보이고 $an$도 마찬가지임을 보여 세 수에 공통으로 남는 소인수를 찾았다.`,
        error: `$\\sqrt a+\\sqrt b=\\sqrt{a+b}$로 바꾸어 $n=a+b$라고 두었다.`,
      },
      {
        full: `$${total}$의 소인수와 $${p + q}d\\le ${total}$ 조건으로 $d$의 후보를 정하고 각 $y$에 맞는 $x$를 빠짐없이 구했다.`,
        partial: `$d=${ds[0]}$일 때 $${left}+${q}y^2=${total / ds[0]}$${eulReul(total / ds[0])} 세웠다.`,
        alternative: `$${equation}$${eulReul(total)} 만족하는 자연수 짝을 모두 만든 뒤 $ab$가 제곱수이고 $a$는 제곱수가 아닌 짝을 남겼다.`,
        error: `$ab$가 제곱수라는 이유만으로 $(${a0},${b0})$도 남겨 합이 유리수인 경우를 포함했다.`,
      },
      {
        full: `남긴 $${good.length}$개 짝에서 $n=d(x+y)^2$을 구하고 두 등식과 무리수 조건을 모두 확인했다.`,
        partial: `$(a,b)=(${good[0][0]},${good[0][1]})$에서 $n=${good[0][2]}$임을 확인했다.`,
        alternative: `각 짝에서 $n=a+b+2\\sqrt{ab}$를 구한 뒤 제곱수인지 확인하고 양의 제곱근의 뜻으로 검산했다.`,
        error: repeat
          ? "같은 $n$을 만드는 서로 다른 짝 중 하나만 남겼다."
          : `$${swap[0]}$${waGwa(swap[0])} $${swap[1]}$의 자리를 바꾸어도 $${equation}$${iGa(total)} 그대로 성립한다고 보았다.`,
      },
    ],
  };
}

export const radicalSplit: ReasoningFamily = {
  id: "reasoning-m3-radical-split",
  grade: "중3",
  section: "근호를 포함한 식의 계산",
  title: "두 근호의 합이 무리수인 한 근호가 되는 모든 경우",
  difficulty: "심화상",
  insight:
    "두 근호를 묶을 수 있는 이유를 소인수의 짝으로 증명하고 자연수의 조건으로 후보를 좁힌 뒤 합이 유리수로 바뀌는 짝까지 걸러야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [weight, q, total] = read(
      content,
      figure,
      /^자연수 \$a,b,n\$이 \$([2-9]?)a\+([2-9])b=([1-9]\d{0,2})\$, \$\\sqrt a\+\\sqrt b=\\sqrt n\$을 만족하고 \$\\sqrt n\$은 무리수이다\. 가능한 \$\(a,b,n\)\$을 모두 구하고, 빠진 경우가 없음을 설명하시오\.$/,
    ).map(Number);
    const p = weight || 1;
    // Try all three unknowns without factoring total or building common
    // radicals. Positivity before squaring rules out the difference of roots.
    const found: number[][] = [];
    for (let a = 1; p * a < total; a++) {
      const b = (total - p * a) / q;
      if (!Number.isInteger(b)) continue;
      for (let n = a + b + 1; n <= 2 * (a + b); n++) {
        if (Number.isInteger(Math.sqrt(n))) continue;
        if ((n - a - b) ** 2 === 4 * a * b) found.push([a, b, n]);
      }
    }
    if (!found.length) throw new Error("조건을 만족하는 세 자연수가 없습니다.");
    return tuples(found);
  },
};
