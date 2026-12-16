import { gcd } from "@/lib/elementary/math";
import { pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "무리수와 실수";
const integers = (low: number, high: number) =>
  Array.from({ length: high - low + 1 }, (_, index) => low + index);
const isSquare = (n: number) => Number.isInteger(Math.sqrt(n));

const fractionCases = [6, 10, 12].flatMap((reduced) =>
  [2, 3, 4].flatMap((factor) =>
    integers(2, 14)
      .filter((n) => !isSquare(n))
      .flatMap((small) =>
        integers(small + 3, small + 12)
          .filter((n) => !isSquare(n))
          .flatMap((large) => {
            const original = reduced * factor;
            const lower = Math.floor(Math.sqrt(reduced ** 2 * small)) + 1;
            const upper = Math.floor(Math.sqrt(reduced ** 2 * large));
            const candidates = integers(lower, upper);
            const allowed = candidates.filter(
              (value) => gcd(value, reduced) === 1,
            );
            const answer = allowed.length;
            const allOriginal =
              Math.floor(Math.sqrt(original ** 2 * large)) -
              Math.floor(Math.sqrt(original ** 2 * small));
            const distractors = [
              candidates.length,
              candidates.filter((n) => n % 2 !== 0).length,
              answer + 1,
              allOriginal,
            ] as const;
            if (
              gcd(upper + 1, reduced) !== 1 ||
              answer === 0 ||
              new Set([answer, ...distractors]).size !== 5
            )
              return [];
            return [
              {
                reduced,
                factor,
                small,
                large,
                original,
                lower,
                upper,
                allowed,
                answer,
                distractors,
              },
            ];
          }),
      ),
  ),
);

const nestedCases = integers(5, 68).flatMap((first) =>
  [
    169, 196, 221, 255, 256, 288, 325, 361, 401, 455, 484, 528, 577, 624,
  ].flatMap((last) => {
    const candidates = integers(
      Math.ceil(Math.sqrt(first)),
      Math.floor(Math.sqrt(last)),
    );
    const evens = candidates.filter((value) => value % 2 === 0);
    const excluded = evens.filter(isSquare);
    const allowed = evens.filter((value) => !isSquare(value));
    const answer = allowed.length;
    const distractors = [
      evens.length,
      candidates.filter((value) => !isSquare(value)).length,
      Math.floor(last / 2) - Math.floor((first - 1) / 2) - excluded.length,
      excluded.length,
    ] as const;
    if (excluded.length === 0 || new Set([answer, ...distractors]).size !== 5)
      return [];
    return [
      {
        first,
        last,
        candidates,
        evens,
        excluded,
        allowed,
        answer,
        distractors,
      },
    ];
  }),
);

export const M3_REAL_NUMBERS_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "real-numbers-reduced-denominator-between-negative-roots",
    title: "음의 무리수 사이에서 기약분모가 지정된 분수 세기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: tex`\,\text{개}`,
    basis:
      "음의 무리수 사이의 범위를 양의 제곱 비교로 바꾸고, 정해진 기약분모를 갖는 분자와의 서로소 조건을 함께 판정한다.",
    make(rng) {
      const {
        reduced,
        factor,
        small,
        large,
        original,
        lower,
        upper,
        allowed,
        answer,
        distractors,
      } = pick(rng, fractionCases);
      const lowSquare = reduced ** 2 * small;
      const highSquare = reduced ** 2 * large;
      return {
        parameters: { reduced, original, small, large },
        stem: tex`정수 $n$에 대하여 $-\sqrt{${large}}<\dfrac{n}{${original}}<-\sqrt{${small}}$이다. $\dfrac{n}{${original}}$을 기약분수로 나타내었을 때 분모가 $${reduced}$인 $n$은 몇 개인가? 기약분수의 분모는 양수로 나타낸다.`,
        answer,
        distractors,
        solution: tex`분수의 값은 음수이므로 기약분모가 $${reduced}$라면 기약분수는 $-\dfrac{t}{${reduced}}$로 쓸 수 있다. 이때 $t$는 자연수이고 분모와 서로소이다. 원래 분모 $${original}$은 $${reduced}$의 $${factor}$배이므로 $n=-${factor}t$이다.

$-\dfrac{t}{${reduced}}$를 주어진 범위에 넣고 양변에 $-1$을 곱하면 부등호의 방향이 바뀌어 $\sqrt{${small}}<\dfrac{t}{${reduced}}<\sqrt{${large}}$이다. 세 수가 모두 양수이므로 제곱해도 대소 관계가 유지된다. 분모를 없애면 $${reduced}^2\times${small}<t^2<${reduced}^2\times${large}$, 즉 $${lowSquare}<t^2<${highSquare}$이다.

$${lower - 1}^2=${(lower - 1) ** 2}<${lowSquare}<${lower ** 2}=${lower}^2$이고, $${upper}^2=${upper ** 2}<${highSquare}<${(upper + 1) ** 2}=${upper + 1}^2$이다. 따라서 $t$의 범위는 $${lower}$ 이상 $${upper}$ 이하이다. 분모 $${reduced}$의 소인수는 $2$와 $${reduced === 10 ? 5 : 3}$이다. 이 범위에서 두 소인수 중 하나라도 약수로 갖는 수를 빼면 가능한 $t$는 $${allowed.join(", ")}$이다. 각각에서 $n=-${factor}t$가 하나씩 정해지므로 가능한 $n$은 $${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [large, original, small, secondOriginal, reduced] = readNumbers(
        stem,
        /-\\sqrt\{(\d+)\}<\\dfrac\{n\}\{(\d+)\}<-\\sqrt\{(\d+)\}.*\\dfrac\{n\}\{(\d+)\}.*분모가 \$(\d+)\$/,
      );
      if (
        original !== secondOriginal ||
        original <= 0 ||
        reduced <= 0 ||
        large <= small ||
        small <= 0
      )
        return NaN;
      let count = 0;
      for (let magnitude = 1; magnitude < original * large; magnitude++)
        if (
          small * original ** 2 < magnitude ** 2 &&
          magnitude ** 2 < large * original ** 2 &&
          original / gcd(magnitude, original) === reduced
        )
          count++;
      return count;
    },
  }),
  nativeNumericChoice({
    key: "real-numbers-signed-nested-root-rationality",
    title: "짝수 여부로 정한 제곱근에서 실수와 무리수 조건 함께 판정하기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: tex`\,\text{개}`,
    basis:
      "선택한 제곱근의 부호로 바깥 제곱근이 실수인 경우를 제한하고, 안쪽과 바깥쪽에서 서로 다른 완전제곱수 조건을 구분한다.",
    make(rng) {
      const {
        first,
        last,
        candidates,
        evens,
        excluded,
        allowed,
        answer,
        distractors,
      } = pick(rng, nestedCases);
      return {
        parameters: { first, last },
        stem: tex`$${first}\le n\le ${last}$인 자연수 $n$에 대하여, $n$이 짝수이면 $x$를 $n$의 음의 제곱근으로 정하고 $n$이 홀수이면 $x$를 $n$의 양의 제곱근으로 정한다. $x$가 유리수이고 $\sqrt{-x}$가 무리수인 $n$은 몇 개인가?`,
        answer,
        distractors,
        solution: tex`$n$이 홀수이면 $x=\sqrt n>0$이므로 $-x<0$이다. 이때 $\sqrt{-x}$는 실수가 아니다. 따라서 $\sqrt{-x}$가 무리수가 되려면 $n$은 짝수이고 $x=-\sqrt n$이어야 한다.

자연수의 제곱근은 그 자연수가 완전제곱수일 때에만 유리수이다. $x$가 유리수이려면 $n=t^2$인 자연수 $t$가 있고 $x=-t$이다. $${first}\le t^2\le ${last}$이다. $${candidates[0] - 1}^2=${(candidates[0] - 1) ** 2}<${first}\le ${candidates[0] ** 2}=${candidates[0]}^2$이고, $${candidates.at(-1)!}^2=${candidates.at(-1)! ** 2}\le ${last}<${(candidates.at(-1)! + 1) ** 2}=${candidates.at(-1)! + 1}^2$이므로 $${candidates[0]}\le t\le ${candidates.at(-1)}$이다. 홀수의 제곱은 홀수이고 짝수의 제곱은 짝수이므로, $n$이 짝수인 경우의 $t$는 $${evens.join(", ")}$이다.

이때 $\sqrt{-x}=\sqrt t$이다. $t$가 완전제곱수이면 이 값은 유리수이므로 $t$가 $${excluded.join(", ")}$인 경우는 제외한다. 남은 $t$는 $${allowed.join(", ")}$이고 각각 다른 $n=t^2$을 만든다. 따라서 가능한 $n$은 $${evens.length}-${excluded.length}=${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [first, last] = readNumbers(
        stem,
        /\$(\d+)\\le n\\le (\d+)\$인 자연수/,
      );
      const squares = new Map(
        integers(1, Math.floor(Math.sqrt(last))).map((t) => [t ** 2, t]),
      );
      let count = 0;
      for (let n = first; n <= last; n++) {
        const root = squares.get(n);
        if (n % 2 === 0 && root !== undefined && !squares.has(root)) count++;
      }
      return count;
    },
  }),
];
