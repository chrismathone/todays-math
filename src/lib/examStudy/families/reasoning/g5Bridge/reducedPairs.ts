import type { ReasoningCase } from "../types";
import {
  divisors,
  fifth,
  list,
  mark,
  pairs,
  range,
  read,
  requireList,
  tuple,
} from "../g5Depth/common";
import { fraction } from "./common";

type Facts = [denominator: number, gap: number, sum: number];
const tasks: Facts[] = [
  [24, 12, 16],
  [30, 18, 20],
  [36, 8, 18],
  [36, 16, 18],
  [36, 20, 18],
  [56, 14, 16],
  [24, 2, 10],
  [24, 10, 14],
  [36, 3, 15],
  [42, 7, 9],
  [60, 9, 14],
  [60, 8, 16],
];

function originalTops(denominator: number, after: number) {
  const by = denominator / after;
  if (after === 2) {
    return {
      text: `분모가 $2$인 진분수 중 분자가 자연수인 것은 기약분수 $\\frac{1}{2}$뿐이다. $${denominator}\\div2=${by}$이므로 처음 분자는 $1\\times${by}=${by}$이다.`,
      original: [by],
      by,
    };
  }
  const factors = divisors(after).filter((d) => d > 1 && d < after);
  const tops = range(1, after - 1);
  const removed = tops.filter((v) => factors.some((d) => v % d === 0));
  const remain = tops.filter((v) => !removed.includes(v));
  const original = remain.map((v) => v * by);
  const reason = factors.length
    ? `$${after}$의 약수 중 $1$과 자기 자신을 뺀 수는 ${list(factors)}이다. 이들 중 하나라도 약수로 갖는 ${list(removed)}를 제외하면 기약분수의 분자는 ${list(remain)}이다.`
    : `$${after}$의 약수는 $1$과 $${after}$뿐이므로 ${list(remain)}를 모두 기약분수의 분자로 쓸 수 있다.`;
  const text = `약분한 분모가 $${after}$이면 분자는 $1$부터 $${after - 1}$까지 살핀다. ${reason} $${denominator}\\div${after}=${by}$이므로 처음 분자는 ${remain.map((n) => `$${n}\\times${by}=${n * by}$`).join(", ")}이다.`;
  return { text, original, by };
}

function examine(n: number, gap: number, d: number, e: number) {
  const first = originalTops(n, d);
  const second = d === e ? first : originalTops(n, e);
  const matches: number[][] = [];
  const rules =
    d === e
      ? `두 분모가 모두 $${d}$인 경우에는 작은 분자에 $${gap}$을 더해 같은 목록에 있는지만 살피면 된다.`
      : `분모가 $${d}$로 줄어드는 쪽의 처음 분자가 더 클 수도 있고 더 작을 수도 있다. 그 분자에서 $${gap}$을 빼거나 더해 분모가 $${e}$로 줄어드는 쪽의 처음 분자 목록 ${list(second.original)}에 들어 있는지 확인한다.`;
  const rows = first.original.map((x) => {
    const values = d === e ? [x + gap] : [x - gap, x + gap];
    return values
      .map((y) => {
        if (y < 0) return `$${x}<${gap}$이므로 그 차만큼 작은 자연수는 없다.`;
        const work = `$${x}${y < x ? "-" : "+"}${gap}=${y}$`;
        if (!y) return `${work}이므로 분자가 자연수가 아니다.`;
        if (y >= n)
          return `${work}이므로 분자가 $${n}$ 이상이 되어 진분수가 아니다.`;
        if (!second.original.includes(y))
          return `${work}이지만 $${y}$는 목록에 없다.`;
        const pair = [Math.min(x, y), Math.max(x, y)];
        matches.push(pair);
        return `${work}이고 $${y}$가 목록에 있으므로 ${tuple(pair)}가 남는다.`;
      })
      .join(" ");
  });
  return {
    matches,
    steps: [
      first.text,
      ...(d !== e ? [second.text] : []),
      rules,
      rows.join(" "),
      ...matches.map(([x, y]) => {
        const [u, v] = first.original.includes(x)
          ? [first.by, second.by]
          : [second.by, first.by];
        return `${tuple([x, y])}에서 $${y}-${x}=${gap}$이다. $${fraction(x, n)}=\\frac{${x}\\div${u}}{${n}\\div${u}}=${fraction(x / u, n / u)}$, $${fraction(y, n)}=\\frac{${y}\\div${v}}{${n}\\div${v}}=${fraction(y / v, n / v)}$이므로 기약분수의 두 분모의 합도 $${n / u}+${n / v}=${n / u + n / v}$로 맞는다.`;
      }),
    ],
  };
}

function make([denominator, gap, sum]: Facts): ReasoningCase {
  const factors = divisors(denominator);
  const limit = Math.floor(sum / 2);
  const halves = factors.filter((d) => d > 1 && d <= limit);
  const options = halves
    .filter((d) => factors.includes(sum - d))
    .map((d) => [d, sum - d]);
  const attempts = options.map(([d, e]) => examine(denominator, gap, d, e));
  const good = attempts
    .flatMap((r) => r.matches)
    .sort(([x, y], [p, q]) => x - p || y - q);
  const answer = pairs(good);
  const same = options.some(([d, e]) => d === e);
  const sample = options.flat().find((n) => divisors(n).length > 2)!;
  const example = divisors(sample).find((x) => x > 1 && x < sample)!;
  return {
    parameters: { denominator, gap, sum },
    branch: same ? "equal-pair-possible" : "different-only",
    content: `분모가 모두 $${denominator}$이고 분자가 자연수인 두 진분수가 있다. 두 분자의 차는 $${gap}$이다. 두 분수를 각각 기약분수로 나타내었더니 두 분모의 합이 $${sum}$이었다.\n\n처음 두 분자를 작은 수부터 짝지어 모두 구하고, 다른 짝이 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `약분할 때 분모를 자연수로 나누므로 기약분수의 분모는 $${denominator}$의 약수이다. 분자가 자연수인 진분수는 약분해도 진분수이므로 분모가 $1$일 수 없다.`,
      `$${denominator}$을 두 자연수의 곱으로 나타내면 ${factors
        .filter((x) => x * x <= denominator)
        .map((x) => `$${x}\\times${denominator / x}$`)
        .join(", ")}이다. 약수는 ${list(factors)}이다.`,
      `두 분모의 합이 $${sum}$이므로 두 분모를 작은 수부터 쓰면 첫 분모의 두 배가 $${sum}$을 넘을 수 없다. $${limit}\\times2=${limit * 2}$이고 $${limit + 1}\\times2=${(limit + 1) * 2}>${sum}$이므로 첫 분모는 $${limit}$ 이하이다. 이에 맞는 약수 ${list(halves)}를 차례로 $${sum}$에서 빼면 ${halves.map((n) => `$${sum}-${n}=${sum - n}$`).join(", ")}이다. 뺀 값도 약수인 경우만 남기면 분모의 짝은 ${pairs(options)}이다.`,
      `기약분수의 분자는 분모와 $1$ 이외의 공약수가 없어야 한다. 이 조건에 맞는 분자를 찾은 뒤 약분할 때 나눈 수를 다시 곱하면 처음 분자를 빠짐없이 알 수 있다.`,
      ...attempts.flatMap((r) => r.steps),
      `분모의 짝을 모두 살피고 각 분모로 약분되는 처음 분자들을 빠짐없이 비교하였다. 따라서 구하는 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `기약분수의 분모는 $${denominator}$의 약수이고 $1$보다 크다는 점과 합 $${sum}$을 이용하여 ${pairs(options)}를 찾는다.`,
        `$${denominator}$의 약수는 구했으나 합이 $${sum}$인 짝을 모두 가리지 못한다.`,
        `합이 $${sum}$인 두 자연수를 작은 쪽이 $2$인 경우부터 나열하고 둘 다 $${denominator}$을 나눌 수 있는지 확인한다.`,
        same
          ? `서로 다른 분수의 기약분수는 분모도 다르다고 여겨 $(${sum / 2}, ${sum / 2})$를 놓친다.`
          : `합이 $${sum}$이면 두 분모가 모두 $${denominator}$의 약수인지 확인하지 않는다.`,
      ),
      mark(
        `분모와 $1$보다 큰 공약수가 있는 분자를 걸러 낸 뒤 처음 분모 $${denominator}$에 맞는 분자로 되돌린다.`,
        `기약분수의 분모가 $${sample}$일 때처럼 한 가지 분모에 대해서만 가능한 처음 분자를 찾는다.`,
        `처음 분자를 $1$부터 $${denominator - 1}$까지 바꾸며 매번 최대공약수로 나눈 뒤 기약분수의 분모가 같은 것끼리 모은다.`,
        `$${fraction(example, sample)}$는 분모와 분자를 $${example}$로 더 나눌 수 있는데도 기약분수로 센다.`,
      ),
      mark(
        `처음 분자의 차 $${gap}$을 기준으로 두 목록을 빠짐없이 비교하고 ${answer}의 기약분수와 분모의 합을 확인한다.`,
        `${tuple(good[0])}에 대해 분자의 차와 두 분모의 합을 바르게 확인하지만 다른 경우의 설명이 부족하다.`,
        `분자의 차가 $${gap}$인 처음 분수의 짝부터 만들고 두 분수를 각각 끝까지 약분한 다음 분모를 더해 확인한다.`,
        `약분한 뒤의 분자끼리 빼서 차가 $${gap}$이 되는지 본다.`,
      ),
    ],
  };
}

export const reducedPairs = fifth({
  id: "reasoning-g5-bridge-reduced-pairs",
  section: "1-4-2 분수를 간단하게 나타내기",
  title: "두 진분수의 기록",
  insight:
    "약분한 분모의 짝에서 더 약분되지 않는 분자를 골라 원래 분자로 되돌려야 한다. 분자와 분모에 대한 조건이 각각 약분 전과 후에 주어진다.",
  cases: tasks.map(make),
  solve(content, figure) {
    const [n, gap, sum] = read(
      content,
      /^분모가 모두 \$([1-9]\d?)\$이고 분자가 자연수인 두 진분수가 있다\. 두 분자의 차는 \$([1-9]\d?)\$이다\. 두 분수를 각각 기약분수로 나타내었더니 두 분모의 합이 \$([1-9]\d?)\$이었다\.\n\n처음 두 분자를 작은 수부터 짝지어 모두 구하고, 다른 짝이 없는 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    // The first denominator that represents this value already gives lowest terms.
    function lowest(top: number) {
      for (let d = 1; d <= n; d++) if ((top * d) % n === 0) return d;
      throw Error("기약분수가 없습니다.");
    }
    const answers: number[][] = [];
    for (let x = 1; x + gap < n; x++) {
      if (lowest(x) + lowest(x + gap) === sum) answers.push([x, x + gap]);
    }
    return pairs(requireList(answers));
  },
});
