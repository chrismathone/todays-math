import { gcd } from "@/lib/elementary/math";
import { pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "공약수와 최대공약수";
const primes = [2, 3, 5, 7, 11] as const;
const divisors = (value: number) => {
  const result = [];
  for (let divisor = 1; divisor * divisor <= value; divisor++) {
    if (value % divisor !== 0) continue;
    result.push(divisor);
    if (divisor * divisor !== value) result.push(value / divisor);
  }
  return result;
};

const countCases = primes.flatMap((p) =>
  primes
    .filter((q) => q !== p)
    .flatMap((q) =>
      [3, 4, 5].flatMap((first) =>
        [1, 2, 3, 4, 5].flatMap((second) =>
          first !== second &&
          first - 1 !== second + 1 &&
          p ** first * q ** second <= 20_000
            ? [{ p, q, first, second }]
            : [],
        ),
      ),
    ),
);

const dividendScales = [
  [2, 3],
  [2, 5],
  [3, 4],
  [4, 5],
  [3, 7],
  [4, 7],
] as const;
const quotientCases = [
  [2, 3, 5],
  [2, 3, 7],
  [3, 2, 5],
  [3, 2, 7],
  [2, 5, 3],
  [2, 5, 7],
  [5, 2, 3],
  [5, 2, 7],
] as const;
const commonDividerCases = quotientCases.flatMap(([p, q, r]) =>
  [1, 2].flatMap((half) =>
    [1, 2].flatMap((cap) =>
      [cap + 1, cap + 2].flatMap((extra) => {
        const greatest = p ** (2 * half) * q ** (cap + extra) * r;
        return greatest <= 8_000
          ? [{ p, q, r, half, cap, extra, greatest }]
          : [];
      }),
    ),
  ),
);

export const M1_COMMON_DIVISOR_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "common-divisor-restore-gcd-from-divisor-groups",
    title: "두 부류의 공약수 개수로 최대공약수 복원",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "공약수를 최대공약수의 약수로 보고 특정 소인수의 지수가 0인 부류와 2 이상인 부류의 개수로 두 지수를 복원한다.",
    make(rng) {
      const { p, q, first, second } = pick(rng, countCases);
      const without = second + 1;
      const withSquare = (first - 1) * without;
      const answer = p ** first * q ** second;
      return {
        parameters: { p, q, without, withSquare },
        stem: tex`두 자연수의 공약수를 모두 모아 보니 공약수에 나타나는 소인수는 $${p}$, $${q}$뿐이다. $${p}$의 배수가 아닌 공약수는 $${without}$개이고, $${p}^{2}$의 배수인 공약수는 $${withSquare}$개이다. 두 자연수의 최대공약수를 구하시오.`,
        answer,
        distractors: [
          answer / p,
          answer * p,
          answer * q,
          p ** second * q ** first,
        ],
        solution: tex`두 수의 공약수는 최대공약수의 약수와 정확히 같다. 최대공약수 자신도 공약수이므로 최대공약수를 $${p}^{a}\times${q}^{b}$라 하자. 두 소인수가 모두 나타나므로 $a$와 $b$는 양의 정수이다.

$${p}$의 배수가 아닌 공약수에서는 $${p}$의 지수가 $0$이다. 이때 $${q}$의 지수는 $0$부터 $b$까지이므로 공약수는 $b+1$개이다. 따라서 $b+1=${without}$이고, $b=${second}$이다.

$${p}^{2}$의 배수인 공약수에서 $${p}$의 지수는 $2$부터 $a$까지여서 $a-1$가지이다. 이 지수를 하나 정할 때마다 $${q}$의 지수는 $0$부터 $${second}$까지 $${without}$가지이다. 따라서 $${without}(a-1)=${withSquare}$이다. 양변을 괄호 앞의 계수로 나누면 $a-1=${withSquare}\div${without}=${first - 1}$이므로 $a=${first}$이다. 구하는 최대공약수는 $${p}^{${first}}\times${q}^{${second}}=${answer}$이다.`,
      };
    },
    solve(stem, choices) {
      const [p, q, statedPrime, without, squarePrime, withSquare] = readNumbers(
        stem,
        /소인수는 \$(\d+)\$, \$(\d+)\$뿐이다\. \$(\d+)\$의 배수가 아닌 공약수는 \$(\d+)\$개이고, \$(\d+)\^\{2\}\$의 배수인 공약수는 \$(\d+)\$개/,
      );
      if (statedPrime !== p || squarePrime !== p) return NaN;
      const matches = choices.filter((candidate) => {
        if (candidate % p !== 0 || candidate % q !== 0) return false;
        let remainder = candidate;
        for (const prime of [p, q]) {
          while (remainder % prime === 0) remainder /= prime;
        }
        if (remainder !== 1) return false;
        const values = divisors(candidate);
        return (
          values.filter((value) => value % p !== 0).length === without &&
          values.filter((value) => value % (p * p) === 0).length === withSquare
        );
      });
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "common-divisor-match-quotient-gcd-to-divider-gcd",
    title: "두 몫의 최대공약수와 나눈 수의 조건을 맞추기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "공통으로 나눈 뒤의 최대공약수를 원래 최대공약수와 나눈 수의 몫으로 바꾸고, 이를 나눈 수와 주어진 수의 최대공약수와 소인수별로 비교한다.",
    make(rng) {
      const { p, q, r, half, cap, extra, greatest } = pick(
        rng,
        commonDividerCases,
      );
      const [leftScale, rightScale] = pick(rng, dividendScales);
      const left = greatest * leftScale;
      const right = greatest * rightScale;
      const reference = p ** (half + 1) * q ** cap;
      const answer = p ** half * q ** extra * r;
      const powerP = 2 * half;
      const powerQ = cap + extra;
      return {
        parameters: { left, right, reference },
        stem: tex`두 자연수 $${left}$, $${right}$ 각각에 대해 같은 자연수 $d$로 나누었을 때 두 몫은 모두 자연수이다. 두 몫의 최대공약수가 $d$와 $${reference}$의 최대공약수와 같을 때, $d$의 값을 구하시오.`,
        answer,
        distractors: [
          greatest / answer,
          answer / r,
          p ** half * q ** cap * r,
          p ** powerP * q ** extra * r,
        ],
        solution: tex`두 수는 각각 $${greatest}\times${leftScale}$, $${greatest}\times${rightScale}$이고, 같은 인수를 떼어 내면 남는 두 수는 서로소이다. 따라서 두 수의 최대공약수는 $${greatest}=${p}^{${powerP}}\times${q}^{${powerQ}}\times${r}$이다. $d$는 두 수의 공약수이므로 $${greatest}$의 약수이다. 두 몫은 각각 $\dfrac{${greatest}}{d}\times${leftScale}$, $\dfrac{${greatest}}{d}\times${rightScale}$이므로 두 몫의 최대공약수는 $\dfrac{${greatest}}{d}$이다.

한편 $${reference}=${p}^{${half + 1}}\times${q}^{${cap}}$이다. $d$에 들어 있는 $${p}$의 지수를 $a$라 하면 $\dfrac{${greatest}}{d}$에서 $${p}$의 지수는 $${powerP}-a$이다. $a$가 $${half + 1}$ 이상이면 이 지수는 $${half - 1}$ 이하인 반면, $d$와 $${reference}$의 최대공약수에서는 $${half + 1}$이다. 따라서 $a$는 $${half + 1}$보다 작아서 $d$와 $${reference}$의 최대공약수에서 $${p}$의 지수가 $a$이다. $${powerP}-a=a$이므로 $a=${half}$이다.

$d$에 들어 있는 $${q}$의 지수를 $b$라 하면 $\dfrac{${greatest}}{d}$에서 $${q}$의 지수는 $${powerQ}-b$이다. $b$가 $${cap}$ 이하이면 이 지수는 $${extra}$ 이상인데, $d$와 $${reference}$의 최대공약수에서는 $${cap}$을 넘을 수 없다. 따라서 $b$는 $${cap}$보다 커야 하며 $${powerQ}-b=${cap}$에서 $b=${extra}$이다. $${reference}$에는 소인수 $${r}$이 없으므로 두 몫의 최대공약수에도 이 소인수가 없다. 따라서 $${r}$의 지수는 $d$에서 $1$이어야 한다.

구하는 수는 $d=${p}^{${half}}\times${q}^{${extra}}\times${r}=${answer}$이다. 실제로 $\dfrac{${greatest}}{${answer}}=${greatest / answer}$이고, $${answer}$와 $${reference}$의 최대공약수도 $${greatest / answer}$이다.`,
      };
    },
    solve(stem, choices) {
      const [left, right, reference] = readNumbers(
        stem,
        /두 자연수 \$(\d+)\$, \$(\d+)\$ 각각에 대해 같은 자연수 \$d\$로 나누었을 때.*\$d\$와 \$(\d+)\$의 최대공약수와 같을 때/,
      );
      const matches = choices.filter(
        (d) =>
          left % d === 0 &&
          right % d === 0 &&
          gcd(left / d, right / d) === gcd(d, reference),
      );
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
];
