import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "지수법칙";
const tex = String.raw;
const primePairs = [
  [2, 3],
  [2, 5],
  [2, 7],
  [3, 5],
  [3, 7],
] as const;
const exponents = [2, 3, 4, 5, 6, 7, 8, 9, 10];

export const M2_EXPONENT_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "least-multiplier-for-perfect-power",
    title: "두 소인수의 지수를 맞춰 거듭제곱을 만드는 최소 곱수",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "두 밑을 소인수분해하고, 거듭제곱의 지수가 모두 같은 수의 배수여야 한다는 조건으로 필요한 인수를 고른다.",
    make(rng) {
      const [p, q] = pick(rng, primePairs);
      const order = intBetween(rng, 3, 4);
      const a = pick(rng, exponents);
      const b = pick(
        rng,
        exponents.filter(
          (e) => (2 * a + e) % order !== 0 && (a + 2 * e) % order !== 0,
        ),
      );
      const left = p ** 2 * q;
      const right = p * q ** 2;
      const pCount = 2 * a + b;
      const qCount = a + 2 * b;
      const pNeeded = order - (pCount % order);
      const qNeeded = order - (qCount % order);
      const answer = p ** pNeeded * q ** qNeeded;
      const pTarget = pCount + pNeeded;
      const qTarget = qCount + qNeeded;
      const pRoot = pTarget / order;
      const qRoot = qTarget / order;
      return {
        parameters: { left, right, a, b, order },
        stem: tex`$${left}^{${a}}\times${right}^{${b}}\times m$이 어떤 자연수의 $${order}$제곱이 되도록 하는 가장 작은 자연수 $m$의 값은?`,
        answer,
        distractors: [answer / p, answer / q, answer * p, answer * p ** order],
        solution: tex`두 밑을 소인수분해하면 $${left}=${p}^2\times${q}$, $${right}=${p}\times${q}^2$이다. 거듭제곱할 때 지수를 곱하고 같은 밑을 곱할 때 지수를 더하므로 $${p}$의 지수는 $2\times${a}+${b}=${pCount}$, $${q}$의 지수는 $${a}+2\times${b}=${qCount}$이다. 따라서 $m$을 곱하기 전의 수는 $${p}^{${pCount}}\times${q}^{${qCount}}$이다.

같은 수를 $${order}$번 곱하면 그 수에 들어 있는 각 소인수의 지수는 $${order}$배가 된다. 따라서 곱한 결과에서 각 소인수의 지수는 모두 $${order}$의 배수여야 한다. $${pCount}$보다 큰 가장 작은 $${order}$의 배수는 $${pTarget}$이므로 인수 $${p}$가 $${pTarget}-${pCount}=${pNeeded}$개 필요하다. 같은 방법으로 $${q}$는 $${qTarget}-${qCount}=${qNeeded}$개 필요하다.

그러므로 가능한 모든 $m$은 $${p}^{${pNeeded}}\times${q}^{${qNeeded}}$의 배수이다. 이 수를 곱하면 $${p}^{${pTarget}}\times${q}^{${qTarget}}=(${p}^{${pRoot}}\times${q}^{${qRoot}})^{${order}}$가 되어 조건을 만족한다. 따라서 가장 작은 $m$은 $${p}^{${pNeeded}}\times${q}^{${qNeeded}}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [left, a, right, b, order] = readNumbers(
        stem,
        /\$(\d+)\^\{(\d+)\}\\times(\d+)\^\{(\d+)\}\\times m\$.*\$(\d+)\$제곱/,
      );
      let product = BigInt(left) ** BigInt(a) * BigInt(right) ** BigInt(b);
      let multiplier = 1;
      const zero = BigInt(0);
      // Strip complete groups from the actual integer, then fill any remainder.
      for (let factor = 2; factor <= Math.max(left, right); factor++) {
        const prime = BigInt(factor);
        const group = prime ** BigInt(order);
        while (product % group === zero) product /= group;
        let remainder = 0;
        while (product % prime === zero) {
          product /= prime;
          remainder++;
        }
        if (remainder) multiplier *= factor ** (order - remainder);
      }
      return multiplier;
    },
  }),
  nativeNumericChoice({
    key: "term-count-from-shifted-power-sums",
    title: "거듭제곱의 합을 한 칸 옮겨 항의 개수 복원하기",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "같은 밑을 곱하면 각 항의 지수가 하나씩 커짐을 이용하여 두 합에서 공통 항을 지우고 마지막 지수를 찾는다.",
    make(rng) {
      const base = intBetween(rng, 3, 7);
      const start = intBetween(rng, 4, 12);
      const answer = intBetween(rng, 5, 14);
      const target = start + answer;
      const end = target - 1;
      return {
        parameters: { base, start, target },
        stem: tex`$S=${base}^{${start}}+${base}^{${start + 1}}+\cdots+${base}^n$이다. $S$에는 첫 항부터 마지막 항까지 지수가 $1$씩 커지는 거듭제곱이 각각 한 번씩 들어 있다. $${base - 1}S+${base}^{${start}}=${base}^{${target}}$일 때, $S$에 들어 있는 거듭제곱은 모두 몇 개인가?`,
        answer,
        distractors: [answer - 1, answer + 1, end, target],
        solution: tex`$S$의 각 항에 $${base}$를 곱하면 밑은 그대로이고 지수에 $1$이 더해진다. 따라서 $${base}S=${base}^{${start + 1}}+${base}^{${start + 2}}+\cdots+${base}^{n+1}$이다. 이 식에서 $S$를 빼면 지수가 $${start + 1}$부터 $n$까지인 항은 서로 지워지고, $${base}S-S=${base}^{n+1}-${base}^{${start}}$가 된다.

이에 따라 $${base - 1}S+${base}^{${start}}=${base}^{n+1}$이다. 주어진 값이 $${base}^{${target}}$이고 밑 $${base}$는 $1$보다 크므로 지수는 $n+1=${target}$, 즉 $n=${end}$이다. 처음 지수가 $${start}$이고 마지막 지수가 $${end}$이므로 양 끝을 모두 포함하여 세면 항은 $${end}-${start}+1=${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [base, start, coefficient, target] = readNumbers(
        stem,
        /^\$S=(\d+)\^\{(\d+)\}.*\$(\d+)S\+\d+\^\{\d+\}=\d+\^\{(\d+)\}\$/,
      );
      const b = BigInt(base);
      const required = b ** BigInt(target);
      const first = b ** BigInt(start);
      let sum = BigInt(0);
      for (let exponent = start; exponent <= target; exponent++) {
        sum += b ** BigInt(exponent);
        if (BigInt(coefficient) * sum + first === required)
          return exponent - start + 1;
      }
      return NaN;
    },
  }),
];
