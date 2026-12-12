import { eulReul, eunNeun } from "@/lib/middle/m2Josa";
import { advanced } from "../m1Bridge/advanced";
import { list, mark, read } from "../m1Medium/shared";
import { gcd, tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { factors, factorText } from "./arithmetic";

// No two pages reuse a comparison pair. Even after relabelling the three
// inputs and the primes, the relative orders of their exponents differ.
const givens = [
  [6, 8, 12],
  [10, 15, 36],
  [9, 10, 30],
  [10, 20, 24],
  [4, 12, 36],
  [18, 20, 30],
  [6, 14, 15],
  [6, 18, 21],
  [12, 15, 24],
  [4, 8, 20],
  [4, 14, 28],
  [6, 9, 36],
  [9, 18, 22],
  [12, 14, 21],
] as const;

function make(values: (typeof givens)[number]): ReasoningCase {
  const [a, b, c] = values;
  const primes = [
    ...new Set(values.flatMap((n) => factors(n).map(([p]) => p))),
  ].sort((u, v) => u - v);
  const power = (n: number, p: number) =>
    p ** (factors(n).find(([base]) => base === p)?.[1] ?? 0);
  const common = (x: number, y: number) =>
    primes.reduce((m, p) => m * Math.max(power(x, p), power(y, p)), 1);
  const rows = [
    [a, b, c],
    [a, c, b],
    [b, c, a],
  ].map(([x, y, z]) => {
    const parts = primes
      .filter((p) => power(x, p) !== power(y, p))
      .map((p) => Math.max(power(x, p), power(y, p)));
    const least = parts.reduce((m, r) => m * r, 1);
    const same = common(least, x),
      other = common(least, z);
    const first = Math.min(same, other);
    const compare = primes
      .map((p) => `$${p}$에서 $(${power(x, p)},${power(y, p)})$`)
      .join(", ");
    const intro = `$(${x},${y})$${eulReul(y)} 비교한다. 두 수에 들어 있는 부분은 ${compare}이다. 서로 다른 부분에서 큰 것만 골라 곱한 값은 $${parts.join("\\times")}${parts.length === 1 ? "" : `=${least}`}$이다. 따라서 $n$은 $${least}$의 배수여야 하고 이 조건이면 두 판정은 일치한다.`;
    const results = [x, y, z].map((k) => {
      const powers = primes.map((p) => Math.max(power(least, p), power(k, p)));
      return `$${least}$와 $${k}$의 최소공배수는 $${powers.join("\\times")}=${common(least, k)}$`;
    });
    const check = `$n=${least}$일 때 소인수마다 큰 쪽을 택하면 ${results.join(", ")}이다.`;
    const evidence = [x, y, z].map((k) => {
      const quotient = Math.floor(first / k);
      if (!quotient) return `$${first}<${k}$`;
      return `$${first}=${k}\\times${quotient}${first % k ? "+" + (first % k) : ""}$`;
    });
    const conclusion =
      same === other
        ? `세 판정이 모두 같다. $n$을 $${least}$의 다른 배수로 바꾸면 살필 수가 줄어들 뿐 세 판정이 계속 일치하므로 이 쌍만 같게 할 수 없다.`
        : `$${same}$과 $${other}$ 중 작은 값은 $${first}$이다. 실제로 $${first}=${least}\\times${first / least}$이고 ${evidence.join(", ")}이므로 ${same < other ? `$${x}$와 $${y}$의 배수이지만 $${z}$의 배수는 아니다` : `$${z}$의 배수이지만 $${x}$의 배수도 $${y}$의 배수도 아니다`}. 따라서 이 쌍만 일치하고 가장 작은 $n$은 $${least}$이다.`;
    return {
      x,
      y,
      z,
      least,
      same,
      other,
      first,
      intro,
      check: `${check} ${conclusion}`,
    };
  });
  const good = rows.filter((r) => r.same !== r.other);
  const no = rows.find((r) => r.same === r.other)!;
  const witness = good.find((r) => r.first > r.least)!;
  const compared = [witness.x, witness.y, witness.z];
  const quotients = compared.map((v) => v / gcd(v, witness.least));
  const answer = tuples(good.map((r) => [r.x, r.y, r.least, r.first]));
  return {
    parameters: { values },
    branch:
      good.length === 1
        ? "가능한 쌍이 하나"
        : good.every((r) => r.first > r.least)
          ? "두 쌍 모두 첫 배수에서는 구별되지 않음"
          : "한 쌍은 첫 배수에서 바로 구별",
    content: `자연수 $n$의 양의 배수마다 $${values.join(",")}$ 각각의 배수인지 판정한다. 세 수 중에서 $n$의 모든 양의 배수에 대해 두 판정이 일치하는 쌍이 정확히 하나가 되게 한다. 가능한 쌍마다 가장 작은 $n$을 구하고, 이때 $n$의 양의 배수 중 세 판정이 처음으로 갈리는 수를 구하시오. 답을 (작은 쪽, 큰 쪽, $n$, 구한 배수)의 순서로 묶어 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `$n$의 배수 중 $${a}$의 배수이기도 한 수는 $n$과 $${a}$의 공배수이다. 이 수들은 두 수의 최소공배수에서 시작하여 그 배수로 이어진다. $${b}$와 $${c}$도 마찬가지이다.`,
      `두 판정이 항상 같으면 두 목록의 첫 수, 곧 최소공배수도 같다. 거꾸로 첫 수가 같으면 그 배수 전체가 같으므로 두 판정이 일치한다. 첫 수가 다르면 더 작은 첫 수에서 한쪽 판정만 참이고 그보다 앞에서는 두 판정이 모두 거짓이다.`,
      `소인수분해하면 ${values.map((n) => `$${n}=${factorText(n)}$`).join(", ")}이다. 각 소인수로 만든 부분을 비교하되 그 소인수가 없으면 $1$로 표시한다.`,
      `최소공배수에는 각 소인수의 지수가 더 큰 쪽의 값이 들어간다. 두 수에 같은 부분이 들어 있으면 $n$을 어떻게 정해도 그 부분은 일치한다. 두 부분이 다르면 $n$이 큰 쪽의 배수여야 한다. 그렇지 않으면 작은 쪽과 $n$에서 더 큰 지수를 골라도 큰 쪽에는 미치지 못한다.`,
      `반대로 필요한 큰 부분들을 전부 넣으면 두 최소공배수가 같아진다. 이 부분들은 서로 다른 소인수로 만들었으므로 모두 곱한 수가 그 쌍의 두 판정을 같게 만드는 가장 작은 수이다. 이때 나머지 판정까지 같은지는 따로 확인한다.`,
      ...rows.flatMap((row) => [row.intro, row.check]),
      `세 쌍을 모두 비교했고 각 경우 서로 다른 목록 중 작은 첫 수에서 판정이 처음 갈린다. 따라서 구하는 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${witness.x}$와 $${witness.y}$의 판정이 항상 같을 조건을 각각 $n$과의 최소공배수가 같은 것으로 바꾸고 양쪽 이유를 설명했다.`,
        `$n$의 배수에서 $${witness.x}$의 배수를 찾는 일이 두 수의 공배수를 찾는 것임을 밝혔다.`,
        `두 목록의 첫 수가 각각 다른 목록에도 있어야 하므로 서로 상대의 배수이고 따라서 같음을 보였다.`,
        `$n=1$일 때 $1$에서는 세 판정이 모두 거짓이라는 사실만 보고 항상 같다고 했다. $${a}$에서는 첫 판정만 참이다.`,
      ),
      mark(
        `소인수별로 큰 부분을 넣어야 하는 이유를 보이고 세 쌍에서 필요한 최솟값 ${list(rows.map((r) => r.least))}을 구했다.`,
        `$(${witness.x},${witness.y})$에서 $n$이 $${witness.least}$의 배수여야 한다고 설명했다.`,
        `$n$의 배수 중 $${witness.x}$의 배수는 모두 $${witness.y}$의 배수이고 반대로 $${witness.y}$의 배수도 모두 $${witness.x}$의 배수여야 하므로 양쪽에 필요한 소인수를 모아 최솟값 $${witness.least}$을 얻었다.`,
        `$${witness.x}$와 $${witness.y}$에 이미 같은 개수로 들어 있는 소인수까지 $n$에 반드시 넣었다.`,
      ),
      mark(
        `$(${no.x},${no.y})$${eunNeun(no.y)} $${no.z}$의 판정까지 늘 같아짐을 보이고 가능한 쌍마다 처음 판정이 갈리는 배수를 검산했다.`,
        `$n=${witness.least}$에서 $${witness.first}$을 예로 들어 세 번째 판정이 다를 수 있음을 확인했다.`,
        `$n=${witness.least}$일 때 ${list(compared)}을 각각 $n$과의 최대공약수로 나눈 몫은 ${list(quotients)}이다. $n$에 곱하는 수가 각 몫의 배수일 때 그 판정이 참임을 이용해 $${witness.least}\\times${witness.first / witness.least}=${witness.first}$에서 처음 달라짐을 보였다.`,
        `$n=${no.least}$이면 세 목록이 모두 $${no.same}$부터 같아지는데도 한 쌍만 같다고 보았다.`,
      ),
    ],
  };
}

export const matchingTests = advanced({
  id: "reasoning-m1-reach-matching-tests",
  section: "공배수와 최소공배수",
  title: "세 수에 대한 배수 판정",
  insight:
    "배수 전체에서의 일치를 최소공배수의 일치로 옮긴다. 한 쌍을 같게 만드는 조건이 세 쌍을 모두 같게 할 수 있으므로 나머지 판정이 처음 달라지는 수도 찾아야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const values = read(
      content,
      figure,
      /^자연수 \$n\$의 양의 배수마다 \$([1-9]\d?,[1-9]\d?,[1-9]\d?)\$ 각각의 배수인지 판정한다\. 세 수 중에서 \$n\$의 모든 양의 배수에 대해 두 판정이 일치하는 쌍이 정확히 하나가 되게 한다\. 가능한 쌍마다 가장 작은 \$n\$을 구하고, 이때 \$n\$의 양의 배수 중 세 판정이 처음으로 갈리는 수를 구하시오\. 답을 \(작은 쪽, 큰 쪽, \$n\$, 구한 배수\)의 순서로 묶어 쓰고 그 이유를 설명하시오\.$/,
    )[0]
      .split(",")
      .map(Number)
      .sort((a, b) => a - b);
    if (new Set(values).size !== 3)
      throw Error("서로 다른 세 수가 필요합니다.");
    // Test the booleans directly. For each printed v dividing the period,
    // v | n*k iff v | gcd(n,period)*k. Only divisors can be minimal.
    // Within max(values) steps each test has already returned true once
    // (at latest at k=v), and repeats at multiples of its first hit.
    const period = values.reduce((x, y) => (x / gcd(x, y)) * y, 1);
    const result = new Map<number, number[]>();
    for (let n = 1; n <= period; n++) {
      if (period % n) continue;
      const possible = new Set([0, 1, 2]);
      let first = 0;
      for (let k = 1; k <= values[2] && possible.size; k++) {
        const tests = values.map((v) => (n * k) % v === 0);
        if (tests.every((t) => t === tests[0])) continue;
        if (!first) first = n * k;
        for (const omit of possible)
          if (tests[(omit + 1) % 3] !== tests[(omit + 2) % 3])
            possible.delete(omit);
      }
      if (possible.size !== 1) continue;
      const [omit] = possible;
      if (!result.has(omit))
        result.set(omit, [...values.filter((_, i) => i !== omit), n, first]);
    }
    if (!result.size) throw Error("오직 한 쌍만 일치할 수 없습니다.");
    return tuples(
      [...result.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    );
  },
});
