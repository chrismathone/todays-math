import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "소인수분해";
const primePairs = [
  [2, 3],
  [2, 5],
  [3, 5],
  [3, 7],
  [5, 7],
] as const;
const integers = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, index) => first + index);

function occurrences(value: number, prime: number) {
  let count = 0;
  while (value % prime === 0) {
    value /= prime;
    count++;
  }
  return count;
}

function multiplesOfPowers(low: number, high: number, prime: number) {
  const counts = [];
  for (let power = prime; power <= high; power *= prime) {
    counts.push({
      power,
      count: Math.floor(high / power) - Math.floor((low - 1) / power),
    });
  }
  return counts;
}

const omittedFactorCases = integers(2, 16).flatMap((low) =>
  integers(low + 13, low + 30).flatMap((high) => {
    const candidates = integers(low, high).map((value) => ({
      value,
      twos: occurrences(value, 2),
      fives: occurrences(value, 5),
    }));
    const twos = multiplesOfPowers(low, high, 2);
    const fives = multiplesOfPowers(low, high, 5);
    const originalTwos = twos.reduce((sum, term) => sum + term.count, 0);
    const originalFives = fives.reduce((sum, term) => sum + term.count, 0);
    return candidates.flatMap((candidate) => {
      if (!candidate.twos || !candidate.fives) return [];
      const stillTwos = originalTwos - candidate.twos;
      const zeros = originalFives - candidate.fives;
      if (zeros < 1 || stillTwos <= zeros) return [];
      const twoMatches = candidates.filter(
        (item) => item.twos === candidate.twos,
      );
      const fiveMatches = candidates.filter(
        (item) => item.fives === candidate.fives,
      );
      if (
        twoMatches.filter((item) => item.fives === candidate.fives).length !==
          1 ||
        twoMatches.length < 3 ||
        fiveMatches.length < 3
      )
        return [];
      const [twoFirst, twoSecond] = twoMatches.filter(
        (item) => item !== candidate,
      );
      const [fiveFirst, fiveSecond] = fiveMatches.filter(
        (item) => item !== candidate,
      );
      const distractors = [
        twoFirst.value,
        twoSecond.value,
        fiveFirst.value,
        fiveSecond.value,
      ] as const;
      return [
        {
          low,
          high,
          twos,
          fives,
          originalTwos,
          originalFives,
          stillTwos,
          zeros,
          omittedTwos: candidate.twos,
          omittedFives: candidate.fives,
          answer: candidate.value,
          distractors,
        },
      ];
    });
  }),
);

export const M1_PRIME_FACTORIZATION_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "prime-factorization-composite-card-inventory",
    title: "카드 수와 소인수 개수를 비교해 한 종류의 카드 수 복원",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "곱의 소인수분해에서 반복된 소인수까지 세고 이를 카드 수와 비교해 합성수 카드의 수를 정한다. 합성수 카드를 구별한 뒤 남은 소인수로 한 종류의 카드 수를 정한다.",
    make(rng) {
      const [p, q] = pick(rng, primePairs);
      const onlyP = intBetween(rng, 2, 5);
      const mixed = intBetween(rng, 2, 3);
      const difference = intBetween(rng, 1, 2);
      const repeated = mixed + difference;
      const onlyQ = repeated + mixed + intBetween(rng, 1, 3);
      const firstExponent = onlyP + 2 * repeated + mixed;
      const secondExponent = onlyQ + mixed;
      const cards = onlyP + onlyQ + repeated + mixed;
      const instances = firstExponent + secondExponent;
      const composites = repeated + mixed;
      return {
        parameters: { p, q, cards, firstExponent, secondExponent, difference },
        stem: tex`카드 한 장에 적힌 수는 $${p}$, $${q}$, $${p}^{2}$, $${p}\times${q}$ 중 하나이다. 카드가 모두 $${cards}$장 있고, 적힌 수를 전부 곱한 결과의 소인수분해는 $${p}^{${firstExponent}}\times${q}^{${secondExponent}}$이다. $${p}^{2}$이 적힌 카드는 $${p}\times${q}$가 적힌 카드보다 $${difference}$장 더 많다. $${q}$만 적힌 카드는 몇 장인가?`,
        answer: onlyQ,
        distractors: [
          secondExponent,
          secondExponent - composites,
          secondExponent - repeated,
          mixed,
        ],
        solution: tex`소인수분해는 순서를 빼면 한 가지로 정해진다. 모든 카드에 적힌 수를 곱해 소인수분해하면 $${p}$가 $${firstExponent}$번, $${q}$가 $${secondExponent}$번 나타난다. 같은 소인수도 나타난 횟수만큼 세면 모두 $${firstExponent}+${secondExponent}=${instances}$번이다.

소수가 적힌 카드는 소인수 하나를, $${p}^{2}$ 또는 $${p}\times${q}$가 적힌 카드는 소인수 두 개를 보탠다. 모든 카드에서 한 개씩 센 $${cards}$개를 빼면 합성수가 적힌 카드 한 장마다 한 개씩 남는다. 따라서 합성수가 적힌 카드는 $${instances}-${cards}=${composites}$장이다. $${p}^{2}$이 적힌 카드가 $${difference}$장 더 많으므로 그 차를 빼고 반씩 나누면 $${p}\times${q}$가 적힌 카드는 $(${composites}-${difference})\div2=${mixed}$장이다.

소인수 $${q}$를 보태는 것은 $${q}$ 또는 $${p}\times${q}$가 적힌 카드이고, 두 종류 모두 한 장마다 $${q}$를 한 개씩 보탠다. 따라서 $${q}$만 적힌 카드는 $${secondExponent}-${mixed}=${onlyQ}$장이다.`,
      };
    },
    solve(stem) {
      const [cards, a, b, difference] = readNumbers(
        stem,
        /모두 \$(\d+)\$장.*소인수분해는 \$\d+\^\{(\d+)\}\\times\d+\^\{(\d+)\}\$이다.*카드보다 \$(\d+)\$장 더 많다/,
      );
      const answers = new Set<number>();
      for (let mixed = 0; mixed <= Math.min(a, b); mixed++) {
        const repeated = mixed + difference;
        const first = a - mixed - 2 * repeated;
        const second = b - mixed;
        if (
          first >= 0 &&
          second >= 0 &&
          first + second + repeated + mixed === cards
        )
          answers.add(second);
      }
      return answers.size === 1 ? [...answers][0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "prime-factorization-omitted-factor-from-trailing-zeros",
    title: "곱의 끝자리 0과 소인수 기록으로 빠진 수 복원",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "끝자리의 0이 소인수 2와 5를 짝지어 만든 수임을 이용한다. 원래 곱에서 각 소수의 거듭제곱의 배수를 센 뒤 두 소인수 기록을 함께 만족하는 빠진 수를 찾는다.",
    make(rng) {
      const {
        low,
        high,
        twos,
        fives,
        originalTwos,
        originalFives,
        stillTwos,
        zeros,
        omittedTwos,
        omittedFives,
        answer,
        distractors,
      } = pick(rng, omittedFactorCases);
      const base = 2 ** omittedTwos * 5 ** omittedFives;
      const multiples = integers(
        Math.ceil(low / base),
        Math.floor(high / base),
      ).map((multiple) => multiple * base);
      const counts = (terms: typeof twos) =>
        terms
          .map(({ power, count }) => `$${power}$의 배수가 $${count}$개`)
          .join(", ");
      const excluded = multiples
        .filter((value) => value !== answer)
        .map((value) => {
          const tooLarge =
            value % (2 * 2 ** omittedTwos) === 0
              ? 2 * 2 ** omittedTwos
              : 5 * 5 ** omittedFives;
          return `$${value}$는 $${tooLarge}$의 배수여서 제외한다.`;
        })
        .join(" ");
      return {
        parameters: { low, high, stillTwos, zeros },
        stem: tex`$${low}$부터 $${high}$까지의 자연수에서 한 수만 빼고 나머지를 모두 곱했다. 곱을 소인수분해했을 때 $2$의 지수는 $${stillTwos}$이다. 이 곱을 십진법으로 나타내니 일의 자리부터 왼쪽으로 연속해서 나타나는 $0$이 정확히 $${zeros}$개이다. 뺀 수를 구하시오.`,
        answer,
        distractors,
        solution: tex`곱에서 끝에 붙는 $0$ 한 개는 $10=2\times5$ 한 쌍에서 생긴다. 남은 수들의 곱에는 $2$가 $${stillTwos}$개 들어 있어 끝의 $0$ 개수인 $${zeros}$보다 많다. 따라서 짝을 이루고 남는 것은 $2$이고, 남은 곱의 소인수 $5$는 정확히 $${zeros}$개이다.

처음 범위의 수를 모두 곱하면 $2$의 배수마다 소인수 $2$가 하나씩 있고, $4$의 배수마다 두 번째 $2$가, $8$의 배수마다 세 번째 $2$가 더 있다. 범위 안에는 ${counts(twos)}이므로, 처음 곱의 $2$의 지수는 $${twos.map(({ count }) => count).join("+")}=${originalTwos}$이다. $5$의 배수에서 하나씩 세고 $25$의 배수에서 하나씩 더 센다. 범위 안에는 ${counts(fives)}이므로 처음 곱의 $5$의 지수는 $${fives.map(({ count }) => count).join("+")}=${originalFives}$이다.

뺀 수의 소인수 $2$는 $${originalTwos}-${stillTwos}=${omittedTwos}$개, $5$는 $${originalFives}-${zeros}=${omittedFives}$개이다. 따라서 뺀 수는 $2^{${omittedTwos}}\times5^{${omittedFives}}=${base}$의 배수이다. 범위 안의 후보는 $${multiples.join(",")}$이다. ${excluded} $${answer}$는 $2$와 $5$의 지수가 모두 맞으므로 뺀 수이다.`,
      };
    },
    solve(stem, choices) {
      const [low, high, stillTwos, zeros] = readNumbers(
        stem,
        /\$(\d+)\$부터 \$(\d+)\$까지의 자연수.*\$2\$의 지수는 \$(\d+)\$이다.*정확히 \$(\d+)\$개/,
      );
      const matches = choices.filter((excluded) => {
        if (excluded < low || excluded > high) return false;
        let twos = 0;
        let fives = 0;
        for (let value = low; value <= high; value++) {
          if (value === excluded) continue;
          twos += occurrences(value, 2);
          fives += occurrences(value, 5);
        }
        return twos === stillTwos && Math.min(twos, fives) === zeros;
      });
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
];
