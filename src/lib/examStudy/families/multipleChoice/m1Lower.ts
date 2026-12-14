import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M1_LOWER_MCQ = [
  nativeNumericChoice({
    key: "rational-window",
    title: "서로 다른 분모로 주어진 범위의 정수 개수",
    grade: "중1",
    section: "수의 대소관계",
    difficulty: "심화하",
    basis:
      "서로 다른 분모의 부등식을 정수 범위로 바꾸고 두 경계의 포함 여부를 따로 판단한다.",
    make(rng) {
      const a = intBetween(rng, 2, 9);
      const b = 2 * intBetween(rng, 1, 4);
      const answer = 2 * a + 3 * b;
      return {
        parameters: { a, b },
        stem: `정수 $n$이 $-\\dfrac{${a}}{3}<\\dfrac{n}{6}\\leq\\dfrac{${b}}{2}$를 만족시킨다. 가능한 $n$은 모두 몇 개인가?`,
        answer,
        distractors: [2 * a - 1, 3 * b, answer - 1, answer + 1],
        solution: `세 수를 분모가 $6$인 분수로 나타내면 가장 작은 쪽의 분자는 $${-2 * a}$, 가장 큰 쪽의 분자는 $${3 * b}$이다. 따라서 $${-2 * a}<n\\leq ${3 * b}$이다. 왼쪽 끝의 $${-2 * a}$는 포함되지 않고 오른쪽 끝의 $${3 * b}$는 포함되므로, $n$은 $${1 - 2 * a}$부터 $${3 * b}$까지이다. 이 범위의 정수는 모두 $${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [a, b] = readNumbers(
        stem,
        /-\\dfrac\{(\d+)\}\{3\}<\\dfrac\{n\}\{6\}\\leq\\dfrac\{(\d+)\}\{2\}/,
      );
      let count = 0;
      for (let n = -6 * a; n <= 6 * b; n++) {
        if (-a / 3 < n / 6 && n / 6 <= b / 2) count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "linear-degree-constant",
    title: "일차식의 차수와 상수항으로 계수 구하기",
    grade: "중1",
    section: "일차식의 뜻Ⅰ",
    difficulty: "심화하",
    basis:
      "이차항이 사라지는 조건과 상수항 조건을 각각 적용한 다음 일차항의 계수를 구한다.",
    make(rng) {
      const k = intBetween(rng, 2, 5);
      const a = intBetween(rng, 2 * k + 1, 16);
      const q = intBetween(rng, 2, 5);
      const answer = 2 * a + k;
      return {
        parameters: { a, k, q },
        stem: `$(a-${a})x^2+(a+b)x+${q}(b-a)$가 $x$에 대한 일차식이고 상수항이 $${q * k}$일 때, $x$의 계수는?`,
        answer,
        distractors: [a + k, 2 * a, 2 * a - k, 2 * a + q * k],
        solution: `$x$에 대한 일차식이므로 $x^2$의 계수는 $0$이다. $a-${a}=0$에서 $a=${a}$이다. 상수항 조건 $${q}(b-a)=${q * k}$에서 $b-a=${k}$이므로 $b=${a + k}$이다. 두 값을 더하면 $x$의 계수 $a+b$는 $${answer}$이다. 이 수는 $0$이 아니므로 차수가 $1$이라는 조건도 만족한다.`,
      };
    },
    solve(stem) {
      const [a, q, constant] = readNumbers(
        stem,
        /\(a-(\d+)\)x\^2\+\(a\+b\)x\+(\d+)\(b-a\).*상수항이 \$(\d+)\$/,
      );
      const constantAt = (b: number) => q * b - q * a;
      for (let b = 0; b <= a + constant; b++) {
        if (constantAt(b) === constant && a + b !== 0) return a + b;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "reverse-equality-steps",
    title: "두 등식 사이의 공통 변형 거꾸로 읽기",
    grade: "중1",
    section: "등식의 성질",
    difficulty: "심화하",
    basis:
      "양변에 같은 조작을 적용한 기록에서 나눗셈과 뺄셈을 역순으로 되돌려 해를 연결한다.",
    make(rng) {
      const base = intBetween(rng, 9, 14);
      const factor = intBetween(rng, 2, 6);
      const offset = 2 * intBetween(rng, 1, 3) + 1;
      const scale = intBetween(rng, 2, 7);
      const solutionX = base + offset;
      const answer = factor * solutionX - scale;
      return {
        parameters: { base, factor, offset, scale },
        stem: `$${factor}x-a=${scale}$의 양변을 $${factor}$로 나눈 뒤 양변에 같은 식 $a/${factor}-${offset}$을 더하니 왼쪽이 $x-${offset}$이 되었다. 최종 등식의 오른쪽이 $${base}$일 때, $a$의 값은?`,
        answer,
        distractors: [
          factor * base - scale,
          factor * solutionX + scale,
          solutionX - scale,
          answer + offset,
        ],
        solution: `최종 등식은 $x-${offset}=${base}$이므로 $x=${solutionX}$이다. 양변을 같은 $0$이 아닌 수로 나누거나 양변에 같은 값을 더해도 이 등식을 참으로 만드는 $x$는 바뀌지 않는다. 따라서 처음 등식에 $x=${solutionX}$를 대입하면 $${factor * solutionX}-a=${scale}$이고, $a=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [factor, rhs, divisor, offsetDivisor, shift, leftShift, base] =
        readNumbers(
          stem,
          /\$(\d+)x-a=(\d+)\$의 양변을 \$(\d+)\$로 나눈 뒤 양변에 같은 식 \$a\/(\d+)-(\d+)\$을 더하니 왼쪽이 \$x-(\d+)\$이 되었다\. 최종 등식의 오른쪽이 \$(\d+)\$/,
        );
      if (
        factor !== divisor ||
        divisor !== offsetDivisor ||
        shift !== leftShift
      )
        return NaN;
      return (base + shift - rhs / divisor) * divisor;
    },
  }),
];
