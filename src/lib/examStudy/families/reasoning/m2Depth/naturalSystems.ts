import { tuples } from "../middle/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { factor, ratio, readNumbers } from "./shared";

// Only the two fixed coefficients, the two constants and the unsigned gap.
const conditions = [
  [2, 13, 3, 6, 2],
  [2, 22, 4, 6, 4],
  [3, 34, 6, 12, 6],
  [3, 6, 4, 23, 2],
  [2, 19, 4, 18, 2],
  [4, 8, 6, 16, 6],
  [2, 23, 3, 12, 4],
  [6, 14, 7, 10, 6],
  [3, 28, 2, 16, 2],
  [6, 30, 5, 4, 5],
  [7, 10, 3, 28, 4],
  [6, 4, 2, 14, 2],
  [5, 5, 4, 16, 4],
  [4, 30, 6, 8, 3],
  [2, 28, 3, 34, 6],
] as const;

function make([p, m, q, n, d]: (typeof conditions)[number]): ReasoningCase {
  const directions = [d, -d].map((t) => {
    const left = m - p * t,
      right = n + q * t;
    // Try divisors of the larger unknown's product first. If the product
    // vanishes it fixes the coefficient, so switch to the other equation.
    const free = !left || !right;
    const useX = free ? left !== 0 : t > 0;
    const size = Math.abs(useX ? left : right),
      letter = useX ? "x" : "y";
    const divisors = Array.from({ length: size }, (_, i) => i + 1).filter(
      (k) => size % k === 0,
    );
    const candidates = divisors
      .filter((k) => free || k > d)
      .map((k) => {
        const x = useX ? k : k + t,
          y = x - t;
        const a = m + p * y,
          b = n + q * x;
        const valid = a % x === 0 && b % y === 0;
        const working = `$(${x},${y})$에서는 $a=\\frac{${m}+${p}\\times${y}}{${x}}=${ratio(a, x)}$, $b=\\frac{${n}+${q}\\times${x}}{${y}}=${ratio(b, y)}$이다. ${valid ? "두 계수 모두 자연수이다." : `$${a % x === 0 ? "b" : "a"}$가 자연수가 아니므로 이 짝은 제외한다.`}`;
        return { x, y, a: a / x, b: b / y, valid, working };
      });
    const fixed = !left
      ? `$x$가 자연수이므로 $(a-${p})x=0$에서 $a=${p}$만 정해지고 $x$는 아직 정해지지 않는다. `
      : !right
        ? `$y$가 자연수이므로 $(b-${q})y=0$에서 $b=${q}$만 정해지고 $y$는 아직 정해지지 않는다. `
        : "";
    const relation = useX
      ? `y=x${t > 0 ? "-" : "+"}${d}`
      : `x=y${t > 0 ? "+" : "-"}${d}`;
    const working = [
      `$${t > 0 ? "x" : "y"}$가 더 크면 $t=${t}$이다. 이때 $(a-${p})x=${m}-${p}\\times${factor(t)}=${left}$, $(b-${q})y=${n}+${q}\\times${factor(t)}=${right}$이다.`,
      `${fixed}$${letter}$는 $${size}$의 양의 약수이므로 후보는 $${divisors.join(",")}$이다. ${free ? "" : `다른 수도 자연수이려면 $${d}$보다 큰 약수만 남겨야 한다. `}$${relation}$에서 가능한 $(x,y)$는 ${tuples(candidates.map((t) => [t.x, t.y]))}이다.`,
      ...candidates.map((c) => c.working),
    ];
    return { free, working, candidates };
  });
  const all = directions.flatMap((t) => t.candidates);
  const accepted = all
    .filter((t) => t.valid)
    .sort((l, r) => l.x - r.x || l.y - r.y);
  const rejected = all.find((t) => !t.valid);
  if (!rejected || !accepted.length)
    throw new Error("나누어떨어지는 후보와 배제할 후보를 확인하세요.");
  const answer = tuples(accepted.map((t) => [t.x, t.y, t.a, t.b]));
  const branch = directions.some((t) => t.free)
    ? "forced-coefficient"
    : directions.some((t) => t.candidates.every((c) => !c.valid))
      ? "one-order"
      : "both-orders";
  return {
    parameters: { p, m, q, n, d },
    branch,
    content: `두 자연수 $a$, $b$를 계수로 갖는 연립방정식 $ax-${p}y=${m}$, $by-${q}x=${n}$의 해 $x$, $y$가 모두 자연수이다. $x$와 $y$ 중 큰 수에서 작은 수를 빼면 $${d}$이다. 가능한 $(x,y,a,b)$를 모두 구하고 더 큰 자연수까지 계속 살필 필요가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `$x$, $y$가 얼마나 큰지 알 수 없으므로 한쪽의 값을 차례대로 넣어서는 어디서 멈출지 알기 어렵다. 두 수의 차를 이용해 나누어떨어져야 하는 수를 먼저 찾는다. $t=x-y$라 하면 $t=${d}$ 또는 $t=-${d}$이다.`,
      `첫 식에 $y=x-t$를 넣으면 $ax-${p}(x-t)=${m}$에서 $(a-${p})x=${m}-${p}t$이다. 둘째 식에는 $x=y+t$를 넣어 $by-${q}(y+t)=${n}$에서 $(b-${q})y=${n}+${q}t$를 얻는다.`,
      `$a-${p}$와 $b-${q}$는 정수이다. 곱이 $0$이 아니면 양수인 $x$ 또는 $y$는 그 곱의 절댓값의 약수이다. 후보마다 원래 두 식을 정리한 $a=\\frac{${m}+${p}y}{x}$, $b=\\frac{${n}+${q}x}{y}$로 두 계수를 정한다.`,
      ...directions.flatMap((t) => t.working),
      ...accepted.map(
        ({ x, y, a, b }) =>
          `남은 짝 $(${x},${y},${a},${b})$에서는 $${Math.max(x, y)}-${Math.min(x, y)}=${d}$이고 $${a}\\times${x}-${p}\\times${y}=${m}$, $${b}\\times${y}-${q}\\times${x}=${n}$으로 두 식이 모두 성립한다.`,
      ),
      `각 방향에서 적어도 한 곱은 $0$이 아니며 그 절댓값의 약수를 전부 살폈다. 나머지 수들은 차와 두 식으로 정해지므로 다른 해는 없다. 따라서 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `$x-y$가 $${d}$와 $-${d}$인 두 방향에서 $(a-${p})x$, $(b-${q})y$가 각각 고정되는 이유를 설명했다.`,
        partial: `$x=y+${d}$를 둘째 식에 넣어 $(b-${q})y=${n + q * d}$를 얻었다.`,
        alternative: `$ax=${m}+${p}y$에서 $${p}x$를, $by=${n}+${q}x$에서 $${q}y$를 빼서 두 곱을 차의 식으로 바꾸었다.`,
        error: `큰 수가 주어지지 않았는데 $x-y=${d}$만 생각하여 $y=x+${d}$를 조사하지 않았다.`,
      },
      {
        full: `두 방향 모두에서 $0$이 아닌 곱의 절댓값의 약수로 후보를 빠짐없이 만들고 두 수가 자연수인 짝만 남겼다.`,
        partial: `$x$가 큰 경우 $${n + q * d}$의 약수로 $y$의 후보를 만드는 등 한 방향에 대한 제한을 찾았다.`,
        alternative: `두 방향에서 작은 수가 각각 $${n + q * d}$ 또는 $${m + p * d}$를 나누어야 하므로 이 두 수 중 큰 값까지 작은 수를 대입해 전부 조사했다.`,
        error:
          branch === "forced-coefficient"
            ? `$${m === p * d ? `(a-${p})x=0` : `(b-${q})y=0`}$에서 계수가 정해지는 경우를 빠뜨려 자연수 해가 없다고 보았다.`
            : `$x-y=${d}$일 때 $x$의 후보로 $${Math.abs(m - p * d)}$의 약수 $1$까지 남겨 $y$가 양수가 아닌 짝을 넣었다.`,
      },
      {
        full: `두 계수의 자연수 조건까지 검사하고 ${answer}에서 원래 두 식이 맞는지 확인했다.`,
        partial: `$(${accepted[0].x},${accepted[0].y})$에서 $a=${accepted[0].a}$, $b=${accepted[0].b}$를 바르게 복원했다.`,
        alternative: `두 식에서 $${m}+${p}y$가 $x$로, $${n}+${q}x$가 $y$로 나누어떨어지는지 먼저 검사하고 몫을 각각 계수로 써서 검산했다.`,
        error: `$(${rejected.x},${rejected.y})$에서 $${Number.isInteger(rejected.a) ? `b=\\frac{${n + q * rejected.x}}{${rejected.y}}` : `a=\\frac{${m + p * rejected.y}}{${rejected.x}}`}$가 자연수가 아닌데도 이 짝을 답에 넣었다.`,
      },
    ],
  };
}

export const naturalSystems: ReasoningFamily = {
  id: "reasoning-m2-natural-systems",
  grade: "중2",
  section: "연립방정식의 풀이의 응용",
  title: "해의 두 수의 차로 자연수 계수까지 찾기",
  difficulty: "심화상",
  insight:
    "해의 차를 대입해 미지수와 정수의 곱을 고정하면 약수만 조사할 수 있다. 한 곱이 영일 때는 계수만 정해지므로 다른 곱을 써야 한다.",
  cases: conditions.map(make),
  solve(content, figure) {
    const [p, m, q, n, d] = readNumbers(
      content,
      figure,
      /^두 자연수 \$a\$, \$b\$를 계수로 갖는 연립방정식 \$ax-(\d+)y=(\d+)\$, \$by-(\d+)x=(\d+)\$의 해 \$x\$, \$y\$가 모두 자연수이다\. \$x\$와 \$y\$ 중 큰 수에서 작은 수를 빼면 \$(\d+)\$이다\. 가능한 \$\(x,y,a,b\)\$를 모두 구하고 더 큰 자연수까지 계속 살필 필요가 없는 이유를 설명하시오\.$/,
    );
    // If x is the smaller number, then a = p + (m+p*d)/x and its
    // positive increment must be at least one. Similarly bound y.
    // Scan smaller numbers; do not build the author's divisor lists.
    const limit = Math.max(m + p * d, n + q * d);
    const answers = [];
    for (let k = 1; k <= limit; k++) {
      for (const [x, y] of [
        [k, k + d],
        [k + d, k],
      ]) {
        const first = m + p * y,
          second = n + q * x;
        if (first % x || second % y) continue;
        answers.push([x, y, first / x, second / y]);
      }
    }
    if (!answers.length) throw new Error("조건을 만족하는 자연수가 없습니다.");
    return tuples(answers.sort(([a, b], [c, d]) => a - c || b - d));
  },
};
