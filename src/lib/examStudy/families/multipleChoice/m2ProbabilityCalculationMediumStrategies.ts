import { simplify } from "@/lib/elementary/math";
import { pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "확률의 계산";
const integers = (low: number, high: number) =>
  Array.from({ length: high - low + 1 }, (_, index) => low + index);

const recoveryCases = integers(9, 21).flatMap((size) => {
  const counts = integers(1, size - 1);
  const pairs = counts.flatMap((a) =>
    counts.filter((b) => a !== b).map((b) => [a, b]),
  );
  return pairs.flatMap(([a, b]) => {
    const both = a * b;
    const neither = (size - a) * (size - b);
    const firstOnly = a * (size - b);
    const secondOnly = b * (size - a);
    const distractors = [
      secondOnly,
      firstOnly + secondOnly,
      both,
      neither,
    ] as const;
    const alternatives = pairs.filter(
      ([c, d]) => c < d === a < b && c * (size - d) !== firstOnly,
    );
    if (
      new Set([firstOnly, ...distractors]).size !== 5 ||
      !alternatives.some(([c, d]) => c * d === both) ||
      !alternatives.some(([c, d]) => (size - c) * (size - d) === neither)
    )
      return [];
    return [{ size, a, b, both, neither, firstOnly, distractors }];
  });
});

function ticketsAtSum(size: number, sum: number) {
  return Math.min(size, sum - 1) - Math.max(1, sum - size) + 1;
}

function ticketCounts(size: number, lower: number, upper: number) {
  const sums = integers(lower, upper);
  const each = sums.map((sum) => ticketsAtSum(size, sum));
  const total = each.reduce((result, count) => result + count, 0);
  const equalValues = sums.filter((sum) => sum % 2 === 0).map((sum) => sum / 2);
  const wins = (total - equalValues.length) / 2;
  return { each, total, equalValues, wins };
}

const sumOfReduced = (numerator: number, denominator: number) => {
  const [top, bottom] = simplify(numerator, denominator);
  return top + bottom;
};

const ticketCases = integers(6, 14).flatMap((size) =>
  integers(3, 2 * size - 3).flatMap((lower) =>
    integers(lower + 2, Math.min(lower + 5, 2 * size - 1)).flatMap((upper) => {
      const counts = ticketCounts(size, lower, upper);
      const strictUpper = ticketCounts(size, lower, upper - 1);
      const openLower = ticketCounts(size, 2, upper);
      const answer = sumOfReduced(counts.wins, counts.total);
      const distractors = [
        3,
        sumOfReduced(counts.wins, size * size),
        sumOfReduced(counts.wins + counts.equalValues.length, counts.total),
        sumOfReduced(strictUpper.wins, strictUpper.total),
      ] as const;
      if (
        new Set([answer, ...distractors]).size !== 5 ||
        counts.wins * openLower.total === counts.total * openLower.wins
      )
        return [];
      return [{ size, lower, upper, ...counts, answer, distractors }];
    }),
  ),
);

export const M2_PROBABILITY_CALCULATION_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "probability-recover-card-counts-from-both-and-neither",
    title: "둘 다 별일 확률과 둘 다 별이 아닐 확률로 카드 수 복원",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "두 독립 추첨의 공동 성공과 공동 실패 개수를 연결해 별 카드 수의 곱과 합을 복원하고, 순서가 지정된 사건의 확률을 구한다.",
    make(rng) {
      const { size, a, b, both, neither, firstOnly, distractors } = pick(
        rng,
        recoveryCases,
      );
      const total = size * size;
      const sum = a + b;
      const order = a < b ? "적다" : "많다";
      const split = integers(1, size - 1).flatMap((left) => {
        if (both % left !== 0) return [];
        const right = both / left;
        return right < size && (a < b ? left < right : left > right)
          ? [`(${left},${right})`]
          : [];
      });
      return {
        parameters: { size, both, neither, order },
        stem: tex`첫째 상자와 둘째 상자에 각각 카드가 $${size}$장 있다. 카드에는 별이 그려져 있거나 아무 표시가 없다. 첫째 상자의 별 카드 수는 둘째 상자보다 ${order}. 각 상자에서 카드 한 장씩을 뽑는다. 두 추첨의 결과는 서로 영향을 주지 않고, 같은 상자 안의 카드는 각각 뽑힐 가능성이 같다. 두 장 모두 별 카드일 확률은 $\dfrac{${both}}{${total}}$이고, 두 장 모두 표시가 없는 카드일 확률은 $\dfrac{${neither}}{${total}}$이다. 첫째에서만 별 카드가 나올 확률이 $\dfrac{k}{${total}}$일 때, $k$를 구하시오.`,
        answer: firstOnly,
        distractors,
        solution: tex`첫째와 둘째에서 뽑은 카드의 쌍은 모두 $${size}\times${size}=${total}$가지이고 각 쌍이 나올 가능성은 같다. 두 상자의 별 카드 수를 각각 $a$, $b$라 하면 두 장 모두 별 카드인 쌍은 $ab$가지이다. 따라서 $ab=${both}$이다.

두 장 모두 표시가 없는 쌍은 $(${size}-a)(${size}-b)$가지이므로 $(${size}-a)(${size}-b)=${neither}$이다. 왼쪽을 전개하면 $${total}-${size}(a+b)+ab$이다. 앞에서 구한 $ab$의 값을 대입하면 $${size}(a+b)=${total}+${both}-${neither}=${size * sum}$이므로 $a+b=${sum}$이다.

두 사건의 확률이 모두 $0$보다 크므로 $a$, $b$는 각각 $1$ 이상 $${size - 1}$ 이하이다. 곱이 $${both}$이고 첫째 상자의 별 카드 수가 둘째보다 ${a < b ? "적은" : "많은"} 순서쌍은 $${split.join(", ")}$이다. 이 중 합이 $${sum}$인 순서쌍은 $(${a},${b})$뿐이다. 첫째에서만 별 카드가 나오는 쌍은 첫째의 별 카드 $${a}$장과 둘째의 표시 없는 카드 $${size}-${b}=${size - b}$장을 짝지은 $${a}\times${size - b}=${firstOnly}$가지이다. 따라서 확률은 $\dfrac{${firstOnly}}{${total}}$이고 $k=${firstOnly}$이다.`,
      };
    },
    solve(stem) {
      const [size, both, firstDen, neither, secondDen, finalDen] = readNumbers(
        stem,
        /각각 카드가 \$(\d+)\$장.*별 카드일 확률은 \$\\dfrac\{(\d+)\}\{(\d+)\}\$이고, 두 장 모두 표시가 없는 카드일 확률은 \$\\dfrac\{(\d+)\}\{(\d+)\}\$.*확률이 \$\\dfrac\{k\}\{(\d+)\}/,
      );
      if (
        ![firstDen, secondDen, finalDen].every(
          (denominator) => denominator === size * size,
        ) ||
        size < 9 ||
        size > 21
      )
        return NaN;
      const fewer = /둘째 상자보다 적다/.test(stem);
      if (!fewer && !/둘째 상자보다 많다/.test(stem)) return NaN;
      const valid = [];
      const cards = integers(1, size);
      for (const a of cards) {
        for (const b of cards) {
          if (a === b || a < b !== fewer) continue;
          const counts = [0, 0, 0, 0];
          for (const x of cards)
            for (const y of cards)
              counts[Number(x <= a) * 2 + Number(y <= b)]++;
          if (counts[3] === both && counts[0] === neither)
            valid.push(counts[2]);
        }
      }
      return valid.length === 1 ? valid[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "probability-symmetric-tickets-within-sum-range",
    title: "합의 범위로 만든 번호표에서 두 수를 바꾸어 당첨 확률 구하기",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "추첨 대상이 되는 번호표부터 세고, 두 수를 바꾼 번호표와 짝지어 같은 수가 적힌 표를 제외한 나머지를 두 방향으로 나눈다.",
    make(rng) {
      const {
        size,
        lower,
        upper,
        each,
        total,
        equalValues,
        wins,
        answer,
        distractors,
      } = pick(rng, ticketCases);
      const [numerator, denominator] = simplify(wins, total);
      const compared = total - equalValues.length;
      return {
        parameters: { size, lower, upper },
        stem: tex`번호표 한 장에는 빨간 수 하나와 파란 수 하나를 적는다. 두 수는 각각 $1$부터 $${size}$까지의 자연수이다. 두 수의 합이 $${lower}$ 이상 $${upper}$ 이하인 모든 조합에 대해 번호표를 한 장씩 만든다. 두 수가 같아도 만들며, 빨간 수와 파란 수를 바꾸면 두 수가 서로 다를 때 다른 번호표가 된다. 이렇게 만든 번호표만 넣고 각 번호표가 뽑힐 가능성이 같도록 한 장을 뽑는다. 빨간 수가 파란 수보다 클 확률을 기약분수로 나타내었을 때 분자와 분모의 합을 구하시오.`,
        answer,
        distractors,
        solution: tex`두 수의 합이 $s$일 때 빨간 수를 $r$이라 하면 파란 수는 $s-r$이다. 두 수가 모두 $1$ 이상 $${size}$ 이하이므로 $r$은 $1$ 이상 $${size}$ 이하이면서 $s-${size}$ 이상 $s-1$ 이하인 정수이다. 이 범위에 드는 정수마다 번호표가 한 장씩 생긴다. 합이 $${lower}$부터 $${upper}$까지일 때 번호표 수는 차례로 $${each.join(", ")}$장이므로 전체는 $${each.join("+")}=${total}$장이다.

두 수가 같은 번호표에서 합은 같은 수의 두 배이다. 합의 범위에 맞는 두 수의 공통값은 $${equalValues.join(", ")}$이므로 두 수가 같은 번호표는 $${equalValues.length}$장이다. 나머지 $${total}-${equalValues.length}=${compared}$장에서는 빨간 수와 파란 수를 바꾸어도 합이 같다. 따라서 빨간 수가 더 큰 번호표 하나에 파란 수가 더 큰 번호표 하나가 정확히 대응한다. 빨간 수가 더 큰 번호표는 $${compared}\div2=${wins}$장이다.

확률은 $\dfrac{${wins}}{${total}}$이고, 기약분수로 나타내면 $\dfrac{${numerator}}{${denominator}}$이다. 그러므로 분자와 분모의 합은 $${numerator}+${denominator}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [size, lower, upper] = readNumbers(
        stem,
        /두 수는 각각 \$1\$부터 \$(\d+)\$까지.*합이 \$(\d+)\$ 이상 \$(\d+)\$ 이하/,
      );
      if (
        size < 6 ||
        size > 14 ||
        lower < 2 ||
        upper > 2 * size ||
        lower > upper
      )
        return NaN;
      let total = 0;
      let wins = 0;
      for (const red of integers(1, size))
        for (const blue of integers(1, size))
          if (lower <= red + blue && red + blue <= upper) {
            total++;
            if (red > blue) wins++;
          }
      return sumOfReduced(wins, total);
    },
  }),
];
