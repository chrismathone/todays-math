import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const DECEMBER_15_LINEAR_EXPRESSION_CONSTRUCTIONS = [
  construction({
    key: "partition-term-cards-with-a-shared-linear-coefficient",
    title: "일차항의 계수를 맞추면서 항 카드 나누기",
    grade: "중1",
    section: "일차식의 뜻Ⅰ",
    difficulty: "심화상",
    basis:
      "두 식의 일차항 계수가 같다는 조건과 두 상수항이 양수라는 조건을 항의 종류별로 적용한다.",
    stem: "$-8x,-3x,2x,7x,-9,4,11$이 각각 적힌 카드가 한 장씩 있다. 카드 $3$장에 적힌 항을 더해 일차식 $P$를 만들고, 나머지 카드의 항을 더해 일차식 $Q$를 만든다. 두 식의 $x$의 계수는 서로 같고, 두 상수항은 모두 양수이다. $P$의 상수항으로 가능한 값 중 가장 큰 것은?",
    answer: 4,
    distractors: [2, 6, 9, 11],
    solution:
      "네 일차항의 계수 합은 $-2$이므로 두 식의 $x$의 계수는 각각 $-1$이어야 한다. 계수가 $-1$인 두 항의 묶음은 $(-8x,7x)$와 $(-3x,2x)$이고, 한 항만으로는 계수 $-1$을 만들 수 없다. 세 일차항을 골라 계수 합을 $-1$로 만들려면 남은 일차항의 계수도 $-1$이어야 하므로 불가능하다. 따라서 $P$에는 상수 카드가 한 장 들어간다. $-9$를 고르면 $P$의 상수항이 음수이고, $11$을 고르면 $Q$의 상수항이 $-5$이다. $4$를 고르면 $Q$의 상수항이 $2$이므로 답은 $4$이다.",
    solve(stem) {
      const [a, b, c, d, e, f, g] = readNumbers(
        stem,
        /\$(-?\d+)x,(-?\d+)x,(-?\d+)x,(-?\d+)x,(-?\d+),(\d+),(\d+)\$.*카드 \$3\$장/,
      );
      const terms = [
        [a, 0],
        [b, 0],
        [c, 0],
        [d, 0],
        [0, e],
        [0, f],
        [0, g],
      ];
      let largest = -Infinity;
      for (let i = 0; i < terms.length - 2; i++)
        for (let j = i + 1; j < terms.length - 1; j++)
          for (let k = j + 1; k < terms.length; k++) {
            const x = terms[i][0] + terms[j][0] + terms[k][0];
            const constant = terms[i][1] + terms[j][1] + terms[k][1];
            if (
              x !== 0 &&
              2 * x === a + b + c + d &&
              constant > 0 &&
              constant < e + f + g
            )
              largest = Math.max(largest, constant);
          }
      return largest;
    },
  }),
  construction({
    key: "restore-a-constant-from-opposite-readings-of-equal-magnitude",
    title: "절댓값이 같은 두 대입 결과에서 일차식의 상수항 복원",
    grade: "중1",
    section: "일차식의 뜻Ⅰ",
    difficulty: "심화상",
    basis:
      "일차항 계수의 부호로 같은 절댓값을 갖는 두 대입 결과의 부호를 정하고 상수항을 되찾는다.",
    stem: "$x$의 계수가 양수인 일차식 $ax+b$가 있다. $x=-2$일 때와 $x=3$일 때의 식의 값은 절댓값이 서로 같고, 두 절댓값의 합은 $30$이다. 이 일차식의 상수항은?",
    answer: -3,
    distractors: [-15, -6, 3, 6],
    solution:
      "각 절댓값은 $15$이다. $a>0$이므로 $x=3$을 대입한 값이 $x=-2$를 대입한 값보다 크다. 따라서 두 값은 차례로 $-15$와 $15$이다. 두 대입 결과의 차가 $5a=30$이므로 $a=6$이다. $-2a+b=-15$에 대입하면 $b=-3$이다.",
    solve(stem) {
      const [left, right, total] = readNumbers(
        stem,
        /\$x=(-?\d+)\$일 때와 \$x=(-?\d+)\$일 때.*합은 \$(\d+)\$/,
      );
      const constants = [];
      for (const y of [-total / 2, total / 2]) {
        const z = -y;
        const slope = (z - y) / (right - left);
        if (slope > 0) constants.push(y - slope * left);
      }
      return constants.length === 1 ? constants[0] : NaN;
    },
  }),
  construction({
    key: "group-an-alternating-sum-of-indexed-linear-expressions",
    title: "부호가 번갈아 나오는 일차식들을 두 개씩 묶어 정리하기",
    grade: "중1",
    section: "일차식의 뜻Ⅱ",
    difficulty: "심화상",
    basis:
      "홀수 번째와 짝수 번째 식의 묶음마다 상수항의 변화가 같고 일차항의 변화는 일정하게 커진다.",
    stem: "자연수 $k$에 대하여 $A_k=kx+(-1)^k\\cdot3$이다. 홀수 번째 식을 두 배 하여 바로 다음 짝수 번째 식을 빼는 방식으로 $2A_1-A_2+2A_3-A_4+\\cdots+2A_{11}-A_{12}$를 만들었다. 이 식을 정리한 뒤 $x$의 계수에서 상수항을 뺀 값은?",
    answer: 84,
    distractors: [24, 48, 54, 114],
    solution:
      "홀수 번째 식의 상수항은 $-3$, 짝수 번째의 상수항은 $3$이므로 두 식을 묶을 때마다 상수항은 $2(-3)-3=-9$이다. 묶음의 $x$의 계수는 처음부터 $2\\cdot1-2=0$, $2\\cdot3-4=2$, 다음부터 $4,6,8,10$이다. 상수항은 $-9\\cdot6=-54$, $x$의 계수는 $30$이므로 차는 $30-(-54)=84$이다.",
    solve(stem) {
      const [constant, multiplier, end] = readNumbers(
        stem,
        /\^k\\cdot(\d+)\$.*\$(\d+)A_1-A_2.*-A_\{(\d+)\}\$/,
      );
      const evaluate = (x: number) =>
        Array.from({ length: end }, (_, i) => {
          const k = i + 1;
          return (
            (k * x + (-1) ** k * constant) * (k % 2 === 1 ? multiplier : -1)
          );
        }).reduce((sum, value) => sum + value, 0);
      return evaluate(1) - 2 * evaluate(0);
    },
  }),
  construction({
    key: "recover-an-operation-from-reversing-the-order-of-two-linear-rules",
    title: "두 계산 규칙의 순서를 뒤집어 뺀 일차식 찾기",
    grade: "중1",
    section: "일차식의 뜻Ⅱ",
    difficulty: "심화상",
    basis:
      "두 계산을 반대 순서로 적용한 식의 차에서 처음 식의 항을 없애고 미정인 규칙을 복원한다.",
    stem: "규칙 $A$는 어떤 식을 $2$배 한 뒤 $3x-5$를 더하는 것이고, 규칙 $B$는 어떤 식에서 $ax+4$를 빼는 것이다. 같은 식에 $A$, $B$의 순서로 적용한 결과에서 $B$, $A$의 순서로 적용한 결과를 빼니, 정리한 식의 $x$의 계수는 상수항의 두 배였다. 처음 식 $x+3$에 $A$, $B$, $B$의 순서로 적용한 결과에서 $x$의 계수는?",
    answer: -11,
    distractors: [-16, -13, -3, 13],
    solution:
      "처음 식을 두 배 한 것에 $3x-5$를 더하고 $ax+4$를 한 번 빼면 첫 번째 결과이다. 순서를 바꾸면 처음 식의 두 배에 $3x-5$를 더한 식에서 $ax+4$를 두 번 뺀 결과가 된다. 두 결과의 차는 $ax+4$이고, 따라서 $a=8$이다. $x+3$에 $A$를 적용하면 $5x+1$이다. 여기서 $8x+4$를 두 번 빼면 $-11x-7$이므로 $x$의 계수는 $-11$이다.",
    solve(stem) {
      const [scale, aCoefficient, aConstant, bConstant, startConstant] =
        readNumbers(
          stem,
          /식을 \$(\d+)\$배 한 뒤 \$(\d+)x-(\d+)\$.*\$ax\+(\d+)\$.*처음 식 \$x\+(\d+)\$/,
        );
      const applyA = (value: number, x: number) =>
        scale * value + aCoefficient * x - aConstant;
      const applyB = (value: number, x: number, a: number) =>
        value - a * x - bConstant;
      const difference = (x: number, a: number) => {
        const start = x + startConstant;
        return applyB(applyA(start, x), x, a) - applyA(applyB(start, x, a), x);
      };
      const intercept = difference(0, 0);
      const sensitivity = difference(1, 1) - difference(1, 0);
      const a = (3 * intercept - difference(1, 0)) / sensitivity;
      const finish = (x: number) =>
        applyB(applyB(applyA(x + startConstant, x), x, a), x, a);
      return finish(1) - finish(0);
    },
  }),
];
