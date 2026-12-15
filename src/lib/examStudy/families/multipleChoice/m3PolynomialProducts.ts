import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

function firstFactors(input: number, value: number) {
  // k, b ≥ 1 imply k × input + b ≥ input + 1, and a ≥ 1.
  const factors: number[] = [];
  for (let factor = input + 1; factor * (input + 1) <= value; factor++) {
    if (value % factor === 0) factors.push(factor);
  }
  return factors;
}

function readings(input: number, firstValue: number, nextValue: number) {
  return firstFactors(input, firstValue)
    .filter((factor) => nextValue % (factor + 1) === 0)
    .map((factor) => {
      const first = firstValue / factor;
      const next = nextValue / (factor + 1);
      const k = next - first;
      return { a: factor - input, first, next, k, b: first - input * k };
    });
}

// Keep both readings useful and leave a divisor candidate that requires checking k and b.
const twoValueCases: {
  input: number;
  firstValue: number;
  nextValue: number;
}[] = [];
for (const input of [1, 2, 3, 4]) {
  for (let a = 2; a <= 10; a++) {
    for (let k = 2; k <= 9; k++) {
      for (let b = 2; b <= 10; b++) {
        const firstValue = (input + a) * (input * k + b);
        const nextValue = (input + 1 + a) * ((input + 1) * k + b);
        const candidates = readings(input, firstValue, nextValue);
        if (
          candidates.length >= 2 &&
          candidates.length <= 4 &&
          candidates.filter((candidate) => candidate.k > 0 && candidate.b > 0)
            .length === 1
        ) {
          twoValueCases.push({ input, firstValue, nextValue });
        }
      }
    }
  }
}

const sign = (value: number) => (value < 0 ? String(value) : `+${value}`);
const half = (value: number) =>
  value % 2 === 0 ? String(value / 2) : `\\dfrac{${value}}{2}`;

export const M3_POLYNOMIAL_PRODUCTS_MCQ = [
  nativeNumericChoice({
    key: "product-recover-linear-factor-from-two-values",
    title: "두 입력에서의 곱으로 일차식의 계수 복원",
    grade: "중3",
    section: "다항식의 곱셈",
    difficulty: "심화중",
    recipeScopedVersion: true,
    basis:
      "두 곱에서 한 인수가 연속된 자연수라는 조건으로 약수 후보를 좁히고, 몫의 차와 양수 조건으로 다른 인자의 계수를 확인한다.",
    make(rng) {
      const { input, firstValue, nextValue } = pick(rng, twoValueCases);
      const nextInput = input + 1;
      const candidates = readings(input, firstValue, nextValue);
      const valid = candidates.find(({ k, b }) => k > 0 && b > 0)!;
      const trials = candidates.map(
        ({ a, first, next, k, b }) =>
          `$a=${a}$이면 $${input}k+b=${first}$, $${nextInput}k+b=${next}$이다. 두 식을 빼면 $k=${next}-${first}=${k}$이고, 첫 식에서 $b=${first}-${input}\\times(${k})=${b}$이다. ${k > 0 && b > 0 ? "두 수가 모두 자연수이므로 조건에 맞는다." : "두 수가 모두 자연수여야 하므로 이 경우는 제외한다."}`,
      );
      return {
        parameters: { input, firstValue, nextValue },
        stem: `자연수 $a,b,k$에 대하여 $P(x)=(x+a)(kx+b)$이다. $P(${input})=${firstValue}$이고 $P(${nextInput})=${nextValue}$일 때, $k$의 값은?`,
        answer: valid.k,
        distractors: [valid.k - 1, valid.k + 1, valid.k + valid.b, valid.next],
        solution: `두 값을 대입하면 $(${input}+a)(${input}k+b)=${firstValue}$, $(${nextInput}+a)(${nextInput}k+b)=${nextValue}$이다. $${input}+a$는 $${firstValue}$의 약수이고, 그보다 $1$ 큰 $${nextInput}+a$는 $${nextValue}$의 약수이다. 또 $${input}+a$와 $${input}k+b$가 모두 $${nextInput}$ 이상이므로 첫 번째 곱에서 $${input}+a$의 후보는 $${firstFactors(input, firstValue).join(", ")}$이다. 각 후보에 $1$을 더해 $${nextValue}$의 약수인지 확인하면 $a$는 $${candidates.map(({ a }) => a).join(", ")}$ 중 하나이다.\n\n${trials.join(" ")} 따라서 $k=${valid.k}$이다.`,
      };
    },
    solve(stem) {
      const [input, firstValue, nextInput, nextValue] = readNumbers(
        stem,
        /\$P\((\d+)\)=(\d+)\$이고 \$P\((\d+)\)=(\d+)\$/,
      );
      const answers = new Set<number>();
      for (let a = 1; a < firstValue; a++) {
        for (let k = 1; (input + a) * (input * k + 1) <= firstValue; k++) {
          const b = firstValue / (input + a) - input * k;
          if (
            Number.isInteger(b) &&
            b > 0 &&
            (nextInput + a) * (nextInput * k + b) === nextValue
          )
            answers.add(k);
        }
      }
      return answers.size === 1 ? [...answers][0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "product-between-two-products-on-integers",
    title: "한 곱이 다른 두 곱 사이에 놓이는 정수 세기",
    grade: "중3",
    section: "다항식의 곱셈",
    difficulty: "심화중",
    recipeScopedVersion: true,
    basis:
      "세 곱을 비교해 이차항이 소거됨을 확인하고, 남은 두 일차부등식의 공통 범위에서 정수를 센다.",
    make(rng) {
      const a = intBetween(rng, 5, 11);
      const b = a + intBetween(rng, 4, 10);
      const p = intBetween(rng, 1, 4);
      const q = intBetween(rng, 1, 4);
      const c = a - p,
        d = b + p + 2;
      const e = a + q + 2,
        f = b - q;
      const upperTwice = a * b - c * d;
      const lowerTwice = a * b - e * f;
      const least = Math.floor(lowerTwice / 2) + 1;
      const greatest = Math.ceil(upperTwice / 2) - 1;
      const answer = greatest - least + 1;
      return {
        parameters: { a, b, c, d, e, f },
        stem: `$P(x)=(x+${a})(x+${b})$, $Q(x)=(x+${c})(x+${d})$, $R(x)=(x+${e})(x+${f})$이다. $Q(x)<P(x)<R(x)$를 만족시키는 정수 $x$는 몇 개인가?`,
        answer,
        distractors: [answer - 2, answer - 1, answer + 1, answer + 2],
        solution: `세 곱을 전개하면 $P(x)=x^2+${a + b}x+${a * b}$, $Q(x)=x^2+${c + d}x+${c * d}$, $R(x)=x^2+${e + f}x+${e * f}$이다. $Q(x)<P(x)$이려면 $Q(x)-P(x)=2x${sign(-upperTwice)}<0$이어야 한다. 따라서 $2x<${upperTwice}$, 즉 $x<${half(upperTwice)}$이다. 마찬가지로 $P(x)<R(x)$에서 $R(x)-P(x)=2x${sign(-lowerTwice)}>0$이므로 $2x>${lowerTwice}$, 즉 $x>${half(lowerTwice)}$이다.\n\n두 조건을 함께 만족하는 정수는 $${least}$부터 $${greatest}$까지이다. 따라서 $${greatest}-(${least})+1=${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d, e, f] = readNumbers(
        stem,
        /P\(x\)=\(x\+(\d+)\)\(x\+(\d+)\).*Q\(x\)=\(x\+(\d+)\)\(x\+(\d+)\).*R\(x\)=\(x\+(\d+)\)\(x\+(\d+)\)/,
      );
      if (!stem.includes("$Q(x)<P(x)<R(x)$")) return NaN;
      // Both differences have positive slopes. Their zeroes lie inside this bound.
      const limit = Math.max(a * b, c * d, e * f) + 1;
      let count = 0;
      for (let x = -limit; x <= limit; x++) {
        const center = (x + a) * (x + b);
        if ((x + c) * (x + d) < center && center < (x + e) * (x + f)) count++;
      }
      return count;
    },
  }),
];
