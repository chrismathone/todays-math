import { iGa, waGwa } from "@/lib/middle/m2Josa";
import { read, root, times } from "../m3Depth/shared";
import { fraction, gcd, tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { radicals, testRelation, type Relation } from "./shared";

// Lengths √a and m√b. The inequality compares q remainders with p pieces.
const givens = [
  [72, 1, 242, 3, "\\ge", 2],
  [32, 1, 98, 4, "<", 3],
  [48, 7, 2, 3, ">", 2],
  [80, 4, 7, 3, "<", 2],
  [96, 1, 150, 4, "\\ge", 1],
  [108, 1, 147, 3, "\\le", 1],
  [112, 1, 212, 2, ">", 1],
  [160, 1, 203, 2, "<", 1],
  [128, 9, 2, 4, "\\ge", 1],
  [180, 8, 5, 3, "\\le", 1],
  [32, 9, 2, 2, "<", 1],
  [72, 13, 2, 6, ">", 1],
] as const;

// In x² n = a, each pair of like prime factors allows one copy in x.
function possibleCounts(a: number) {
  const powers: string[] = [],
    paired: string[] = [];
  let max = 1;
  for (let d = 2; d <= a; d++) {
    if (a % d) continue;
    let count = 0;
    while (a % d === 0) {
      count++;
      a /= d;
    }
    powers.push(count === 1 ? String(d) : `${d}^{${count}}`);
    for (let i = 1; i <= count / 2; i++) {
      max *= d;
      paired.push(String(d));
    }
  }
  const counts: number[] = [];
  for (let x = max; x >= 1; x--) if (max % x === 0) counts.push(x);
  return {
    powers: powers.join("\\times "),
    paired: paired.join("\\times "),
    max,
    counts,
  };
}

function make([a, m, b, q, sign, p]: (typeof givens)[number]): ReasoningCase {
  const length = times(m, root(b)),
    square = m * m * b;
  const right = times(p, "\\sqrt n");
  const { powers, paired, max, counts } = possibleCounts(a);
  const common = gcd(square, a);
  const top = Math.sqrt(square / common),
    bottom = Math.sqrt(a / common);
  const exact = Number.isInteger(top) && Number.isInteger(bottom);
  const trials = counts.map((x) => {
    const n = a / (x * x),
      y = Math.floor(Math.sqrt(square / n));
    const rem = x * top - y * bottom;
    const left = exact ? q * rem : q * q * square;
    const limit = exact ? p * bottom : (q * y + p) ** 2 * n;
    const compare = left === limit ? "=" : left > limit ? ">" : "<";
    const pass = testRelation(left, sign, limit);
    const why = pass ? "조건에 맞는다" : "제외한다";
    const line = exact
      ? `$n=${n}$이면 $${top}\\times ${x}=${top * x}=${bottom}\\times ${y}+${rem}$이다. $y=${y}$이고 $${q}\\times ${rem}=${left}${compare === "=" ? "" : compare + limit}=${p}\\times ${bottom}$이므로 ${why}.`
      : `$n=${n}$이면 $${y}^2\\times ${n}=${y * y * n}<${square}$, $${y + 1}^2\\times ${n}=${(y + 1) ** 2 * n}>${square}$이므로 $y=${y}$이다. $(${q}\\times ${y}+${p})^2\\times ${n}=${limit}$이고 $${left}${compare}${limit}$이므로 ${why}.`;
    return { x, n, y, rem, pass, line, left, limit };
  });
  const valid = trials.filter((t) => t.pass);
  const reject = trials.find((t) => !t.pass)!;
  const tie = trials.find((t) => t.left === t.limit);
  const answer = tuples(valid.map((t) => [t.n, t.y]));
  const check = valid.map(
    ({ x, n, y }) =>
      `$${x}^2\\times ${n}=${x * x * n}$, $${y}^2\\times ${n}=${y * y * n}${y * y * n === square ? "" : "<" + square}$, $${y + 1}^2\\times ${n}=${(y + 1) ** 2 * n}>${square}$이다.`,
  );
  return {
    parameters: { a, m, b, q, sign, p },
    branch: tie
      ? tie.pass
        ? "자투리가 기준과 같아 포함"
        : "자투리가 기준과 같아 제외"
      : sign === ">"
        ? "기준보다 긴 자투리"
        : "기준보다 짧은 자투리",
    content: `길이가 각각 $${root(a)}$, $${length}$인 두 끈을 한 조각의 길이가 $\\sqrt n$이 되도록 최대한 많이 자른다. 첫째 끈은 남김없이 나누어지고 둘째 끈에서 남은 길이 $r$은 $${q}r${sign}${right}$을 만족한다. 자연수 $n$과 둘째 끈에서 얻은 온전한 조각 수를 순서쌍으로 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `첫째 끈은 한 조각의 길이로 나눈 몫이 자연수이다. 이 조각 수를 $x$라 하면 $x=${root(a)}\\div\\sqrt n=\\sqrt{\\frac{${a}}{n}}$이므로 $x^2n=${a}$이다.`,
      `$n$이 자연수이므로 $x^2$은 $${a}$의 약수이다. $${a}=${powers}$에서 같은 소인수 두 개를 묶을 때마다 $x$에 그 소인수를 하나씩 쓸 수 있다. 따라서 $x$는 $${paired}=${max}$의 약수이다.`,
      `$x$를 큰 것부터 쓰면 $${counts.join(",")}$이다. $n=${a}\\div x^2$에 대입하면 차례로 $${trials.map((t) => t.n).join(",")}$이다. 반대로 이때 $x\\sqrt n$은 양수이고 제곱하면 $${a}$이므로 첫째 끈에 꼭 맞는다.`,
      `둘째 끈에서 얻은 조각 수를 $y$라 하면 $${length}=y\\sqrt n+r$이다. 한 조각을 더 자를 수 없으므로 $0\\le r<\\sqrt n$이다. ${m === 1 ? `둘째 끈의 길이의 제곱은 $${b}$이다.` : `둘째 끈의 길이의 제곱은 $${m}^2\\times ${b}=${square}$이다.`}`,
      ...(exact
        ? [
            `둘째 끈을 첫째 끈의 길이로 나눈 값은 $\\sqrt{\\frac{${square}}{${a}}}=\\sqrt{\\frac{${top ** 2}}{${bottom ** 2}}}=${fraction(top, bottom)}$이다. 첫째 끈이 $x$조각 길이이므로 둘째 끈은 $\\frac{${top}x}{${bottom}}$조각 길이이다.`,
            `$${top}x$를 $${bottom}$로 나눈 몫은 $y$이고 나머지를 $s$라 하면 $r=\\frac{s}{${bottom}}\\sqrt n$이다. 처음 부등식에서 양변을 $\\sqrt n$으로 나눈 뒤 $${bottom}$을 곱하면 $${q}s${sign} ${p}\\times ${bottom}$이다.`,
          ]
        : [
            `$y\\sqrt n\\le ${length}<(y+1)\\sqrt n$에서 각 변을 제곱하면 $y^2n\\le ${square}<(y+1)^2n$이다. $y$가 커질수록 제곱이 커지므로 이 범위에 맞는 조각 수는 하나뿐이다.`,
            `$r=${length}-y\\sqrt n$을 대입하여 $${q}y\\sqrt n$을 양변에 더하면 $${q}${root(square)}${sign}(${q}y+${p})\\sqrt n$이다. 양변이 양수이므로 제곱하면 $${q}^2\\times ${square}=${q * q * square}$와 $(${q}y+${p})^2n$을 같은 부등호로 비교하면 된다.`,
          ]),
      ...trials.map((t) => t.line),
      `남은 순서쌍에서 첫째 끈이 꼭 맞는지, 둘째 끈이 한 조각 더 나오기에는 짧은지 제곱해 확인한다. ${check.join(" ")}`,
      `그러므로 첫째 끈은 남지 않고 둘째 끈에서는 정한 개수만큼만 자를 수 있다. ${tie ? `$n=${tie.n}$일 때는 $${q}r=${right}$이므로 ${tie.pass ? "포함한다" : "제외한다"}. ` : ""}따라서 구하는 순서쌍은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `$x^2n=${a}$에서 소인수를 짝지어 $n$의 후보 $${trials.length}$개를 모두 구했다.`,
        partial: `$${root(a)}\\div\\sqrt n$이 자연수임을 이용해 $x^2n=${a}$을 세웠다.`,
        alternative: `$${a}$의 모든 약수 $n$ 중 $${a}\\div n$이 제곱수인 것만 골랐다.`,
        error: `$${a}$의 모든 약수가 가능하다고 보아 $n=1$도 넣었다.`,
      },
      {
        full: `각 후보에서 $y$를 정한 뒤 $${q}r${sign}${right}$을 실제 수로 판정했다.`,
        partial: `$n=${valid[0].n}$에서 둘째 끈으로 $${valid[0].y}$조각을 얻음을 보였다.`,
        alternative: exact
          ? `나머지를 구하는 대신 $${q * q * square}$${waGwa(q * q * square)} $(${q}y+${p})^2n$을 비교했다.`
          : `조각 하나를 $${q}$등분한 길이를 기준으로 둘째 끈에 들어가는 개수를 비교했다.`,
        error: `$n=${valid[0].n}$에서 조각 수를 길이로 잘못 써서 $r=${length}-${valid[0].y}$로 계산했다.`,
      },
      {
        full: `$n=${reject.n}$을 제외한 근거와 남은 $${valid.length}$가지에서 한 조각을 더 자를 수 없음을 밝혔다.`,
        partial: `$n=${valid[0].n}$일 때 첫째 끈이 $${valid[0].x}$조각으로 남김없이 나뉨을 확인했다.`,
        alternative: `$y$조각 길이에 자투리를 더해 $${length}$${iGa(b)} 되고 $0\\le r<\\sqrt n$임을 확인했다.`,
        error: tie
          ? `$n=${tie.n}$에서 등호가 성립하는데 ${tie.pass ? "제외했다" : "포함했다"}.`
          : `$n=${reject.n}$에서 $y=${reject.y}$를 얻고도 $${reject.left}$${waGwa(reject.left)} $${reject.limit}$의 대소를 거꾸로 보았다.`,
      },
    ],
  };
}

export const offcuts = radicals({
  id: "reasoning-m3-offcuts",
  difficulty: "심화중",
  title: "남김없이 잘린 끈과 자투리 길이로 한 조각의 길이 찾기",
  insight:
    "첫째 끈의 몫에서 가능한 제곱수인 약수를 찾고, 둘째 끈의 몫에서 온전한 조각을 뺀 길이로 후보를 걸러야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [first, coef, second, parts, sign, threshold] = read(
      content,
      figure,
      /^길이가 각각 \$\\sqrt\{([1-9]\d{0,2})\}\$, \$([2-9]|1\d)?\\sqrt\{([1-9]\d{0,2})\}\$인 두 끈을 한 조각의 길이가 \$\\sqrt n\$이 되도록 최대한 많이 자른다\. 첫째 끈은 남김없이 나누어지고 둘째 끈에서 남은 길이 \$r\$은 \$([2-9])r(<|>|\\le|\\ge)([2-9]?)\\sqrt n\$을 만족한다\. 자연수 \$n\$과 둘째 끈에서 얻은 온전한 조각 수를 순서쌍으로 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const a = Number(first),
      q = Number(parts),
      p = Number(threshold || 1);
    if (p >= q) throw Error("한 조각보다 작은 길이가 기준이어야 합니다.");
    // Lay off subpieces of length √n/q. Count complete subpieces with
    // integer arithmetic and keep track of any fractional subpiece.
    const scaled = (q * Number(coef || 1)) ** 2 * Number(second);
    const pairs: number[][] = [];
    for (let n = 1; n <= a; n++) {
      let count = 1;
      while (count * count * n < a) count++;
      if (count * count * n !== a) continue;
      let small = 0;
      while ((small + 1) ** 2 * n <= scaled) small++;
      const extra = small ** 2 * n === scaled ? 0 : 1;
      if (testRelation(2 * (small % q) + extra, sign as Relation, 2 * p))
        pairs.push([n, Math.floor(small / q)]);
    }
    if (!pairs.length) throw Error("두 끈의 조건을 만족하는 조각이 없습니다.");
    return tuples(pairs);
  },
});
