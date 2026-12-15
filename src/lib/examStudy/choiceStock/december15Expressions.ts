import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const DECEMBER_15_EXPRESSION_CONSTRUCTIONS = [
  construction({
    key: "first-truncation-within-an-exact-fractional-error",
    title: "순환소수를 잘랐을 때 오차가 기준보다 작은 첫 자리",
    grade: "중2",
    section: "순환소수의 분수 표현",
    difficulty: "심화상",
    basis:
      "두 자리마다 반복되는 절단 오차를 기약분수로 비교하고 네 자리와 다섯 자리의 차이를 확인한다.",
    stem: "$0.\\overline{27}$에서 소수점 아래 처음 $n$자리까지만 남기고 나머지를 모두 버린다. 원래 수와 남긴 수의 차가 $\\dfrac{1}{40000}$보다 작아지게 하는 가장 작은 자연수 $n$은?",
    answer: 5,
    distractors: [3, 4, 6, 7],
    solution:
      "원래 수는 $27/99=3/11$이다. 네 자리까지만 쓰면 차는 $3/11-2727/10000=3/110000$으로 $1/40000$보다 크다. 다섯 자리까지만 쓰면 차는 $3/11-27272/100000=8/1100000$으로 $1/40000$보다 작다. 남기는 자리가 늘면 오차가 줄어들므로 처음 만족하는 자리는 다섯째이다.",
    solve(stem) {
      const [block, bound] = readNumbers(
        stem,
        /0\.\\overline\{(\d+)\}.*\\dfrac\{1\}\{(\d+)\}/,
      );
      const digits = String(block);
      const denominator = BigInt(10 ** digits.length - 1);
      let numerator = BigInt(block),
        scale = BigInt(1);
      for (let n = 1; n <= String(bound).length + 1; n++) {
        numerator = (numerator * BigInt(10)) % denominator;
        scale *= BigInt(10);
        if (numerator * BigInt(bound) < scale * denominator) return n;
      }
      return NaN;
    },
  }),
  construction({
    key: "three-digit-periods-whose-product-terminates",
    title: "두 순환소수를 곱했을 때 유한소수가 되는 순환마디 찾기",
    grade: "중2",
    section: "순환소수의 분수 표현",
    difficulty: "심화상",
    basis:
      "각 순환소수를 분수로 바꾼 뒤 한 분수의 분자가 다른 분모의 소인수를 없애는지 추적한다.",
    stem: "세 자리 자연수 $N$의 세 숫자를 묶음으로 하여 소수점 아래에 반복해서 쓴 수를 $0.\\overline{N}$이라 한다. $4.\\overline{1}\\times0.\\overline{N}$이 유한소수가 되는 모든 $N$을 더하면?",
    answer: 2430,
    distractors: [729, 1458, 2187, 2673],
    solution:
      "$4.\\overline{1}=37/9$이고 $0.\\overline{N}=N/999$이다. $999=27\\times37$이므로 곱은 $N/243$이다. 분모 $243$에는 소인수 $3$만 있으므로 유한소수가 되려면 $N$이 $243$의 배수여야 한다. 세 자리 배수는 $243,486,729,972$이고 합은 $2430$이다.",
    solve(stem) {
      const [whole, block] = readNumbers(
        stem,
        /\$(\d+)\.\\overline\{(\d+)\}\\times0\.\\overline\{N\}/,
      );
      const leftDenominator = 10 ** String(block).length - 1;
      const leftNumerator = whole * leftDenominator + block;
      const denominator = leftDenominator * 999;
      let sum = 0;
      for (let n = 100; n <= 999; n++) {
        // A denominator made of nines is coprime to 10, so termination requires exact cancellation.
        if ((leftNumerator * n) % denominator === 0) sum += n;
      }
      return sum;
    },
  }),
  construction({
    key: "closest-two-digit-repeating-fraction-with-a-digit-condition",
    title: "두 자리 숫자의 합에 제한을 두고 가장 가까운 순환소수 찾기",
    grade: "중2",
    section: "순환소수의 분수 표현",
    difficulty: "심화중",
    basis:
      "같은 분모를 갖는 후보를 유한소수와의 거리로 비교하되 가까운 쪽부터 숫자 조건을 적용한다.",
    stem: "두 자리 자연수 $N$의 두 숫자를 묶음으로 하여 소수점 아래에 반복해서 쓴 수를 $0.\\overline{N}$이라 한다. $N$의 두 숫자의 합이 소수일 때, $0.35$와의 차의 절댓값이 가장 작은 $0.\\overline{N}$의 $N$은?",
    answer: 34,
    distractors: [32, 35, 36, 38],
    solution:
      "$0.\\overline{N}=N/99$이므로 $0.35$에 가까우려면 $N$이 $99\\times0.35=34.65$에 가까워야 한다. 가장 가까운 정수 $35$의 두 숫자의 합은 $8$이라 조건에 맞지 않는다. 그다음으로 가까운 $34$의 숫자 합은 $7$로 소수이므로 답은 $34$이다.",
    solve(stem) {
      const [target] = readNumbers(stem, /\$0\.(\d+)\$와의 차/);
      const scale = 10 ** String(target).length;
      const primes = new Set([2, 3, 5, 7, 11, 13, 17]);
      const allowed = Array.from({ length: 90 }, (_, n) => n + 10).filter((n) =>
        primes.has(Math.floor(n / 10) + (n % 10)),
      );
      const distance = (n: number) => Math.abs(scale * n - 99 * target);
      allowed.sort((a, b) => distance(a) - distance(b));
      return distance(allowed[0]) === distance(allowed[1]) ? NaN : allowed[0];
    },
  }),
  construction({
    key: "fractional-coefficient-with-no-letters-in-the-denominator",
    title: "문자는 분모에서 사라지고 계수만 분수로 남는 나눗셈 찾기",
    grade: "중2",
    section: "단항식의 곱셈과 나눗셈",
    difficulty: "심화중",
    basis:
      "계수의 약분과 문자의 지수 제한을 따로 계산한 뒤 두 조건을 동시에 만족하는 지수를 고른다.",
    stem: "자연수 $n$에 대하여 $(36x^6y^5)^2\\div(6xy^2)^n$을 정리한다. 계수는 정수가 아니지만 분모에 문자가 남지 않게 하는 $n$은? (단, $x,y$는 $0$이 아니다.)",
    answer: 5,
    distractors: [3, 4, 6, 10],
    solution:
      "$36^2=6^4$이므로 계수가 정수가 아니려면 $n>4$이다. $x$의 지수는 $12-n$, $y$의 지수는 $10-2n$이다. 분모에 문자가 남지 않으려면 두 값 모두 음이 아니어야 하므로 $n\\le 5$이다. 따라서 $n=5$이다.",
    solve(stem) {
      const [a, x, y, power, b, dy] = readNumbers(
        stem,
        /\((\d+)x\^(\d+)y\^(\d+)\)\^(\d+)\\div\((\d+)xy\^(\d+)\)\^n/,
      );
      const answers = [];
      for (let n = 1; n <= Math.min(x * power, (y * power) / dy); n++)
        if (BigInt(a) ** BigInt(power) % BigInt(b) ** BigInt(n) !== BigInt(0))
          answers.push(n);
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
  construction({
    key: "balance-given-monomial-values-to-get-a-third",
    title: "주어진 두 단항식의 곱과 몫으로 새 단항식의 값 구하기",
    grade: "중2",
    section: "단항식의 곱셈과 나눗셈",
    difficulty: "심화중",
    basis:
      "각 문자의 지수를 맞추어 주어진 단항식을 몇 번 곱하고 나눌지 결정하며 문자값 자체는 구하지 않는다.",
    stem: "$x^2y=12$, $xy^2=27$일 때 $x^5y$의 값은?",
    answer: 64,
    distractors: [8, 16, 54, 144],
    solution:
      "$x^2y$를 세제곱하면 $x^6y^3$이다. 이를 $xy^2$로 나누면 $x^5y$가 되므로 그 값은 $12^3\\div27=64$이다.",
    solve(stem) {
      const [firstPower, first, secondPower, second, targetPower] = readNumbers(
        stem,
        /x\^(\d+)y=(\d+).*xy\^(\d+)=(\d+).*x\^(\d+)y/,
      );
      // Raise the monomials to the determinant so x and y can be isolated separately.
      const determinant = firstPower * secondPower - 1;
      const upper =
        BigInt(first) ** BigInt(secondPower * targetPower) *
        BigInt(second) ** BigInt(firstPower);
      const lower = BigInt(second) ** BigInt(targetPower) * BigInt(first);
      const integer = Math.round(
        Math.pow(Number(upper) / Number(lower), 1 / determinant),
      );
      return BigInt(integer) ** BigInt(determinant) * lower === upper
        ? integer
        : NaN;
    },
  }),
  construction({
    key: "count-exponents-for-a-sign-independent-of-variable-signs",
    title: "어떤 부호의 문자를 대입해도 음수인 단항식의 지수쌍",
    grade: "중2",
    section: "단항식의 곱셈과 나눗셈",
    difficulty: "심화중",
    basis:
      "계수의 부호와 두 문자의 지수가 짝수여야 하는 조건을 각각 구하고 제한된 순서쌍을 센다.",
    stem: "$a,b$는 $1$ 이상 $6$ 이하인 자연수이고 $a+b\\le 8$이다. $(-2x^3y)^a\\times(3xy^2)^b\\div(-6xy^2)$의 값이 $0$이 아닌 모든 실수 $x,y$에서 음수가 되게 하는 순서쌍 $(a,b)$는 몇 개인가?",
    answer: 6,
    distractors: [4, 7, 9, 12],
    solution:
      "계수가 음수이려면 $a$가 짝수여야 한다. 두 문자의 부호를 바꿔도 전체 부호가 같으려면 $x$의 지수 $3a+b-1$과 $y$의 지수 $a+2b-2$가 모두 짝수여야 한다. $a$가 짝수이면 두 번째 지수는 항상 짝수이고 첫 번째 지수가 짝수이려면 $b$가 홀수여야 한다. $a=2,4,6$에 따라 가능한 $b$는 각각 $3,2,1$개여서 모두 $6$쌍이다.",
    solve(stem) {
      const [min, max, sum, c1, x1, c2, y2, denominator, yd] = readNumbers(
        stem,
        /\$(\d+)\$ 이상 \$(\d+)\$ 이하.*a\+b\\le (\d+).*\((-\d+)x\^(\d+)y\)\^a\\times\((\d+)xy\^(\d+)\)\^b\\div\((-\d+)xy\^(\d+)\)/,
      );
      const signs = [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ];
      let count = 0;
      for (let a = min; a <= max; a++)
        for (let b = min; b <= max && a + b <= sum; b++) {
          if (
            signs.every(
              ([x, y]) =>
                ((c1 * x ** x1 * y) ** a * (c2 * x * y ** y2) ** b) /
                  (denominator * x * y ** yd) <
                0,
            )
          )
            count++;
        }
      return count;
    },
  }),
  construction({
    key: "factor-a-monomial-with-asymmetric-conditions-on-both-factors",
    title: "계수와 지수 제한이 서로 다른 두 단항식으로 나누기",
    grade: "중2",
    section: "단항식의 곱셈과 나눗셈",
    difficulty: "심화중",
    basis:
      "두 인수의 계수 분배와 문자 지수 분배를 독립적으로 셀 수 있음을 이용한다.",
    stem: "$90x^6y^4$를 계수가 모두 자연수인 두 단항식 $A,B$의 곱으로 나타낸다. $A$의 계수는 $3$의 배수이고 두 문자의 지수의 합은 $3$이다. $B$의 계수는 홀수이고 $x,y$의 지수가 각각 $2$ 이상이다. 가능한 순서쌍 $(A,B)$는 몇 개인가?",
    answer: 12,
    distractors: [4, 9, 16, 18],
    solution:
      "$B$의 계수는 $90$의 홀수 약수이다. $90$을 그 계수로 나눈 몫이 $3$의 배수가 되려면 $9,45$는 제외하므로 가능한 계수는 $1,3,5,15$이다. $A$의 $y$ 지수는 $0,1,2$이고 그때 $x$ 지수는 $3,2,1$이다. 세 경우에서 $B$의 두 지수는 모두 $2$ 이상이다. 계수와 지수는 따로 고를 수 있으므로 $4\\times3=12$쌍이다.",
    solve(stem) {
      const [coefficient, xDegree, yDegree, multiple, degree, minimum] =
        readNumbers(
          stem,
          /\$(\d+)x\^(\d+)y\^(\d+)\$.*계수는 \$(\d+)\$의 배수이고.*합은 \$(\d+)\$이다.*각각 \$(\d+)\$ 이상이다/,
        );
      let count = 0;
      for (let b = 1; b <= coefficient; b += 2) {
        if (coefficient % (b * multiple) !== 0) continue;
        for (let x = 0; x <= degree; x++) {
          const y = degree - x;
          if (xDegree - x >= minimum && yDegree - y >= minimum) count++;
        }
      }
      return count;
    },
  }),
];
