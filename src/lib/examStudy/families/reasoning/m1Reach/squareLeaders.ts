import { advanced } from "../m1Bridge/advanced";
import { list, mark, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { factorText, factors, powerProduct, prime } from "./arithmetic";

// With equal exponents, the lower two candidates may come from different
// placements of the extra factor, or from changing only a new prime.
const givens = [
  [36, 24],
  [36, 48],
  [225, 24],
  [196, 48],
  [100, 18],
  [100, 32],
  [225, 36],
  [324, 30],
  [144, 36],
  [144, 80],
  [144, 48],
  [144, 72],
  [576, 56],
  [576, 48],
] as const;

function make([square, count]: (typeof givens)[number]): ReasoningCase {
  const [[p, a], [q, b]] = factors(square);
  const options = [
    [a, b],
    [a, b + 1],
    [a + 1, b],
    [a + 1, b + 1],
  ].map(([x, y]) => {
    const amounts = [(x + 1) * (y + 1)];
    while (amounts[amounts.length - 1] < count)
      amounts.push(amounts[amounts.length - 1] * 2);
    return { x, y, amounts, ok: amounts[amounts.length - 1] === count };
  });
  const kept = options.filter((o) => o.ok);
  const extra = kept[0].amounts.length - 1;
  const outside: number[] = [];
  for (let n = 2; outside.length <= extra; n++) {
    if (n !== p && n !== q && prime(n)) outside.push(n);
  }
  const [r, t, u] = outside;
  const groups =
    extra === 1
      ? [[r], [t]]
      : [
          [r, t],
          [r, u],
        ];
  const candidates = kept.flatMap(({ x, y }) => {
    const base = p ** x * q ** y;
    return groups.map((primes) => {
      const n = primes.reduce((n, z) => n * z, base);
      return { x, y, base, n, primes };
    });
  });
  candidates.sort((l, r) => l.n - r.n);
  const winners = candidates.slice(0, 2);
  const answer = list(winners.map((w) => w.n));
  const totals = options.map(({ x, y, amounts, ok }) => {
    const progression =
      amounts.length === 1 ? "" : ` 두 배씩 늘리면 ${list(amounts)} 순서이다.`;
    return `$(${x},${y})$이면 처음 약수의 개수는 $(${x}+1)\\times(${y}+1)=${amounts[0]}$이다.${progression} ${ok ? `새 소인수 $${extra}$개를 쓰면 $${count}$개가 된다.` : `$${amounts[amounts.length - 1]}>${count}$이고 이후에도 늘어나므로 제외한다.`}`;
  });
  const pairs = kept.map(({ x, y }) => [x, y]);
  const choice =
    extra === 1
      ? `하나만 더 곱하므로 같은 짝에서는 $${r}$을 곱한 수가 가장 작고 $${t}$를 곱한 수가 그다음이다.`
      : `서로 다른 두 소수의 가장 작은 곱은 $${r}\\times${t}=${r * t}$이다. 이 짝을 빼면 큰 쪽은 적어도 $${u}$이고 작은 쪽은 적어도 $${r}$이다. 두 값을 함께 쓸 수 있으므로 두 번째 곱은 $${r}\\times${u}=${r * u}$이다.`;
  const calculations = kept.map(({ x, y }) => {
    const base = p ** x * q ** y;
    const terms = candidates
      .filter((c) => c.base === base)
      .map((c) => `$${base}\\times${c.primes.join("\\times")}=${c.n}$`);
    return `$(${x},${y})$에서 원래 두 소인수로 만든 수는 $${powerProduct([
      [p, x],
      [q, y],
    ])}=${base}$이다. 작은 것부터 두 수를 구하면 ${terms.join(", ")}이다.`;
  });
  const checks = winners.map(({ x, y, n, primes }) => {
    const formula = `(${x}+1)\\times(${y}+1)${"\\times2".repeat(primes.length)}`;
    return `$${n}=${factorText(n)}$이므로 약수는 $${formula}=${count}$개이다. $${p}$와 $${q}$를 짝으로 쓸 수 있는 최대 개수는 각각 $${a}$개, $${b}$개이고 ${list(primes)}은 한 번씩만 들어 있다. 따라서 가장 큰 제곱 약수는 $${factorText(square)}=${square}$이다.`;
  });
  const rejected = options.find((o) => !o.ok)!;
  return {
    parameters: { square, count },
    branch:
      kept.length === 2
        ? "두 가지 지수 배치가 경쟁"
        : extra === 2
          ? "새 소인수 둘의 곱을 비교"
          : "한 가지 지수 배치에 소수 하나 추가",
    content: `자연수 $n$의 약수는 모두 $${count}$개이다. 그중 자연수의 제곱인 약수를 모두 모으면 가장 큰 수가 $${square}$이다. 조건에 맞는 $n$ 중 가장 작은 수와 두 번째로 작은 수를 차례로 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `제곱수는 같은 수를 두 번 곱하므로 각 소인수가 짝수 번 들어 있다. 반대로 소인수가 모두 짝을 이루면 각 짝에서 하나씩 꺼내 곱한 수의 제곱이 된다. 그러므로 제곱수인 약수, 곧 제곱 약수 중 가장 큰 수는 각 소인수로 만들 수 있는 짝을 모두 쓴 수이다.`,
      `$${square}=${Math.sqrt(square)}\\times${Math.sqrt(square)}=${factorText(square)}$이므로 $n$에는 $${p}$가 적어도 $${a}$개, $${q}$가 적어도 $${b}$개 있다. $${p}$가 $${a + 2}$개 이상이면 $${square}\\times${p}^2=${square * p * p}$도 제곱 약수가 된다. $${q}$가 $${b + 2}$개 이상이어도 $${square}\\times${q}^2=${square * q * q}$이 생기므로 모두 불가능하다.`,
      `따라서 $${p}$와 $${q}$의 개수는 각각 $${a}$ 또는 $${a + 1}$, $${b}$ 또는 $${b + 1}$이다. 이 밖의 소인수도 두 번 쓰면 그 제곱을 $${square}$에 곱할 수 있으므로 한 번씩만 쓴다. 이 범위 안에서는 더 만들 수 있는 짝이 없으므로 가장 큰 제곱 약수가 정확히 $${square}$이다.`,
      `약수를 만들 때 각 소인수는 하나도 쓰지 않는 경우까지 고를 수 있다. 먼저 $${p}$와 $${q}$의 개수에 각각 $1$을 더해 곱한다. 새 소인수 하나마다 쓰거나 쓰지 않는 두 가지가 생겨 약수의 개수가 두 배가 된다. 두 소인수의 개수를 $${p}$, $${q}$의 순서로 비교한다.`,
      ...totals,
      `따라서 남은 짝은 ${tuples(pairs)}이고 새 소인수가 $${extra}$개 필요하다. $${p}$와 $${q}$를 제외한 소수는 작은 것부터 ${list(outside)} 순서로 시작한다. ${choice}`,
      ...calculations,
      `각 짝에서 세 번째 이후의 수 앞에는 이미 더 작은 수가 두 개 있다. 따라서 구해 둔 후보만 모아 작은 순서로 쓰면 ${list(candidates.map((c) => c.n))}이고 이 중 앞의 두 수만 확인하면 된다.`,
      ...checks,
      `두 조건에 모두 맞고 그보다 앞설 다른 수가 없으므로 작은 것부터 차례로 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${factorText(square)}$에서 출발해 두 지수의 범위를 정하고 다른 소인수가 두 번 이상 들어갈 수 없는 이유를 설명했다.`,
        `$${square}$이 $n$의 약수이므로 $${p}$가 적어도 $${a}$개이고 $${q}$가 적어도 $${b}$개임을 밝혔다.`,
        `$n$을 $${square}$로 나눈 몫에 같은 소인수가 두 번 들어가면 더 큰 제곱 약수가 생김을 보였다.`,
        `$${square * p * p}$도 약수가 되도록 $${p}$의 개수를 $${a + 2}$개로 정했다.`,
      ),
      mark(
        `네 가지 지수의 짝마다 약수 개수가 어떻게 달라지는지 따져 ${tuples(pairs)}에서 새 소인수 $${extra}$개가 필요함을 밝혔다.`,
        `$(${kept[0].x}+1)\\times(${kept[0].y}+1)=${kept[0].amounts[0]}$까지 구했다.`,
        `$${count}$에서 새 소인수 하나를 뺄 때마다 $2$로 나누고 남는 수가 두 가짓수의 곱인지 비교했다.`,
        `$(${rejected.x},${rejected.y})$에서 $${rejected.amounts[0]}$을 두 배씩 늘려도 $${count}$이 되지 않음을 놓쳤다.`,
      ),
      mark(
        `새 소인수 ${list(outside)}에서 가장 작은 두 곱을 구하고 남는 모든 짝의 후보를 비교해 두 수를 검산했다.`,
        `가장 작은 수 $${winners[0].n}$을 만들었지만 다음 수를 고르는 근거가 부족했다.`,
        `$${winners[1].n}$ 이하인 $${square}$의 배수 중 약수 개수와 최대 제곱 약수를 직접 대조해 조건을 만족하는 수가 정확히 두 개임을 보였다.`,
        extra === 2
          ? `새 소인수 $${r}$을 두 번 골라 $${square * r * r}$까지 제곱 약수가 되는 수를 포함했다.`
          : `새 소인수 자리에 이미 쓰인 $${p}$를 넣고도 약수의 개수가 두 배가 된다고 했다.`,
      ),
    ],
  };
}

export const squareLeaders = advanced({
  id: "reasoning-m1-reach-square-leaders",
  section: "소인수분해",
  title: "제곱인 약수와 두 자연수",
  insight:
    "가장 큰 제곱 약수가 허용하는 소인수의 개수에서 출발해 전체 약수의 수를 맞춘다. 새 소인수의 선택과 기존 지수의 선택을 함께 비교해야 두 번째 수까지 정해진다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [count, square] = read(
      content,
      figure,
      /^자연수 \$n\$의 약수는 모두 \$([1-9]\d?)\$개이다\. 그중 자연수의 제곱인 약수를 모두 모으면 가장 큰 수가 \$([1-9]\d{0,2})\$이다\. 조건에 맞는 \$n\$ 중 가장 작은 수와 두 번째로 작은 수를 차례로 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    let root = Math.sqrt(square),
      distinct = 0;
    if (!Number.isInteger(root)) throw Error("제곱수가 아닙니다.");
    for (let i = 2; i <= root; i++) {
      if (root % i) continue;
      distinct++;
      while (root % i === 0) root /= i;
    }
    if (distinct !== 2 || count < 9)
      throw Error("두 소인수가 있는 제곱 약수와 약수 개수를 확인해야 합니다.");
    // Count actual factor pairs and inspect every square divisor. Bound even a
    // corrupted no-solution page: <100 divisors permits at most three new
    // primes (9 * 2^4 > 99). Beyond the first four unused primes at least
    // two smaller replacements exist. The fourth unused prime is <=13.
    // Old primes can contribute at most the square root once more.
    const answers: number[] = [];
    const upper = square * Math.sqrt(square) * 7 * 11 * 13;
    for (let n = square; n <= upper; n += square) {
      let size = 0,
        biggest = 1;
      for (let d = 1; d * d <= n; d++) {
        if (n % d !== 0) continue;
        const other = n / d;
        size += d === other ? 1 : 2;
        if (Number.isInteger(Math.sqrt(d))) biggest = Math.max(d, biggest);
        if (Number.isInteger(Math.sqrt(other)))
          biggest = Math.max(other, biggest);
        if (size > count || biggest > square) break;
      }
      if (size === count && biggest === square) answers.push(n);
      if (answers.length === 2) return list(answers);
    }
    throw Error("조건에 맞는 두 수가 없습니다.");
  },
});
