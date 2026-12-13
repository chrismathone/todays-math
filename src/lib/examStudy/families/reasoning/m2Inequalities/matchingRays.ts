import type { ReasoningCase } from "../types";
import {
  advanced,
  applications,
  coefficient,
  factor,
  flip,
  integers,
  less,
  mark,
  ratio,
  read,
  signed,
  tuples,
} from "./common";

// Known inequality, second coefficient and sign, third coefficient and sign,
// additive constant and number of natural solutions.
const trials = [
  [-2, 2, "<", -4, 13, "<", 2, 1, false, 60, 5],
  [3, -3, "\\ge ", -9, 5, "\\ge ", 12, -1, false, 22, 3],
  [4, 4, ">", 28, 12, ">", 2, 1, true, 21, 2],
  [-2, -5, "\\le ", 1, 4, "\\le ", 12, -1, true, 46, 5],
  [3, 6, "\\ge ", 15, 10, "\\le ", 1, 1, false, 55, 6],
  [4, -2, ">", -30, 2, ">", 10, -1, false, 47, 5],
  [-2, 3, "\\le ", -1, 13, "\\ge ", 2, 1, true, 61, 5],
  [3, -4, "<", -16, 1, ">", 8, -1, true, 48, 6],
  [4, 5, ">", 37, 13, "<", 3, 1, false, 49, 4],
  [-2, -6, "\\le ", -4, 1, "\\ge ", 10, -1, false, 20, 2],
  [3, 2, "<", 5, 13, "<", 6, 1, true, 16, 2],
  [4, -3, "\\ge ", -27, 5, "\\le ", 13, -1, true, 24, 3],
] as const;
const given = "두 정수 $a$, $b$에 대하여 다음 (가)와 (나)의 해가 같다";
const ask = "가능한 순서쌍 $(a,b)$를 모두 구하고 그 이유를 설명하시오";

function make([
  m,
  s,
  op,
  t,
  p,
  r,
  q,
  dir,
  weak,
  c,
  n,
]: (typeof trials)[number]): ReasoningCase {
  const h = (t - s) / m,
    side = m > 0 ? op : flip(op),
    positive = side === r;
  const dExpr = dir > 0 ? `a-${q}` : `${q}-a`;
  const aExpr = `${q}${dir > 0 ? "+" : "-"}d`,
    bExpr = `${coefficient(h)}(a-${p})`;
  const slope = h * dir,
    offset = h * (q - p),
    total = offset + c;
  const lo = n - slope,
    hi = lo + 1,
    negative = hi < 0;
  if (!(negative || lo > 0) || !Number.isInteger(h))
    throw Error("해의 개수와 경계 조건을 확인하세요.");
  // When both coefficients are negative, division reverses which side
  // sets the lower bound and whether that endpoint is included.
  const lowerDivisor = negative ? lo : hi,
    upperDivisor = negative ? hi : lo,
    include = negative ? weak : !weak;
  const start = include
    ? Math.ceil(total / lowerDivisor)
    : Math.floor(total / lowerDivisor) + 1;
  const end = include
    ? Math.ceil(total / upperDivisor) - 1
    : Math.floor(total / upperDivisor);
  const lowerSign = less(include),
    upperSign = less(!include);
  const cut = dir * (p - q),
    below = dir > 0 ? !positive : positive;
  const bound = `d${below ? "<" : ">"}${cut}`;
  const from = below ? start : Math.max(start, cut + 1),
    to = below ? Math.min(end, cut - 1) : end;
  const values = integers(from, to)
    .map((d) => [q + dir * d, slope * d + offset])
    .sort(([a], [b]) => a - b);
  if (!values.length || start > cut || end < cut)
    throw Error("계수가 사라지는 후보를 확인하세요.");
  const answer = tuples(values);
  const inner = `${ratio(total, lowerDivisor)}${lowerSign}d${upperSign}${ratio(total, upperDivisor)}`;
  const sign = `a${positive ? ">" : "<"}${p}`;
  const rel = less(weak),
    next = less(!weak);
  const count = `${n}d${rel}b${signed(c)}${next}${n + 1}d`;
  const check = `${coefficient(lo)}d${rel}${total}${next}${coefficient(hi)}d`;
  return {
    parameters: { m, s, op, t, p, r, q, dir, weak, c, n },
    branch: `${negative ? "음수로 방향 전환" : "양수로 나눔"} · ${below ? "작은" : "큰"} 후보 선택`,
    content: `${given}. (가) $${m}x${signed(s)}${op}${t}$. (나) $(a-${p})x${r}b$. 또 $(${dExpr})x${rel}b${signed(c)}$의 자연수인 해는 정확히 $${n}$개이다. ${ask}.`,
    answer,
    steps: [
      `(가)에서 $${t}-${factor(s)}=${t - s}$이므로 $${m}x${op}${t - s}$이다. $${m}$로 나누면 부등호의 방향이 ${m < 0 ? "바뀐다" : "유지된다"}. $${t - s}\\div ${factor(m)}=${h}$이므로 해는 $x${side}${h}$이다.`,
      `$a=${p}$이면 (나)의 $x$항이 사라져 모든 수가 해이거나 해가 없으므로 (가)와 같을 수 없다. (나)를 풀 때 부등호의 방향이 ${positive ? "유지되어야" : "바뀌어야"} 하므로 $${sign}$이다.`,
      `해의 경계도 같아야 하므로 $\\frac{b}{a-${p}}=${h}$, 즉 $b=${bExpr}$이다. 반대로 이 식과 $${sign}$이 맞으면 (나)를 풀어 (가)와 같은 해를 얻는다.`,
      `마지막 부등식에서 $d=${dExpr}$로 놓는다. $d=0$이면 자연수 해가 없거나 무한히 많다. $d<0$이면 충분히 큰 자연수는 모두 해가 된다. 따라서 $d$는 양의 정수이다.`,
      `$a=${aExpr}$를 대입한다. $${h}\\times(${q}-${p})=${offset}$이므로 $b=${coefficient(slope)}d${signed(offset)}$이다. 또 $${sign}$은 $${bound}$와 같다.`,
      `$d>0$이므로 $x$가 $1$씩 커지면 좌변은 $d$씩 커진다. $x=${n}$은 해이고 $x=${n + 1}$은 해가 아니어야 한다. 이 두 조건을 함께 쓰면 $${count}$이다.`,
      `$${offset}${signed(c)}=${total}$이므로 가운데 식은 $${coefficient(slope)}d${signed(total)}$이다. 각 변에서 $${coefficient(slope)}d$를 빼면 $${check}$이다.`,
      `양쪽에서 $d$의 계수는 $${lo}$, $${hi}$이다. 각각 ${negative ? "음수로 나누어 부등호를 뒤집으면" : "양수로 나누면"} $${inner}$이다. 양의 정수만 남기면 $${start}\\le d\\le ${end}$이다.`,
      `여기에 $${bound}$를 적용하면 $${from}\\le d\\le ${to}$이다. $d=${cut}$는 $a=${p}$가 되어 제외된다.`,
      ...values.map(([a, b]) => {
        const d = dir * (a - q);
        return `$d=${d}$이면 $a=${q}${signed(dir * d)}=${a}$이고 $b=${h}\\times (${a}-${p})=${b}$이다. 실제로 $${n * d}${rel}${b + c}${next}${(n + 1) * d}$이므로 자연수 해는 $1$부터 $${n}$까지이다.`;
      }),
      `모든 후보에서 (가)와 (나)의 해가 같고 자연수 해의 개수도 맞으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `(가)와 (나)의 경계 및 방향을 비교하여 $${sign}$과 $b=${bExpr}$를 모두 얻었다.`,
        `(가)를 풀어 $x${side}${h}$를 얻었다.`,
        `(나)의 양변이 같아지는 수 $${h}$와 그 양쪽에서 참인 방향을 비교하고 $a=${p}$를 제외했다.`,
        `경계만 같게 놓고 $a=${p}$이면 (나)가 모든 수에 대해 같은 참·거짓 값을 가짐을 놓쳤다.`,
      ),
      mark(
        `자연수 해가 정확히 $${n}$개라는 조건에서 $${dExpr}$가 양수임을 보이고 $${count}$를 세웠다.`,
        `$d=${dExpr}$가 음수이면 큰 자연수가 모두 해가 됨을 보였다.`,
        `부등식의 양변을 양수 $${dExpr}$로 나눈 뒤 경계를 $${n}$, $${n + 1}$과 비교했다.`,
        `$x=${n + 1}$이 해가 되지 않아야 하는 조건에서 등호를 반대로 처리했다.`,
      ),
      mark(
        `$b$를 대신 넣어 $${check}$를 얻고 $${start}\\le d\\le ${end}$로 좁혔다.`,
        `$b${signed(c)}=${coefficient(slope)}d${signed(total)}$를 구했다.`,
        `$d$를 쓰지 않고 $b=${bExpr}$를 바로 대입해 $a$에 대한 두 부등식을 각각 풀었다.`,
        `$${lo}$와 $${hi}$의 부호를 따지지 않고 경계값의 순서를 잘못 정했다.`,
      ),
      mark(
        `$${bound}$까지 적용한 뒤 남은 정수마다 $a,b$를 복원하고 두 조건이 충분함을 보였다.`,
        `$d=${from}$에 해당하는 $a=${q + dir * from}$를 찾아 (나)의 계수 부호를 확인했다.`,
        `$${start}$부터 $${end}$까지 각 후보를 대입하여 계수가 사라지거나 방향이 다른 경우를 제외했다.`,
        `$d=${cut}$도 허용해 두 번째 식에서 $x$항이 사라지는 순서쌍을 포함했다.`,
      ),
    ],
  };
}

export const matchingRays = advanced({
  id: "reasoning-m2-inequalities-matching-rays",
  section: applications,
  title: "같은 해를 갖는 두 식과 세 번째 식의 자연수 해",
  insight:
    "두 식의 경계가 같더라도 방향까지 맞는지는 계수의 부호에 달려 있다. 세 번째 식의 자연수 해가 유한하기 위한 부호도 따로 확인해야 한다.",
  cases: trials.map(make),
  solve(content, figure) {
    const [, [M, S, op, T], [P, other], [expr, rel, C, N]] = read(
      content,
      figure,
      given,
      /\(가\) \$(-?[2-9])x([+-][1-9]\d?)(<|>|\\le |\\ge )(-?[1-9]\d?)\$/,
      /\(나\) \$\(a-([1-9]\d?)\)x(<|>|\\le |\\ge )b\$/,
      /또 \$\((a-[1-9]\d?|[1-9]\d?-a)\)x(<|\\le )b([+-][1-9]\d?)\$의 자연수인 해는 정확히 \$([1-9]\d?)\$개이다/,
      ask,
    );
    const [m, s, t, p, q, c, n] = [
      M,
      S,
      T,
      P,
      expr.replace(/a-|-a/g, ""),
      C,
      N,
    ].map(Number);
    const x0 = (t - s) / m,
      direction = expr.startsWith("a") ? 1 : -1;
    if (!Number.isInteger(x0) || [n, n + 1].includes(x0 * direction))
      throw Error("자연수 경계와 계수 조건을 확인하세요.");
    // For a valid pair, b=(a-p)x0. Subtracting the right side at n
    // and n+1 yields two nonzero integer slopes in (a-q) with a common
    // intercept. Beyond its magnitude their signs cannot differ.
    const limit = Math.abs(x0 * (q - p) + c);
    const compare = (u: number, sign: string, v: number) =>
      sign === "<"
        ? u < v
        : sign === ">"
          ? u > v
          : sign === "\\le "
            ? u <= v
            : u >= v;
    const valid: number[][] = [];
    for (let a = q - limit; a <= q + limit; a++) {
      if (a === p || (a - q) * direction <= 0) continue;
      const b = (a - p) * x0;
      if (
        ![x0 - 1, x0, x0 + 1].every(
          (x) => compare(m * x + s, op, t) === compare((a - p) * x, other, b),
        )
      )
        continue;
      let count = 0;
      while (
        count <= n &&
        compare((a - q) * direction * (count + 1), rel, b + c)
      )
        count++;
      if (count === n) valid.push([a, b]);
    }
    if (!valid.length) throw Error("조건에 맞는 순서쌍이 없습니다.");
    return tuples(valid);
  },
});
