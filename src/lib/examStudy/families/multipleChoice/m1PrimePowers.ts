import { pick } from "@/lib/elementary/rng";
import { pickDistinct } from "@/lib/middle/m1Shared";
import { nativeNumericChoice, readNumbers } from "./shared";

const primes = [2, 3, 5, 7, 11] as const;
const exponents = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
const squareCubeCases = exponents.flatMap((twos) =>
  exponents
    .filter((threes) => {
      const canUseOne = twos % 3 === 0 && threes % 3 === 0;
      const canUseWhole = twos % 2 === 0 && threes % 2 === 0;
      // Exactly one endpoint is valid, so accepting or rejecting both
      // endpoints supplies two distinct, meaningful distractors.
      return canUseOne !== canUseWhole;
    })
    .map((threes) => ({ twos, threes })),
);

function isPrime(value: number): boolean {
  for (let divisor = 2; divisor * divisor <= value; divisor++)
    if (value % divisor === 0) return false;
  return value >= 2;
}

function possibleSquareExponents(total: number): number[] {
  const values: number[] = [];
  for (let exponent = 0; exponent <= total; exponent += 2)
    if ((total - exponent) % 3 === 0) values.push(exponent);
  return values;
}

export const M1_PRIME_POWER_MCQ = [
  nativeNumericChoice({
    key: "prime-first-power-in-one-square-in-other",
    title: "두 수에서 서로 다른 거듭제곱 조건을 만족하는 소수",
    grade: "중1",
    section: "소수와 거듭제곱",
    difficulty: "심화중",
    recipeScopedVersion: true,
    basis:
      "첫 수의 소수 약수에서 제곱이 약수인 경우를 걸러 낸 뒤, 둘째 수에서 제곱이 약수인지 반대로 확인한다.",
    make(rng) {
      const [p, q, r, s] = pickDistinct(rng, primes, 4) as [
        number,
        number,
        number,
        number,
      ];
      const a = p * q * r ** 2;
      const bRoot = p * r * s;
      return {
        parameters: { a, bRoot },
        stem: String.raw`$A=${a}$, $B=${bRoot}^2$이다. 소수 $p$에 대하여 $A$는 $p$로 나누어떨어지지만 $p^2$으로는 나누어떨어지지 않는다. $B$는 $p^2$으로 나누어떨어질 때, $p$의 값은?`,
        answer: p,
        distractors: [q, r, s, p * r],
        solution: String.raw`$A=${a}=${p}\times${q}\times${r}^2$이므로 $A$의 약수인 소수는 $${p}$, $${q}$, $${r}$뿐이다. $A$는 $${r}^2$으로도 나누어떨어지므로 소수 $${r}$의 경우는 제외한다. 나머지 두 소수의 지수는 모두 $1$이므로 그 제곱은 $A$의 약수가 아니다.

$B=${bRoot}^2=(${p}\times${r}\times${s})^2=${p}^2\times${r}^2\times${s}^2$이다. $${p}^2$은 $B$의 약수이고 $${q}^2$은 $B$의 약수가 아니다. 따라서 두 수의 조건을 모두 만족시키는 소수는 $${p}$이다.`,
      };
    },
    solve(stem) {
      const [a, bRoot] = readNumbers(stem, /\$A=(\d+)\$, \$B=(\d+)\^2\$/);
      const candidates: number[] = [];
      for (let p = 2; p <= Math.min(a, bRoot); p++) {
        const square = p * p;
        if (
          a % p === 0 &&
          a % square !== 0 &&
          (bRoot * bRoot) % square === 0 &&
          isPrime(p)
        )
          candidates.push(p);
      }
      return candidates.length === 1 ? candidates[0]! : NaN;
    },
  }),
  nativeNumericChoice({
    key: "square-factor-with-cube-quotient",
    title: "세제곱인 몫을 남기는 제곱수 약수 세기",
    grade: "중1",
    section: "소수와 거듭제곱",
    difficulty: "심화상",
    recipeScopedVersion: true,
    basis:
      "두 소수 각각에 대해 제곱에 쓰는 인수와 세제곱에 남기는 인수를 함께 정하고, 가능한 두 지수를 짝짓는다.",
    make(rng) {
      const { twos, threes } = pick(rng, squareCubeCases);
      const twoChoices = possibleSquareExponents(twos);
      const threeChoices = possibleSquareExponents(threes);
      const answer = twoChoices.length * threeChoices.length;
      const squareOnly =
        (Math.floor(twos / 2) + 1) * (Math.floor(threes / 2) + 1);
      const cubeOnly =
        (Math.floor(twos / 3) + 1) * (Math.floor(threes / 3) + 1);
      return {
        parameters: { twos, threes },
        stem: String.raw`$N=2^{${twos}}\times3^{${threes}}$이다. $N$을 한 자연수의 제곱과 한 자연수의 세제곱의 곱으로 나타내려고 한다. 이때 제곱에 해당하는 수는 몇 가지인가? 단, $1$도 제곱과 세제곱으로 사용할 수 있다.`,
        answer,
        distractors: [answer - 1, answer + 1, squareOnly, cubeOnly],
        solution: String.raw`제곱에 해당하는 수를 $D$라 하면 $D$는 $N$의 약수이므로 $D=2^a\times3^b$로 나타낼 수 있다. 지수가 $0$이면 그 소수를 곱하지 않는다는 뜻이다. 같은 인수를 두 묶음 만들 수 있어야 $D$가 제곱이므로 $a$와 $b$는 모두 짝수이다. 남은 인수를 같은 세 묶음으로 나누려면 $${twos}-a$와 $${threes}-b$는 모두 $3$으로 나누어떨어져야 한다. 두 차는 남겨 둔 인수의 개수이므로 $0$ 이상이다.

따라서 $a$는 $0$부터 $${twos}$까지의 짝수 중 $${twos}-a$가 $3$으로 나누어떨어지는 $${twoChoices.join(", ")}$이고, $b$는 $0$부터 $${threes}$까지의 짝수 중 $${threes}-b$가 $3$으로 나누어떨어지는 $${threeChoices.join(", ")}$이다. 두 소수의 지수는 서로 영향을 주지 않으므로 $a$와 $b$의 가능한 값을 각각 하나씩 짝지을 수 있다. 지수의 짝마다 서로 다른 약수 $D$가 정해지므로 가능한 수는 $${twoChoices.length}\times${threeChoices.length}=${answer}$가지이다.`,
      };
    },
    solve(stem) {
      const [a, b] = readNumbers(stem, /N=2\^\{(\d+)\}\\times3\^\{(\d+)\}/);
      const total = 2 ** a * 3 ** b;
      if (!Number.isSafeInteger(total)) return NaN;
      // Try integer cubes as actual divisors and check the quotient by multiplication.
      let count = 0;
      for (let root = 1; root ** 3 <= total; root++) {
        const cube = root ** 3;
        if (total % cube !== 0) continue;
        const quotient = total / cube;
        const squareRoot = Math.round(Math.sqrt(quotient));
        if (squareRoot * squareRoot === quotient) count++;
      }
      return count;
    },
  }),
];
