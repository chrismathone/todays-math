import type { ReasoningCase } from "../types";
import {
  advanced,
  coefficient,
  integerSpan,
  linear,
  list,
  mark,
  meaning,
  ratio,
  read,
  requireData,
  signed,
  tuples,
} from "./common";

const givens = [
  [3, 1, 4, 1, 1, 4, 6],
  [3, 1, 2, 1, 1, -5, 8],
  [2, 1, 5, 1, 2, 4, 8],
  [3, 1, 5, 1, 2, -9, 5],
  [2, 1, 1, 4, 1, 4, 8],
  [2, 1, 1, 2, 1, -4, 8],
  [3, 1, 1, 5, 2, 5, 6],
  [2, 1, 1, 5, 2, -9, 11],
  [1, 2, 6, 1, 1, 2, 9],
  [1, 3, 5, 1, 2, 9, 11],
  [1, 4, 1, 2, 1, -8, 6],
  [1, 2, 1, 6, 2, -6, 7],
] as const;
const ask =
  "가능한 $k$를 모두 구하고, 그중 두 식을 모두 만족하는 자연수 해가 있는 경우는 $(k,x,y)$도 모두 구하여 이유를 설명하시오";
const format = (ks: number[], both: number[][]) =>
  `$k$의 값은 ${list(ks)}, 공통해를 주는 $(k,x,y)$는 ${both.length ? tuples(both) : "없음"}`;

function make([a, b, c, d, r, s, n]: (typeof givens)[number]): ReasoningCase {
  const p = a * b,
    q = c * d,
    z = `${coefficient(r)}k${signed(s)}`;
  const [X, Y, h, j] =
    a > 1 ? (["x", "y", c, d] as const) : (["y", "x", d, c] as const);
  const den = j * p - h;
  const counts = (k: number) => {
    const A = Math.floor((k - 1) / p),
      B = Math.max(0, Math.floor((k * r + s - 1) / q));
    return { A, B, sum: A + B };
  };
  let lo = 1,
    hi = 1;
  while (counts(lo).sum < n) lo++;
  while (counts(hi + 1).sum <= n + 2) hi++;
  const ks: number[] = [],
    both: number[][] = [];
  const checks = integerSpan(lo, hi).map((k) => {
    const { A, B, sum } = counts(k);
    const num = j * k - (r * k + s),
      u = num / den,
      v = k - p * u;
    const pair = a > 1 ? [u, v] : [v, u];
    const hit = Number.isInteger(u) && u >= 1 && v >= 1;
    const amount = sum - Number(hit) * 2;
    if (amount === n) {
      ks.push(k);
      if (hit) both.push([k, ...pair]);
    }
    const reason = hit
      ? `$${Y}=${k}-${p}\\times ${u}=${v}$이므로 공통해는 ${tuples([pair])}이다.`
      : u >= 1 && Number.isInteger(u)
        ? `$${Y}=${k}-${p}\\times ${u}=${v}$이므로 공통해가 없다.`
        : `$${X}$가 자연수가 아니므로 공통해가 없다.`;
    return `$k=${k}$이면 $A+B=${A}+${B}=${sum}$이고 $${X}=${ratio(num, den)}$이다. ${reason} 한 식에만 맞는 쌍은 $${sum}-${hit ? 2 : 0}=${amount}$개이다.`;
  });
  const answer = format(ks, both);
  const before = counts(lo - 1),
    after = counts(hi + 1);
  const [k, x, y] = both[0];
  const example = ks.find((t) => !both.some(([w]) => w === t))!;
  const diff = j === r ? `${-s}` : `${coefficient(j - r)}k${signed(-s)}`;
  return {
    parameters: { a, b, c, d, r, s, n },
    branch:
      both.length > 1
        ? "여러 값에서 공통해"
        : j === 1
          ? "계수가 같은 미지수 소거"
          : "계수를 맞추어 소거",
    content: `자연수 $k$에 대하여 두 식을 다음과 같이 정한다. (가) $${linear(a, b)}=k$, (나) $${linear(c, d)}=${z}$. $x$, $y$가 모두 자연수인 순서쌍 $(x,y)$ 중 두 식에서 정확히 한 식만 만족하는 쌍은 $${n}$개이다. ${ask}.`,
    answer,
    steps: [
      `(가), (나)의 자연수 해의 개수를 각각 $A$, $B$라 한다. (가)에서 $${Y}=k-${p}${X}$이므로 $${p}${X}\\le k-1$인 자연수 $${X}$마다 해가 하나씩 나온다.`,
      `따라서 $A$는 $k-1$을 $${p}$로 나눈 몫이다. (나)도 마찬가지로 $${z}$에서 $1$을 뺀 값이 양수이면 이를 $${q}$로 나눈 몫이 $B$이고, 그렇지 않으면 $B=0$이다.`,
      `공통해가 있다면 (나)의 $${Y}$에 $k-${p}${X}$를 넣어 $${coefficient(h)}${X}+${coefficient(j)}(k-${p}${X})=${z}$를 얻는다. 정리하면 $${coefficient(den)}${X}=${diff}$이다.`,
      `$${j}\\times ${p}-${h}=${den}\\ne 0$이므로 $${X}$가 하나로 정해지고 $${Y}$도 정해진다. 두 값이 자연수이면 공통해는 한 쌍이고 아니면 없다.`,
      `공통해는 $A+B$에 두 번 들어가지만 한 식만 맞는 쌍에는 들어가지 않는다. 따라서 공통해가 없으면 $A+B=${n}$이고 있으면 $A+B=${n}+2=${n + 2}$이다.`,
      `$k$가 커지면 두 식의 우변이 모두 커져 $A+B$는 줄지 않는다. $k=${lo - 1}$일 때 $${before.A}+${before.B}=${before.sum}<${n}$이고 $k=${hi + 1}$일 때 $${after.A}+${after.B}=${after.sum}>${n + 2}$이다.`,
      `그러므로 $${lo}\\le k\\le ${hi}$인 자연수만 조사한다. 각 경우에 $${X}$를 구한 다음 $${Y}$도 자연수가 되는지 검사한다.`,
      ...checks,
      `실제로 $k=${k}$에서 $${a}\\times ${x}+${b}\\times ${y}=${k}$이고 $${c}\\times ${x}+${d}\\times ${y}=${r * k + s}$이므로 두 식에 모두 맞는다.`,
      `범위 안팎을 모두 확인한 결과 ${answer}이다.`,
    ],
    methods: [
      mark(
        `각 식에서 계수가 $1$인 미지수도 양수가 되게 하여 $${p}$와 $${q}$로 나눈 몫으로 해의 수를 구했다.`,
        `(가)에서 $${p}${X}\\le k-1$을 얻었다.`,
        `(가)에서 $${X}$가 $1$씩 늘면 $${Y}$가 $${p}$씩 줄어드는 표를 만들고 (나)에서도 같은 방식으로 해를 셌다.`,
        `$${Y}=0$을 허용해 $k$가 $${p}$의 배수일 때 한 쌍을 더 셌다.`,
      ),
      mark(
        `공통해에서 $${coefficient(den)}${X}=${diff}$임을 보여 한 쌍 이하임을 밝히고 $A+B$가 $${n}$ 또는 $${n + 2}$임을 보였다.`,
        `공통해 한 쌍을 제외하려면 $A+B$에서 $2$를 빼야 함을 밝혔다.`,
        `(가)를 $${j}$배 하고 (나)를 빼서 $${Y}$를 소거한 뒤 공통해 유무에 따라 두 번 센 쌍을 처리했다.`,
        `두 식을 모두 만족하는 쌍도 한 번 남겨 $A+B=${n + 1}$로 두었다.`,
      ),
      mark(
        `두 개수가 감소하지 않음을 이용하여 $${lo - 1}$ 이하 및 $${hi + 1}$ 이상의 $k$를 배제했다.`,
        `$k=${lo - 1}$일 때 $A+B=${before.sum}$으로 부족함을 확인했다.`,
        `각 식의 해가 하나 늘어나는 첫 우변을 순서대로 적어 합이 $${n}$에서 $${n + 2}$ 사이인 구간을 찾았다.`,
        `$A+B$가 처음 $${n}$ 이상이 되는 $k=${lo}$만 검사하고 이후의 값을 누락했다.`,
      ),
      mark(
        `후보마다 두 미지수의 자연수 조건을 검사하여 공통해가 있는 값 $${both.length}$개와 없는 값 $${ks.length - both.length}$개를 구분했다.`,
        `$k=${k}$에서 $(${x},${y})$를 두 식에 대입해 확인했다.`,
        `$${lo}$부터 $${hi}$까지 각 식의 해를 나열하고 두 목록의 같은 순서쌍을 모두 지운 뒤 남은 개수를 셌다.`,
        `$k=${example}$에서 공통해가 없다는 이유로 한 식만 맞는 쌍의 개수마저 세지 않았다.`,
      ),
    ],
  };
}

export const singleMatches = advanced({
  id: "reasoning-m2-systems-single-matches",
  section: meaning,
  title: "한 식에만 맞는 순서쌍의 수로 찾는 공통해",
  insight:
    "공통해를 몇 번 빼야 하는지와 공통해가 몇 쌍까지 가능한지를 먼저 밝혀야 한다. 전체 개수의 변화로 후보를 좁힌 뒤 각 쌍의 자연수 조건까지 살핀다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [, [A, B, C, D, R, S], [N]] = read(
      content,
      figure,
      "자연수 $k$에 대하여 두 식을 다음과 같이 정한다",
      /\(가\) \$([2-9]?)x\+([2-9]?)y=k\$, \(나\) \$([2-9]?)x\+([2-9]?)y=([2-9]?)k([+-][1-9]\d?)\$/,
      /\$x\$, \$y\$가 모두 자연수인 순서쌍 \$\(x,y\)\$ 중 두 식에서 정확히 한 식만 만족하는 쌍은 \$([1-9]\d?)\$개이다/,
      ask,
    );
    const [a, b, c, d, r, s, n] = [A, B, C, D, R, S, N].map((z) =>
      Number(z || 1),
    );
    requireData(
      (a === 1 || b === 1) && (c === 1 || d === 1) && a * d !== b * c,
    );
    const ks: number[] = [],
      both: number[][] = [];
    // Count the two exclusive sets separately, without the author's count formula.
    // Once the first row has n+2 witnesses, at most one can be shared.
    for (let k = 1; k <= a * b * (n + 2); k++) {
      const z = r * k + s;
      let unique = 0;
      const hits: number[][] = [];
      for (let x = 1; a * x < k; x++) {
        const y = (k - a * x) / b;
        if (!Number.isInteger(y)) continue;
        if (c * x + d * y === z) hits.push([k, x, y]);
        else unique++;
      }
      for (let x = 1; c * x < z; x++) {
        const y = (z - c * x) / d;
        if (Number.isInteger(y) && a * x + b * y !== k) unique++;
      }
      if (unique === n) {
        ks.push(k);
        both.push(...hits);
      }
    }
    requireData(ks.length);
    return format(ks, both);
  },
});
