import { intBetween } from "@/lib/elementary/rng";
import { M1_POWER_INFERENCE_MCQ } from "./m1PowerInference";
import { M1_PRIME_POWER_MCQ } from "./m1PrimePowers";
import { nativeNumericChoice, readNumbers } from "./shared";

const sumMultiples = (lo: number, hi: number, each: number) =>
  Math.floor(hi / each) - Math.floor((lo - 1) / each);

export const M1_NUMBERS_UPPER_MCQ = [
  ...M1_POWER_INFERENCE_MCQ,
  ...M1_PRIME_POWER_MCQ,
  nativeNumericChoice({
    key: "power-of-two-window",
    title: "다른 밑의 거듭제곱 사이에서 같은 수 찾기",
    grade: "중1",
    section: "소수와 거듭제곱",
    difficulty: "심화상",
    basis:
      "밑이 다른 거듭제곱을 같은 밑으로 나타내고 한쪽만 포함하는 지수 범위에서 겹치는 항을 찾는다.",
    make(rng) {
      const t = intBetween(rng, 4, 10);
      const s = intBetween(rng, 2, 3 * t - 3);
      const count = 3 * t - s;
      return {
        parameters: { lower: 2 * s, upper: 4 * t },
        stem: `$4^{${2 * s}}<2^n\\leq 8^{${4 * t}}$을 만족시키는 자연수 $n$을 생각한다. 이 중에서 $2^n$을 $16$의 자연수 거듭제곱으로도 나타낼 수 있는 $n$은 몇 개인가?`,
        answer: count,
        distractors: [count + 1, count - 1, 2 * count, 4 * count],
        solution: `$4^{${2 * s}}$는 $2$를 $${4 * s}$번 곱한 수이고 $8^{${4 * t}}$는 $2$를 $${12 * t}$번 곱한 수이다. 따라서 $${4 * s}<n\\leq ${12 * t}$이다. $16^k$는 $2$를 $4k$번 곱한 수이므로 $n$이 $4$의 배수인 경우를 센다. $k$는 $${s + 1}$부터 $${3 * t}$까지이므로 가능한 $n$은 $${count}$개이다.`,
      };
    },
    solve(stem) {
      const [a, b] = readNumbers(stem, /4\^\{(\d+)\}<2\^n\\leq 8\^\{(\d+)\}/);
      const lower = BigInt(4) ** BigInt(a);
      const upper = BigInt(8) ** BigInt(b);
      let count = 0;
      for (let power = BigInt(16); power <= upper; power *= BigInt(16))
        if (power > lower) count++;
      return count;
    },
  }),
  nativeNumericChoice({
    key: "square-multiple-minimum-multiplier",
    title: "제곱수이면서 주어진 수의 배수가 되는 최소 곱",
    grade: "중1",
    section: "소인수분해",
    difficulty: "심화중",
    basis:
      "소인수별 배수 조건과 제곱수의 짝수 지수를 함께 만족하는 최소 지수를 찾는다.",
    make(rng) {
      const a = 2 * intBetween(rng, 1, 4) + 1;
      const b = 2 * intBetween(rng, 1, 5);
      const c = 2 * intBetween(rng, 1, 2);
      const d = 2 * intBetween(rng, 0, 2) + 1;
      const power = 3 ** (d + 1);
      return {
        parameters: { a, b, c, d },
        stem: `$N=2^{${a}}\\times3^{${b}}\\times5^{${c}}$이다. $Nk$가 어떤 자연수의 제곱이면서 $3^{${b + d}}$의 배수가 되기 위한 가장 작은 자연수 $k$는?`,
        answer: 2 * power,
        distractors: [power, 2 * 3 ** d, 6 * power, 4 * power],
        solution: `자연수의 제곱에서는 각 소인수의 지수가 짝수이다. $2$의 지수 $${a}$는 홀수이므로 적어도 $2$를 한 번 더 곱해야 한다. $3$의 지수는 $${b + d}$ 이상인 짝수여야 하므로 가장 작은 값은 $${b + d + 1}$이고, $3$을 $${d + 1}$번 더 곱해야 한다. $5$의 지수는 이미 짝수이고 다른 소인수를 곱할 필요도 없다. 따라서 가장 작은 $k$는 $2\\times3^{${d + 1}}=${2 * power}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, c, limit] = readNumbers(
        stem,
        /N=2\^\{(\d+)\}\\times3\^\{(\d+)\}\\times5\^\{(\d+)\}.*3\^\{(\d+)\}\$의 배수/,
      );
      const n = 2 ** a * 3 ** b * 5 ** c;
      const factor = 3 ** limit;
      for (let k = 1; k <= 6 * factor; k++)
        if ((n * k) % factor === 0 && Number.isInteger(Math.sqrt(n * k)))
          return k;
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "fixed-gcd-count-in-interval",
    title: "정해진 최대공약수를 갖는 구간 안 자연수",
    grade: "중1",
    section: "공약수와 최대공약수",
    difficulty: "심화상",
    basis:
      "최대공약수를 공통 인수로 꺼낸 뒤 남은 세 소인수 중 하나라도 나누는 후보를 중복 없이 뺀다.",
    make(rng) {
      const g = intBetween(rng, 2, 9);
      const lo = intBetween(rng, 12, 45);
      const hi = lo + intBetween(rng, 40, 85);
      const n = hi - lo + 1;
      const mult = (d: number) => sumMultiples(lo, hi, d);
      const noTwo = n - mult(2);
      const noTwoThree = noTwo - mult(3) + mult(6);
      const noTwoFive = noTwo - mult(5) + mult(10);
      const answer = noTwoThree - mult(5) + mult(10) + mult(15) - mult(30);
      return {
        parameters: { g, lo, hi },
        stem: `두 수 $${30 * g}$와 $x$의 최대공약수가 $${g}$이다. $${g * lo}\\leq x\\leq ${g * hi}$인 자연수 $x$는 몇 개인가?`,
        answer,
        distractors: [n, noTwo, noTwoThree, noTwoFive],
        solution: `$x=${g}t$라 놓으면 $${30 * g}=${g}\\times30$이므로 $30$과 $t$의 최대공약수는 $1$이어야 한다. 따라서 $t$는 $${lo}$부터 $${hi}$까지의 정수 중 $2$, $3$, $5$ 어느 것으로도 나누어떨어지지 않는 수이다. 전체 $${n}$개에서 각각의 배수 개수 $${mult(2)},${mult(3)},${mult(5)}$를 뺀 뒤, 두 번 뺀 $6,10,15$의 배수 개수 $${mult(6)},${mult(10)},${mult(15)}$를 더한다. 마지막으로 세 수의 공배수 $30$의 배수 $${mult(30)}$개를 빼면 $${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [base, g, lo, hi] = readNumbers(
        stem,
        /두 수 \$(\d+)\$와 \$x\$의 최대공약수가 \$(\d+)\$이다\. \$(\d+)\\leq x\\leq (\d+)\$/,
      );
      const gcd = (a: number, b: number): number =>
        b === 0 ? a : gcd(b, a % b);
      let count = 0;
      for (let x = lo; x <= hi; x++) if (gcd(base, x) === g) count++;
      return count;
    },
  }),
  nativeNumericChoice({
    key: "exactly-two-periodic-bells",
    title: "서로 다른 주기의 종 세 개 중 정확히 둘이 울리는 때",
    grade: "중1",
    section: "공배수와 최소공배수",
    difficulty: "심화상",
    basis:
      "세 쌍의 최소공배수를 모두 구한 뒤 세 종이 함께 울리는 시각을 중복 없이 제외한다.",
    make(rng) {
      const k = intBetween(rng, 2, 9);
      const repeats = intBetween(rng, 2, 12);
      const seconds = k * (36 * repeats + intBetween(rng, 18, 23));
      return {
        parameters: { k, seconds },
        stem: `세 종이 각각 $${4 * k}$초, $${6 * k}$초, $${9 * k}$초마다 울린다. 세 종이 동시에 울린 직후부터 $${seconds}$초가 될 때까지, 세 종 중 정확히 두 종만 울리는 시각은 몇 번인가?`,
        answer: 3 * repeats + 2,
        distractors: [repeats + 1, repeats, 4 * repeats + 2, 6 * repeats + 2],
        solution: `첫째와 둘째 종은 $${12 * k}$초마다, 첫째와 셋째 종은 $${36 * k}$초마다, 둘째와 셋째 종은 $${18 * k}$초마다 함께 울린다. 세 종이 모두 울리는 주기는 $${36 * k}$초이다. 첫째와 셋째가 울릴 때는 언제나 둘째도 울리므로 이 짝만 울리는 경우는 없다. 나머지 두 짝에 대해 공배수 시각은 각각 $${3 * repeats + 1}$번과 $${2 * repeats + 1}$번이고, 각 목록에서 세 종이 모두 울리는 $${repeats}$번씩을 빼면 모두 $${3 * repeats + 2}$번이다.`,
      };
    },
    solve(stem) {
      const [a, b, c, end] = readNumbers(
        stem,
        /각각 \$(\d+)\$초, \$(\d+)\$초, \$(\d+)\$초마다.*직후부터 \$(\d+)\$초/,
      );
      let count = 0;
      for (let t = 1; t <= end; t++)
        if ([a, b, c].filter((d) => t % d === 0).length === 2) count++;
      return count;
    },
  }),
  nativeNumericChoice({
    key: "reserve-then-largest-identical-packets",
    title: "일부를 남겨 둔 뒤 똑같은 꾸러미 최대 개수",
    grade: "중1",
    section: "최대공약수와 최소공배수의 활용",
    difficulty: "심화중",
    basis:
      "먼저 제외할 수량과 실제 배분량을 구별하고, 최대공약수로 정한 묶음에서 한 묶음의 크기를 구한다.",
    make(rng) {
      const g = intBetween(rng, 26, 34);
      const a = intBetween(rng, 2, 5);
      const b = a + 1;
      const r = intBetween(rng, 1, 7);
      const s = intBetween(rng, 1, 7);
      return {
        parameters: { g, a, b, r, s },
        stem: `색연필 $${g * a + r}$자루와 지우개 $${g * b + s}$개 중 색연필 $${r}$자루와 지우개 $${s}$개는 전시하고, 나머지는 남김없이 여러 꾸러미에 담는다. 각 꾸러미의 색연필 수는 서로 같고 지우개 수도 서로 같다. 꾸러미 수가 가장 많을 때 한 꾸러미에 든 색연필과 지우개의 수를 더하면?`,
        answer: a + b,
        distractors: [g, a, b, a + b + r + s],
        solution: `전시에 쓸 것을 빼면 색연필 $${g * a}$자루, 지우개 $${g * b}$개가 남는다. 두 수를 모두 나누는 수만 꾸러미 수가 될 수 있다. 두 수를 $${g}$로 나눈 $${a}$와 $${b}$는 이웃하는 자연수로 서로소이므로 최대공약수는 $${g}$이다. 따라서 각 꾸러미에는 색연필 $${a}$자루와 지우개 $${b}$개가 들어가고, 두 수의 합은 $${a + b}$이다.`,
      };
    },
    solve(stem) {
      const [p, e, r, s] = readNumbers(
        stem,
        /색연필 \$(\d+)\$자루와 지우개 \$(\d+)\$개 중 색연필 \$(\d+)\$자루와 지우개 \$(\d+)\$개/,
      );
      for (let packets = Math.min(p - r, e - s); packets >= 1; packets--)
        if ((p - r) % packets === 0 && (e - s) % packets === 0)
          return (p + e - r - s) / packets;
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "negative-reciprocal-classification",
    title: "서로 역수인 두 유리수 중 어느 쪽이 정수인가",
    grade: "중1",
    section: "정수와 유리수",
    difficulty: "심화중",
    basis:
      "음의 정수에서 분모·분자의 역할을 바꾸어 두 정수 조건을 분리하고 예외인 같은 절댓값을 처리한다.",
    make(rng) {
      const g = intBetween(rng, 2, 12);
      const n = 6 * g;
      const limit = 2 * n + intBetween(rng, 1, n - 1);
      const factors = Array.from({ length: n - 1 }, (_, i) => i + 1).filter(
        (i) => n % i === 0,
      );
      return {
        parameters: { n, limit },
        stem: `$x$는 $-${limit}$ 이상 $-1$ 이하인 정수이다. 두 유리수 $\\dfrac{x}{${n}}$, $\\dfrac{${n}}x$ 중 정확히 하나가 정수가 되게 하는 $x$는 몇 개인가?`,
        answer: factors.length + 1,
        distractors: [
          factors.length,
          factors.length + 2,
          factors.length + 3,
          1,
        ],
        solution: `$\\dfrac{x}{${n}}$가 정수이려면 $|x|$가 $${n}$의 배수여야 한다. 주어진 범위에서는 $x=-${n},-${2 * n}$이 가능하다. $\\dfrac{${n}}x$가 정수이려면 $|x|$가 $${n}$의 약수여야 한다. $x=-${n}$에서는 두 수가 모두 정수여서 제외한다. 따라서 $-${2 * n}$ 한 가지와 $${n}$보다 작은 약수 $${factors.join(", ")}$에 대응하는 $${factors.length}$가지를 합해 $${factors.length + 1}$개이다.`,
      };
    },
    solve(stem) {
      const [limit, a, b] = readNumbers(
        stem,
        /-([0-9]+)\$ 이상 \$-1\$.*\\dfrac\{x\}\{(\d+)\}\$, \$\\dfrac\{(\d+)\}x/,
      );
      let count = 0;
      for (let x = -limit; x < 0; x++)
        if (Number.isInteger(x / a) !== Number.isInteger(b / x)) count++;
      return count;
    },
  }),
];
