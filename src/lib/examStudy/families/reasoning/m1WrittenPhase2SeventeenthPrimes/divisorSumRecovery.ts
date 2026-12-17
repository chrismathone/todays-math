import { list, mark, medium, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

const prompt =
  /서로 다른 두 소수 \$p,q\$에 대해 자연수 \$N=p\^2q\$가 있다\. \$p\$는 \$([0-9]+)\$ 이하이다\. \$1\$과 \$N\$을 포함한 \$N\$의 모든 약수를 더하면 \$([0-9]+)\$이다\. 가능한 \$N\$을 모두 구하고, 소인수분해를 이용해 빠진 경우가 없는 이유를 설명하시오\./u;

function smallDivisor(value: number) {
  for (let d = 2; d * d <= value; d++) {
    if (value % d === 0) return d;
  }
}

function prime(value: number) {
  return value >= 2 && smallDivisor(value) === undefined;
}

const primeRange = (max: number) =>
  Array.from({ length: max - 1 }, (_, i) => i + 2).filter(prime);

function checkPage(content: string, figure?: Record<string, unknown>) {
  const [max, sum] = read(content, figure, prompt).map(Number);
  const pChoices = primeRange(max);
  const possible = [];
  for (const p of pChoices) {
    // Every candidate q is smaller than N, which appears in the sum.
    for (let q = 2; q < sum; q++) {
      if (p === q || !prime(q)) continue;
      const n = p * p * q;
      const square = p * p;
      if (1 + p + square + q + p * q + n === sum) possible.push(n);
    }
  }
  return { pChoices, sum, possible: possible.sort((a, b) => a - b) };
}

function sumCase(max: number, sum: number): ReasoningCase {
  const pChoices = primeRange(max);
  const rows = pChoices.map((p) => {
    const firstSum = 1 + p + p * p;
    const q = sum / firstSum - 1;
    const givenP = `$p=${p}$이면 $1+p+p^2=${firstSum}$이다.`;
    if (!Number.isInteger(q))
      return {
        text: `${givenP} 주어진 합을 $${firstSum}$으로 나누면 나머지가 남아 제외한다.`,
      };
    if (p === q)
      return { text: `${givenP} $q=${q}$이면 두 소수가 같아져 제외한다.` };
    const divisor = smallDivisor(q);
    if (divisor)
      return {
        text: `${givenP} $q=${q}=${divisor}\\times${q / divisor}$이므로 소수가 아니어서 제외한다.`,
      };
    if (q < 2)
      return { text: `${givenP} $q=${q}$는 소수가 아니어서 제외한다.` };
    const n = p * p * q;
    const trialPrimes = primeRange(Math.floor(Math.sqrt(q)));
    const proof = trialPrimes.length
      ? `제곱이 $${q}$ 이하인 소수 ${list(trialPrimes)}으로 나누어떨어지지 않아 소수이다.`
      : "가장 작은 소수의 제곱인 $4$보다 작으므로 소수이다.";
    return {
      n,
      text: `${givenP} 여기서 얻은 $q=${q}$는 $p$와 다르다. 이 수는 ${proof} 따라서 $N=${p}^2\\times${q}=${n}$이다.`,
    };
  });
  const possible = rows
    .flatMap(({ n }) => (n === undefined ? [] : [n]))
    .sort((a, b) => a - b);
  const answer = list(possible);
  return {
    parameters: { max, sum },
    branch: possible.length === 1 ? "가능한 수 한 개" : "가능한 수 여러 개",
    content: `서로 다른 두 소수 $p,q$에 대해 자연수 $N=p^2q$가 있다. $p$는 $${max}$ 이하이다. $1$과 $N$을 포함한 $N$의 모든 약수를 더하면 $${sum}$이다. 가능한 $N$을 모두 구하고, 소인수분해를 이용해 빠진 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      "약수를 소인수 $q$가 없는 쪽과 있는 쪽으로 나눈다. 없는 쪽에서는 $p$를 곱하지 않거나 한 번 또는 두 번 곱할 수 있으므로 $1,p,p^2$가 나온다. 있는 쪽은 이 세 수에 각각 $q$를 곱한 $q,pq,p^2q$이다. 서로 다른 두 소수의 지수를 이렇게 고르면 같은 약수가 반복되지 않는다.",
      `첫 묶음의 합은 $1+p+p^2$이고, 둘째 묶음의 합은 첫 묶음의 $q$배이다. 따라서 $(1+p+p^2)(1+q)=${sum}$이다. $p$가 정해지면 $${sum}$이 $1+p+p^2$로 나누어떨어져야 하며, 그 몫에서 $1$을 빼면 $q$가 정해진다.`,
      `$p$는 $${max}$ 이하인 소수이므로 가능한 값은 ${list(pChoices)}이다.`,
      rows.map(({ text }) => text).join(" "),
      `각각의 $p$에서 얻은 $q$가 서로 다른 소수 조건을 만족하면 여섯 약수의 합도 주어진 값과 같다. 가능한 $p$를 모두 확인했으므로 조건을 만족하는 $N$은 ${answer}이다.`,
    ],
    methods: [
      mark(
        "소인수 지수의 선택으로 여섯 약수를 빠짐없이 만들고 $1,p,p^2$의 묶음과 각각에 $q$를 곱한 묶음으로 나누었다.",
        "각 소인수의 지수 범위를 설명했거나 여섯 약수 중 일부를 바르게 나타냈다.",
        "여섯 약수를 한꺼번에 나열하고 같은 약수가 두 번 들어가지 않음을 설명했다.",
        "약수의 개수를 더하거나 $1$과 $N$을 합에서 뺐다.",
      ),
      mark(
        `$(1+p+p^2)(1+q)=${sum}$임을 이용해 가능한 $p$마다 $q$를 정하거나 정수 몫이 나오지 않음을 확인했다.`,
        "약수의 합을 곱으로 바꾸거나 $p$ 후보 중 일부에서 $q$를 구했다.",
        "각 $p$를 고정하여 여섯 약수의 합이 주어진 값이 되는 $q$를 구했다.",
        "약수의 합을 $N$의 값으로 보았다.",
      ),
      mark(
        `$p$의 후보 ${list(pChoices)}을 모두 확인하고 $q$가 $p$와 다른 소수인 경우만 남겨 가능한 $N$을 모두 구했다.`,
        "구한 $q$ 하나 이상에서 소수 여부 또는 $p$와 다른지를 확인했다.",
        "각 $p$에서 나올 수 있는 자연수 $q$ 후보를 직접 소인수로 검사하고 곱을 확인했다.",
        "자연수인 $q$를 모두 소수로 보거나 $p=q$를 허용했다.",
      ),
    ],
  };
}

export const divisorSumRecovery = medium({
  id: "reasoning-m1-phase2-divisor-sum-recovery",
  section: "소인수분해",
  directSelectionOnly: true,
  prerequisites: ["m1-01-02-c4", "m1-01-01-c1"],
  title: "약수의 합에서 소인수 되찾기",
  insight:
    "한 소인수의 포함 여부로 약수를 나누면 두 목록이 같은 배율로 대응한다. 작은 범위에 있는 소수를 먼저 고르고 약수 합의 몫으로 나머지 소수를 결정한다.",
  cases: [
    sumCase(7, 93),
    sumCase(11, 546),
    sumCase(7, 728),
    sumCase(11, 1274),
    sumCase(7, 2184),
    sumCase(11, 1596),
    sumCase(11, 399),
    sumCase(11, 3534),
  ],
  solve(content, figure) {
    return list(checkPage(content, figure).possible);
  },
  methodEvidence(content, figure) {
    const { pChoices, sum } = checkPage(content, figure);
    return [["$1,p,p^2$"], [`$(1+p+p^2)(1+q)=${sum}$`], [list(pChoices)]];
  },
});
