import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const DECEMBER_15_EXPONENT_CONSTRUCTIONS = [
  construction({
    key: "different-exponents-after-reordering-three-operations",
    title: "세 연산의 적용 순서를 바꿔 얻을 수 있는 지수 세기",
    grade: "중2",
    section: "지수법칙",
    difficulty: "심화중",
    basis:
      "지수에 더하는 연산과 곱하는 연산의 순서를 구별하고 같은 결과가 나오는 순서를 합친다.",
    stem: "$x^2$에 다음 세 연산을 순서만 바꾸어 각각 한 번씩 적용한다. 현재 식에 $x^3$ 곱하기, 현재 식을 제곱하기, 현재 식을 세제곱하기이다. 모든 결과를 $x^n$ 꼴로 쓸 때, 서로 다른 $n$은 몇 개인가? (단, $x$는 문자이다.)",
    answer: 4,
    distractors: [2, 3, 5, 6],
    solution:
      "처음 지수 $2$는 제곱과 세제곱 때문에 어떤 순서에서나 $12$가 된다. $x^3$을 곱하면서 더한 지수 $3$은 그 이후의 연산에 따라 $3$, $6$, $9$, $18$ 중 하나가 된다. 따라서 결과 지수는 $15,18,21,30$으로 $4$개이다.",
    solve(stem) {
      const [initial, added] = readNumbers(
        stem,
        /^\$x\^(\d+)\$에 .*\$x\^(\d+)\$ 곱하기, 현재 식을 제곱하기, 현재 식을 세제곱하기/,
      );
      const operations = [
        (n: number) => n + added,
        (n: number) => n * 2,
        (n: number) => n * 3,
      ];
      const results = new Set<number>();
      for (const first of operations) {
        for (const second of operations.filter((op) => op !== first)) {
          const last = operations.find((op) => op !== first && op !== second)!;
          results.add(last(second(first(initial))));
        }
      }
      return results.size;
    },
  }),
  construction({
    key: "nested-powers-with-coprime-exponents",
    title: "거듭제곱의 지수를 서로소인 두 지수로 나누기",
    grade: "중2",
    section: "지수법칙",
    difficulty: "심화중",
    basis:
      "겹친 거듭제곱의 지수를 곱으로 바꾸고, 인수쌍에서 서로소 조건을 적용한다.",
    stem: "자연수 $m,n$은 모두 $1$보다 크고 서로소이다. $(2^m)^n=2^{36}$일 때, $m+n$의 값은?",
    answer: 13,
    distractors: [12, 15, 20, 37],
    solution:
      "$mn=36$이므로 순서를 빼고 보면 두 수는 $(2,18)$, $(3,12)$, $(4,9)$, $(6,6)$ 중 하나이다. 앞에서 $2,3$은 각각 짝이 되는 수의 약수이고, 마지막 쌍의 두 수는 모두 $6$이다. 서로소인 쌍은 $(4,9)$뿐이므로 합은 $13$이다.",
    solve(stem) {
      const [minimum, base, exponent] = readNumbers(
        stem,
        /모두 \$(\d+)\$보다 크고.*\$\((\d+)\^m\)\^n=\d+\^\{(\d+)\}\$/,
      );
      const target = BigInt(base) ** BigInt(exponent);
      const answers = [];
      for (let m = minimum + 1; m * m <= exponent; m++) {
        for (let n = m; m * n <= exponent; n++) {
          if ((BigInt(base) ** BigInt(m)) ** BigInt(n) !== target) continue;
          if (
            Array.from({ length: m - 1 }, (_, i) => i + 2).every(
              (d) => m % d !== 0 || n % d !== 0,
            )
          )
            answers.push(m + n);
        }
      }
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
  construction({
    key: "count-permutations-of-four-exponent-cards",
    title: "밑이 다른 네 거듭제곱에 지수 카드 배치하기",
    grade: "중2",
    section: "지수법칙",
    difficulty: "심화상",
    basis:
      "공통인 밑으로 바꾼 지수의 가중합을 정리하고, 각 숫자를 한 번씩 써야 하는 배치를 센다.",
    stem: "$a,b,c,d$에 $1,2,3,4$를 한 번씩 넣는다. $2^a\\times4^b\\times8^c\\times16^d=2^{25}$가 되는 배열 $(a,b,c,d)$는 몇 개인가?",
    answer: 2,
    distractors: [3, 4, 6, 8],
    solution:
      "밑을 $2$로 맞추면 $a+2b+3c+4d=25$이다. $a+b+c+d=10$을 빼면 $b+2c+3d=15$이다. $d=1,2,3,4$일 때 남은 카드로 맞출 $b+2c$는 각각 $12,9,6,3$이다. $d=1$과 $d=4$는 불가능하다. $d=2$에서 $(b,c)=(1,4),(3,3)$ 중 $(1,4)$만 가능하며, $d=3$에서는 $(b,c)=(4,1),(2,2)$ 중 $(4,1)$만 가능하다. 따라서 배열은 $2$개이다.",
    solve(stem) {
      const [a, b, c, d, wanted] = readNumbers(
        stem,
        /\$(\d+),(\d+),(\d+),(\d+)\$를 한 번씩.*=2\^\{(\d+)\}/,
      );
      const cards = [a, b, c, d];
      let count = 0;
      for (const one of cards)
        for (const two of cards)
          for (const three of cards)
            for (const four of cards) {
              if (new Set([one, two, three, four]).size !== cards.length)
                continue;
              if (
                BigInt(2) ** BigInt(one) *
                  BigInt(4) ** BigInt(two) *
                  BigInt(8) ** BigInt(three) *
                  BigInt(16) ** BigInt(four) ===
                BigInt(2) ** BigInt(wanted)
              )
                count++;
            }
      return count;
    },
  }),
  construction({
    key: "ordering-three-moving-exponents",
    title: "같은 문자에 따라 변하는 세 거듭제곱의 순서 구하기",
    grade: "중2",
    section: "지수법칙",
    difficulty: "심화상",
    basis:
      "세 거듭제곱을 같은 밑으로 정리한 뒤 상대적으로 변하는 두 경계를 비교하고 경계값 포함 여부를 판단한다.",
    stem: "자연수 $n$에 대해 $A=2^{2n}\\times4^3$, $B=8^n$, $C=4^n\\times8^4$이다. $A<B\\le C$가 되는 모든 $n$의 합은?",
    answer: 57,
    distractors: [45, 51, 63, 70],
    solution:
      "밑을 $2$로 통일하면 지수는 각각 $2n+6$, $3n$, $2n+12$이다. 따라서 $2n+6<3n\\le2n+12$, 즉 $6<n\\le12$이다. 가능한 $n$은 $7$부터 $12$까지이므로 합은 $57$이다.",
    solve(stem) {
      const [slope, offsetA, offsetC] = readNumbers(
        stem,
        /A=2\^\{(\d+)n\}\\times4\^(\d+).*C=4\^n\\times8\^(\d+)/,
      );
      let sum = 0;
      for (let n = 1; n <= 3 * offsetC; n++) {
        const a = BigInt(2) ** BigInt(slope * n) * BigInt(4) ** BigInt(offsetA);
        const b = BigInt(8) ** BigInt(n);
        const c = BigInt(4) ** BigInt(n) * BigInt(8) ** BigInt(offsetC);
        if (a < b && b <= c) sum += n;
      }
      return sum;
    },
  }),
];
