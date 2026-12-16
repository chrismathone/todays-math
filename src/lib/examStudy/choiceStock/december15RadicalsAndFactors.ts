import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const DECEMBER_15_RADICAL_AND_FACTOR_CONSTRUCTIONS = [
  construction({
    key: "compare-squared-sum-and-difference-of-nested-radicals",
    title: "겹근호를 그대로 두고 합의 제곱과 차의 제곱의 비 구하기",
    grade: "중3",
    section: "근호를 포함한 식의 계산",
    difficulty: "심화중",
    basis:
      "각각의 겹근호를 풀기 전에 곱을 계산하여 두 제곱의 교차항에서 같은 값을 사용한다.",
    stem: "$u=\\sqrt{13+4\\sqrt{10}}$, $v=\\sqrt{13-4\\sqrt{10}}$이다. $\\dfrac{5(u+v)^2}{(u-v)^2}$의 값은?",
    answer: 8,
    distractors: [3, 5, 10, 13],
    solution:
      "$13^2>16\\times10$이므로 $13-4\\sqrt{10}$도 양수이다. 두 피제곱수를 곱하면 $13^2-16\\times10=9$이므로 $uv=3$이다. 한편 $u^2+v^2=26$이다. 따라서 $(u+v)^2=32$, $(u-v)^2=20$이어서 답은 $5\\times32/20=8$이다.",
    solve(stem) {
      const [a, b, c, a2, b2, c2, scale] = readNumbers(
        stem,
        /\\sqrt\{(\d+)\+(\d+)\\sqrt\{(\d+)\}\}.*\\sqrt\{(\d+)-(\d+)\\sqrt\{(\d+)\}\}.*\\dfrac\{(\d+)\(u\+v\)/,
      );
      const u = Math.sqrt(a + b * Math.sqrt(c)),
        v = Math.sqrt(a2 - b2 * Math.sqrt(c2));
      const result = scale * ((u + v) / (u - v)) ** 2;
      return Math.abs(result - Math.round(result)) < 1e-9
        ? Math.round(result)
        : NaN;
    },
  }),
  construction({
    key: "multiply-the-exact-errors-of-a-radical-and-its-reciprocal",
    title: "근호와 그 역수를 같은 근삿값으로 바꿨을 때 두 오차의 곱",
    grade: "중3",
    section: "근호를 포함한 식의 계산",
    difficulty: "심화중",
    basis:
      "근호를 직접 근사하지 않고 근호의 차와 역수의 차를 곱한 뒤 정수 부분과 근호 부분을 각각 정리한다.",
    stem: "$r=\\sqrt{27}$을 $5$로, $1/r$을 $1/5$로 바꿔 적었다. 두 번의 오차를 각각 양수인 $r-5$, $1/5-1/r$로 쓴다. $45(r-5)(1/5-1/r)=a+b\\sqrt3$이고 $a,b$가 정수일 때, $a+b$는?",
    answer: -38,
    distractors: [-142, -52, -28, 38],
    solution:
      "$r=3\\sqrt3$, $1/r=\\sqrt3/9$이다. 두 차를 곱해 전개하면 $r/5+5/r-2$이다. 여기에 $45$를 곱하면 $45(3\\sqrt3/5+5\\sqrt3/9-2)=-90+52\\sqrt3$이다. 따라서 $a+b=-90+52=-38$이다.",
    solve(stem) {
      const [radicand, approx, scale, base] = readNumbers(
        stem,
        /r=\\sqrt\{(\d+)\}\$을 \$(\d+)\$로.*\$(\d+)\(r-\d+\).*a\+b\\sqrt(\d)/,
      );
      const factor = Math.sqrt(radicand / base);
      // The reciprocal difference is (r - approx)/(r * approx).
      const constant = -2 * scale;
      const rootCoefficient =
        (scale * (radicand + approx ** 2)) / (factor * approx * base);
      return constant + rootCoefficient;
    },
  }),
  construction({
    key: "repeated-linear-factor-from-both-sides-of-a-square-difference",
    title: "두 제곱의 차에서 같은 인수가 몇 번 나타나는지 보기",
    grade: "중3",
    section: "인수분해",
    difficulty: "심화중",
    basis:
      "두 제곱의 차를 합과 차의 곱으로 바꾼 뒤 두 부분에 공통된 일차인수가 각각 몇 번 들어 있는지 확인한다.",
    stem: "$P(x)=(x^2+3x+2)^2-(x^2-x-6)^2$이다. $P(x)$가 $(x+2)^k$의 배수가 되게 하는 가장 큰 자연수 $k$는?",
    answer: 2,
    distractors: [1, 3, 4, 5],
    solution:
      "두 괄호를 뺀 식은 $4x+8=4(x+2)$이다. 두 괄호를 더한 식은 $2x^2+2x-4=2(x+2)(x-1)$이다. 따라서 $P(x)=8(x+2)^2(x-1)$이다. 남은 $x-1$은 $x+2$를 인수로 갖지 않으므로 $k$의 최댓값은 $2$이다.",
    solve(stem) {
      const [a, b, c, shift] = readNumbers(
        stem,
        /x\^2\+(\d+)x\+(\d+)\)\^2-\(x\^2-x-(\d+)\)\^2.*\(x\+(\d+)\)\^k/,
      );
      // Substitute x = z - shift and find the first nonzero coefficient of z.
      const first = [shift ** 2 - a * shift + b, a - 2 * shift, 1];
      const second = [shift ** 2 + shift - c, -1 - 2 * shift, 1];
      const difference = Array<number>(5).fill(0);
      for (let i = 0; i < first.length; i++)
        for (let j = 0; j < first.length; j++)
          difference[i + j] += first[i] * first[j] - second[i] * second[j];
      return difference.findIndex((value) => value !== 0);
    },
  }),
  construction({
    key: "shared-factor-from-the-constant-gap-and-the-two-other-roots",
    title: "공통인수와 나머지 두 인수의 차에서 두 계수 구하기",
    grade: "중3",
    section: "인수분해",
    difficulty: "심화중",
    basis:
      "공통인수의 상수를 두 식의 상수항 차에 묶어 공통 부분을 먼저 복원한다.",
    stem: "$x^2-ax+20=(x-p)(x-q)$이고 $x^2-bx+30=(x-p)(x-r)$이다. $p,q,r$은 자연수이고 $r-q=2$일 때, $a+b$는?",
    answer: 20,
    distractors: [10, 15, 25, 26],
    solution:
      "상수항은 각각 $pq=20$, $pr=30$이다. 두 식을 빼면 $p(r-q)=10$이므로 $p=5$이다. 그러면 $q=4,r=6$이다. $a=p+q=9$, $b=p+r=11$이므로 $a+b=20$이다.",
    solve(stem) {
      const [first, second, gap] = readNumbers(
        stem,
        /x\^2-ax\+(\d+).*x\^2-bx\+(\d+).*r-q=(\d+)/,
      );
      const hits = [];
      for (let p = 1; p <= first; p++) {
        if (first % p !== 0 || second % p !== 0) continue;
        const q = first / p,
          r = second / p;
        if (r - q === gap) hits.push(2 * p + q + r);
      }
      return hits.length === 1 ? hits[0] : NaN;
    },
  }),
  construction({
    key: "regroup-four-factors-to-match-two-linear-coefficients",
    title: "두 이차식의 인수를 다시 짝지어 일차항을 같게 만들기",
    grade: "중3",
    section: "인수분해",
    difficulty: "심화중",
    basis:
      "두 이차식을 먼저 인수분해하고 인수의 최고차항을 비교해 허용되는 새 짝을 결정한다.",
    stem: "$2x^2-9x+4$와 $2x^2-13x+15$를 각각 최고차항의 계수가 양의 정수인 두 일차식의 곱으로 인수분해한다. 얻은 네 인수를 한 번씩 써서 이차식 두 개를 새로 만들되, 두 이차식의 $x^2$의 계수는 모두 $2$이고 $x$의 계수도 서로 같다. 새 두 식의 상수항 차의 절댓값은?",
    answer: 7,
    distractors: [5, 8, 11, 17],
    solution:
      "두 식의 인수는 $(2x-1),(x-4)$와 $(2x-3),(x-5)$이다. 두 곱의 $x^2$의 계수가 모두 $2$이려면 각 곱에 최고차항의 계수가 $1$인 인수와 $2$인 인수가 하나씩 들어 있어야 한다. 원래 짝에서는 일차항 계수가 $-9,-13$이고, 짝을 바꾸어 $(2x-1)(x-5)$와 $(2x-3)(x-4)$로 만들면 둘 다 $-11$이다. 두 상수항은 $5,12$이므로 차의 절댓값은 $7$이다.",
    solve(stem) {
      const [a, b, c, d] = readNumbers(
        stem,
        /2x\^2-(\d+)x\+(\d+)\$와 \$2x\^2-(\d+)x\+(\d+)/,
      );
      const factors = (middle: number, constant: number) => {
        for (let q = 1; q <= constant; q++) {
          const p = constant / q;
          if (constant % q === 0 && 2 * q + p === middle) return [p, q];
        }
        return [];
      };
      const [p, q] = factors(a, b),
        [r, s] = factors(c, d);
      return 2 * s + p === 2 * q + r ? Math.abs(p * s - r * q) : NaN;
    },
  }),
  construction({
    key: "factor-two-multivariate-expressions-before-reading-quotient-values",
    title: "세 문자가 든 두 식에서 같은 인수를 묶은 뒤 남은 식 읽기",
    grade: "중3",
    section: "인수분해",
    difficulty: "심화중",
    basis:
      "두 제곱의 차와 항의 묶음으로 같은 일차인수를 얻고, 나눈 결과인 다항식 두 개의 값을 구한다.",
    stem: "$P=4x^2+12xy+9y^2-25z^2$, $Q=2x^2-xy-6y^2-5xz+10yz$이다. 두 식에 공통으로 들어 있는 일차인수 $D$에서 $x$의 계수가 $2$이다. $P=DA$, $Q=DB$인 다항식 $A,B$에 각각 $x=y=z=1$을 대입한 두 값을 더하면?",
    answer: 9,
    distractors: [0, 5, 10, 11],
    solution:
      "$P=(2x+3y)^2-(5z)^2=(2x+3y-5z)(2x+3y+5z)$이다. $Q$의 처음 세 항은 $(2x+3y)(x-2y)$이고 나머지는 $-5z(x-2y)$이므로 $Q=(2x+3y-5z)(x-2y)$이다. 따라서 $A=2x+3y+5z$, $B=x-2y$이다. 각각에 $1$을 넣은 값은 $10,-1$이고 합은 $9$이다.",
    solve(stem) {
      if (
        !stem.includes("P=4x^2+12xy+9y^2-25z^2") ||
        !stem.includes("Q=2x^2-xy-6y^2-5xz+10yz")
      )
        return NaN;
      // Each candidate D is obtained from the two factors of P. Check divisibility of Q on its zero plane.
      const q = (x: number, y: number, z: number) =>
        2 * x * x - x * y - 6 * y * y - 5 * x * z + 10 * y * z;
      const sign = [-1, 1].find((s) =>
        [
          [0, 2],
          [1, 0],
          [2, 1],
        ].every(([y, z]) => q(-(3 * y + s * 5 * z) / 2, y, z) === 0),
      );
      if (sign === undefined) return NaN;
      // On (1,1,z), Q/D is constant and the quotient of P is linear in z.
      const value = (z: number) =>
        (25 - 25 * z * z + q(1, 1, z)) / (5 + sign * 5 * z);
      return 2 * value(0) - value(-1);
    },
  }),
];
