import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const tex = String.raw;
const solving = "일차방정식의 풀이";
const usingRoots = "일차방정식의 활용(해의 응용)";

export const DECEMBER_15_LINEAR_EQUATION_SOLUTION_CONSTRUCTIONS = [
  construction({
    key: "maximize-an-integer-equation-root-by-restoring-one-pair-of-parentheses",
    title: "괄호의 위치에 따라 달라지는 방정식의 자연수 해",
    grade: "중1",
    section: solving,
    difficulty: "심화상",
    basis:
      "괄호 앞의 부호에 따라 어느 항이 바뀌는지 판단하고 각 경우의 방정식에서 자연수 해만 비교한다.",
    stem: "등식 $18-2x-6+4x-5=3x+1$의 왼쪽에 괄호 한 쌍을 넣는다. 괄호는 부호의 바로 뒤에 열고, 항의 중간에 닫지 않으며, 괄호 안에는 항이 두 개 이상 들어간다. 예를 들어 $18-2x-6+(4x-5)=3x+1$과 같이 넣을 수 있다. 괄호 이외에는 원래 식을 바꾸지 않는다. 이렇게 만들어지는 방정식의 해가 자연수일 때, 가능한 해 중 가장 큰 것은?",
    answer: 18,
    distractors: [2, 6, 9, 28],
    solution: tex`괄호를 $2x$ 앞에 열면 $2x-6$, $2x-6+4x$, $2x-6+4x-5$를 각각 묶을 수 있다. 이때 왼쪽은 차례로 $2x+19$, $-6x+19$, $-6x+29$가 되고 해는 $18$, $2$, $28/9$이다. 괄호를 $6$ 앞에 열면 $6+4x$ 또는 $6+4x-5$를 묶게 되어 왼쪽은 $-6x+7$ 또는 $-6x+17$이다. 이 두 해는 $2/3$, $16/9$이다. $4x$ 앞에 열면 괄호 앞이 $+$여서 해는 원래와 같은 $6$이다. 자연수 해 중 가장 큰 것은 $18$이다.`,
    solve(stem) {
      const [constant, a, b, c, d, slope, intercept] = readNumbers(
        stem,
        /\$(\d+)-(\d+)x-(\d+)\+(\d+)x-(\d+)=(\d+)x\+(\d+)\$/,
      );
      const signs = [-1, -1, 1, -1];
      let largest = -Infinity;
      for (let start = 0; start < signs.length - 1; start++)
        for (let end = start + 1; end < signs.length; end++) {
          const left = (x: number) => {
            const values = [a * x, b, c * x, d];
            const grouped = values
              .slice(start + 1, end + 1)
              .reduce(
                (sum, term, i) => sum + term * signs[start + 1 + i],
                values[start],
              );
            return (
              constant +
              signs[start] * grouped +
              values.reduce(
                (sum, term, i) =>
                  sum + (i < start || i > end ? term * signs[i] : 0),
                0,
              )
            );
          };
          const root = (intercept - left(0)) / (left(1) - left(0) - slope);
          if (Number.isSafeInteger(root) && root > 0)
            largest = Math.max(largest, root);
        }
      return largest;
    },
  }),
  construction({
    key: "restore-two-denominators-from-solving-two-differently-misread-equations",
    title: "서로 다른 분모를 잘못 읽고 구한 두 해로 원래 방정식 복원",
    grade: "중1",
    section: solving,
    difficulty: "심화상",
    basis:
      "두 해가 각각 어느 분모를 잘못 읽었을 때 나왔는지 구별해 실제 분모를 찾은 뒤 원래 방정식을 푼다.",
    stem: tex`방정식 $\dfrac{x+4}{p}=\dfrac{x+8}{q}$에서 $p,q$는 각각 $2$ 이상 $9$ 이하인 자연수이다. 오른쪽 분모만 실제보다 $1$ 작은 수로 읽어 푼 사람은 해가 $x=8$이라고 했다. 왼쪽 분모만 실제보다 $1$ 큰 수로 읽어 푼 사람은 해가 $x=12$라고 했다. 원래 방정식의 해는?`,
    answer: 2,
    distractors: [0, 4, 8, 12],
    solution: tex`첫 사람이 푼 잘못된 식에 $x=8$을 넣으면 $12/p=16/(q-1)$이다. 따라서 $p:(q-1)=3:4$이므로 주어진 범위에서 $(p,q)=(3,5)$ 또는 $(6,9)$이다. 둘째 사람이 푼 식에 $x=12$를 넣으면 $16/(p+1)=20/q$이다. 두 후보 중 이 조건을 만족하는 것은 $(3,5)$뿐이다. 원래 식은 $5(x+4)=3(x+8)$로 정리되고, 해는 $x=2$이다.`,
    solve(stem) {
      const [a, b, low, high, smaller, first, larger, second] = readNumbers(
        stem,
        /\\dfrac\{x\+(\d+)\}\{p\}=\\dfrac\{x\+(\d+)\}\{q\}\$.*\$(\d+)\$ 이상 \$(\d+)\$ 이하.*\$(\d+)\$ 작은 수.*\$x=(\d+)\$.*\$(\d+)\$ 큰 수.*\$x=(\d+)\$/,
      );
      const answers = [];
      for (let p = low; p <= high; p++)
        for (let q = low; q <= high; q++) {
          if (p === q || p === q - smaller || p + larger === q) continue;
          if ((first + a) * (q - smaller) !== (first + b) * p) continue;
          if ((second + a) * q !== (second + b) * (p + larger)) continue;
          answers.push((p * b - q * a) / (q - p));
        }
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
  construction({
    key: "restore-an-original-root-from-separately-doubling-each-parameter",
    title: "서로 다른 상수를 두 배로 바꿔 푼 두 기록에서 원래 해 복원",
    grade: "중1",
    section: usingRoots,
    difficulty: "심화중",
    basis:
      "원래 방정식을 두 가지로 고쳐 얻은 해를 각각 이용한 뒤 두 식을 결합해 원래 해를 정한다.",
    stem: "방정식 $3(x+a)-10=x+2b$를 두 가지로 바꾸어 각각 풀었다. $a$만 $2a$로 바꾼 방정식의 해는 $x=6$이고, $b$만 $2b$로 바꾼 방정식의 해는 $x=16$이다. 원래 방정식의 해는?",
    answer: 9,
    distractors: [6, 8, 11, 16],
    solution:
      "$a$만 바꾼 식에서 $x=6$을 넣으면 $2b-6a=2$이고, $b$만 바꾼 식에서 $x=16$을 넣으면 $4b-3a=22$이다. 두 등식을 더하면 $6b-9a=24$이고, 양변을 $3$으로 나누어 $2b-3a=8$을 얻는다. 원래 식에 적용하면 $2x=2b-3a+10=18$이므로 해는 $x=9$이다.",
    solve(stem) {
      const [left, offset, right, aScale, rootA, bScale, rootB] = readNumbers(
        stem,
        /\$(\d+)\(x\+a\)-(\d+)=x\+(\d+)b\$.*\$(\d+)a\$.*\$x=(\d+)\$.*\$(\d+)b\$.*\$x=(\d+)\$/,
      );
      const d = left - 1;
      const u = d * rootA - offset;
      const v = d * rootB - offset;
      const a = (v - bScale * u) / (left * (aScale * bScale - 1));
      const b = (u + left * aScale * a) / right;
      return (right * b - left * a + offset) / d;
    },
  }),
  construction({
    key: "infer-a-parameter-by-rounding-a-root-and-its-double",
    title: "해와 해의 두 배를 반올림한 두 기록으로 상수 찾기",
    grade: "중1",
    section: usingRoots,
    difficulty: "심화중",
    basis:
      "같은 해라도 먼저 두 배 한 값의 반올림은 다른 경계 조건을 만들므로 두 대입 기록을 함께 확인한다.",
    stem: "$a$가 $1$ 이상 $6$ 이하인 자연수일 때 방정식 $(2a+1)x=3a+12$의 해를 $r$이라 한다. $r$을 소수 첫째 자리에서 반올림했더니 $3$이었다. 반올림하기 전의 $r$을 두 배 한 뒤 소수 첫째 자리에서 반올림했더니 $6$이었다. $a$의 값은?",
    answer: 3,
    distractors: [1, 2, 4, 5],
    solution: tex`해는 $r=(3a+12)/(2a+1)$이다. $a=1,2,3,4,5,6$에서 각각 $5$, $18/5$, $3$, $8/3$, $27/11$, $30/13$이다. 반올림해 $3$이 될 수 있는 값은 $2.5$ 이상 $3.5$ 미만이므로 $a=3,4$만 남는다. 각각의 $2r$은 $6$과 $16/3$이다. 소수 첫째 자리에서 반올림하면 $6$과 $5$이므로 $a=3$이다.`,
    solve(stem) {
      const [min, max, left, extra, right, constant, first, second] =
        readNumbers(
          stem,
          /\$a\$가 \$(\d+)\$ 이상 \$(\d+)\$ 이하.*\$\((\d+)a\+(\d+)\)x=(\d+)a\+(\d+)\$.*반올림했더니 \$(\d+)\$.*반올림했더니 \$(\d+)\$/,
        );
      const answers = [];
      for (let a = min; a <= max; a++) {
        const r = (right * a + constant) / (left * a + extra);
        if (Math.round(r) === first && Math.round(2 * r) === second)
          answers.push(a);
      }
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
];
