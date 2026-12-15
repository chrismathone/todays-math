import { intBetween, pick } from "@/lib/elementary/rng";
import { reasoningJosa } from "../reasoning/reasoningJosa";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "인수분해의 응용";
const integers = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, i) => first + i);

const remainder = (value: number, divisor: number) =>
  ((value % divisor) + divisor) % divisor;

const primePairs = [
  [5, 7],
  [5, 11],
  [5, 13],
  [7, 11],
  [7, 13],
  [11, 13],
] as const;

const remainderCases = primePairs.flatMap(([p, q]) =>
  integers(1, 16).flatMap((a) =>
    integers(1, 16).flatMap((b) => {
      const c = a + p;
      const d = b + q;
      if (
        new Set([a, b, c, d]).size !== 4 ||
        new Set([a, b, d].map((value) => value % p)).size !== 3 ||
        new Set([a, b, c].map((value) => value % q)).size !== 3
      )
        return [];
      const modulus = p * q;
      const match = (left: number, right: number) =>
        integers(0, modulus - 1).find(
          (r) => (r + left) % p === 0 && (r + right) % q === 0,
        )!;
      const answer = match(a, b);
      const distractors = [
        match(a, a),
        match(b, b),
        match(c, c),
        match(b, a),
      ] as const;
      return new Set([answer, ...distractors]).size === 5
        ? [{ p, q, a, b, c, d, modulus, answer, distractors }]
        : [];
    }),
  ),
);

export const M3_FACTORIZATION_APPLICATIONS_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "factorization-applications-nested-difference-quotient",
    title: "제곱의 차를 두 번 인수분해해 몫 구하기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "전체 제곱의 차와 다항식의 차를 차례로 인수분해하고, 남은 두 인수의 값을 주어진 합과 이동한 제곱합에서 복원한다.",
    make(rng) {
      const s = intBetween(rng, 8, 18);
      const k = intBetween(rng, 2, s - 4);
      const u = intBetween(rng, 2, 6);
      const c = k ** 2 + intBetween(rng, 1, 4);
      const differenceSquared =
        s % 2 === 0
          ? pick(rng, [2, 6, 8, 10, 12, 14])
          : pick(rng, [3, 5, 7, 11, 13]);
      const squares = (s ** 2 + differenceSquared) / 2;
      const shiftedSquares = squares + 2 * u * s + 2 * u ** 2;
      const factor = s - k;
      const sum = squares - k * s + 2 * c;
      const answer = factor * sum;

      return {
        parameters: { s, k, u, c, shiftedSquares },
        stem: tex`서로 다른 두 실수 $x$, $y$가 $x+y=${s}$, $(x+${u})^2+(y+${u})^2=${shiftedSquares}$를 만족시킨다. $P(t)=t^2-${k}t+${c}$일 때, $\dfrac{P(x)^2-P(y)^2}{x-y}$의 값을 구하시오.`,
        answer,
        distractors: [
          sum,
          -answer,
          factor * (shiftedSquares - k * s + 2 * c),
          factor * (sum - c),
        ],
        solution: tex`분자는 두 제곱의 차이므로 $P(x)^2-P(y)^2=(P(x)-P(y))(P(x)+P(y))$이다. 첫째 인수는 $P(x)-P(y)=x^2-y^2-${k}(x-y)$이고, $x^2-y^2=(x-y)(x+y)$이므로 $(x-y)(x+y-${k})$로 묶인다. $x\ne y$이므로 $x-y$를 약분하면 원래 식은 $(x+y-${k})(P(x)+P(y))$이다.

둘째 인수는 $P(x)+P(y)=x^2+y^2-${k}(x+y)+${2 * c}$이다. 주어진 제곱합을 전개하면 $x^2+y^2+${2 * u}(x+y)+${2 * u ** 2}=${shiftedSquares}$이다. $x+y=${s}$를 대입하면 $x^2+y^2=${shiftedSquares}-${2 * u}\times ${s}-${2 * u ** 2}=${squares}$이다.

따라서 $P(x)+P(y)=${squares}-${k}\times ${s}+${2 * c}=${sum}$이고, $x+y-${k}=${s}-${k}=${factor}$이다. 두 인수의 곱은 $${factor}\times ${sum}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [sum, shift, shiftedSquares, k, c] = readNumbers(
        stem,
        /x\+y=(\d+)\$, \$\(x\+(\d+)\)\^2\+\(y\+\d+\)\^2=(\d+)\$.*P\(t\)=t\^2-(\d+)t\+(\d+)/,
      );
      // Expand the fourth-degree numerator and evaluate each symmetric
      // term of the divided difference using x+y and xy.
      const product =
        ((sum + 2 * shift) ** 2 - shiftedSquares) / 2 -
        shift * sum -
        shift ** 2;
      return (
        sum ** 3 -
        2 * sum * product -
        2 * k * (sum ** 2 - product) +
        (k ** 2 + 2 * c) * sum -
        2 * k * c
      );
    },
  }),
  nativeNumericChoice({
    key: "factorization-applications-intersect-prime-remainders",
    title: "두 다항식의 배수 조건을 함께 만족하는 나머지",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "두 다항식을 각각 두 인수의 곱으로 바꾸고, 소수별로 두 식에 함께 가능한 나머지만 남겨 전체 나머지를 정한다.",
    make(rng) {
      const { p, q, a, b, c, d, modulus, answer, distractors } = pick(
        rng,
        remainderCases,
      );
      const pResidues = [a, b, c, d].map((value) => remainder(-value, p));
      const qResidues = [a, b, c, d].map((value) => remainder(-value, q));
      const pResidue = pResidues[0];
      const qResidue = qResidues[1];
      const quotient = (answer - pResidue) / p;

      return {
        parameters: { p, q, a, b, c, d },
        stem: reasoningJosa(
          tex`자연수 $x$에 대해 $P=x^2+${a + b}x+${a * b}$, $Q=x^2+${c + d}x+${c * d}$이다. 두 식의 값이 모두 $${modulus}$의 배수일 때, $x$를 $${modulus}$로 나눈 나머지를 구하시오.`,
        ),
        answer,
        distractors,
        solution:
          reasoningJosa(tex`$${a}+${b}=${a + b}$, $${a}\times ${b}=${a * b}$이므로 $P=(x+${a})(x+${b})$이다. 같은 방법으로 $${c}+${d}=${c + d}$, $${c}\times ${d}=${c * d}$이므로 $Q=(x+${c})(x+${d})$이다. $${modulus}=${p}\times ${q}$이고 $${p}$와 $${q}$는 서로 다른 소수이다. 소수가 두 자연수의 곱을 나누면 두 인수 중 적어도 하나는 그 소수의 배수이다.

먼저 $${p}$로 나눈 나머지를 본다. $P$가 $${p}$의 배수이려면 $x+${a}$ 또는 $x+${b}$가 $${p}$의 배수여야 한다. 따라서 $x$의 나머지는 $${pResidues[0]}$ 또는 $${pResidues[1]}$이다. $Q$에 같은 방법을 쓰면 $${pResidues[2]}$ 또는 $${pResidues[3]}$이다. 두 조건을 함께 만족하는 나머지는 $${pResidue}$뿐이다. $${q}$로 나누어도 같은 방법으로 $P$에서 $${qResidues[0]}$ 또는 $${qResidues[1]}$, $Q$에서 $${qResidues[2]}$ 또는 $${qResidues[3]}$이므로 공통인 나머지는 $${qResidue}$뿐이다.

$x$를 $${modulus}$로 나눈 나머지를 $r$이라 하면 $x-r$은 $${p}$와 $${q}$의 배수이다. 따라서 $r$도 $${p}$로 나눈 나머지가 $${pResidue}$이고 $${q}$로 나눈 나머지가 $${qResidue}$이다. 첫 조건으로 $r$의 후보를 $${pResidue}$부터 $${p}$씩 늘려 가며 둘째 조건에 맞는 값을 찾는다. $${answer}=${p}\times ${quotient}+${pResidue}=${q}\times ${(answer - qResidue) / q}+${qResidue}$이므로 $${answer}$는 두 조건을 만족한다. 이 나머지를 갖는 자연수 $x=${answer + modulus}$에 대해 두 소수가 각각 $P$와 $Q$를 모두 나누므로 두 식 모두 $${modulus}$의 배수이다. 같은 두 나머지 조건을 만족하는 정수들의 차는 $${p}$와 $${q}$의 공배수이므로 $${modulus}$의 배수이다. $0$ 이상 $${modulus}$ 미만에서 서로 다른 두 수의 차는 $${modulus}$의 배수가 될 수 없으므로 구하는 나머지는 $${answer}$이다.`),
      };
    },
    solve(stem) {
      const [linearP, constantP, linearQ, constantQ, modulus] = readNumbers(
        stem,
        /P=x\^2\+(\d+)x\+(\d+)\$, \$Q=x\^2\+(\d+)x\+(\d+)\$.*모두 \$(\d+)\$의 배수/,
      );
      const hits = integers(0, modulus - 1).filter(
        (r) =>
          (r ** 2 + linearP * r + constantP) % modulus === 0 &&
          (r ** 2 + linearQ * r + constantQ) % modulus === 0,
      );
      return hits.length === 1 ? hits[0] : NaN;
    },
  }),
];
