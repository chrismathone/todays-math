import { intBetween } from "@/lib/elementary/rng";
import { M1_LINEAR_MEANING_MCQ } from "./m1LinearMeaning";
import { nativeNumericChoice, readNumbers } from "./shared";

const pairsOf = (values: readonly number[]) =>
  values.flatMap((a, i) => values.slice(i + 1).map((b) => [a, b] as const));

export const M1_SIGNED_ALGEBRA_MCQ = [
  ...M1_LINEAR_MEANING_MCQ,
  nativeNumericChoice({
    key: "corrected-signed-fraction-log",
    title: "두 이동의 부호가 바뀐 기록에서 최종 위치 보정",
    grade: "중1",
    section: "유리수의 덧셈과 뺄셈",
    difficulty: "심화중",
    basis:
      "잘못 기록한 값을 빼고 실제 값을 다시 넣는 과정을 두 번 적용해 합을 보정한다.",
    make(rng) {
      const b = 2 * intBetween(rng, 2, 10) + 1;
      const a = b + 2 * intBetween(rng, 2, 10);
      const reported = intBetween(rng, 20, 55);
      const answer = reported + (a - b) / 2;
      return {
        parameters: { a, b, reported },
        stem: `수직선에서 시작점과 여러 이동을 합한 최종 위치를 $${reported}$로 계산했다. 나중에 확인해 보니 실제 이동량 $+\\dfrac{${a}}4$를 $-\\dfrac{${a}}4$로, 실제 이동량 $-\\dfrac{${b}}4$를 $+\\dfrac{${b}}4$로 잘못 입력했다. 두 기록을 바로잡은 최종 위치는?`,
        answer,
        distractors: [
          reported,
          reported - (a - b) / 2,
          reported + (a - b),
          reported + a,
        ],
        solution: `오른쪽 이동을 바로잡으려면 잘못 더한 $-\\dfrac{${a}}4$를 빼고 $+\\dfrac{${a}}4$를 더한다. 따라서 위치는 $\\dfrac{${a}}2$만큼 커진다. 왼쪽 이동에서는 반대로 $\\dfrac{${b}}2$만큼 작아진다. 두 보정을 합치면 $${reported}+\\dfrac{${a}-${b}}2=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [reported, a, falseA, b, falseB] = readNumbers(
        stem,
        /최종 위치를 \$(\d+)\$로.*\+\\dfrac\{(\d+)\}4\$를 \$-\\dfrac\{(\d+)\}4\$로.*-\\dfrac\{(\d+)\}4\$를 \$\+\\dfrac\{(\d+)\}4/,
      );
      const rest = reported - (-falseA + falseB) / 4;
      return rest + (a - b) / 4;
    },
  }),
  nativeNumericChoice({
    key: "signed-products-bounded-pairs",
    title: "서로 다른 두 유리수 카드의 곱이 범위에 드는 짝",
    grade: "중1",
    section: "유리수의 곱셈",
    difficulty: "심화상",
    basis:
      "부호로 곱의 후보를 먼저 거르고, 부호가 다른 짝의 절댓값을 비교해 양쪽 경계를 따로 판단한다.",
    make(rng) {
      const g = intBetween(rng, 2, 8);
      const k = intBetween(rng, 2, 7);
      const numerators = [
        -12 * g,
        -9 * g,
        -6 * g,
        6 * k,
        9 * k,
        12 * k,
        15 * k,
      ];
      const scale = g * k;
      const answer = 7;
      return {
        parameters: { numerators },
        stem: `서로 다른 수 $${numerators.map((n) => "\\dfrac{" + n + "}{3}").join(", ")}$가 적힌 카드 중 두 장을 고른다. 고른 두 수의 곱이 $${-15 * scale}$ 이상 $${-6 * scale}$ 미만이 되는 두 장의 조합은 몇 가지인가?`,
        answer,
        distractors: [5, 6, 8, 12],
        solution: `곱이 음수이므로 음수 카드와 양수 카드를 한 장씩 골라야 한다. 음수 카드의 절댓값은 $${4 * g},${3 * g},${2 * g}$이고 양수 카드의 값은 $${2 * k},${3 * k},${4 * k},${5 * k}$이다. 두 값의 양의 곱이 $${6 * scale}$보다 크고 $${15 * scale}$ 이하이면 된다. 공통 인수 $${scale}$을 빼고 비교하면 $4$와 짝지을 수는 $2,3$, $3$과 짝지을 수는 $3,4,5$, $2$와 짝지을 수는 $4,5$이다. 따라서 $2+3+2=7$가지이다.`,
      };
    },
    solve(stem) {
      const nums = [...stem.matchAll(/\\dfrac\{(-?\d+)\}\{3\}/g)].map(
        ([, n]) => Number(n) / 3,
      );
      const [lower, upper] = readNumbers(
        stem,
        /곱이 \$(-\d+)\$ 이상 \$(-\d+)\$ 미만/,
      );
      return pairsOf(nums).filter(([a, b]) => lower <= a * b && a * b < upper)
        .length;
    },
  }),
  nativeNumericChoice({
    key: "division-parenthesis-backsolve",
    title: "괄호 안의 나눗셈부터 역으로 되돌리기",
    grade: "중1",
    section: "유리수의 나눗셈",
    difficulty: "심화중",
    basis: "괄호가 있는 나눗셈의 순서에 따라 두 번의 역연산을 다르게 적용한다.",
    make(rng) {
      const a = intBetween(rng, 2, 8);
      const b = intBetween(rng, 3, 5);
      const c = intBetween(rng, 3, 7);
      const P = 6 * a * b;
      const answer = -a * c;
      return {
        parameters: { a, b, c },
        stem: `$\\dfrac{${P}}{3}\\div\\left(x\\div\\left(-\\dfrac{${c}}{2}\\right)\\right)=${b}$일 때, $x$의 값은?`,
        answer,
        distractors: [-answer, -2 * a * c, -a * b * c, 2 * a],
        solution: `$\\dfrac{${P}}3=${P / 3}$이고 결과가 $${b}$이므로, 바깥 나눗셈의 제수인 괄호 안의 값은 $${P / 3}\\div ${b}=${2 * a}$이다. 따라서 $x\\div(-\\dfrac{${c}}2)=${2 * a}$이다. 이를 되돌리려면 $${2 * a}$에 $-\\dfrac{${c}}2$를 곱한다. 그러므로 $x=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [p, c, b] = readNumbers(
        stem,
        /\\dfrac\{(\d+)\}\{3\}.*-\\dfrac\{(\d+)\}\{2\}.*=(\d+)\$/,
      );
      return (-p * c) / (6 * b);
    },
  }),
  nativeNumericChoice({
    key: "linear-only-combination",
    title: "세 식을 합할 때 일차식이 되는 정수 계수",
    grade: "중1",
    section: "일차식의 뜻Ⅰ",
    difficulty: "심화상",
    basis:
      "가장 높은 차수의 항이 사라지는 조건과 일차항이 남는 조건을 분리해 자연수 계수를 모두 센다.",
    make(rng) {
      const k = intBetween(rng, 3, 13);
      const r = intBetween(rng, 2, 8);
      const sum = 30 * k;
      const min = Math.floor(sum / 4) + 1;
      const max = 12 * k - 1;
      const candidateCount = max - min + 1;
      const answer = candidateCount - 1;
      return {
        parameters: { sum, r },
        stem: `자연수 $a,b,c$의 합이 $${sum}$이다. 식 $a(x^2+${r}x)+b(2x^2-${r}x)-3cx^2$를 정리하니 $x$에 대한 일차식이 되었다. 가능한 $c$의 값은 몇 개인가?`,
        answer,
        distractors: [candidateCount, answer - 1, 2 * k, 12 * k - 1],
        solution: `이차항의 계수는 $a+2b-3c$이므로 일차식이 되려면 $a+2b=3c$여야 한다. $a+b+c=${sum}$과 합치면 $b=4c-${sum}$, $a=${2 * sum}-5c$이다. 두 값이 양수가 되려면 $c$는 $${min}$부터 $${max}$까지이다. 이 중 $a=b$이면 일차항 $${r}(a-b)x$도 사라지는데, 이 경우는 $c=${sum / 3}$ 한 가지이다. 따라서 가능한 $c$는 $${candidateCount}-1=${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [sum, r, r2] = readNumbers(
        stem,
        /합이 \$(\d+)\$이다.*a\(x\^2\+(\d+)x\)\+b\(2x\^2-(\d+)x\)-3cx\^2/,
      );
      const found = new Set<number>();
      for (let a = 1; a < sum - 1; a++)
        for (let b = 1; b < sum - a; b++) {
          const c = sum - a - b;
          const at = (x: number) =>
            a * (x * x + r * x) + b * (2 * x * x - r2 * x) - 3 * c * x * x;
          if (at(1) + at(-1) === 0 && at(1) !== 0) found.add(c);
        }
      return found.size;
    },
  }),
  nativeNumericChoice({
    key: "linearity-after-substituting-three-formulas",
    title: "문자의 값에 따라 계산 규칙이 달라지는 가격표",
    grade: "중1",
    section: "문자의 사용과 식의 값",
    difficulty: "심화상",
    basis:
      "정해진 금액 범위별 문자식 세 개에 서로 다른 쿠폰을 대입하고, 각 구간의 조건에 맞는 후보를 확인한다.",
    make(rng) {
      const a = intBetween(rng, 4, 8);
      const b = intBetween(rng, 3, 7);
      const t = intBetween(rng, 6, 13);
      const y1 = t,
        y2 = t + a,
        y3 = t + a + b;
      return {
        parameters: { a, b, t },
        stem: `가게의 결제액은 쿠폰에 적힌 정수 $x$에 따라 달라진다. $x<${y1 + 1}$이면 $x+${a + b}$, $${y1 + 1}\\leq x<${y2 + 1}$이면 $x+${b}$, $x\\geq ${y2 + 1}$이면 $x$이다. 결제액이 $${y3}$이 되는 쿠폰의 $x$를 모두 더하면?`,
        answer: y1 + y2 + y3,
        distractors: [y1 + y2, y2 + y3, y1 + y3, 3 * y3],
        solution: `첫 식에서 $x+${a + b}=${y3}$인 값은 $${y1}$이고, 실제로 첫 범위에 든다. 둘째 식에서 $x+${b}=${y3}$인 값 $${y2}$도 둘째 범위에 든다. 마지막 범위에서는 $x=${y3}$가 조건에 맞는다. 각 식은 $x$가 하나로 정해지므로 다른 값은 없다. 따라서 합은 $${y1}+${y2}+${y3}=${y1 + y2 + y3}$이다.`,
      };
    },
    solve(stem) {
      const [hi1, add1, lo2, hi2, add2, lo3, target] = readNumbers(
        stem,
        /x<(\d+)\$이면 \$x\+(\d+)\$, \$(\d+)\\leq x<(\d+)\$이면 \$x\+(\d+)\$, \$x\\geq (\d+)\$이면 \$x\$이다\. 결제액이 \$(\d+)\$/,
      );
      if (hi1 !== lo2 || hi2 !== lo3) return NaN;
      let answer = 0;
      for (let x = target - add1; x <= target; x++)
        if (x + (x < hi1 ? add1 : x < hi2 ? add2 : 0) === target) answer += x;
      return answer;
    },
  }),
  nativeNumericChoice({
    key: "equation-transform-domain-and-zero",
    title: "양변에 곱하는 수가 0일 수 있을 때의 해",
    grade: "중1",
    section: "등식의 성질",
    difficulty: "심화상",
    basis:
      "곱하는 식이 0인 경우와 나누는 식이 0인 경우를 분리하고, 원래 해와 새로 생기는 해를 판단한다.",
    make(rng) {
      const a = intBetween(rng, 2, 6);
      const b = intBetween(rng, a + 1, a + 6);
      const c = intBetween(rng, a + b + 1, a + b + 6);
      return {
        parameters: { a, b, c },
        stem: `등식 $x=${a}$의 양변에 $(x-${b})(x-${c})$를 곱한 뒤 양변을 $x-${b}$로 나눈다. 나눗셈을 할 수 있고, 이렇게 만든 등식이 참이 되는 모든 $x$의 합은?`,
        answer: a + c,
        distractors: [a, a + b, a + b + c, b + c],
        solution: `마지막에 $x-${b}$로 나누므로 $x=${b}$는 처음부터 제외해야 한다. $x\\ne ${b}$에서 곱한 뒤 나눈 등식은 $x(x-${c})=${a}(x-${c})$이다. 양변을 빼면 $(x-${a})(x-${c})=0$이므로 $x=${a}$ 또는 $x=${c}$이다. $x=${c}$일 때는 곱한 인수가 $0$이어서 처음 등식의 해가 아니어도 새 등식이 참이다. 둘 다 나눗셈을 할 수 있으므로 합은 $${a + c}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d] = readNumbers(
        stem,
        /x=(\d+)\$의 양변에 \$\(x-(\d+)\)\(x-(\d+)\)\$를 곱한 뒤 양변을 \$x-(\d+)\$/,
      );
      return [...new Set([a, b, c])]
        .filter((x) => x !== d)
        .reduce((sum, x) => sum + x, 0);
    },
  }),
];
