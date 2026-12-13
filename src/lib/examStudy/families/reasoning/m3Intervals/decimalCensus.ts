import type { ReasoningCase } from "../types";
import { real, read, mark, sequence, list } from "./shared";

// Different orders, offsets, and end points. For every row at least one
// square would pass the three rational tests and all three tests overlap.
const sets = [
  [3, 7, 11, 2, 193, 2],
  [7, 3, 11, 4, 184, 1],
  [3, 7, 13, 3, 210, 2],
  [3, 7, 13, 6, 267, 1],
  [3, 11, 13, 4, 169, 2],
  [3, 11, 13, 2, 246, 1],
  [7, 3, 11, 2, 234, 2],
  [7, 11, 3, 4, 302, 1],
  [7, 3, 13, 3, 182, 2],
  [7, 3, 13, 6, 217, 1],
  [11, 7, 3, 2, 276, 2],
  [11, 7, 3, 4, 312, 1],
  [7, 11, 3, 2, 317, 2],
  [13, 3, 7, 3, 284, 1],
  [11, 13, 3, 2, 263, 2],
  [3, 7, 11, 7, 323, 1],
] as const;

const positions = ["첫째", "둘째", "셋째"];
function write([a, b, c, d, cap, take]: (typeof sets)[number]): ReasoningCase {
  const primes = [a, b, c],
    offset = [0, 1, d];
  const denominators = primes.map((p) => 125 * p);
  const numerator = (i: number) => (offset[i] ? `n+${offset[i]}` : "n");
  const hit = (n: number, i: number) => (n + offset[i]) % primes[i] === 0;
  const count = (n: number) => [0, 1, 2].filter((i) => hit(n, i)).length;
  const kinds = take === 1 ? "한" : "두";
  const progression = (indexes: number[]) => {
    const gap = indexes.reduce((s, i) => s * primes[i], 1);
    const first = sequence(1, gap).find((n) =>
      indexes.every((i) => hit(n, i)),
    )!;
    const hits = sequence(first, cap, gap);
    return { first, last: hits.at(-1)!, gap, size: hits.length };
  };
  const single = [0, 1, 2].map((i) => progression([i]));
  const pair = [
    [0, 1],
    [0, 2],
    [1, 2],
  ].map(([i, j]) => ({ ...progression([i, j]), i, j }));
  const triple = progression([0, 1, 2]);
  const all = single.reduce((t, p) => t + p.size, 0);
  const two = pair.reduce((t, p) => t + p.size, 0);
  const both = two - 3 * triple.size;
  const exact = take === 2 ? both : all - 2 * both - 3 * triple.size;
  const edge = Math.floor(Math.sqrt(cap));
  const roots = sequence(1, edge);
  const rows = [0, 1, 2].map((i) => roots.filter((k) => hit(k * k, i)));
  const drop = roots.filter((k) => count(k * k) === take);
  const total = exact - drop.length;
  const example = sequence(2, cap).find(
    (k) => !Number.isInteger(Math.sqrt(k)) && count(k) === take,
  )!;
  const answer = `$${total}$개`;
  const table = (i: number) =>
    rows[i].length
      ? `${positions[i]} 조건에 맞는 $k$는 ${list(rows[i])}이다.`
      : `${positions[i]} 조건에 맞는 $k$는 없다.`;
  const pairSearch = (i: number, j: number, first: number) => {
    const larger = primes[i] > primes[j] ? i : j;
    const other = larger === i ? j : i;
    const { first: begin, gap } = single[larger];
    const trials = sequence(begin, first, gap);
    return `${positions[larger]} 조건에 맞는 $n$을 작은 수부터 ${list(trials)}까지 대입하면 $${first}$에서 처음으로 ${positions[other]} 조건도 맞는다.`;
  };
  const widest = pair.reduce((s, t) => (s.gap > t.gap ? s : t));
  return {
    parameters: { cap, denominators, d, take },
    branch: take === 1 ? "한 번만 세는 수" : "두 분수가 동시에 유한소수",
    content: `$1\\le n\\le ${cap}$인 자연수 $n$에 대하여 네 수 $\\frac{n}{${denominators[0]}}$, $\\frac{n+1}{${denominators[1]}}$, $\\frac{n+${d}}{${denominators[2]}}$, $\\sqrt{n}$을 소수로 나타낸다. 순환하지 않는 무한소수가 한 개이고 유한소수가 정확히 ${kinds} 개가 되도록 하는 $n$의 개수를 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      "앞의 세 수는 분수이므로 유한소수 또는 순환소수이다. 따라서 순환하지 않는 무한소수는 꼭 $\\sqrt{n}$이어야 한다. 이는 $n$이 제곱수가 아닐 때와 정확히 일치한다.",
      `분모를 차례로 쓰면 $${denominators[0]}=125\\times ${a}$, $${denominators[1]}=125\\times ${b}$, $${denominators[2]}=125\\times ${c}$이다. $125=5^3$이므로 기약분수의 분모에 $2$, $5$ 이외의 소인수가 남지 않으려면 뒤에 곱한 소수가 약분되어야 한다.`,
      `따라서 첫째 분수는 $n$이 $${a}$의 배수일 때, 둘째는 $n+1$이 $${b}$의 배수일 때, 셋째는 $n+${d}$가 $${c}$의 배수일 때에만 유한소수가 된다. 이 조건을 만족하면 해당 분수는 실제로 유한소수이다.`,
      `먼저 제곱수도 포함하여 센다. 두 조건을 함께 만족하는 서로 다른 두 수의 차는 해당 두 소수의 공배수이다. 두 소수가 다르므로 그 곱이 최소공배수이다. 따라서 한 조건에 맞는 수를 작은 수부터 대입해 다른 조건에도 맞는 첫 수를 찾고, 그 수에 두 소수의 곱을 계속 더하면 빠짐없이 구할 수 있다.`,
      ...pair.map(
        ({ i, j, first, last, gap, size }) =>
          `${positions[i]}와 ${positions[j]} 조건의 공통 간격은 $${primes[i]}\\times ${primes[j]}=${gap}$이다. ${pairSearch(i, j, first)} $n=${first}$에서 $${first + offset[i]}=${primes[i]}\\times ${(first + offset[i]) / primes[i]}$, $${first + offset[j]}=${primes[j]}\\times ${(first + offset[j]) / primes[j]}$이므로 두 조건에 맞는다. $${first}$부터 $${last}$까지 $${gap}$씩 커지는 수는 $(${last}-${first})\\div ${gap}+1=${size}$개이다.`,
      ),
      `세 조건을 함께 만족하는 수의 간격은 $${a}\\times ${b}\\times ${c}=${triple.gap}$이다. ${positions[widest.i]}와 ${positions[widest.j]} 조건에 모두 맞는 $n$을 작은 수부터 ${list(sequence(widest.first, triple.first, widest.gap))}까지 차례로 대입한다. $n=${triple.first}$일 때 세 분자를 해당 소수로 나눈 몫은 차례로 $${triple.first / a}$, $${(triple.first + 1) / b}$, $${(triple.first + d) / c}$이고 모두 나누어떨어진다. 따라서 세 조건을 모두 만족하는 수는 ${list(sequence(triple.first, cap, triple.gap))}뿐이다.`,
      `세 쌍의 개수를 더하면 $${pair.map((x) => x.size).join("+")}=${two}$이다. 이때 정확히 두 조건에 맞는 수는 한 번씩, 세 조건에 모두 맞는 수는 세 번씩 세었다. 따라서 두 조건에만 맞는 수는 $${two}-3\\times ${triple.size}=${both}$개이다.`,
      ...(take === 1
        ? [
            ...single.map(
              ({ first, last, gap, size }, i) =>
                `${positions[i]} 조건만 적용하면 $${numerator(i)}$은 $${first + offset[i]}$부터 $${last + offset[i]}$까지 $${gap}$씩 커진다. 따라서 $n$은 $${first}$부터 $${last}$까지 $${gap}$씩 커진다. 해당하는 $n$의 개수는 $(${last}-${first})\\div ${gap}+1=${size}$이다.`,
            ),
            `세 개수를 더하면 $${single.map((x) => x.size).join("+")}=${all}$이다. 정확히 두 조건에 맞는 수를 두 번씩, 세 조건에 맞는 수를 세 번씩 빼면 한 조건에만 맞는 수는 $${all}-2\\times ${both}-3\\times ${triple.size}=${exact}$개이다.`,
          ]
        : []),
      `이제 제곱수를 제외한다. $${edge}^2\\le ${cap}<${edge + 1}^2$이므로 $n=k^2$에서 $k$는 $1$부터 $${edge}$까지이다. 각 제곱수에 $0$, $1$, $${d}$를 각각 더해 앞에서 구한 배수 조건을 확인한다.`,
      `${table(0)} ${table(1)} ${table(2)} 이 중 정확히 ${kinds} 곳에 나오는 $k$는 ${list(drop)}이다. 이에 해당하는 제곱수 ${list(drop.map((k) => k * k))}만 제외한다.`,
      `예를 들어 $n=${example}$일 때 세 분자를 $${a}$, $${b}$, $${c}$로 각각 나눈 나머지는 $${primes.map((q, i) => (example + offset[i]) % q).join(",")}$이다. 정확히 ${kinds} 개의 나머지가 $0$이고 $${Math.floor(Math.sqrt(example))}^2<${example}<${Math.ceil(Math.sqrt(example))}^2$이므로 소수 표현에 관한 두 조건에 모두 맞는다.`,
      `따라서 구하는 개수는 $${exact}-${drop.length}=${total}$이다.`,
    ],
    methods: [
      mark(
        "순환하지 않는 무한소수가 되려면 제곱수를 제외해야 함과 세 분자의 배수 조건을 모두 설명했다.",
        "무리수가 될 수 있는 수를 고르거나 약분 조건을 한 분수에 적용했다.",
        "분모를 $10$의 거듭제곱으로 고칠 수 있는 경우를 분수별로 분류했다.",
        "기약분수로 만들기 전의 분모만 보고 유한소수 여부를 결정함",
      ),
      mark(
        "두 조건씩 겹치는 수와 세 조건 모두에 해당하는 수의 처음 값과 간격을 근거와 함께 구했다.",
        "두 분수의 유한소수 조건이 동시에 성립하는 수를 한 쌍에서 찾았다.",
        "각 배수의 목록을 대조하여 두 조건 또는 세 조건을 동시에 만족하는 수를 빠짐없이 표시했다.",
        "서로 다른 분자의 차이를 무시하고 최소공배수의 배수만 찾음",
      ),
      mark(
        `겹쳐 센 횟수를 바로잡아 정확히 ${kinds} 조건에만 해당하는 수를 구했다.`,
        "세 조건이 겹치는 수가 두 조건씩 센 합에 세 번 들어감을 설명했다.",
        "각 수가 만족하는 조건의 개수로 나누어 표를 만들었다.",
        "세 조건에 해당하는 수를 한 번만 뺌",
      ),
      mark(
        "제곱수 중 앞의 분수 조건도 통과하는 수만 골라 제외했다.",
        "검사할 제곱수의 범위를 정확히 정했다.",
        "처음부터 제곱수는 건너뛰고 나머지 수에서만 세 조건을 대조했다.",
        "이미 탈락한 제곱수까지 전체에서 다시 뺌",
      ),
    ],
  };
}

// Classify decimal expansions by the actual long-division remainders.
function terminates(num: number, den: number) {
  const seen = new Set<number>();
  let rest = num % den;
  while (rest !== 0) {
    if (seen.has(rest)) return false;
    seen.add(rest);
    rest = (rest * 10) % den;
  }
  return true;
}
export const decimalCensus = real({
  id: "reasoning-m3-decimal-census",
  title: "네 수의 소수 표현과 겹치는 조건",
  difficulty: "심화상",
  insight:
    "순환하지 않는 무한소수를 먼저 판별한 후, 세 분수에서 조건이 겹친 횟수를 바로잡고 해당하는 제곱수만 제외한다.",
  cases: sets.map(write),
  solve(content, figure) {
    const [bound, a, b, d, c, take] = read(
      content,
      figure,
      /^\$1\\le n\\le (\d{1,3})\$인 자연수 \$n\$에 대하여 네 수 \$\\frac\{n\}\{(\d{1,4})\}\$, \$\\frac\{n\+1\}\{(\d{1,4})\}\$, \$\\frac\{n\+(\d{1,2})\}\{(\d{1,4})\}\$, \$\\sqrt\{n\}\$을 소수로 나타낸다\. 순환하지 않는 무한소수가 한 개이고 유한소수가 정확히 (한|두) 개가 되도록 하는 \$n\$의 개수를 구하고 그 이유를 설명하시오\.$/,
    );
    if (Math.min(+a, +b, +c) <= +bound + +d || +d < 2 || +bound <= 0)
      throw new Error("진분수와 양의 범위가 필요합니다.");
    const squares = new Set<number>();
    for (let k = 1; k * k <= +bound; k++) squares.add(k * k);
    let count = 0;
    for (let n = 1; n <= +bound; n++) {
      if (squares.has(n)) continue;
      const finite = [
        terminates(n, +a),
        terminates(n + 1, +b),
        terminates(n + +d, +c),
      ].filter(Boolean).length;
      if (finite === (take === "한" ? 1 : 2)) count++;
    }
    return `$${count}$개`;
  },
});
