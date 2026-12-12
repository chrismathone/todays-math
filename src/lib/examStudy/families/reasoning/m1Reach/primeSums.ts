import { eulReul } from "@/lib/middle/m2Josa";
import { divisors } from "../m1Depth/shared";
import { list, mark, medium, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { prime, sieve } from "./arithmetic";

// Ordered by the largest sum. The prime-sum counts across the possible
// partitions differ, including ties where the same prime is used twice.
const givens = [
  [14, 2],
  [16, 1],
  [20, 2],
  [22, 2],
  [26, 1],
  [30, 1],
  [34, 2],
  [36, 1],
  [40, 1],
  [42, 1],
  [44, 2],
  [46, 2],
  [54, 1],
  [58, 2],
] as const;

function make([largest, count]: (typeof givens)[number]): ReasoningCase {
  const half = largest / 2;
  const starts = Array.from({ length: half - 2 }, (_, i) => i + 3).filter(
    prime,
  );
  const pairs = starts.map((b) => [b, largest - b] as const);
  const possible = pairs.filter(([, c]) => prime(c));
  const hit = ([b, c]: readonly number[]) =>
    Number(prime(b + 2)) + Number(prime(c + 2));
  const rows = possible
    .filter((pair) => hit(pair) === count)
    .map(([b, c]) => [2, b, c]);
  const trap = possible.find((pair) => hit(pair) !== count)!;
  const answer = tuples(rows);
  const complements = pairs.map(([b, c]) => {
    const d = divisors(c)[1];
    return `$${largest}-${b}=${c}${prime(c) ? "" : `=${d}\\times${c / d}`}$`;
  });
  const checks = possible.map(([b, c]) => {
    const pair = [b, c];
    const sums = pair.map((x) => `$2+${x}=${x + 2}$`).join(", ");
    return `$(${b},${c})$일 때 ${sums}이므로 소수인 합은 $${hit(pair)}$개이다.`;
  });
  return {
    parameters: { largest, count },
    branch:
      count === 1 ? "나머지 합 중 하나가 합성수" : "나머지 합이 모두 소수",
    content: `소수 세 개를 쓴 뒤 둘씩 짝지어 세 쌍의 합을 구했다. 같은 소수를 여러 번 쓸 수 있고, 합이 같아도 쌍마다 따로 센다. 가장 큰 합은 $${largest}$이고 소수인 합은 정확히 $${count}$개이다. 처음 쓴 세 수를 작은 것부터 묶어 가능한 경우를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `소수 두 개의 합은 적어도 $2+2=4$이므로 짝수이면 $2$로 나누어지는 합성수이다. 소수인 합이 $${count}$개 있으려면 홀수인 합이 있어야 한다. 홀수와 짝수를 더해야 하므로 유일한 짝수 소수 $2$가 반드시 들어간다.`,
      `$2$를 세 번 쓰면 가장 큰 합도 $4$에 그친다. 두 번 쓰면 가장 큰 합은 $2$와 홀수의 합이라 홀수가 된다. $${largest}$은 $4$보다 큰 짝수이므로 $2$는 한 번만 썼다.`,
      `나머지 두 소수는 모두 $2$보다 크므로 이 둘을 더한 값이 $${largest}$이다. 둘 중 작은 쪽이 $${half + 1}$ 이상이면 합이 $${half + 1}+${half + 1}=${largest + 2}$ 이상이 된다. 같은 수도 허용되므로 $${largest}\\div2=${half}$까지 조사한다.`,
      sieve(largest),
      `작은 쪽에 올 수 있는 홀수 소수는 ${list(starts)}이다. 차례로 짝을 구하면 ${complements.join(", ")}이다. 양쪽이 모두 소수인 짝은 ${tuples(possible)}이다.`,
      `가장 큰 합 $${largest}=2\\times${half}$은 합성수이므로 나머지 두 합을 확인한다. ${checks.join(" ")}`,
      `남은 짝은 ${rows.map(([, b, c]) => `$${b}+${c}=${largest}$`).join(", ")}을 만족하고, $2$와 더한 두 합 중 정확히 $${count}$개가 소수이다. 따라서 가능한 세 수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `홀수인 합이 필요하고 가장 큰 합이 짝수 $${largest}$이므로 $2$를 한 번만 써야 함을 밝혔다.`,
        `소수인 합이 $${count}$개 있으므로 $2$가 필요하다고 밝혔다.`,
        `세 소수가 모두 홀수이거나 $2$가 둘 이상인 경우에 각각 소수인 합의 개수 또는 최댓값 $${largest}$이 맞지 않음을 보였다.`,
        `$2+2=4$도 짝수인 소수로 보아 $2$를 두 번 썼다.`,
      ),
      mark(
        `$${half}$까지의 홀수 소수에서 시작해 합이 $${largest}$인 소수 쌍 ${tuples(possible)}${eulReul(possible[possible.length - 1][1])} 빠짐없이 구했다.`,
        `두 홀수 중 작은 쪽이 $${half}$ 이하임을 밝혔다.`,
        `큰 쪽을 $${half}$ 이상 $${largest - 3}$ 이하의 소수로 먼저 정하고 남은 수가 소수인지 확인했다.`,
        `$${largest}$의 절반을 기준으로 양쪽 순서만 바뀐 짝도 새 경우로 셌다.`,
      ),
      mark(
        `각 짝에 $2$를 붙여 나머지 두 합을 검산하고 소수인 합이 $${count}$개인 경우만 남겼다.`,
        `$${rows[0][1]}+${rows[0][2]}=${largest}$인 짝에서 세 합의 소수 여부를 확인했다.`,
        `홀수 소수를 $2$를 더해도 소수인 것과 합성수가 되는 것으로 먼저 나눈 뒤 조건에 맞는 두 수를 골랐다.`,
        `$(${trap.join(",")})$${eulReul(trap[1])} 남겼지만 $2$와 더한 합은 $${trap[0] + 2}$, $${trap[1] + 2}$이므로 소수인 합은 $${hit(trap)}$개이다.`,
      ),
    ],
  };
}

export const primeSums = medium({
  id: "reasoning-m1-reach-prime-sums",
  section: "소수와 거듭제곱",
  title: "세 소수에서 얻은 세 합",
  insight:
    "소수인 합이 있다는 사실과 가장 큰 합의 홀짝을 함께 써서 짝수인 소수의 개수를 정한 뒤, 같은 값이 반복되는 경우까지 세 합을 분류한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [largest, count] = read(
      content,
      figure,
      /^소수 세 개를 쓴 뒤 둘씩 짝지어 세 쌍의 합을 구했다\. 같은 소수를 여러 번 쓸 수 있고, 합이 같아도 쌍마다 따로 센다\. 가장 큰 합은 \$([1-9]\d?)\$이고 소수인 합은 정확히 \$([12])\$개이다\. 처음 쓴 세 수를 작은 것부터 묶어 가능한 경우를 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    // Direct trial division and all nondecreasing triples, including three equal values.
    const primes = new Set<number>();
    for (let n = 2; n <= largest; n++) {
      let d = 2;
      while (n % d !== 0) d++;
      if (d === n) primes.add(n);
    }
    const result: number[][] = [];
    for (const a of primes)
      for (const b of primes)
        for (const c of primes) {
          if (a > b || b > c) continue;
          const sums = [a + b, b + c, c + a];
          if (
            Math.max(...sums) === largest &&
            sums.filter((s) => primes.has(s)).length === count
          )
            result.push([a, b, c]);
        }
    if (!result.length) throw Error("세 소수의 합에 맞는 경우가 없습니다.");
    return tuples(result);
  },
});
