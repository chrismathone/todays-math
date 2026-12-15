import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const DECEMBER_15_REAL_PRODUCT_CONSTRUCTIONS = [
  construction({
    key: "odd-powers-cancel-in-a-difference-of-irrational-powers",
    title: "홀수 거듭제곱의 무리수 부분까지 소거되는 지수 찾기",
    grade: "중3",
    section: "무리수와 실수",
    difficulty: "심화상",
    basis:
      "지수의 홀짝에 따라 유리수인 항과 무리수인 항을 구분하고 무리수 항 사이의 상쇄 가능성을 확인한다.",
    stem: "$1$ 이상 $7$ 이하의 자연수 $n$에 대해 $(\\sqrt{3})^n-3(\\sqrt{3})^{8-n}$이 유리수가 되는 모든 $n$을 더하면?",
    answer: 17,
    distractors: [5, 12, 16, 28],
    solution:
      "$n$이 짝수이면 두 거듭제곱이 모두 정수여서 $n=2,4,6$은 조건을 만족한다. $n$이 홀수이면 각 항은 $\\sqrt3$의 정수배이다. 그 차가 유리수일 때 두 항의 계수가 같아야 한다. $3=(\\sqrt3)^2$이므로 $n=10-n$, 즉 $n=5$에서 두 항이 지워진다. 합은 $2+4+6+5=17$이다.",
    solve(stem) {
      const [low, high, base, multiple, exponent] = readNumbers(
        stem,
        /\$(\d+)\$ 이상 \$(\d+)\$ 이하.*\\sqrt\{(\d+)\}\)\^n-(\d+)\(\\sqrt\{\d+\}\)\^\{(\d+)-n\}/,
      );
      let sum = 0;
      for (let n = low; n <= high; n++) {
        let coefficient = 0;
        if (n % 2 === 1) coefficient += base ** Math.floor(n / 2);
        if ((exponent - n) % 2 === 1)
          coefficient -= multiple * base ** Math.floor((exponent - n) / 2);
        if (coefficient === 0) sum += n;
      }
      return sum;
    },
  }),
  construction({
    key: "make-a-quotient-of-two-surd-expressions-rational",
    title: "정수항과 근호항의 비를 맞춰 몫이 유리수가 되는 값 찾기",
    grade: "중3",
    section: "무리수와 실수",
    difficulty: "심화상",
    basis:
      "몫이 유리수라고 놓으면 분자와 분모에 있는 유리수 부분과 무리수 부분이 같은 비를 가져야 함을 이용한다.",
    stem: "정수 $k$에 대해 $\\dfrac{k+3\\sqrt{2}}{4-\\sqrt{8}}$이 유리수가 되도록 하는 $k$는?",
    answer: -6,
    distractors: [-12, -3, 3, 6],
    solution:
      "몫을 유리수 $r$이라 두면 $k+3\\sqrt2=r(4-2\\sqrt2)$이다. $k-4r=(-2r-3)\\sqrt2$에서 왼쪽이 유리수이므로 오른쪽의 $\\sqrt2$의 계수는 $0$이어야 한다. 따라서 $r=-3/2$이고 $k=4r=-6$이다. 이 값을 넣으면 몫은 실제로 $-3/2$이다.",
    solve(stem) {
      const [numeratorScale, base, denominatorConstant, otherRadicand] =
        readNumbers(stem, /k\+(\d+)\\sqrt\{(\d+)\}\}\{(\d+)-\\sqrt\{(\d+)\}/);
      const radicalScale = Math.sqrt(otherRadicand / base);
      if (
        !Number.isInteger(radicalScale) ||
        denominatorConstant ** 2 === otherRadicand
      )
        return NaN;
      // Rationalizing leaves radical coefficient k * radicalScale + numeratorScale * denominatorConstant.
      return (-numeratorScale * denominatorConstant) / radicalScale;
    },
  }),
  construction({
    key: "classify-sums-and-quotients-of-a-shifted-nonperiodic-decimal",
    title: "순환하지 않는 소수를 옮겨 만든 두 수의 식을 유리수인지 판정하기",
    grade: "중3",
    section: "무리수와 실수",
    difficulty: "심화상",
    basis:
      "자리 이동으로 얻은 두 무리수의 관계를 이용해 합과 차의 소거, 분자와 분모의 배수 관계를 구별한다.",
    stem: "소수 $x=0.101001000100001\\ldots$는 숫자 $1$ 사이에 $0$을 $1$개, $2$개, $3$개와 같이 한 개씩 늘려 쓴 것이다. $y=10x-1$일 때 다음 다섯 값 $10x-y$, $x+y$, $2y-20x$, $\\dfrac yx$, $\\dfrac{y+1}x$ 중 유리수는 몇 개인가?",
    answer: 3,
    distractors: [1, 2, 4, 5],
    solution:
      "$x$는 $1$이 계속 나오지만 그 사이의 $0$이 늘어나므로 순환하지 않는 무한소수이고 무리수이다. $10x-y=1$, $2y-20x=-2$, $(y+1)/x=10$은 유리수이다. $x+y=11x-1$이 유리수라면 $x$도 유리수가 되어 모순이다. $y/x=10-1/x$가 유리수이면 $1/x$가 유리수여서 $x$도 유리수가 된다. 따라서 유리수는 $3$개이다.",
    solve(stem) {
      if (
        !stem.includes(
          "$10x-y$, $x+y$, $2y-20x$, $\\dfrac yx$, $\\dfrac{y+1}x$",
        )
      )
        return NaN;
      const [slope, constant] = readNumbers(stem, /y=(\d+)x-(\d+)/);
      // Encode each rational linear combination as (slope, constant) in x.
      const linearCount = [10 - slope, 1 + slope, 2 * slope - 20].filter(
        (m) => m === 0,
      ).length;
      // With x as the denominator, a rational quotient requires a zero constant term in the numerator.
      return (
        linearCount + [-constant, 1 - constant].filter((c) => c === 0).length
      );
    },
  }),
  construction({
    key: "coefficient-of-three-linear-factors-with-a-fixed-sum-and-product",
    title: "세 일차식의 곱에서 알려진 두 계수로 가운데 계수 되찾기",
    grade: "중3",
    section: "다항식의 곱셈",
    difficulty: "심화상",
    basis:
      "세 인수에서 같은 차수 항을 만드는 선택을 구별하고, 합과 곱을 함께 만족시키는 세 상수를 찾아 일차항을 구한다.",
    stem: "서로 다른 세 자연수 $a,b,c$에 대해 $(x+a)(x+b)(x+c)$를 전개했더니 $x^2$의 계수는 $9$, 상수항은 $24$였다. $x$의 계수는?",
    answer: 26,
    distractors: [9, 14, 24, 32],
    solution:
      "$x^2$의 계수는 $a+b+c$, 상수항은 $abc$이다. 순서를 제외하고 곱이 $24$인 서로 다른 자연수의 세 묶음은 $(1,2,12),(1,3,8),(1,4,6),(2,3,4)$이다. 합이 $9$인 것은 마지막 묶음뿐이다. $x$의 계수는 상수 두 개를 선택한 곱의 합이므로 $2\\times3+2\\times4+3\\times4=26$이다.",
    solve(stem) {
      const [sum, constant] = readNumbers(
        stem,
        /계수는 \$(\d+)\$, 상수항은 \$(\d+)\$/,
      );
      const results = new Set<number>();
      for (let a = 1; a < sum; a++)
        for (let b = a + 1; b < sum; b++) {
          const c = sum - a - b;
          if (b >= c || a * b * c !== constant) continue;
          const product = (x: number) => (x + a) * (x + b) * (x + c);
          results.add((product(1) - product(-1)) / 2 - 1);
        }
      return results.size === 1 ? [...results][0] : NaN;
    },
  }),
  construction({
    key: "correct-one-middle-coefficient-from-constant-and-value",
    title: "두 중간 계수 중 잘못 적힌 계수를 곱의 값으로 고치기",
    grade: "중3",
    section: "다항식의 곱셈",
    difficulty: "심화상",
    basis:
      "상수항과 한 점에서의 곱으로 가능한 인수를 좁히고, 정확한 중간 항 하나를 이용해 어떤 전개가 맞는지 확인한다.",
    stem: "자연수 $a,b,c$에 대해 $P(x)=(x^2+ax+b)(2x+c)$이다. 상수항은 $12$이고 $P(1)=36$이다. 전개 기록에는 $x^2$의 계수가 $8$, $x$의 계수가 $13$이라고 적혀 있는데 둘 중 정확히 하나만 틀렸다. 틀린 계수를 고친 값은?",
    answer: 14,
    distractors: [6, 8, 12, 16],
    solution:
      "$bc=12$이고 $(1+a+b)(2+c)=36$이다. $c$는 $12$의 약수이며 $c+2$는 $36$의 약수이므로 $c=1,2,4$만 살피면 된다. $c=1$이면 $b=12$이고 $a=-1$이라 제외한다. $(a,b,c)=(2,6,2)$일 때 두 중간 계수는 $6,16$, $(2,3,4)$일 때는 $8,14$이다. 후자만 한 계수가 기록과 맞으므로 틀린 계수를 고치면 $14$이다.",
    solve(stem) {
      const [leading, constant, atOne, firstNote, secondNote] = readNumbers(
        stem,
        /\((\d+)x\+c\).*상수항은 \$(\d+)\$.*P\(1\)=(\d+).*계수가 \$(\d+)\$, \$x\$의 계수가 \$(\d+)\$/,
      );
      const answers = [];
      for (let a = 1; a < atOne; a++)
        for (let b = 1; b <= constant; b++) {
          if (constant % b !== 0) continue;
          const c = constant / b;
          const p = (x: number) => (x * x + a * x + b) * (leading * x + c);
          if (p(1) !== atOne) continue;
          const first = (p(1) + p(-1)) / 2 - p(0),
            second = (p(1) - p(-1)) / 2 - leading;
          if ((first === firstNote) !== (second === secondNote))
            answers.push(first === firstNote ? second : first);
        }
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
  construction({
    key: "degrees-with-exactly-two-contributions-in-a-polynomial-product",
    title: "두 번씩 만들어지는 차수만 골라 합하기",
    grade: "중3",
    section: "다항식의 곱셈",
    difficulty: "심화상",
    basis:
      "가능한 차수를 항끼리 곱하는 방법의 수로 읽고, 양 끝과 짝수 차수에서 겹치는 횟수를 구별한다.",
    stem: "$(1+x+x^2+x^3+x^4)(1+x^2+x^4+x^6)$을 전개한다. 계수가 정확히 $2$인 항의 차수를 모두 더하면?",
    answer: 25,
    distractors: [5, 17, 21, 30],
    solution:
      "둘째 괄호에서 차수 $0,2,4,6$을 고르면 각각 차수 $0$부터 $4$, $2$부터 $6$, $4$부터 $8$, $6$부터 $10$인 항이 한 번씩 생긴다. 정확히 두 구간에 들어가는 차수는 $2,3,5,7,8$이다. 이들의 합은 $25$이다.",
    solve(stem) {
      const [, first, second, wanted] =
        /\$\(([^$()]+)\)\(([^$()]+)\)\$을 전개한다\. 계수가 정확히 \$(\d+)\$/.exec(
          stem,
        )!;
      const powers = (s: string) =>
        s
          .split("+")
          .map((term) =>
            term === "1" ? 0 : term === "x" ? 1 : Number(term.slice(2)),
          );
      const coefficients = new Map<number, number>();
      for (const i of powers(first))
        for (const j of powers(second))
          coefficients.set(i + j, (coefficients.get(i + j) ?? 0) + 1);
      return [...coefficients].reduce(
        (sum, [degree, coefficient]) =>
          coefficient === Number(wanted) ? sum + degree : sum,
        0,
      );
    },
  }),
  construction({
    key: "cancel-the-first-three-nonconstant-terms-of-a-product",
    title: "곱에서 낮은 세 차수 항을 지운 다음 처음 남는 항 찾기",
    grade: "중3",
    section: "다항식의 곱셈",
    difficulty: "심화상",
    basis:
      "곱에서 각 차수를 만드는 항의 짝을 구하고, 낮은 차수부터 얻은 등식을 다음 차수에 차례로 적용한다.",
    stem: "$(1+2x+3x^2)(1+ax+bx^2+cx^3)$을 전개했더니 $x$, $x^2$, $x^3$의 계수가 모두 $0$이었다. 이때 $x^4$의 계수는?",
    answer: 11,
    distractors: [4, 8, 12, 13],
    solution:
      "$x$의 계수가 $a+2=0$이므로 $a=-2$이다. $x^2$의 계수 $b+2a+3=0$에서 $b=1$이다. $x^3$의 계수 $c+2b+3a=0$에서 $c=4$이다. $x^4$의 항은 $2x$와 $cx^3$, $3x^2$와 $bx^2$를 곱한 것이므로 계수는 $2c+3b=11$이다.",
    solve(stem) {
      const [linear, square] = readNumbers(
        stem,
        /\(1\+(\d+)x\+(\d+)x\^2\)\(1\+ax\+bx\^2\+cx\^3\)/,
      );
      for (let a = -20; a <= 20; a++)
        for (let b = -20; b <= 20; b++)
          for (let c = -20; c <= 20; c++) {
            const p = [1, linear, square],
              q = [1, a, b, c],
              coefficients = Array<number>(6).fill(0);
            for (const [i, left] of p.entries())
              for (const [j, right] of q.entries())
                coefficients[i + j] += left * right;
            if (coefficients.slice(1, 4).every((value) => value === 0))
              return coefficients[4];
          }
      return NaN;
    },
  }),
];
