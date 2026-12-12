import type { ReasoningCase } from "../types";
import {
  coefficient,
  formulas,
  fraction,
  linear,
  mark,
  read,
  reals,
} from "./shared";

// n, r, s, p, q, sign of px−qy. The other positive variable follows
// from the sign. Neither the unknown natural number nor a pair is given.
const givens = [
  [15, 1, 1, 1, 2, true],
  [24, 1, 1, 2, 3, false],
  [21, 1, 2, 1, 2, false],
  [45, 1, 2, 3, 4, true],
  [35, 2, 1, 1, 3, true],
  [32, 2, 1, 2, 5, false],
  [12, 1, 3, 1, 2, true],
  [20, 1, 3, 2, 3, false],
  [8, 3, 1, 1, 2, false],
  [28, 3, 1, 4, 5, true],
  [6, 2, 2, 1, 3, true],
  [18, 2, 2, 3, 5, false],
] as const;

function make([
  n,
  r,
  s,
  p,
  q,
  positive,
]: (typeof givens)[number]): ReasoningCase {
  const d = r + s;
  const sum = linear([
    [r, "x^2"],
    [s, "y^2"],
  ]);
  const px = `${coefficient(p)}x`,
    qy = `${q}y`;
  const expr = `${px}-${qy}`;
  const squared = linear([
    [p * p, "x^2"],
    [-q * q, "y^2"],
  ]);
  const sign = positive ? "양" : "음";
  const given = positive ? "y" : "x";
  const factors: { u: number; v: number; x: number; y: number; t: number }[] =
    [];
  for (let u = 1; u * u < n; u++) {
    if (n % u) continue;
    const v = n / u,
      x = u + v,
      y = v - u;
    // All three entries below are doubled, so no approximation is needed.
    factors.push({ u, v, x, y, t: p * x - q * y });
  }
  const whole = d < 4;
  const admitted = factors.filter((row) => !whole || row.x % 2 === 0);
  const choices = admitted.filter((row) => (positive ? row.t > 0 : row.t < 0));
  const pair = ({ x, y }: (typeof factors)[number]) =>
    `(${fraction(x, 2)},${fraction(y, 2)})`;
  const answer = formulas(choices.map(pair));
  const denied = factors.filter((row) => whole && row.x % 2 === 1);
  const rejected = admitted.find((row) => (positive ? row.t < 0 : row.t > 0))!;
  const grid = whole
    ? `제곱이 $${d}$의 약수인 자연수는 $1$뿐이므로 $x,y$는 정수이다. 따라서 $x-y$, $x+y$도 자연수이고 둘의 차 $2y$가 짝수이므로 둘 다 짝수이거나 둘 다 홀수이다.`
    : `따라서 분모는 $1$ 또는 $2$이고 $2x,2y$는 자연수이다. $2x-2y$, $2x+2y$의 차는 $4y$로 짝수이고 곱은 $4\\times ${n}=${4 * n}$으로 짝수이다. 둘의 홀짝이 같고 둘 다 홀수일 수 없으므로 둘 다 짝수이다. 따라서 $x-y$, $x+y$는 자연수이다.`;
  const odd = denied.length
    ? ` 두 수의 홀짝이 다른 ${formulas(denied.map(({ u, v }) => `(${u},${v})`))}의 경우는 제외된다.`
    : "";
  const test = admitted.map((row) => {
    const { u, v, x, y, t } = row;
    const result = `$(u,v)=(${u},${v})$이면 $2t=${p}\\times ${x}-${q}\\times ${y}=${t}$`;
    if (!choices.includes(row))
      return `${result}이다. ${t === 0 ? "영은 양수도 음수도 아니므로" : "부호가 맞지 않아"} 제외된다.`;
    const total = r * x * x + s * y * y;
    return `${result}이다. 따라서 $t=${fraction(t, 2)}$는 ${sign}의 유리수이다. $(x,y)=${pair(row)}$에서 $x^2-y^2=${u}\\times ${v}=${n}$이고 $4m=${r}\\times ${x}^2+${s}\\times ${y}^2=${total}$에서 $m=${total / 4}$도 자연수이다.`;
  });
  return {
    parameters: { n, r, s, p, q, positive },
    branch: whole ? "두 수가 정수로 한정됨" : "정수가 아닌 유리수도 가능함",
    content: `실수 $x,y$에 대하여 $x^2-y^2=${n}$이고 $${given}>0$이다. $${sum}$의 값은 자연수이고 $${expr}$의 값은 ${sign}의 유리수이다. 가능한 순서쌍 $(x,y)$를 모두 구하고 빠진 경우가 없음을 설명하시오.`,
    answer,
    steps: [
      `$t=${expr}$로 놓는다. ${positive ? `$t>0$이고 $y>0$이므로 $${px}>${qy}>0$에서 $x>0$` : `$t<0$이고 $x>0$이므로 $${qy}>${px}>0$에서 $y>0$`}이다. 두 수가 양수이고 $x^2>y^2$이므로 $x>y$이다.`,
      `두 제곱을 분리하기 위해 자연수 $m=${sum}$에 $x^2=y^2+${n}$을 대입한다. $m=${d}y^2+${r * n}$이므로 $${d}y^2=m-${r * n}$이다. 여기에 $${d}\\times ${n}=${d * n}$을 더하면 $${d}x^2=m+${s * n}$이다. 따라서 $x^2,y^2$는 유리수이다.`,
      `$t(${px}+${qy})=${squared}$도 유리수이다. $t$는 $0$이 아닌 유리수이므로 이 곱을 $t$로 나눈 $${px}+${qy}$도 유리수이다. 여기에 $t$를 더하면 $${2 * p}x$, 빼면 $${2 * q}y$가 된다. 각각 $${2 * p}$와 $${2 * q}$로 나누면 $x,y$도 유리수이다.`,
      `기약분수의 분자와 분모는 제곱해도 서로소이다. $${d}x^2$, $${d}y^2$가 정수이므로 각 분모의 제곱은 $${d}$의 약수여야 한다. ${grid}`,
      `$u=x-y$, $v=x+y$로 놓으면 $0<u<v$이고 $uv=${n}$이다. $u^2<${n}$인 약수 $u$마다 $v=\\frac{${n}}{u}$이므로 후보 $(u,v)$는 ${formulas(factors.map(({ u, v }) => `(${u},${v})`))}이다.${odd}`,
      `두 식을 더하고 빼면 $x=\\frac{v+u}{2}$, $y=\\frac{v-u}{2}$이다. 이 값으로 $2t=${coefficient(p)}(v+u)-${q}(v-u)$의 부호를 확인한다.`,
      ...test,
      `남은 쌍에서 두 수는 모두 양수이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${given}>0$과 $t=${expr}$의 부호로 $x>y>0$을 보이고 $x^2,y^2$가 유리수임을 밝힌다.`,
        `$m=${sum}$에서 $${d}y^2=m-${r * n}$을 얻는다.`,
        `$y^2=x^2-${n}$을 대입하여 $${d}x^2=m+${s * n}$을 먼저 구한다.`,
        `$x^2>y^2$만 보고 $x>y$라고 한다.`,
      ),
      mark(
        `$t$가 영이 아님을 써서 $x,y$도 유리수임을 보이고 각 분모의 제곱이 $${d}$의 약수임을 설명한다.`,
        `$t(${px}+${qy})=${squared}$가 유리수임을 보인다.`,
        `$${px}=t+${qy}$의 양변을 제곱해 $${2 * q}ty$가 유리수임을 밝히고 $y$도 유리수임을 보인다.`,
        `$${d}x^2$가 자연수라는 이유만으로 $x$가 자연수라고 한다.`,
      ),
      mark(
        `$x-y$, $x+y$가 자연수임을 입증하고 $${n}$의 약수 쌍을 빠짐없이 찾는다.`,
        `$(x-y)(x+y)=${n}$으로 인수분해한다.`,
        `$2x-2y$, $2x+2y$의 곱 $${4 * n}$의 약수 쌍에서 후보를 직접 찾는다.`,
        `$u<v$를 놓쳐 $y$가 양수가 아닌 경우를 포함한다.`,
      ),
      mark(
        `$t$의 부호를 검사하고 남은 쌍이 $${sum}$의 조건을 만족함을 확인한다.`,
        `$(u,v)=(${rejected.u},${rejected.v})$에서 $t=${fraction(rejected.t, 2)}$이므로 제외한다.`,
        `양수인 $${px}$와 $${qy}$의 제곱을 비교해 부호를 판정하고 대입한다.`,
        `$t$가 유리수라는 이유로 $${fraction(rejected.t, 2)}$인 경우도 포함한다.`,
      ),
    ],
  };
}

export const squareDifference = reals({
  id: "reasoning-m3-square-difference",
  title: "제곱의 차와 부호로 두 실수의 후보 좁히기",
  difficulty: "심화중",
  insight:
    "제곱이 유리수여도 그 수가 유리수인지는 따로 밝혀야 한다. 두 수의 부호와 기약분수의 분모를 확인한 뒤에만 자연수의 약수 쌍으로 바꿀 수 있다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [diff, positiveVariable, r, s, p, q, sign] = read(
      content,
      figure,
      /^실수 \$x,y\$에 대하여 \$x\^2-y\^2=([1-9]\d?)\$이고 \$([xy])>0\$이다\. \$([23])?x\^2\+([23])?y\^2\$의 값은 자연수이고 \$([2-9])?x-([2-9])y\$의 값은 (양|음)의 유리수이다\. 가능한 순서쌍 \$\(x,y\)\$를 모두 구하고 빠진 경우가 없음을 설명하시오\.$/,
    );
    const n = Number(diff),
      a = Number(r || 1),
      b = Number(s || 1),
      d = a + b;
    // Nonzero rational px−qy and rational x²,y² force x,y rational.
    // Since d*x²,d*y² are integers, j=d*x and k=d*y are integers.
    // |j|≤d²n because the nonzero integers j±k have product d²n.
    // Scan the scaled coordinates, including both signs, directly.
    const answers: string[] = [];
    for (let j = d * d * n; j >= -d * d * n; j--) {
      const k2 = j * j - d * d * n;
      if (k2 < 0 || !Number.isInteger(Math.sqrt(k2))) continue;
      if ((a * j * j + b * k2) % (d * d)) continue;
      for (const k of new Set([Math.sqrt(k2), -Math.sqrt(k2)])) {
        if ((positiveVariable === "x" ? j : k) <= 0) continue;
        const t = Number(p || 1) * j - Number(q) * k;
        if (sign === "양" ? t <= 0 : t >= 0) continue;
        answers.push(`(${fraction(j, d)},${fraction(k, d)})`);
      }
    }
    if (!answers.length)
      throw Error("주어진 조건을 만족하는 두 실수가 없습니다.");
    return formulas(answers);
  },
});
