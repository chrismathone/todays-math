import { simplify } from "@/lib/elementary/math";
import { intBetween } from "@/lib/elementary/rng";
import { pickDistinct, shuffle } from "@/lib/middle/m1Shared";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "정수와 유리수";
const tex = String.raw;
const integers = Array.from({ length: 14 }, (_, i) => i + 1);

export const M1_INTEGER_RATIONAL_LOWER_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "hidden-sign-count-from-absolute-value-record",
    title: "절댓값 기록에서 음의 정수 카드 세기",
    grade: "중1",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "서로 다른 두 수의 절댓값이 같으면 두 수의 부호가 반대이다. 절댓값의 중복으로 음수인 분수의 수를 정하고 음의 정수의 수를 복원한다.",
    make(rng) {
      const denominator = intBetween(rng, 3, 8);
      const fractionPairs = intBetween(rng, 2, 3);
      const integerPairs = intBetween(rng, 1, 2);
      const negativeIntegers = intBetween(rng, 3, 4);
      const negativeCount = negativeIntegers + fractionPairs;
      const [printedInteger, ...otherIntegers] = pickDistinct(
        rng,
        integers,
        integerPairs + 4,
      );
      const fractionNumerators = pickDistinct(
        rng,
        Array.from({ length: 3 * denominator }, (_, i) => i + 1).filter(
          (n) => n % denominator !== 0,
        ),
        fractionPairs + 1,
      );
      const fraction = (numerator: number) =>
        tex`\dfrac{${numerator}}{${denominator}}`;
      const integerMagnitudes = [
        fraction(printedInteger * denominator),
        ...otherIntegers.map(String),
      ];
      const fractionMagnitudes = fractionNumerators.map(fraction);
      const magnitudes = shuffle(rng, [
        "0",
        ...integerMagnitudes,
        ...integerMagnitudes.slice(0, integerPairs),
        ...fractionMagnitudes,
        ...fractionMagnitudes.slice(0, fractionPairs),
      ]);
      return {
        parameters: { magnitudes, negativeCount },
        stem: tex`카드마다 서로 다른 유리수가 하나씩 적혀 있다. 각 카드에 적힌 수의 절댓값을 빠짐없이 기록했더니 다음과 같았다.

${magnitudes.map((value) => `$${value}$`).join(", ")}.

절댓값이 한 번만 기록된 카드 중 정수가 아닌 유리수가 적힌 카드는 양수 카드이다. 원래 카드에서 음수가 $${negativeCount}$개일 때, 그중 음의 정수가 적힌 카드는 몇 장인가?`,
        answer: negativeIntegers,
        distractors: [
          negativeCount,
          negativeCount - 2 * fractionPairs,
          negativeIntegers - 1,
          negativeIntegers + 1,
        ],
        solution: tex`절댓값이 $0$인 수는 $0$이고, $0$은 음수가 아니다. 양수와 그 앞에 음의 부호를 붙인 수는 절댓값이 같다. 따라서 서로 다른 수가 적힌 두 카드에서 같은 절댓값이 나왔다면 한 카드는 양수이고 다른 카드는 음수이다.

분수로 적힌 $${fraction(printedInteger * denominator)}$의 값은 $${printedInteger}$이므로 그 절댓값을 가진 수는 정수이다. 정수가 아닌 유리수에 해당하는 절댓값 중 두 번씩 기록된 것은 $${fractionMagnitudes.slice(0, fractionPairs).join(tex`,\ `)}$이다. 이 절댓값마다 음수 카드가 한 장씩 있으므로 $${fractionPairs}$장은 음수이면서 정수가 아니다. 한 번만 기록된 $${fractionMagnitudes[fractionPairs]}$에 해당하는 카드는 양수이다.

전체 음수 카드에서 정수가 아닌 음수 카드를 빼면 음의 정수가 적힌 카드는 $${negativeCount}-${fractionPairs}=${negativeIntegers}$장이다.`,
      };
    },
    solve(stem) {
      const record =
        /기록했더니 다음과 같았다\.\s+(.+?)\.\s+절댓값이 한 번만/.exec(
          stem,
        )?.[1];
      const [negativeCount] = readNumbers(stem, /음수가 \$(\d+)\$개일 때/);
      if (!record) return NaN;
      const nonintegerCounts = new Map<string, number>();
      for (const value of record.split(", ")) {
        const token = value.slice(1, -1);
        if (/^\d+$/.test(token)) continue;
        const [numerator, denominator] = readNumbers(
          token,
          /^\\dfrac\{(\d+)\}\{(\d+)\}$/,
        );
        if (!denominator) return NaN;
        if (numerator % denominator === 0) continue;
        const key = simplify(numerator, denominator).join("/");
        nonintegerCounts.set(key, (nonintegerCounts.get(key) ?? 0) + 1);
      }
      const counts = [...nonintegerCounts.values()];
      if (counts.some((count) => count > 2)) return NaN;
      return negativeCount - counts.filter((count) => count === 2).length;
    },
  }),
  nativeNumericChoice({
    key: "zero-count-from-opposite-sign-conventions",
    title: "반대 부호로 적은 두 기록에서 0의 개수 찾기",
    grade: "중1",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "같은 높이 차를 반대 부호로 적었으므로 한 기록의 자연수는 다른 기록의 음의 정수이다. 0을 제외한 세 부류를 빠짐없이 확인해 기준 높이와 같은 지점의 수를 구한다.",
    make(rng) {
      const places = intBetween(rng, 2, 5);
      const positive = intBetween(rng, 7, 12);
      const belowInteger = intBetween(rng, 4, 6);
      const belowFraction = intBetween(rng, 2, 3);
      const total = places + positive + belowInteger + belowFraction;
      return {
        parameters: { total, positive, belowInteger, belowFraction },
        stem: tex`갑과 을이 같은 $${total}$곳의 높이를 같은 기준 높이와 비교하여 기록했다. 두 사람 모두 높이 차의 크기는 같은 단위로 적었다. 갑은 기준보다 높은 곳에 양의 부호를, 낮은 곳에 음의 부호를 붙였다. 을은 기준보다 낮은 곳에 양의 부호를, 높은 곳에 음의 부호를 붙였다. 기준과 같은 높이는 두 사람 모두 $0$으로 적었다.

갑의 기록에서 양의 유리수는 $${positive}$개, 정수가 아닌 음의 유리수는 $${belowFraction}$개이다. 을의 기록에서 자연수는 $${belowInteger}$개이다. 기준과 높이가 같은 곳은 몇 곳인가?`,
        answer: places,
        distractors: [
          places + belowFraction,
          places + belowInteger,
          places + positive,
          1,
        ],
        solution: tex`갑은 기준보다 높은 곳을 양수로 적었으므로 기준보다 높은 곳은 $${positive}$곳이다.

기준보다 낮은 곳을 갑은 음수로, 을은 절댓값이 같은 양수로 적었다. 따라서 을의 기록에서 자연수인 $${belowInteger}$곳은 갑의 기록에서 음의 정수인 곳과 같다. 기준보다 낮은 나머지 곳은 갑의 기록에서 정수가 아닌 음의 유리수인 $${belowFraction}$곳이다.

기준보다 높은 곳과 낮은 곳은 겹치지 않는다. 전체에서 두 부류를 빼고 남는 곳은 높이가 기준과 같은 곳이다. 따라서 $${total}-(${positive}+${belowInteger}+${belowFraction})=${places}$곳이다.`,
      };
    },
    solve(stem) {
      const [total, positive, fraction, natural] = readNumbers(
        stem,
        /같은 \$(\d+)\$곳의 높이[\s\S]+양의 유리수는 \$(\d+)\$개, 정수가 아닌 음의 유리수는 \$(\d+)\$개이다\. 을의 기록에서 자연수는 \$(\d+)\$개/,
      );
      const notAtReference = positive + fraction + natural;
      return total >= notAtReference ? total - notAtReference : NaN;
    },
  }),
];
