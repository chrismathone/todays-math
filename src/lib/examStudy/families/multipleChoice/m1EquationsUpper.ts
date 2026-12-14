import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M1_EQUATIONS_UPPER_MCQ = [
  nativeNumericChoice({
    key: "linear-coefficient-constant-gap",
    title: "계수가 같고 상수항 차이가 일정 범위에 드는 두 식",
    grade: "중1",
    section: "일차식의 뜻Ⅱ",
    difficulty: "심화상",
    basis:
      "괄호를 풀어 두 식에서 계수 관계와 상수항 관계를 따로 얻은 뒤 정수 범위에 적용한다.",
    make(rng) {
      const min = intBetween(rng, 3, 8);
      const count = intBetween(rng, 4, 10);
      const max = min + count - 1;
      return {
        parameters: { min, max },
        stem: `자연수 $m,n$에 대하여 $P=3(mx+n)-2(nx+m)$, $Q=(2m+n)x-2n$이다. 두 식을 정리했을 때 $x$의 계수는 서로 같고, $Q$의 상수항에서 $P$의 상수항을 뺀 값은 $${min}$ 이상이다. $m+n<${4 * (max + 1)}$일 때 가능한 $n$은 몇 개인가?`,
        answer: count,
        distractors: [count + 1, count - 1, max, 4 * (max + 1) - min],
        solution: `정리한 $P$의 $x$의 계수는 $3m-2n$이고 $Q$의 계수는 $2m+n$이다. 두 계수가 같으므로 $m=3n$이다. 두 상수항의 차는 $-2n-(3n-2m)=2m-5n=n$이므로 $n\\geq ${min}$이다. 또 $m+n=4n<${4 * (max + 1)}$이므로 $n<${max + 1}$이다. 따라서 $${min}$부터 $${max}$까지 $${count}$개이다.`,
      };
    },
    solve(stem) {
      const [min, bound] = readNumbers(
        stem,
        /뺀 값은 \$(\d+)\$ 이상.*m\+n<(\d+)\$/,
      );
      const found = new Set<number>();
      for (let n = 1; n < bound; n++)
        for (let m = 1; m < bound - n; m++) {
          const P = (x: number) => 3 * (m * x + n) - 2 * (n * x + m);
          const Q = (x: number) => (2 * m + n) * x - 2 * n;
          if (P(1) - P(0) === Q(1) - Q(0) && Q(0) - P(0) >= min) found.add(n);
        }
      return found.size;
    },
  }),
  nativeNumericChoice({
    key: "three-equations-two-equal-solutions",
    title: "세 방정식 중 정확히 두 방정식의 해가 같은 조건",
    grade: "중1",
    section: "방정식과 그 해",
    difficulty: "심화상",
    basis:
      "각 식의 해를 구별한 뒤 세 짝의 일치 조건을 따로 검사하고 중복되는 경우를 확인한다.",
    make(rng) {
      const u = intBetween(rng, 2, 5);
      const v = intBetween(rng, u + 2, u + 8);
      const p = 6 * u,
        q = 15 * v;
      const one = 2 * u,
        two = 3 * v,
        three = 2 * q - 3 * p;
      return {
        parameters: { p, q },
        stem: `자연수 $a$에 대하여 세 방정식 $x=a$, $2x=${p}-a$, $3x=${q}-2a$를 생각한다. 세 방정식의 해를 하나씩 구했을 때 정확히 두 방정식의 해만 서로 같은 $a$의 값을 모두 더하면?`,
        answer: one + two + three,
        distractors: [one + two, one + three, two + three, three],
        solution: `세 해는 차례로 $a$, $\\dfrac{${p}-a}{2}$, $\\dfrac{${q}-2a}{3}$이다. 첫째와 둘째가 같으면 $3a=${p}$에서 $a=${one}$, 첫째와 셋째가 같으면 $5a=${q}$에서 $a=${two}$이다. 둘째와 셋째가 같으면 $3(${p}-a)=2(${q}-2a)$에서 $a=${three}$이다. 이 세 값이 모두 서로 다르므로 어느 경우에도 세 해가 한꺼번에 같아지지 않는다. 따라서 합은 $${one + two + three}$이다.`,
      };
    },
    solve(stem) {
      const [p, q] = readNumbers(stem, /2x=(\d+)-a\$, \$3x=(\d+)-2a/);
      let result = 0;
      for (let a = 1; a <= 2 * q + 3 * p; a++)
        if (new Set([6 * a, 3 * (p - a), 2 * (q - 2 * a)]).size === 2)
          result += a;
      return result;
    },
  }),
  nativeNumericChoice({
    key: "fraction-equation-even-root-window",
    title: "분수 계수 방정식에서 정수 해가 드는 범위",
    grade: "중1",
    section: "일차방정식의 풀이",
    difficulty: "심화상",
    basis:
      "분모를 없애 해의 식을 얻고, 자연수 매개변수 때문에 가능한 해의 짝수 조건을 양쪽 경계에 적용한다.",
    make(rng) {
      const p = intBetween(rng, 3, 9),
        q = intBetween(rng, 3, 9);
      const b = 2 * intBetween(rng, 4 * q + 2, 4 * q + 12);
      const answer = p + q + 1;
      return {
        parameters: { p, q, b },
        stem: `자연수 $n$에 대한 방정식 $\\dfrac{4x+n}{3}=\\dfrac{x+${b}}2$의 해 $x$가 정수이고 $-${2 * p}\\leq x<${2 * q + 1}$이다. 가능한 $n$은 몇 개인가?`,
        answer,
        distractors: [answer - 1, answer + 1, 2 * (p + q) + 1, q + 1],
        solution: `양변에 $6$을 곱하고 정리하면 $5x=${3 * b}-2n$이다. 오른쪽은 항상 짝수이므로 정수 해 $x$도 짝수이다. 주어진 범위에서 가능한 짝수는 $-${2 * p}$부터 $${2 * q}$까지이다. 가장 큰 $x$를 대입해도 $n=(${3 * b}-5x)/2$는 양수이며, 각 짝수 해가 서로 다른 자연수 $n$을 정한다. 따라서 가능한 $n$은 $${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [b, lower, upper] = readNumbers(
        stem,
        /\\dfrac\{x\+(\d+)\}2.*정수이고 \$(-\d+)\\leq x<(\d+)\$/,
      );
      let count = 0;
      for (let n = 1; 2 * n <= 3 * b - 5 * lower; n++) {
        const x = (3 * b - 2 * n) / 5;
        if (Number.isInteger(x) && lower <= x && x < upper) count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "shared-equation-root-with-parameter",
    title: "첫 방정식의 해를 둘째 방정식에 적용하기",
    grade: "중1",
    section: "일차방정식의 활용(해의 응용)",
    difficulty: "심화중",
    basis:
      "분수 계수의 첫 방정식에서 해를 구한 뒤 둘째 방정식의 괄호 속 계수를 역산한다.",
    make(rng) {
      const x = intBetween(rng, 3, 12);
      const p = intBetween(rng, 2, 9);
      const a = 2 * intBetween(rng, 2, 5);
      const m = intBetween(rng, 10, 17);
      const q = intBetween(rng, 2, 9);
      const printed = (a * (x + p)) / 2;
      const rhs = (m + 2) * x - q;
      return {
        parameters: { x, p, a, m, q },
        stem: `두 방정식 $\\dfrac{${a}(x+${p})}2=${printed}$와 $(m+2)x-${q}=${rhs}$의 해가 같다. $m$의 값은?`,
        answer: m,
        distractors: [m + 2, m + 4, m - 2, rhs + q],
        solution: `첫 방정식의 양변에 $2$를 곱하고 $${a}$로 나누면 $x+${p}=${x + p}$이다. 따라서 두 방정식의 공통인 해는 $x=${x}$이다. 둘째 방정식에 이 값을 대입하면 $(m+2)\\times${x}=${rhs + q}$이므로 $m+2=${m + 2}$, 즉 $m=${m}$이다.`,
      };
    },
    solve(stem) {
      const [a, p, r, q, b] = readNumbers(
        stem,
        /\\dfrac\{(\d+)\(x\+(\d+)\)\}2=(\d+)\$와 \$\(m\+2\)x-(\d+)=(\d+)/,
      );
      for (let x = 0; x <= r; x++)
        if (a * (x + p) === 2 * r) return (b + q) / x - 2;
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "three-digit-swap-and-relation",
    title: "자리 바꿈과 각 자리 숫자의 합으로 세 자리 수 찾기",
    grade: "중1",
    section: "일차방정식의 활용(수)",
    difficulty: "심화중",
    basis:
      "백의 자리와 일의 자리의 자리값 차를 이용하고, 십의 자리 조건과 함께 일차방정식을 세운다.",
    make(rng) {
      const c = intBetween(rng, 1, 5);
      const d = intBetween(rng, 2, 9 - c);
      const a = c + d,
        b = c + 1;
      const value = 100 * a + 10 * b + c;
      return {
        parameters: { a, b, c },
        stem: `어떤 세 자리 수의 십의 자리 숫자는 일의 자리 숫자보다 $1$ 크고, 세 자리 숫자의 합은 $${a + b + c}$이다. 백의 자리와 일의 자리 숫자를 서로 바꾸니 원래의 수보다 $${99 * d}$ 작아졌다. 원래의 수는?`,
        answer: value,
        distractors: [100 * c + 10 * b + a, value - 10, value + 10, value + 1],
        solution: `일의 자리 숫자를 $x$, 백의 자리 숫자를 $y$라 하면 바꾸기 전과 후의 차는 $99(y-x)$이다. 따라서 $y=x+${d}$이고, 십의 자리 숫자는 $x+1$이다. 세 숫자의 합에서 $(x+${d})+(x+1)+x=${a + b + c}$이므로 $x=${c}$이다. 따라서 백의 자리부터 $${a},${b},${c}$이고 원래 수는 $${value}$이다.`,
      };
    },
    solve(stem) {
      const [S, D] = readNumbers(
        stem,
        /세 자리 숫자의 합은 \$(\d+)\$이다.*원래의 수보다 \$(\d+)\$ 작아졌다/,
      );
      for (let n = 100; n < 1000; n++) {
        const [a, b, c] = String(n).split("").map(Number);
        if (b === c + 1 && a + b + c === S && n - (100 * c + 10 * b + a) === D)
          return n;
      }
      return NaN;
    },
  }),
];
