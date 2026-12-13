import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const multiples = (lo: number, hi: number, d: number) =>
  Math.floor(hi / d) - Math.floor((lo - 1) / d);

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

export const M2_NUMBERS_UPPER_MCQ = [
  nativeNumericChoice({
    key: "terminating-fractions-after-reduction",
    title: "약분 뒤 유한소수가 되는 분자 세기",
    grade: "중2",
    section: "유리수와 소수",
    difficulty: "심화중",
    basis:
      "기약분수의 분모에 남으면 안 되는 소인수와 필요한 지수를 추적해 분자 범위에 적용한다.",
    make(rng) {
      const a = intBetween(rng, 2, 4);
      const b = intBetween(rng, 1, 2);
      const c = intBetween(rng, 2, 3);
      const factor = 7 * 3 ** c;
      const denom = factor * 2 ** a * 5 ** b;
      const lo = intBetween(rng, 1, 2 * factor);
      const hi = lo + intBetween(rng, 4 * factor, 11 * factor);
      return {
        parameters: { denom, lo, hi },
        stem: `자연수 $n$이 $${lo}\\leq n\\leq ${hi}$를 만족한다. 분수 $\\dfrac n{${denom}}$를 유한소수로 나타낼 수 있게 하는 $n$은 몇 개인가?`,
        answer: multiples(lo, hi, factor),
        distractors: [
          multiples(lo, hi, 7),
          multiples(lo, hi, 3 ** c),
          multiples(lo, hi, factor / 3),
          hi - lo + 1,
        ],
        solution: `분모를 소인수분해하면 $${denom}=2^{${a}}\\times3^{${c}}\\times5^{${b}}\\times7$이다. 유한소수가 되려면 약분한 분모에 $2,5$ 이외의 소인수가 남지 않아야 한다. 따라서 분자 $n$이 $3^{${c}}$과 $7$을 모두 약분할 수 있도록 $${factor}$의 배수여야 한다. $${hi}$ 이하의 양의 배수는 $${Math.floor(hi / factor)}$개이고 $${lo}$보다 작은 배수는 $${Math.floor((lo - 1) / factor)}$개이므로 답은 $${multiples(lo, hi, factor)}$개이다.`,
      };
    },
    solve(stem) {
      const [lo, hi, d] = readNumbers(
        stem,
        /(\d+)\\leq n\\leq (\d+)\$.*\\dfrac n\{(\d+)\}/,
      );
      let count = 0;
      for (let n = lo; n <= hi; n++) {
        let left = d / gcd(n, d);
        while (left % 2 === 0) left /= 2;
        while (left % 5 === 0) left /= 5;
        if (left === 1) count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "three-decimal-streams-exact-agreement",
    title: "세 순환소수에서 정확히 두 숫자만 같은 위치",
    grade: "중2",
    section: "순환소수",
    difficulty: "심화상",
    basis:
      "반복되지 않는 첫 자리와 길이가 다른 반복을 구별하고, 공통 주기와 남은 자릿수를 따로 확인한다.",
    make(rng) {
      const a = intBetween(rng, 1, 3);
      const b = intBetween(rng, 4, 6);
      const c = intBetween(rng, 7, 9);
      const t = intBetween(rng, 6, 23);
      const r = intBetween(rng, 0, 5);
      const extra = [1, 3, 5].filter((i) => i <= r).length;
      const count = 3 * t - 1 + extra;
      const triples = t + Number(r >= 2);
      const n = 6 * t + r;
      return {
        parameters: { a, b, c, n },
        stem: `세 순환소수 $0.\\overline{${a}${b}}$, $0.${b}\\overline{${b}${c}${a}}$, $0.\\overline{${c}${b}${a}}$가 있다. 소수점 아래 첫째 자리부터 $${n}$번째 자리까지, 세 소수에서 같은 자리를 비교하여 정확히 두 숫자만 같은 자리는 몇 개인가?`,
        answer: count,
        distractors: [count + 1, count + triples, triples, n - count - triples],
        solution: `첫째 자리의 세 숫자는 $${a},${b},${c}$라 모두 다르다. 그 뒤에는 첫 소수가 두 자리마다, 나머지 두 소수가 세 자리마다 같은 배열로 돌아오므로 여섯 자리마다 비교 결과가 반복된다. 첫 여섯 자리에서 정확히 두 수가 같은 곳은 셋째와 다섯째 자리이다. 다음 여섯 자리부터는 각 묶음의 첫째, 셋째, 다섯째 자리가 해당한다. 따라서 온전한 묶음 $${t}$개에서는 $2+3\\times${t - 1}=${3 * t - 1}$개이고, 뒤에 남은 $${r}$자리에는 $${extra}$개이다. 모두 $${count}$개이다.`,
      };
    },
    solve(stem) {
      const [first, prefix, second, third, n] = readNumbers(
        stem,
        /0\.\\overline\{(\d{2})\}\$, \$0\.(\d)\\overline\{(\d{3})\}\$, \$0\.\\overline\{(\d{3})\}\$.*\$(\d+)\$번째/,
      );
      const x = String(first).repeat(n);
      const y = prefix + String(second).repeat(n);
      const z = String(third).repeat(n);
      let answer = 0;
      for (let i = 0; i < n; i++)
        if (new Set([x[i], y[i], z[i]]).size === 2) answer++;
      return answer;
    },
  }),
  nativeNumericChoice({
    key: "recurring-block-exact-denominator",
    title: "짝수 순환마디를 분수로 바꿨을 때 정확한 분모",
    grade: "중2",
    section: "순환소수의 분수 표현",
    difficulty: "심화상",
    basis:
      "순환소수의 분수 표현에서 약분해야 할 인수와 더 약분되면 안 되는 인수를 구별하여 범위 안에서 센다.",
    make(rng) {
      const lo = intBetween(rng, 110, 199);
      const hi = intBetween(rng, 753, 967);
      const answer = multiples(lo, hi, 74) - multiples(lo, hi, 222);
      return {
        parameters: { lo, hi },
        stem: `세 자리 짝수 $N$이 $${lo}$ 이상 $${hi}$ 이하이다. $N$의 세 숫자를 순환마디로 하는 순환소수 $0.\\overline{N}$을 기약분수로 나타낼 때 분모가 $27$이 되는 $N$은 몇 개인가?`,
        answer,
        distractors: [
          multiples(lo, hi, 37),
          multiples(lo, hi, 74),
          multiples(lo, hi, 222),
          multiples(lo, hi, 2),
        ],
        solution: `$0.\\overline{N}$을 $x$라 하면 $1000x-x=N$이므로 $x=\\dfrac N{999}$이다. $999=27\\times37$이므로 기약분수의 분모가 $27$이 되려면 $N$은 $37$의 배수여야 하고 $N/37$은 $3$의 배수가 아니어야 한다. $N$은 짝수이므로 $74$의 배수부터 세고, 그중 $3$으로 더 약분되는 $222$의 배수를 뺀다. 따라서 $${multiples(lo, hi, 74)}-${multiples(lo, hi, 222)}=${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [lo, hi, d] = readNumbers(
        stem,
        /짝수 \$N\$이 \$(\d+)\$ 이상 \$(\d+)\$ 이하.*분모가 \$(\d+)\$/,
      );
      let answer = 0;
      for (let n = lo; n <= hi; n++)
        if (n % 2 === 0 && 999 / gcd(n, 999) === d) answer++;
      return answer;
    },
  }),
  nativeNumericChoice({
    key: "mixed-repeating-decimals-common-unit",
    title: "반복 시작이 다른 순환소수 세 개를 합하고 빼기",
    grade: "중2",
    section: "순환소수를 포함한 식의 계산",
    difficulty: "심화중",
    basis:
      "순환마디의 길이와 반복되지 않는 첫 자리의 차이를 분모에 반영한 뒤 통분해 계산한다.",
    make(rng) {
      const a = intBetween(rng, 8, 9);
      const block = intBetween(rng, 21, 77);
      const d = intBetween(rng, 5, 7);
      const e = intBetween(rng, 2, 4);
      const sum = 110 * a + 10 * block;
      const sub = 11 * (9 * d + e);
      return {
        parameters: { a, block, d, e },
        stem: `$x=0.\\overline{${a}}+0.\\overline{${block}}-0.${d}\\overline{${e}}$일 때, $990x$의 값은?`,
        answer: sum - sub,
        distractors: [
          sum - 110 * e,
          sum - 10 * (10 * d + e),
          sum + sub,
          10 * block - sub,
        ],
        solution: `처음 두 순환소수는 각각 $\\dfrac{${a}}9$, $\\dfrac{${block}}{99}$이다. 마지막 소수를 $y$라 하면 $100y-10y=${10 * d + e}-${d}=${9 * d + e}$이므로 $y=\\dfrac{${9 * d + e}}{90}$이다. 따라서 $990$을 각 항에 곱하면 $990x=${110 * a}+${10 * block}-${sub}=${sum - sub}$이다.`,
      };
    },
    solve(stem) {
      const [a, block, d, e] = readNumbers(
        stem,
        /0\.\\overline\{(\d)\}\+0\.\\overline\{(\d{2})\}-0\.(\d)\\overline\{(\d)\}/,
      );
      const first = Number("0." + String(a).repeat(14));
      const second = Number("0." + String(block).repeat(7));
      const third = Number("0." + d + String(e).repeat(13));
      return Math.round(990 * (first + second - third));
    },
  }),
  nativeNumericChoice({
    key: "monomial-parameter-in-coefficient-and-exponent",
    title: "나눈 단항식의 지수에서 원래 계수 찾기",
    grade: "중2",
    section: "단항식의 곱셈과 나눗셈",
    difficulty: "심화중",
    basis:
      "차례로 곱하고 나눈 식에서 지수 조건으로 매개변수를 구한 뒤, 계수는 별도로 계산한다.",
    make(rng) {
      const n = intBetween(rng, 7, 15);
      const p = intBetween(rng, 2, 6);
      const a = 2 * intBetween(rng, 1, 3) + 1;
      const xPower = 2 * n + 1 - p;
      return {
        parameters: { n, p, a },
        stem: `$(2nx^{2n}y^{${a}})\\times(3xy^2)\\div(4x^{${p}}y)$를 정리했더니 $x$의 지수가 $${xPower}$이다. 자연수 $n$에 대하여 이 단항식을 $2$배 한 식의 계수는?`,
        answer: 3 * n,
        distractors: [n, 2 * n, 6 * n, 3 * xPower],
        solution: `$x$의 지수는 $2n+1-${p}$이므로 $2n+1-${p}=${xPower}$에서 $n=${n}$이다. 계수의 계산은 지수와 별개로 $2n\\times3\\div4$이고, 이 단항식을 $2$배 하면 계수에만 $2$를 곱한다. 따라서 요구한 계수는 $3n=${3 * n}$이다.`,
      };
    },
    solve(stem) {
      const [a, p, end] = readNumbers(
        stem,
        /2nx\^\{2n\}y\^\{(\d+)\}.*4x\^\{(\d+)\}y.*지수가 \$(\d+)\$/,
      );
      const n = (end + p - 1) / 2;
      if (!Number.isInteger(n)) return NaN;
      const x = 2,
        y = 3;
      const equation =
        (2 * n * x ** (2 * n) * y ** a * (3 * x * y * y)) / (4 * x ** p * y);
      return (2 * equation) / (x ** end * y ** (a + 1));
    },
  }),
  nativeNumericChoice({
    key: "subtract-polynomial-equal-absolute-coefficients",
    title: "두 다항식의 차에서 계수의 절댓값이 같아지는 경우",
    grade: "중2",
    section: "다항식의 덧셈과 뺄셈",
    difficulty: "심화상",
    basis:
      "괄호의 부호를 처리하여 서로 다른 차수의 계수를 정리한 다음, 두 계수의 부호가 같은 경우와 다른 경우를 모두 계산한다.",
    make(rng) {
      const a = 2 * intBetween(rng, 1, 3) + 1;
      const b = intBetween(rng, 2, 8);
      const c = 2 * intBetween(rng, 2, 8);
      const s = 4 * c + 2 * intBetween(rng, 1, 7);
      return {
        parameters: { a, b, c, s },
        stem: `$P=(n+${a})x^2+${b}x$, $Q=(${a + s}-n)x^2+(${b + c})x+${a + b}$이다. $P-Q$에서 $x^2$의 계수와 $x$의 계수의 절댓값이 같게 하는 모든 수 $n$의 합은?`,
        answer: s,
        distractors: [(s + c) / 2, s + c, s - c, s + a],
        solution: `$P-Q$에서 $x^2$의 계수는 $(n+${a})-(${a + s}-n)=2n-${s}$이고, $x$의 계수는 $${b}-${b + c}=-${c}$이다. 따라서 $2n-${s}=${c}$인 경우와 $2n-${s}=-${c}$인 경우가 가능하다. 두 경우의 $n$은 $\\dfrac{${s + c}}2$, $\\dfrac{${s - c}}2$이고 둘을 더하면 $${s}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, q1, q2, q3] = readNumbers(
        stem,
        /P=\(n\+(\d+)\)x\^2\+(\d+)x\$, \$Q=\((\d+)-n\)x\^2\+\((\d+)\)x\+(\d+)/,
      );
      const candidates = [];
      for (let i = -(q1 + q2); i <= 2 * (q1 + q2); i++) {
        const n = i / 2;
        const value = (x: number) =>
          (n + a) * x * x + b * x - ((q1 - n) * x * x + q2 * x + q3);
        if (
          Math.abs(value(1) + value(-1) - 2 * value(0)) ===
          Math.abs(value(1) - value(-1))
        )
          candidates.push(n);
      }
      return candidates.reduce((sum, n) => sum + n, 0);
    },
  }),
  nativeNumericChoice({
    key: "monomial-divisor-candidate-count",
    title: "몫에 허용되는 지수와 계수로 가능한 나누는 단항식",
    grade: "중2",
    section: "다항식의 곱셈과 나눗셈",
    difficulty: "심화상",
    basis:
      "나눗셈 뒤 두 항이 모두 다항식으로 남는 지수 조건과 두 계수가 정수가 되는 약수 조건을 함께 사용한다.",
    make(rng) {
      const k = intBetween(rng, 2, 11);
      const m = intBetween(rng, 3, 9);
      const n = intBetween(rng, 3, 8);
      const gap = intBetween(rng, 2, 6);
      const factors = Array.from({ length: k }, (_, i) => i + 1).filter(
        (v) => k % v === 0,
      ).length;
      const exp = m * n;
      return {
        parameters: { k, m, n, gap },
        stem: `다항식 $${2 * k}x^{${m}}y^{${n + gap}}+${3 * k}x^{${m + gap}}y^{${n}}$를 단항식 $a x^p y^q$로 나눈다. $a,p,q$가 모두 자연수일 때, 나눈 결과가 두 계수 모두 정수인 다항식이 되는 서로 다른 단항식 $a x^p y^q$는 몇 개인가?`,
        answer: factors * exp,
        distractors: [
          factors,
          exp,
          (factors + 1) * exp,
          factors * (m + gap) * (n + gap),
        ],
        solution: `각 항을 단항식으로 나누므로 정수 계수가 되려면 $a$가 $${2 * k}$와 $${3 * k}$의 공약수여야 한다. 즉 $a$는 $${k}$의 양의 약수 $${factors}$개 중 하나이다. 두 항의 지수가 모두 음이 아니려면 $p$는 더 작은 $x$의 지수 $${m}$ 이하이고, $q$도 더 작은 $y$의 지수 $${n}$ 이하이다. 따라서 $p$는 $${m}$가지, $q$는 $${n}$가지가 가능하여 모두 $${factors * exp}$가지이다.`,
      };
    },
    solve(stem) {
      const [a, p1, q1, b, p2, q2] = readNumbers(
        stem,
        /\$(\d+)x\^\{(\d+)\}y\^\{(\d+)\}\+(\d+)x\^\{(\d+)\}y\^\{(\d+)\}/,
      );
      let count = 0;
      for (let c = 1; c <= a; c++)
        for (let p = 1; p <= Math.max(p1, p2); p++)
          for (let q = 1; q <= Math.max(q1, q2); q++)
            if (
              Number.isInteger(a / c) &&
              Number.isInteger(b / c) &&
              Math.min(p1 - p, p2 - p, q1 - q, q2 - q) >= 0
            )
              count++;
      return count;
    },
  }),
];
