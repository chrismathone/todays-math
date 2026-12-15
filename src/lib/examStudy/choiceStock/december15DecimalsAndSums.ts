import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const DECEMBER_15_DECIMAL_AND_SUM_CONSTRUCTIONS = [
  construction({
    key: "two-nonterminating-fractions-with-a-terminating-sum",
    title: "각각 끝나지 않는 두 분수의 합이 유한소수가 되는 경우",
    grade: "중2",
    section: "유리수와 소수",
    difficulty: "심화중",
    basis:
      "고정된 분자 합으로 통분한 분자의 조건을 정리한 뒤 각 분수의 약분 조건을 별도로 확인한다.",
    stem: "자연수 $a,b$의 합은 $27$이다. $\\dfrac a{18}$과 $\\dfrac b{45}$는 둘 다 무한소수로 나타나고, 그 합은 유한소수로 나타난다. 가능한 순서쌍 $(a,b)$는 몇 개인가?",
    answer: 6,
    distractors: [2, 4, 8, 9],
    solution:
      "두 분수의 합은 $(5a+2b)/90=(3a+54)/90$이다. 약분 후 분모에 $3$이 남지 않으려면 $3a+54$가 $9$의 배수여야 하므로 $a$가 $3$의 배수이다. 가능한 $a$는 $3$부터 $24$까지의 $3$의 배수 $8$개이다. 각각의 분수는 분자가 $9$의 배수이면 유한소수가 된다. $a+b=27$에서 $a$가 $9$의 배수이면 $b$도 그렇다. 따라서 $a=9,18$을 제외한 $6$쌍이 답이다.",
    solve(stem) {
      const [total, left, right] = readNumbers(
        stem,
        /합은 \$(\d+)\$.*\\dfrac a\{(\d+)\}.*\\dfrac b\{(\d+)\}/,
      );
      const scale = 10 ** 6;
      let count = 0;
      for (let a = 1; a < total; a++) {
        const b = total - a;
        if (
          (scale * a) % left !== 0 &&
          (scale * b) % right !== 0 &&
          (scale * (a * right + b * left)) % (left * right) === 0
        )
          count++;
      }
      return count;
    },
  }),
  construction({
    key: "first-precision-where-two-rounded-fractions-disagree",
    title: "두 유한소수를 반올림했을 때 처음 서로 달라지는 자리",
    grade: "중2",
    section: "유리수와 소수",
    difficulty: "심화중",
    basis:
      "두 분수를 각각 정확한 유한소수로 바꾼 뒤 같은 반올림 경계의 어느 쪽에 놓이는지 비교한다.",
    stem: "분수 $\\dfrac{193}{1600}$과 $\\dfrac{121}{1000}$을 각각 유한소수로 나타낸다. 두 소수를 모두 소수점 아래 $n$자리까지 남도록 바로 다음 자리에서 반올림했을 때 결과가 서로 다르게 되는 가장 작은 자연수 $n$은?",
    answer: 4,
    distractors: [1, 2, 3, 5],
    solution:
      "두 분수는 각각 $0.120625$와 $0.121$이다. 한 자리까지는 둘 다 $0.1$, 두 자리까지는 $0.12$, 세 자리까지는 $0.121$이다. 네 자리까지 반올림하면 $0.1206$과 $0.1210$이므로 처음 달라지는 경우는 $n=4$이다.",
    solve(stem) {
      const [a, b, c, d] = readNumbers(
        stem,
        /\\dfrac\{(\d+)\}\{(\d+)\}.*\\dfrac\{(\d+)\}\{(\d+)\}/,
      );
      for (let n = 1; n <= Math.ceil(Math.log2(Math.max(b, d))); n++) {
        const scale = 10 ** n;
        const round = (top: number, bottom: number) =>
          Math.floor((2 * top * scale + bottom) / (2 * bottom));
        if (round(a, b) !== round(c, d)) return n;
      }
      return NaN;
    },
  }),
  construction({
    key: "one-fraction-ends-in-two-places-and-the-other-in-three",
    title: "두 분수의 소수점 아래 마지막 자리가 서로 다른 분자 세기",
    grade: "중2",
    section: "유리수와 소수",
    difficulty: "심화중",
    basis:
      "두 기약분모에 남는 소인수의 지수로 정확한 소수 자리 수를 판단하고 순서가 바뀐 두 경우를 센다.",
    stem: "$1$ 이상 $60$ 이하인 자연수 $n$에 대하여 $\\dfrac n{40}$과 $\\dfrac n{125}$를 유한소수로 나타내고 끝에 불필요한 $0$은 쓰지 않는다. 두 수 중 하나는 소수점 아래 두 자리, 나머지 하나는 세 자리일 때 가능한 $n$은 몇 개인가?",
    answer: 17,
    distractors: [12, 15, 18, 23],
    solution:
      "$40=2^3\\times5$이므로 $n/40$이 두 자리인 경우는 $2$로는 나누어지지만 $4$로는 나누어지지 않을 때이다. 세 자리인 경우는 $n$이 홀수일 때이다. $125=5^3$이므로 $n/125$가 두 자리인 경우는 $5$로는 나누어지지만 $25$로는 나누어지지 않을 때이고, 세 자리인 경우는 $5$로 나누어지지 않을 때이다. 앞 분수가 두 자리이면 $2,6,\\ldots,58$ 중 $10,30,50$을 빼서 $12$개이다. 앞 분수가 세 자리이면 $5,15,25,35,45,55$ 중 $25$를 빼서 $5$개이다. 모두 $17$개이다.",
    solve(stem) {
      const [low, high, a, b] = readNumbers(
        stem,
        /\$(\d+)\$ 이상 \$(\d+)\$ 이하.*\\dfrac n\{(\d+)\}.*\\dfrac n\{(\d+)\}/,
      );
      const places = (numerator: number, denominator: number) => {
        for (let n = 0; n <= 3; n++)
          if ((numerator * 10 ** n) % denominator === 0) return n;
        return NaN;
      };
      let count = 0;
      for (let n = low; n <= high; n++) {
        const pair = [places(n, a), places(n, b)].sort(
          (left, right) => left - right,
        );
        if (pair[0] === 2 && pair[1] === 3) count++;
      }
      return count;
    },
  }),
  construction({
    key: "locate-the-wrong-pairwise-polynomial-sum",
    title: "전체 합과 짝수 계수를 이용해 잘못 적힌 다항식의 합 고치기",
    grade: "중2",
    section: "다항식의 덧셈과 뺄셈",
    difficulty: "심화상",
    basis:
      "세 쌍의 합이 전체 합의 두 배라는 관계로 수정량을 구한 뒤 누락된 식의 계수 조건으로 위치를 찾는다.",
    stem: "세 이차식 $A,B,C$는 각각 $x^2$의 계수가 짝수이다. $A+B+C=10x^2+9x+6$은 정확하다. $A+B=6x^2+5x+4$, $B+C=8x^2+7x+2$, $C+A=7x^2+6x+6$이라는 세 기록 중 하나만 틀렸다. 그 기록을 바로잡은 다항식에서 $x^2$의 계수, $x$의 계수, 상수항을 더하면?",
    answer: 18,
    distractors: [14, 15, 16, 19],
    solution:
      "두 짝수의 합은 짝수이므로 $x^2$의 계수가 $7$로 적힌 $C+A$가 틀렸다. 정확한 세 쌍의 합을 더하면 $2(A+B+C)=20x^2+18x+12$이다. 여기서 정확한 두 기록을 빼면 $C+A=6x^2+6x+6$이므로 세 수의 합은 $18$이다.",
    solve(stem) {
      const terms = [...stem.matchAll(/=(\d+)x\^2\+(\d+)x\+(\d+)/g)].map(
        (match) => match.slice(1).map(Number),
      );
      if (terms.length !== 4) return NaN;
      const [all, ...pairs] = terms;
      const answers = pairs.flatMap((_, skip) => {
        const kept = pairs.filter((_, i) => i !== skip);
        if (kept.some(([lead]) => lead % 2 !== 0)) return [];
        const correction = all.map(
          (value, i) => 2 * value - kept[0][i] - kept[1][i],
        );
        if (
          correction[0] % 2 !== 0 ||
          correction.every((value, i) => value === pairs[skip][i])
        )
          return [];
        return [correction.reduce((a, b) => a + b, 0)];
      });
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
  construction({
    key: "recover-polynomial-signs-from-unsigned-coefficients",
    title: "부호가 지워진 계수를 다항식의 합에서 복원하기",
    grade: "중2",
    section: "다항식의 덧셈과 뺄셈",
    difficulty: "심화상",
    basis:
      "차수별 합에서 서로 다른 절댓값의 부호를 역추적하고, 같은 절댓값 때문에 남는 부호를 함숫값 비교로 고른다.",
    stem: "두 이차식 $P(x),Q(x)$에서 $x^2$의 계수, $x$의 계수, 상수항의 절댓값을 순서대로 적었더니 $P$는 $(3,5,2)$, $Q$는 $(4,1,2)$이었다. $P(x)+Q(x)=x^2+4x$이고 $P(1)>Q(1)$일 때, $P(-1)$의 값은?",
    answer: -6,
    distractors: [-10, -2, 4, 6],
    solution:
      "이차항에서는 $-3+4=1$이고, 일차항에서는 $5+(-1)=4$이다. 상수항을 $P$에서 $c$, $Q$에서 $-c$라고 쓰면 $c$는 $2$ 또는 $-2$이고 $P(1)=2+c$, $Q(1)=3-c$이다. $P(1)>Q(1)$이려면 $c=2$이다. 그래서 $P(-1)=-3-5+2=-6$이다.",
    solve(stem) {
      const [a, b, c, d, e, f, linear] = readNumbers(
        stem,
        /\$\((\d+),(\d+),(\d+)\)\$.*\$\((\d+),(\d+),(\d+)\)\$.*P\(x\)\+Q\(x\)=x\^2\+(\d+)x/,
      );
      const signed = (u: number, v: number, total: number) =>
        [u, -u].filter((n) => Math.abs(total - n) === v);
      const hits = [];
      for (const x of signed(a, d, 1))
        for (const y of signed(b, e, linear))
          for (const z of signed(c, f, 0)) {
            if (2 * (x + y + z) > 1 + linear) hits.push(x - y + z);
          }
      return hits.length === 1 ? hits[0] : NaN;
    },
  }),
  construction({
    key: "coefficient-after-an-argument-shift-and-polynomial-difference",
    title: "입력을 옮긴 두 이차식의 차를 더한 결과에서 일차항 찾기",
    grade: "중2",
    section: "다항식의 덧셈과 뺄셈",
    difficulty: "심화상",
    basis:
      "한 칸씩 옮길 때의 차로 원래 일차항을 알아낸 뒤, 두 칸 이동에 따른 차의 일차항을 합친다.",
    stem: "이차식 $P(x)$가 모든 $x$에서 $P(x+1)-P(x)=6x+1$을 만족한다. $Q(x)=P(x)-P(x-2)$일 때, 다항식 $P(x)+Q(x)$에서 $x$의 계수는?",
    answer: 10,
    distractors: [-2, 4, 8, 12],
    solution:
      "$P(x)=ax^2+bx+c$로 놓으면 한 칸 이동한 차는 $2ax+a+b$이다. 따라서 $2a=6$, $a+b=1$이어서 $b=-2$이다. $Q(x)$는 $P(x)-P(x-1)$과 $P(x-1)-P(x-2)$의 합이고, 각각의 $x$의 계수는 $6$이다. 답은 $-2+6+6=10$이다.",
    solve(stem) {
      const [slope, intercept, shift] = readNumbers(
        stem,
        /P\(x\+1\)-P\(x\)=(\d+)x\+(\d+).*Q\(x\)=P\(x\)-P\(x-(\d+)\)/,
      );
      const values = new Map([
        [0, 0],
        [1, intercept],
      ]);
      for (let x = -1; x >= -1 - shift; x--)
        values.set(x, values.get(x + 1)! - (slope * x + intercept));
      const result = (x: number) => 2 * values.get(x)! - values.get(x - shift)!;
      return (result(1) - result(-1)) / 2;
    },
  }),
  construction({
    key: "count-polynomials-between-coefficient-bounds-with-a-fixed-value",
    title: "계수별 합과 차의 범위에서 다항식의 개수 구하기",
    grade: "중2",
    section: "다항식의 덧셈과 뺄셈",
    difficulty: "심화상",
    basis:
      "동류항끼리 더하고 빼서 정수 계수의 상하한을 정하고, 특정한 함숫값을 내는 세 계수의 배치 수를 센다.",
    stem: "$P(x)=ax^2+bx+c$에서 $a,b,c$는 정수이고 $Q(x)=2x^2-x+3$이다. $P-Q$의 세 계수는 모두 $0$ 이상이다. $P+Q$의 $x^2$의 계수, $x$의 계수, 상수항은 차례로 $7$, $0$, $9$ 이하이다. $P(1)=9$이면 가능한 다항식 $P$는 몇 개인가?",
    answer: 9,
    distractors: [6, 8, 12, 16],
    solution:
      "$P-Q$는 $(a-2)x^2+(b+1)x+c-3$이고 $P+Q$는 $(a+2)x^2+(b-1)x+c+3$이다. 따라서 $2\\le a\\le5$, $-1\\le b\\le1$, $3\\le c\\le6$이다. $a+b+c=9$이므로 $8\\le a+c\\le10$이다. $a=2,3,4,5$일 때 가능한 $c$는 각각 $6$, $5,6$, $4,5,6$, $3,4,5$이고, 각 경우 $b$는 하나로 정해진다. 따라서 모두 $1+2+3+3=9$개이다.",
    solve(stem) {
      const [qa, qc, ca, cb, cc, value] = readNumbers(
        stem,
        /Q\(x\)=(\d+)x\^2-x\+(\d+).*차례로 \$(\d+)\$, \$(\d+)\$, \$(\d+)\$ 이하.*P\(1\)=(\d+)/,
      );
      const q = [qa, -1, qc],
        caps = [ca, cb, cc];
      let count = 0;
      for (let a = -value; a <= value; a++)
        for (let c = -value; c <= value; c++) {
          const p = [a, value - a - c, c];
          if (p.every((coef, i) => coef - q[i] >= 0 && coef + q[i] <= caps[i]))
            count++;
        }
      return count;
    },
  }),
];
