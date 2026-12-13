import type { ReasoningCase } from "../types";
import { algebra, mark, operand, pairs, read, signed } from "./shared";

const givens = [
  [2, 3, 4, -8],
  [3, 5, 7, -14],
  [4, 3, 10, -20],
  [5, 4, -6, -12],
  [2, 6, 6, -18],
  [3, 9, 20, -40],
  [4, 5, -6, -12],
  [5, 7, -8, -24],
  [2, 6, 7, -14],
  [3, 9, 10, -30],
  [6, 9, -20, -30],
  [6, 10, -12, -36],
  [2, 4, 18, 9],
  [3, 2, 30, 20],
  [4, 2, 36, -9],
  [3, 4, 16, -8],
] as const;

function make([h, k, p, q]: (typeof givens)[number]): ReasoningCase {
  const total = p + q,
    offset = h + k;
  // Find factors of the monic polynomial in x+y, not a table of roots.
  let r = -Math.abs(total);
  while (r < offset / 2 && r * (offset - r) !== -total) r++;
  const t = offset - r;
  if (r >= t || !r || r * t !== -total)
    throw Error("합을 나타내는 두 인수를 확인해야 합니다.");
  const rows = [r, t].map((s) => [h + p / s, k + q / s]);
  const counter = rows.find(([x, y]) => x <= y);
  const answer = `${pairs(rows)}이며 주장은 ${counter ? "옳지 않다" : "옳다"}`;
  return {
    parameters: { h, k, p, q },
    branch:
      r < 0
        ? "음수인 합도 가능"
        : !counter
          ? "두 경우 모두 성립"
          : counter[0] === counter[1]
            ? "같은 두 수가 반례"
            : "크기가 뒤집힌 반례",
    content: `실수 $x,y$에 대하여 $x^2+xy-${h}x-${h}y=${p}$, $y^2+xy-${k}x-${k}y=${q}$이다. 첫째 식의 값이 둘째 식의 값보다 크므로 반드시 $x>y$라는 주장이 있다. 가능한 $(x,y)$를 모두 구하고 이 주장이 옳은지 설명하시오.`,
    answer,
    steps: [
      `두 식에 $xy$가 들어 있으나 $x,y$ 앞의 수가 달라 두 식의 값만으로 크기를 바로 비교할 수 없다. 네 항을 둘씩 묶어 두 식에 공통으로 나타나는 부분을 찾는다.`,
      `첫째 식의 왼쪽은 $x(x+y)-${h}(x+y)$이므로 $(x-${h})(x+y)=${p}$이다. 둘째 식도 $y(x+y)-${k}(x+y)$로 묶으면 $(y-${k})(x+y)=${q}$이다.`,
      `$s=x+y$로 놓으면 $s=0$일 때 첫째 식의 값이 $0$이 되어 $${p}$일 수 없다. 두 식을 더하면 $(x+y-${h}-${k})s=${p}${signed(q)}$이므로 $(s-${offset})s=${total}$이다.`,
      `모든 항을 왼쪽으로 옮기면 $s^2-${offset}s${signed(-total)}=0$이다. $${-r}-${t}=-${offset}$이고 $${operand(-r)}\\times(-${t})=${-total}$이므로 $(s${signed(-r)})(s-${t})=0$이다.`,
      `두 인수가 모두 $0$이 아니면 곱도 $0$일 수 없으므로 $s=${r}$ 또는 $s=${t}$이다. 두 값 모두 $0$이 아니므로 앞의 두 등식을 $s$로 나누면 $x=${h}${signed(p)}\\div s$, $y=${k}${signed(q)}\\div s$이다.`,
      ...[r, t].map((s, i) => {
        const [x, y] = rows[i];
        return `$s=${s}$이면 $x=${h}${signed(p)}\\div ${operand(s)}=${x}$, $y=${k}${signed(q)}\\div ${operand(s)}=${y}$이다. 실제로 $${x}${signed(y)}=${s}$이고 두 식의 값은 $${operand(x)}\\times ${operand(s)}-${h}\\times ${operand(s)}=${p}$, $${operand(y)}\\times ${operand(s)}-${k}\\times ${operand(s)}=${q}$이다.`;
      }),
      counter
        ? `$${p}>${q}$이지만 $(${counter.join(",")})$에서 $${counter[0]}${counter[0] === counter[1] ? "=" : "<"}${counter[1]}$이므로 이 쌍이 반례이다.`
        : `두 쌍에서 각각 $${rows[0][0]}>${rows[0][1]}$, $${rows[1][0]}>${rows[1][1]}$이다. 어느 쪽에서도 $x>y$가 성립한다.`,
      `각 합에서 두 수가 하나씩 정해지므로 가능한 순서쌍은 ${answer}.`,
    ],
    methods: [
      mark(
        `$x+y$를 공통으로 묶고 $${p}\\ne 0$에서 나누어도 되는 이유를 밝혔다.`,
        `첫째 식을 $(x-${h})(x+y)$로 묶었다.`,
        `두 식을 먼저 더해 $x^2+2xy+y^2$과 $-${offset}(x+y)$를 찾았다.`,
        `$xy$가 같다는 이유로 $${h}$와 $${k}$가 다른 것을 무시했다.`,
      ),
      mark(
        `합 $${r}$와 $${t}$를 모두 찾아 각각의 $x,y$를 복원했다.`,
        `$s^2-${offset}s${signed(-total)}=0$까지 정리했다.`,
        `첫째 식의 양변에 $${q}$를, 둘째 식의 양변에 $${p}$를 곱한 뒤 빼서 두 수의 관계를 얻었다.`,
        `$s=${r}$에서 몫 $${p}\\div ${operand(r)}$에 $${h}$을 더하지 않고 그대로 $x$로 썼다.`,
      ),
      mark(
        counter
          ? `두 등식을 확인한 뒤 $(${counter.join(",")})$를 반례로 들었다.`
          : `두 쌍을 모두 검산하고 각각에서 $x>y$를 보였다.`,
        `$(${rows[0].join(",")})$가 첫째 식을 만족함을 확인했다.`,
        `합을 정한 뒤 두 식을 빼서 $x-y$의 부호를 확인했다.`,
        counter
          ? `$${p}>${q}$만 보고 주장을 받아들였다.`
          : `$s=${r}$만 확인하고 모든 경우에 성립한다고 결론 내렸다.`,
      ),
    ],
  };
}

export const pairedValues = algebra({
  id: "reasoning-m3-reach-paired-values",
  section: "인수분해의 응용",
  title: "두 식의 값과 두 수의 대소",
  difficulty: "심화중",
  insight:
    "겉으로 크기가 다른 두 식을 묶어 공통부분의 후보를 만든 뒤, 같은 값이나 부호가 다른 경우까지 원래 조건에서 검토해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [h, p, k, q] = read(
      content,
      figure,
      /^실수 \$x,y\$에 대하여 \$x\^2\+xy-([2-9]|1\d)x-\1y=(-?[1-9]\d?)\$, \$y\^2\+xy-([2-9]|1\d)x-\3y=(-?[1-9]\d?)\$이다\. 첫째 식의 값이 둘째 식의 값보다 크므로 반드시 \$x>y\$라는 주장이 있다\. 가능한 \$\(x,y\)\$를 모두 구하고 이 주장이 옳은지 설명하시오\.$/,
    ).map(Number);
    if (p <= q || p + q === 0)
      throw Error("두 식의 대소와 합을 확인해야 합니다.");
    // q times the first equation minus p times the second forces
    // y = k + q(x-h)/p. Its substitution leaves a genuine quadratic,
    // so two different verified integer pairs certify all real answers.
    const hits: number[][] = [];
    for (let x = h - Math.abs(p); x <= h + Math.abs(p); x++) {
      const y = k + (q * (x - h)) / p;
      if (!Number.isInteger(y)) continue;
      if (
        x * x + x * y - h * x - h * y === p &&
        y * y + x * y - k * x - k * y === q
      )
        hits.push([x, y]);
    }
    if (hits.length !== 2)
      throw Error("두 식의 해를 빠짐없이 확인할 수 없습니다.");
    hits.sort(([x, y], [u, v]) => x + y - u - v);
    return `${pairs(hits)}이며 주장은 ${hits.every(([x, y]) => x > y) ? "옳다" : "옳지 않다"}`;
  },
});
