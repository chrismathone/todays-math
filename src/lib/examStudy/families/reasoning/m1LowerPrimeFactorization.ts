import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { primeFactors } from "./m1Depth/shared";
import type { ReasoningCase, ReasoningFamily } from "./types";

const section = "소인수분해";
const tex = String.raw;
type Factor = readonly [prime: number, exponent: number];

function power(prime: number, exponent: number) {
  return exponent === 1 ? String(prime) : tex`${prime}^{${exponent}}`;
}

function factored(factors: readonly Factor[]) {
  return factors
    .map(([prime, exponent]) => power(prime, exponent))
    .join(tex`\times`);
}

function valueOf(factors: readonly Factor[]) {
  return factors.reduce(
    (value, [prime, exponent]) => value * prime ** exponent,
    1,
  );
}

function readFactors(content: string, count: number): Factor[] {
  const match = /\$N=([^$]+)\$/.exec(content);
  requireCondition(match !== null);
  const factors = match[1].split(tex`\times`).map((term): Factor => {
    const factor = /^(\d+)(?:\^\{(\d+)\})?$/.exec(term);
    requireCondition(factor !== null);
    const prime = Number(factor[1]);
    const exponent = Number(factor[2] ?? 1);
    requireCondition(
      prime >= 2 &&
        prime <= 13 &&
        primeFactors(prime).length === 1 &&
        exponent >= 1 &&
        exponent <= 4,
    );
    return [prime, exponent];
  });
  requireCondition(
    factors.length === count &&
      factors.every(([prime], i) => i === 0 || factors[i - 1][0] < prime),
  );
  return factors;
}

function listDivisors(value: number) {
  const result: number[] = [];
  for (let divisor = 1; divisor * divisor <= value; divisor++) {
    if (value % divisor !== 0) continue;
    result.push(divisor);
    if (divisor !== value / divisor) result.push(value / divisor);
  }
  return result;
}

function missingPrompt(
  factors: readonly Factor[],
  first: number,
  second: number,
) {
  return tex`자연수 $N=${factored(factors)}$의 약수 목록 두 개를 만들었다. 가에는 $N\div${first}$의 약수를 모두 적고, 나에는 $N\div${second}$의 약수를 모두 적었다. $N$의 약수 중 $N$ 자신을 제외하고, 어느 목록에도 적히지 않은 수의 개수와 그중 가장 큰 수를 소인수분해를 이용하여 구하시오.`;
}

function missingAnswer(count: number, largest: number) {
  return tex`어느 목록에도 적히지 않은 수는 $${count}$개이고, 그중 가장 큰 수는 $${largest}$이다.`;
}

function readMissing(content: string) {
  const factors = readFactors(content, 4);
  const match = /가에는 \$N\\div(\d+)\$의.+나에는 \$N\\div(\d+)\$의/.exec(
    content,
  );
  requireCondition(match !== null);
  const first = Number(match[1]);
  const second = Number(match[2]);
  requireCondition(
    first < second &&
      [first, second].every((selected) =>
        factors.some(([prime]) => prime === selected),
      ) &&
      content === missingPrompt(factors, first, second),
  );
  return { factors, first, second };
}

const missingFromBothLists: ReasoningFamily = {
  id: "reasoning-m1-lower-factorization-missing-from-two-divisor-lists",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "어느 약수 목록에도 없는 수의 개수와 최댓값",
  insight:
    "각 목록이 빠뜨리는 지수는 나눈 소수의 가장 큰 지수 하나뿐이다. 두 지수를 동시에 고정하고 나머지 지수의 선택으로 개수와 최댓값을 설명한다.",
  cases: [
    [2, 3, 5, 7],
    [2, 3, 5, 11],
    [2, 3, 7, 11],
    [2, 5, 7, 11],
  ].flatMap((primes) =>
    (
      [
        [2, 1, 2, 1, 0, 1],
        [1, 2, 1, 3, 1, 3],
        [2, 1, 2, 2, 0, 3],
        [1, 3, 2, 1, 2, 3],
        [1, 2, 1, 2, 1, 2],
        [2, 1, 3, 1, 0, 2],
      ] as const
    ).map(([a, b, c, d, i, j]) => {
      const factors = primes.map((prime, index): Factor => [
        prime,
        [a, b, c, d][index],
      ]);
      const [first, x] = factors[i];
      const [second, y] = factors[j];
      const [[p, u], [q, v]] = factors.filter(
        (_, index) => index !== i && index !== j,
      );
      const value = valueOf(factors);
      const count = (u + 1) * (v + 1) - 1;
      const largest = value / p;
      const answer = missingAnswer(count, largest);
      return {
        parameters: { factors, first, second },
        branch:
          i === 0
            ? "가장 작은 소수의 지수가 고정됨"
            : "가장 작은 소수의 지수를 고를 수 있음",
        content: missingPrompt(factors, first, second),
        ...response(
          answer,
          tex`$N$의 약수는 각 소인수의 지수를 $0$부터 $N$에서의 지수까지 골라 만들 수 있다.`,
          mark(
            tex`$N$을 $${first}$로 나누면 $${first}$의 지수만 $${x - 1}$이 된다. 가에 없는 $N$의 약수에서는 $${first}$의 지수가 $${x}$이어야 한다. 마찬가지로 $N$을 $${second}$로 나누면 $${second}$의 지수만 $${y - 1}$이 된다. 나에 없는 약수에서는 $${second}$의 지수가 $${y}$이어야 한다. 두 지수를 모두 이렇게 고르면 어느 목록에도 들어가지 않는다.`,
            "두 목록 중 하나에 빠지는 약수의 지수 조건을 바르게 설명했다.",
            "각 목록에 들어가는 지수의 범위를 제시하여 두 목록에서 모두 빠지는 조건을 찾아도 된다.",
            "두 소인수 중 하나의 지수만 최대로 골라도 어느 목록에도 없다고 판단했다.",
          ),
          mark(
            tex`나머지 소인수 $${p}$의 지수는 $0$부터 $${u}$까지, $${q}$의 지수는 $0$부터 $${v}$까지 고를 수 있다. 소인수분해는 하나로 정해지므로 지수 선택이 다르면 다른 수가 된다. $N$ 자신을 빼면 개수는 $${u + 1}\times${v + 1}-1=${count}$이다.`,
            "자유롭게 고를 수 있는 두 지수의 범위는 맞게 찾았으나 개수를 잘못 구했거나 자기 자신을 빼지 않았다.",
            "두 지수의 가능한 짝을 표로 정리하고 자기 자신에 해당하는 짝을 빼도 된다.",
            "두 지수를 고르는 방법의 수를 더했다.",
          ),
          mark(
            tex`조건에 맞는 약수를 $D$라 하면, $N$을 $D$로 나눈 몫은 $${p}$와 $${q}$만 소인수로 가질 수 있고 $D$가 $N$보다 작으므로 그 몫은 $1$보다 크다. 따라서 가장 작은 몫은 $${p}$이다. 실제로 $N$을 $${p}$로 나눈 수는 고정된 두 지수를 모두 유지한다. 몫이 가장 작을 때 $D$가 가장 크므로 최댓값은 $N\div${p}=${largest}$이다.`,
            "조건에 맞는 최댓값을 찾고 두 목록에서 모두 빠짐을 확인했으나 최댓값인 이유는 설명하지 않았다.",
            "고정하지 않은 지수 중 하나만 한 단계 줄여 만든 두 후보를 비교하고, 두 후보 중 큰 수가 최댓값인 이유를 설명해도 된다.",
            "고정된 지수를 줄이거나 자기 자신을 최댓값으로 골랐다.",
          ),
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { factors, first, second } = readMissing(content);
    const value = valueOf(factors);
    const missing = listDivisors(value).filter(
      (d) =>
        d < value && (value / first) % d !== 0 && (value / second) % d !== 0,
    );
    return missingAnswer(missing.length, Math.max(...missing));
  },
  methodEvidence(content) {
    const { factors, first, second } = readMissing(content);
    const remaining = factors.filter(
      ([prime]) => prime !== first && prime !== second,
    );
    const [[smallest, u], [, v]] = remaining;
    return [
      [tex`$${first}$의 지수`, tex`$${second}$의 지수`, "모두 이렇게"],
      [tex`${u + 1}\times${v + 1}-1=`, "다른 수가 된다"],
      [tex`$N\div${smallest}=${valueOf(factors) / smallest}$`, "가장 작은 몫"],
    ];
  },
};

function productPrompt(factors: readonly Factor[]) {
  return tex`자연수 $N=${factored(factors)}$에서 서로 다른 소인수가 한 종류인 약수만 골라 모두 한 번씩 곱한 수를 $P$라 하자. $P$를 소인수분해하고, $N^k$가 $P$의 약수가 되게 하는 가장 큰 자연수 $k$를 구하시오. 그때 $P$가 $N^k$와 같은지도 그 이유와 함께 쓰시오.`;
}

function productAnswer(
  factors: readonly Factor[],
  exponent: number,
  equal: boolean,
) {
  return tex`$P=${factored(factors)}$이고 가장 큰 $k$는 $${exponent}$이다. $P$와 $N^{${exponent}}$의 값은 ${equal ? "같다" : "다르다"}.`;
}

function readProduct(content: string) {
  const factors = readFactors(content, 3);
  requireCondition(content === productPrompt(factors));
  return factors;
}

const oddProductEnd =
  "골라낸 약수의 곱을 소인수분해하고, 이 곱에 곱하여 제곱수를 만드는 가장 작은 자연수를 설명하시오.";
const oddProductPrompt = (factors: readonly Factor[]) =>
  tex`자연수 $N=${factored(factors)}$의 약수 중 소인수가 한 종류이고 그 지수가 홀수인 약수를 모두 한 번씩 곱한다. ${oddProductEnd}`;
const oddProductAnswer = (totals: readonly Factor[], multiplier: number) =>
  tex`약수의 곱의 소인수분해는 $${factored(totals)}$이고, 곱해야 할 가장 작은 자연수는 $${multiplier}$이다.`;

function oddProductEdition(factors: Factor[]): ReasoningCase {
  const groups = factors.map(([prime, count]) => ({
    prime,
    exponents: range(1, count).filter((e) => e % 2 === 1),
  }));
  const totals = groups.map(({ prime, exponents }): Factor => [
    prime,
    exponents.reduce((sum, e) => sum + e, 0),
  ]);
  const missing = totals.filter(([, e]) => e % 2).map(([p]) => p);
  const multiplier = missing.reduce((product, p) => product * p, 1);
  const grouping = tex`소인수가 한 종류인 약수 중 지수가 홀수인 것만 모으면 ${groups.map(({ prime, exponents }) => "$" + exponents.map((e) => power(prime, e)).join(", ") + "$").join("와 ")}이다. 밑이 같은 것끼리 곱하면 지수를 더하므로 전체 곱은 $${factored(totals)}$이다.`;
  const parity = tex`자연수의 제곱은 소인수의 지수가 모두 짝수이다. 전체 곱에서 지수가 홀수인 소인수는 $${missing.join(",")}$이다. 각각 한 번씩 더 곱하면 이 지수들이 모두 짝수가 된다.`;
  const answer = oddProductAnswer(totals, multiplier);
  return {
    parameters: { factors, oddPowers: true },
    branch: "홀수 지수의 약수만 모아 제곱수에 필요한 지수 보완",
    content: oddProductPrompt(factors),
    ...response(
      answer,
      "서로 다른 소인수가 두 종류 이상인 약수와 소인수가 없는 일은 고르지 않는다.",
      mark(
        grouping,
        "소수 한 종류에서 조건에 맞는 약수를 모두 골랐거나 곱의 지수를 바르게 계산했다.",
        "각 지수까지의 홀수 지수를 나열하여 소수별로 직접 더했다.",
        "지수가 짝수인 약수까지 함께 곱했다.",
      ),
      mark(
        parity,
        "제곱수의 소인수 지수가 짝수라는 사실을 이용해 부족한 소인수를 하나 이상 찾았다.",
        "제곱은 똑같은 자연수를 두 번 곱한 것이므로 소인수를 두 묶음으로 짝지었다.",
        "전체 곱에서 지수가 짝수인 소인수를 한 번 더 곱해야 한다고 보았다.",
      ),
      mark(
        `따라서 필요한 소인수만 각각 한 번씩 곱한 값이 $${multiplier}$이다. 필요한 소인수 하나라도 빼면 홀수 지수가 남고, 다른 소인수를 더 곱하면 더 큰 수가 되므로 이 값이 최소이다.`,
        "필요한 소인수를 곱해 값을 구했으나 그보다 작은 수는 왜 안 되는지 설명하지 않았다.",
        "조건을 만족하는 모든 배수가 필요한 소인수들을 가져야 함을 밝혔다.",
        "홀수 지수인 소인수의 종류 수만 답으로 적었다.",
      ),
      answer,
    ),
  };
}

function inspectOddProduct(content: string) {
  const factors = readFactors(content, 3);
  requireCondition(content === oddProductPrompt(factors));
  const selected = listDivisors(valueOf(factors))
    .map(primeFactors)
    .filter((items) => items.length % 2 && new Set(items).size === 1);
  const totals = factors.map(([prime]): Factor => [
    prime,
    selected.reduce(
      (sum, items) => sum + (items[0] === prime ? items.length : 0),
      0,
    ),
  ]);
  const missing = totals.filter(([, e]) => e % 2).map(([p]) => p);
  requireCondition(missing.length > 0);
  return {
    totals,
    missing,
    multiplier: missing.reduce((product, p) => product * p, 1),
  };
}

const productOfPrimePowerDivisors: ReasoningFamily = {
  id: "reasoning-m1-lower-factorization-product-of-prime-power-divisors",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "소인수가 한 종류인 약수의 곱과 원래 수의 거듭제곱",
  insight:
    "같은 소수의 거듭제곱인 약수를 모아 지수를 더한다. 곱이 원래 수의 몇 제곱으로 나누어떨어지는지 지수별로 확인한다.",
  cases: [
    ...[
      [2, 3, 5],
      [2, 3, 7],
      [2, 5, 7],
      [3, 5, 7],
    ].flatMap((primes) =>
      (
        [
          [4, 4, 4],
          [3, 3, 3],
          [1, 3, 2],
          [2, 2, 4],
          [3, 4, 4],
          [4, 2, 3],
          [4, 3, 1],
        ] as const
      ).map((exponents) => {
        const factors = primes.map((prime, index): Factor => [
          prime,
          exponents[index],
        ]);
        const totals = factors.map(([prime, exponent]): Factor => [
          prime,
          (exponent * (exponent + 1)) / 2,
        ]);
        const k = Math.min(
          ...totals.map(([, sum], index) => Math.floor(sum / exponents[index])),
        );
        const limitingIndex = totals.findIndex(
          ([, sum], index) => sum < (k + 1) * exponents[index],
        );
        const [limitingPrime, available] = totals[limitingIndex];
        const residual = totals
          .map(([prime, sum], index): Factor => [
            prime,
            sum - k * exponents[index],
          ])
          .filter(([, exponent]) => exponent > 0);
        const equal = residual.length === 0;
        const answer = productAnswer(totals, k, equal);
        const groups = factors.map(([prime, exponent], index) => {
          const parts = range(1, exponent);
          return tex`$${parts.map((e) => power(prime, e)).join("\\times")}=${power(prime, totals[index][1])}$`;
        });
        return {
          parameters: { factors },
          branch: equal
            ? "원래 수의 거듭제곱과 같음"
            : "나누고 나면 소인수가 남음",
          content: productPrompt(factors),
          ...response(
            answer,
            "소인수가 한 종류인 약수는 소수 하나의 거듭제곱이다. 각 소수를 밑으로 하고 지수가 $1$부터 $N$에서의 지수까지인 수를 고른다. $1$은 소인수가 없으므로 고르지 않는다.",
            mark(
              tex`밑이 같은 거듭제곱을 곱할 때는 지수를 더한다. 소수별로 고른 약수를 곱하면 ${groups.join(", ")}이다. 따라서 $P=${factored(totals)}$이다.`,
              "소수 한 종류에 해당하는 약수를 빠짐없이 골라 곱의 지수를 바르게 구했다.",
              "각 소수에서 지수의 합을 따로 구해 곱의 소인수분해를 써도 된다.",
              "소인수가 둘 이상인 약수까지 곱했거나 밑이 같은 거듭제곱의 지수를 곱했다.",
            ),
            tex`$N^k$의 소인수 지수는 $N$의 각 지수에 $k$를 곱한 값이다. $N^k$가 $P$의 약수이려면 모든 소수에서 이 값이 $P$의 해당 지수 이하여야 한다.`,
            mark(
              tex`$N^{${k}}=${factored(factors.map(([prime, exponent]) => [prime, exponent * k]))}$의 각 지수는 $P$에서의 지수 이하이다. 그러나 $N^{${k + 1}}$에서 $${limitingPrime}$의 지수는 $${exponents[limitingIndex]}\times${k + 1}=${exponents[limitingIndex] * (k + 1)}$이고, 이는 $P$에서의 지수 $${available}$보다 크다. $k$가 더 커지면 이 지수도 더 커지므로 $${k}$가 최댓값이다.`,
              "구한 거듭제곱이 약수임을 보였거나, 다음 거듭제곱이 약수가 아님을 바르게 보였다.",
              "소인수별로 가능한 가장 큰 지수를 구하고 그중 작은 값이 한계라고 설명해도 된다.",
              "한 소인수에서만 지수가 충분하다는 사실로 약수임을 판단했다.",
            ),
            mark(
              equal
                ? "$P$와 $N^k$의 소인수별 지수가 모두 같으므로 두 수는 같다."
                : tex`$P$를 $N^{${k}}$로 나눈 몫은 $${factored(residual)}$이고 $1$보다 크다. 따라서 두 수는 다르다.`,
              "두 수가 같은지 바르게 판단했으나 몫이나 소인수별 지수로 설명하지 않았다.",
              "두 수의 소인수별 지수를 직접 비교하여 같은지 판단해도 된다.",
              "한쪽이 다른 쪽의 약수라는 사실만으로 두 수가 같다고 판단했다.",
            ),
            answer,
          ),
        };
      }),
    ),
    ...[
      [2, 3, 5],
      [2, 3, 7],
      [2, 5, 7],
      [3, 5, 7],
    ].flatMap((primes) =>
      [
        [1, 3, 4],
        [2, 3, 4],
        [3, 2, 4],
        [4, 3, 2],
        [2, 2, 2],
      ].map((exponents) =>
        oddProductEdition(
          primes.map((prime, i): Factor => [prime, exponents[i]]),
        ),
      ),
    ),
  ],
  solve(content, figure) {
    requireCondition(figure === undefined);
    if (content.endsWith(oddProductEnd)) {
      const { totals, multiplier } = inspectOddProduct(content);
      return oddProductAnswer(totals, multiplier);
    }
    const factors = readProduct(content);
    const value = valueOf(factors);
    const product = listDivisors(value)
      .filter((d) => new Set(primeFactors(d)).size === 1)
      .reduce((p, d) => p * BigInt(d), BigInt(1));
    let quotient = product;
    let k = 0;
    const base = BigInt(value);
    while (quotient % base === BigInt(0)) {
      quotient /= base;
      k++;
    }
    const totals = factors.map(([prime]): Factor => {
      let remaining = product;
      let exponent = 0;
      while (remaining % BigInt(prime) === BigInt(0)) {
        remaining /= BigInt(prime);
        exponent++;
      }
      return [prime, exponent];
    });
    return productAnswer(totals, k, quotient === BigInt(1));
  },
  methodEvidence(content) {
    if (content.endsWith(oddProductEnd)) {
      const { totals, missing, multiplier } = inspectOddProduct(content);
      return [
        [`$${factored(totals)}$`],
        [`$${missing.join(",")}$`],
        [`$${multiplier}$`, "최소"],
      ];
    }
    readProduct(content);
    return [["지수를 더한다", "$P="], ["각 지수는", "최댓값이다"], ["두 수는"]];
  },
};

export const m1LowerPrimeFactorization = [
  missingFromBothLists,
  productOfPrimePowerDivisors,
];
