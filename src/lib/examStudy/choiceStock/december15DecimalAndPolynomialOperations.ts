import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const DECEMBER_15_DECIMAL_AND_POLYNOMIAL_OPERATION_CONSTRUCTIONS = [
  construction({
    key: "first-step-count-that-accumulates-a-recurring-decimal-roundoff-gap",
    title: "같은 순환소수를 반복해서 더할 때 절사 오차가 처음 커지는 횟수",
    grade: "중2",
    section: "순환소수를 포함한 식의 계산",
    difficulty: "심화중",
    basis:
      "정확한 순환소수와 잘라 둔 소수의 한 번 오차를 구하고 그 차가 쌓이는 횟수를 역산한다.",
    stem: "$1.2\\overline{8}$을 정확히 더하는 계산기와 이 수를 $1.28$로 잘라 더하는 계산기가 있다. 두 계산기는 모두 $0$에서 시작해 각자의 수를 같은 횟수만큼 더한다. 처음으로 두 합의 차가 $0.15$ 이상이 되려면 최소 몇 번씩 더해야 하는가?",
    answer: 17,
    distractors: [15, 16, 18, 19],
    solution:
      "$1.2\\overline{8}=58/45$이고 $1.28=32/25$이다. 한 번 더할 때의 차는 $58/45-32/25=2/225$이다. $16$번이면 차가 $32/225$로 $3/20$보다 작고, $17$번이면 $34/225$로 $3/20$보다 크다. 매번 차가 커지므로 답은 $17$번이다.",
    solve(stem) {
      const [whole, tenth, repeated, short, limit] = readNumbers(
        stem,
        /\$(\d+)\.(\d)\\overline\{(\d)\}\$.*\$1\.(\d{2})\$로.*차가 \$0\.(\d{2})\$/,
      );
      const exact = whole * 900 + tenth * 90 + repeated * 10;
      const approx = (100 + short) * 9;
      if (exact <= approx) return NaN;
      let totalA = 0,
        totalB = 0,
        n = 0;
      while (totalA - totalB < limit * 9) {
        totalA += exact;
        totalB += approx;
        n++;
      }
      return n;
    },
  }),
  construction({
    key: "reverse-a-repeated-affine-operation-on-recurring-decimals",
    title: "같은 순환소수 연산을 세 번 한 결과에서 처음 수 복원하기",
    grade: "중2",
    section: "순환소수를 포함한 식의 계산",
    difficulty: "심화중",
    basis:
      "정확한 두 순환소수를 분수로 바꾸어 곱셈과 덧셈을 반대 순서로 여러 번 되돌린다.",
    stem: "현재 수에 $0.\\overline{3}$을 곱한 뒤 $0.\\overline{6}$을 더하는 것을 한 번의 계산이라고 한다. 같은 계산을 $3$번 연속 했더니 $1.\\overline{3}$이 되었다. 처음 수는?",
    answer: 10,
    distractors: [2, 4, 9, 11],
    solution:
      "한 번의 계산은 현재 수에 $1/3$을 곱하고 $2/3$을 더한다. 따라서 결과에서 $2/3$을 뺀 뒤 $3$을 곱하면 직전 수를 얻는다. $1.\\overline{3}=4/3$에서 시작해 세 번 되돌리면 차례로 $2,4,10$이다.",
    solve(stem) {
      const [factor, added, count, whole, decimal] = readNumbers(
        stem,
        /0\.\\overline\{(\d)\}.*0\.\\overline\{(\d)\}.*\$(\d+)\$번 연속.*\$(\d+)\.\\overline\{(\d)\}/,
      );
      const denominator = 9 ** count;
      // Forward application contracts starting values by the constant factor each time.
      const offset = (n: number) => {
        let top = n,
          scale = 1;
        for (let i = 0; i < count; i++) {
          top = top * factor + added * scale;
          scale *= 9;
        }
        return top;
      };
      return (
        ((denominator * (9 * whole + decimal)) / 9 - offset(0)) /
        (offset(1) - offset(0))
      );
    },
  }),
  construction({
    key: "exactly-one-integer-from-two-recurring-decimal-weighted-quotients",
    title: "순환소수로 만든 두 몫 중 하나만 정수가 되는 경우",
    grade: "중2",
    section: "순환소수를 포함한 식의 계산",
    difficulty: "심화상",
    basis:
      "두 몫을 각각 정수 계수 분수로 바꾼 뒤, 한 정수 조건이 다른 정수 조건에 포함되는지를 구분한다.",
    stem: "$x=0.\\overline{45}$, $y=0.\\overline{27}$이다. $1$ 이상 $30$ 이하의 자연수 $n$에 대해 $\\dfrac{nx+y}{x+y}$와 $\\dfrac{nx-y}{x-y}$ 중 정확히 하나만 정수가 되는 $n$은 몇 개인가?",
    answer: 11,
    distractors: [4, 15, 19, 26],
    solution:
      "$x=5/11$, $y=3/11$이므로 두 몫은 각각 $(5n+3)/8$, $(5n-3)/2$이다. 둘째 몫이 정수가 되는 $n$은 홀수 $15$개이다. 첫째 몫이 정수가 되려면 $5n+3=5(n-1)+8$이 $8$의 배수여야 하므로 $n=1,9,17,25$이다. 이 네 수는 모두 홀수이므로 둘째 몫만 정수인 $15-4=11$개만 남는다.",
    solve(stem) {
      const [a, b, low, high] = readNumbers(
        stem,
        /x=0\.\\overline\{(\d+)\}.*y=0\.\\overline\{(\d+)\}.*\$(\d+)\$ 이상 \$(\d+)\$ 이하/,
      );
      let count = 0;
      for (let n = low; n <= high; n++)
        if (((n * a + b) % (a + b) === 0) !== ((n * a - b) % (a - b) === 0))
          count++;
      return count;
    },
  }),
  construction({
    key: "choose-an-adjustment-so-two-polynomial-operations-commute",
    title: "두 다항식 연산의 순서를 바꾸어도 같도록 조정하기",
    grade: "중2",
    section: "다항식의 곱셈과 나눗셈",
    difficulty: "심화상",
    basis:
      "임의의 다항식에 곱셈과 나눗셈을 서로 다른 순서로 적용한 뒤 추가되는 항이 같아지는 계수를 구한다.",
    stem: "다항식 $P$에 연산 가를 하면 $3xP+12x^2-4x$, 연산 나를 하면 $\\dfrac P2+kx$가 된다. 두 연산을 각각 한 번씩 이어서 할 때, 어떤 다항식에서 시작하더라도 순서를 바꾼 결과가 같은 $k$는?",
    answer: -2,
    distractors: [-6, -1, 2, 6],
    solution:
      "나를 먼저 하면 가까지 한 결과는 $(3xP)/2+(3k+12)x^2-4x$이다. 가를 먼저 하면 나까지 한 결과는 $(3xP)/2+6x^2+(k-2)x$이다. 두 결과의 이차항이 같으려면 $3k+12=6$, 일차항이 같으려면 $-4=k-2$이어야 한다. 두 조건 모두 $k=-2$일 때 맞는다.",
    solve(stem) {
      const [factor, square, linear, divisor] = readNumbers(
        stem,
        /(\d+)xP\+(\d+)x\^2-(\d+)x.*\\dfrac P(\d)\+kx/,
      );
      const choices = [];
      for (let k = -square; k <= square; k++) {
        const same = [1, 2, 3].every((x) => {
          const first = (p: number) =>
            factor * x * p + square * x * x - linear * x;
          const second = (p: number) => p / divisor + k * x;
          return first(second(x + 1)) === second(first(x + 1));
        });
        if (same) choices.push(k);
      }
      return choices.length === 1 ? choices[0] : NaN;
    },
  }),
  construction({
    key: "recover-a-sum-of-two-polynomials-from-two-quotient-records",
    title: "두 나눗셈 기록을 함께 써서 원래 다항식의 합 구하기",
    grade: "중2",
    section: "다항식의 곱셈과 나눗셈",
    difficulty: "심화상",
    basis:
      "두 몫에서 반복되는 나눗셈을 같은 꼴로 만들어 한 다항식을 없앤 뒤 원래 식을 복원한다.",
    stem: "다항식 $A,B$가 $\\dfrac{A+2xB}{2x}=5x^2-7x+7$, $\\dfrac{A-xB}{x}=4x^2-5x-1$을 만족한다. $A+B$에서 $x^2$의 계수는? (단, $x\\ne0$이다.)",
    answer: -6,
    distractors: [-10, -8, -4, 2],
    solution:
      "첫 몫을 두 배 하면 $A/x+2B$이고, 둘째 몫은 $A/x-B$이다. 둘을 빼면 $3B=6x^2-9x+15$이므로 $B=2x^2-3x+5$이다. 첫 몫에서 $B$를 빼고 $2x$를 곱하면 $A=2x(3x^2-4x+2)$이다. 따라서 $A+B$에서 $x^2$의 계수는 $-8+2=-6$이다.",
    solve(stem) {
      const [a, b, c, d, e, f] = readNumbers(
        stem,
        /=(\d+)x\^2(-\d+)x\+(\d+).*=(\d+)x\^2(-\d+)x(-\d+)/,
      );
      const at = (x: number) => {
        const first = a * x * x + b * x + c,
          second = d * x * x + e * x + f;
        const B = (2 * first - second) / 3;
        const A = x * (second + B);
        return A + B;
      };
      return (at(1) + at(-1)) / 2 - at(0);
    },
  }),
  construction({
    key: "recover-a-coefficient-hidden-by-input-scaling-and-division",
    title: "입력을 두 배 한 다항식의 몫에서 사라진 계수까지 복원하기",
    grade: "중2",
    section: "다항식의 곱셈과 나눗셈",
    difficulty: "심화상",
    basis:
      "차수별로 같은 입력 확대가 다른 배율을 만든다는 점을 적용하고, 사라진 항은 다른 한 점의 값으로 복원한다.",
    stem: "$P(x)=ax^3+bx^2+cx$이다. $x\\ne0$일 때 $\\dfrac{P(2x)-2P(x)}{2x}=15x^2-4x$이고, $P(1)=8$이다. $P(-1)$의 값은?",
    answer: -16,
    distractors: [-12, -8, -2, 8],
    solution:
      "분자는 $6ax^3+2bx^2$가 되어 일차항이 사라진다. 이를 $2x$로 나누면 $3ax^2+bx$이므로 $a=5,b=-4$이다. $P(1)=5-4+c=8$에서 $c=7$이므로 $P(-1)=-5-4-7=-16$이다.",
    solve(stem) {
      const [square, linear, value] = readNumbers(
        stem,
        /=(\d+)x\^2(-\d+)x.*P\(1\)=(\d+)/,
      );
      const atTwo = value * 2 + 2 * (square + linear);
      const atFour = atTwo * 2 + 4 * (square * 4 + linear * 2);
      // P(z)/z is quadratic. Interpolate its value at -1 from 1, 2 and 4.
      return -(5 * value - (5 * atTwo) / 2 + atFour / 4);
    },
  }),
  construction({
    key: "count-pairs-allowed-by-the-original-polynomial-quotient",
    title: "단항식으로 약분하기 전부터 계산할 수 있는 정수쌍 찾기",
    grade: "중2",
    section: "다항식의 곱셈과 나눗셈",
    difficulty: "심화상",
    basis:
      "다항식을 단항식으로 나눈 결과에서 두 문자 조건을 구하고, 원래 분모가 0인 후보를 따로 제외한다.",
    stem: "$x,y$는 각각 $-4$ 이상 $4$ 이하인 정수이다. $\\dfrac{6x^2y+4xy^2}{2xy}-\\dfrac{2x^2y-8xy^2}{2xy}$를 계산할 수 있고 그 값이 $12$가 되는 순서쌍 $(x,y)$는 몇 개인가?",
    answer: 2,
    distractors: [1, 3, 4, 5],
    solution:
      "원래 두 분모가 $2xy$이므로 $x$와 $y$가 모두 $0$이 아니어야 한다. 약분한 식은 $(3x+2y)-(x-4y)=2x+6y$이고, 값이 $12$이면 $x=6-3y$이다. 범위 안에서 가능한 $y$는 $1,2,3$이고 $x$는 각각 $3,0,-3$이다. 가운데 쌍은 나눗셈을 할 수 없으므로 두 쌍이 남는다.",
    solve(stem) {
      const [low, high, a, b, c, d, e, f, value] = readNumbers(
        stem,
        /\$(-\d+)\$ 이상 \$(\d+)\$ 이하.*\{(\d+)x\^2y\+(\d+)xy\^2\}\{(\d+)xy\}.*\{(\d+)x\^2y(-\d+)xy\^2\}\{(\d+)xy\}.*값이 \$(\d+)\$/,
      );
      let count = 0;
      for (let x = low; x <= high; x++)
        for (let y = low; y <= high; y++) {
          if (x * y === 0) continue;
          const left = (a * x * x * y + b * x * y * y) / (c * x * y);
          const right = (d * x * x * y + e * x * y * y) / (f * x * y);
          if (left - right === value) count++;
        }
      return count;
    },
  }),
];
