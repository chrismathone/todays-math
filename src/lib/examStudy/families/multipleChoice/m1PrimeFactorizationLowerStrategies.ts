import { intBetween, pick } from "@/lib/elementary/rng";
import { pickDistinct } from "@/lib/middle/m1Shared";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "소인수분해";
const primePairs = [
  [2, 3],
  [2, 5],
  [2, 7],
  [3, 5],
  [3, 7],
] as const;
const boosts = [
  [2, 3],
  [3, 2],
  [2, 5],
  [5, 2],
  [3, 4],
  [4, 3],
  [3, 5],
  [5, 3],
  [4, 5],
  [5, 4],
] as const;
const primes = [2, 3, 5, 7] as const;

function factors(powers: readonly number[]) {
  return primes
    .map((prime, i) =>
      powers[i] === 1 ? `${prime}` : `${prime}^{${powers[i]}}`,
    )
    .join(tex`\times`);
}

export const M1_PRIME_FACTORIZATION_LOWER_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "divisor-growth-equality-recovers-prime-exponents",
    title: "같게 늘어난 약수의 개수에서 소인수 지수 복원",
    grade: "중1",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "각 곱셈으로 추가되는 약수를 새로 허용된 지수별로 묶는다. 두 증가량이 같다는 조건에서 원래 약수를 만드는 지수 선택지의 비를 역으로 구한다.",
    make(rng) {
      const [p, q] = pick(rng, primePairs);
      const [u, v] = pick(rng, boosts);
      const scale = intBetween(rng, 2, 6);
      const pChoices = u * scale;
      const qChoices = v * scale;
      const a = pChoices - 1;
      const b = qChoices - 1;
      const sum = a + b;
      const answer = pChoices * qChoices;
      return {
        parameters: { p, q, u, v, sum },
        stem: tex`자연수 $N=${p}^a\times${q}^b$에서 $a$와 $b$는 자연수이고 $a+b=${sum}$이다. $N$에 $${p}^{${u}}$을 곱한 수와 $N$에 $${q}^{${v}}$을 곱한 수의 약수의 개수가 같다. $N$의 약수는 모두 몇 개인가?`,
        answer,
        distractors: [
          a * b,
          a + b + 1,
          (pChoices + u) * qChoices,
          (pChoices + u) * (qChoices + v),
        ],
        solution: tex`$N$의 약수를 만들 때 소인수 $${p}$의 지수는 $0$부터 $a$까지 $a+1$가지이고, 소인수 $${q}$의 지수는 $0$부터 $b$까지 $b+1$가지이다.

$N$에 $${p}^{${u}}$을 곱하면 $${p}$의 지수 선택지가 $${u}$개 늘어난다. 새로 쓸 수 있는 지수마다 $${q}$의 지수를 $b+1$가지로 고르므로 약수가 $${u}(b+1)$개 더 생긴다. $N$에 $${q}^{${v}}$을 곱하면 같은 방법으로 약수가 $${v}(a+1)$개 더 생긴다. 두 수의 약수 개수에서 원래 $N$의 약수 개수를 각각 빼면 증가량도 같다. 따라서 $${u}(b+1)=${v}(a+1)$이고 $(a+1):(b+1)=${u}:${v}$이다.

$(a+1)+(b+1)=${sum}+2=${sum + 2}$이므로 비의 한 단위는 $${sum + 2}\div(${u}+${v})=${scale}$이다. 따라서 $a+1=${pChoices}$, $b+1=${qChoices}$이다. 두 지수의 선택이 각각 하나의 약수를 정하므로 $N$의 약수는 $${pChoices}\times${qChoices}=${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [p, q, sum, firstBase, u, secondBase, v] = readNumbers(
        stem,
        /\$N=(\d+)\^a\\times(\d+)\^b\$에서 .*\$a\+b=(\d+)\$이다\. \$N\$에 \$(\d+)\^\{(\d+)\}\$[을를] 곱한 수와 \$N\$에 \$(\d+)\^\{(\d+)\}\$[을를] 곱한 수의 약수의 개수가 같다/,
      );
      if (firstBase !== p || secondBase !== q || p === q) return NaN;
      const counts = [];
      for (let a = 1; a < sum; a++) {
        const b = sum - a;
        if ((a + u + 1) * (b + 1) === (a + 1) * (b + v + 1))
          counts.push((a + 1) * (b + 1));
      }
      return counts.length === 1 ? counts[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "minimum-prime-factor-swaps-to-equalize",
    title: "소인수 한 개씩을 교환하여 두 수를 같게 하기",
    grade: "중1",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "교환해도 각 소인수의 전체 개수는 유지되므로 두 수가 같을 때의 지수를 먼저 정한다. 한 번의 교환으로 줄일 수 있는 초과분을 살펴 최소 횟수를 판단한다.",
    make(rng) {
      const big = intBetween(rng, 3, 5);
      const small = intBetween(rng, 1, 3);
      const total = big + small;
      const firstDeficit = intBetween(rng, 1, total - 1);
      const differences = pickDistinct(
        rng,
        [big, small, -firstDeficit, firstDeficit - total],
        primes.length,
      );
      const target = differences.map(
        (difference) => Math.abs(difference) + intBetween(rng, 1, 3),
      );
      const a = target.map((exponent, i) => exponent + differences[i]);
      const b = target.map((exponent, i) => exponent - differences[i]);
      const excess = differences.flatMap((difference, i) =>
        difference > 0 ? [`$${primes[i]}$ ${difference}개`] : [],
      );
      const deficit = differences.flatMap((difference, i) =>
        difference < 0 ? [`$${primes[i]}$ ${-difference}개`] : [],
      );
      return {
        parameters: { a, b },
        stem: tex`두 자연수 $A=${factors(a)}$, $B=${factors(b)}$가 있다. 한 번의 교환에서는 $A$에서 소인수 한 개를, $B$에서도 소인수 한 개를 골라 각각 나눈 뒤, 상대에게서 받은 소인수를 곱한다. 여러 번 곱해진 같은 소인수도 한 개씩 고른다. 이 교환을 반복하여 두 수를 같게 만드는 데 필요한 최소 횟수는?`,
        answer: total,
        distractors: [2, Math.max(big, small), 2 * total, 4 * total],
        solution: tex`두 수에서 소인수를 하나씩 바꾸어도 두 수를 합쳐 센 각 소인수의 개수는 그대로이다. 두 수가 같아지면 각 소수의 지수도 같아져야 하므로, 두 수의 지수를 더한 값의 절반이 각각의 목표 지수이다. 따라서 목표는 두 수 모두 $${factors(target)}$이다.

처음 $A$를 목표와 비교하면 ${excess.join(", ")}가 더 있고 ${deficit.join(", ")}가 부족하다. 한 번 교환에서 $A$가 내주는 소인수는 하나뿐이므로 초과분을 한 번에 한 개보다 많이 줄일 수 없다. 따라서 적어도 $${big}+${small}=${total}$번 교환해야 한다.

$A$에 남는 소인수 하나와 부족한 소인수 하나를 고르면, 두 수의 소인수 전체 개수가 유지되므로 $B$에는 반대로 앞 소인수가 부족하고 뒤 소인수가 남아 있다. 이 둘을 바꾸면 $A$와 $B$가 모두 목표에 한 개씩 가까워진다. 매번 이 방법으로 바꾸면 $${total}$번에 초과분과 부족분이 모두 없어지므로 최소 횟수는 $${total}$번이다.`,
      };
    },
    solve(stem) {
      const fields =
        /\$A=2(?:\^\{(\d+)\})?\\times3(?:\^\{(\d+)\})?\\times5(?:\^\{(\d+)\})?\\times7(?:\^\{(\d+)\})?\$, \$B=2(?:\^\{(\d+)\})?\\times3(?:\^\{(\d+)\})?\\times5(?:\^\{(\d+)\})?\\times7(?:\^\{(\d+)\})?\$/.exec(
          stem,
        );
      if (!fields) return NaN;
      const [a2, a3, a5, a7, b2, b3, b5, b7] = fields
        .slice(1)
        .map((power) => Number(power ?? 1));
      const a = [a2, a3, a5, a7];
      const b = [b2, b3, b5, b7];
      const difference = a.map((exponent, i) => exponent - b[i]);
      if (
        difference.some((value) => value % 2) ||
        difference.reduce((total, value) => total + value, 0) !== 0
      )
        return NaN;
      return (
        difference.reduce((total, value) => total + Math.abs(value), 0) / 4
      );
    },
  }),
];
