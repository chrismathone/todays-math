import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const tex = String.raw;
const systems = "여러 가지 연립방정식의 풀이";
const applications = "연립방정식의 풀이의 응용";

export const DECEMBER_15_SYSTEM_TRANSFORMATION_CONSTRUCTIONS = [
  construction({
    key: "predict-a-third-area-change-after-canceling-the-original-area-twice",
    title: "두 가지 설계 변경에서 넓이 증가량만 보고 세 번째 변경 예측",
    grade: "중2",
    section: systems,
    difficulty: "심화상",
    basis:
      "두 넓이 차에서 원래 넓이를 없애야 일차방정식 두 개가 보이고, 얻은 변 길이로 새 변경을 평가한다.",
    stem: tex`한 직사각형의 가로와 세로가 각각 $x$ m, $y$ m이다. 가로를 $2$ m 늘리고 세로를 $3$ m 늘리면 넓이가 처음보다 $37\,\mathrm{m}^2$ 커진다. 처음 직사각형에서 가로를 $3$ m 줄이고 세로를 $4$ m 늘리면 넓이가 처음보다 $1\,\mathrm{m}^2$ 커진다. 처음 직사각형의 가로와 세로를 각각 $1$ m 늘리면 넓이는 처음보다 몇 $\mathrm{m}^2$ 커지는가?`,
    answer: 13,
    distractors: [10, 12, 14, 15],
    solution:
      "첫 변화는 $(x+2)(y+3)-xy=37$이므로 $3x+2y=31$이다. 둘째 변화는 $(x-3)(y+4)-xy=1$이므로 $4x-3y=13$이다. 첫 식의 $3$배와 둘째 식의 $2$배를 더하면 $17x=119$이다. 따라서 $x=7$, $y=5$이다. 마지막 증가량은 $(x+1)(y+1)-xy=x+y+1=13$이다.",
    solve(stem) {
      const [dx, dy, first, drop, add, second, final] = readNumbers(
        stem,
        /가로를 \$(\d+)\$ m 늘리고 세로를 \$(\d+)\$ m 늘리면.*보다 \$(\d+)\\,\\mathrm\{m\}\^2\$ 커진다.*가로를 \$(\d+)\$ m 줄이고 세로를 \$(\d+)\$ m 늘리면.*보다 \$(\d+)\\,\\mathrm\{m\}\^2\$ 커진다.*각각 \$(\d+)\$ m 늘리면/,
      );
      const adjustedA = first - dx * dy;
      const adjustedB = second + drop * add;
      const divisor = dy * drop + dx * add;
      const width = (drop * adjustedA + dx * adjustedB) / divisor;
      const height = (adjustedA - dy * width) / dx;
      return width > drop && height > 0
        ? (width + final) * (height + final) - width * height
        : NaN;
    },
  }),
  construction({
    key: "solve-a-system-in-reciprocals-of-the-sum-and-difference",
    title: "합과 차를 각각 분모로 가진 연립방정식에서 두 수의 곱",
    grade: "중2",
    section: systems,
    difficulty: "심화상",
    basis:
      "반복되는 두 분모의 역수를 새 미지수로 삼아 연립방정식을 풀고 원래의 합과 차로 돌아간다.",
    stem: tex`두 수 $x,y$에 대해 $x+y$와 $x-y$는 모두 $0$이 아니다. $\dfrac{3}{x+y}+\dfrac{2}{x-y}=\dfrac{17}{24}$이고 $\dfrac{5}{x+y}-\dfrac{1}{x-y}=\dfrac{11}{24}$일 때, $xy$의 값은?`,
    answer: 7,
    distractors: [6, 8, 12, 14],
    solution: tex`$u=1/(x+y)$, $v=1/(x-y)$라 하면 $3u+2v=17/24$, $5u-v=11/24$이다. 첫 식에 둘째 식의 두 배를 더하면 $13u=39/24$이므로 $u=1/8$이다. 둘째 식에 대입하면 $v=1/6$이다. 따라서 $x+y=8$, $x-y=6$이고 $x=7$, $y=1$이므로 $xy=7$이다.`,
    solve(stem) {
      const [a, b, p, q, c, d, r, s] = readNumbers(
        stem,
        /\\dfrac\{(\d+)\}\{x\+y\}\+\\dfrac\{(\d+)\}\{x-y\}=\\dfrac\{(\d+)\}\{(\d+)\}.*\\dfrac\{(\d+)\}\{x\+y\}-\\dfrac\{(\d+)\}\{x-y\}=\\dfrac\{(\d+)\}\{(\d+)\}/,
      );
      const determinant = a * d + b * c;
      const denominator = q * s * determinant;
      const sum = denominator / (p * s * d + r * q * b);
      const gap = denominator / (p * s * c - r * q * a);
      return (sum * sum - gap * gap) / 4;
    },
  }),
  construction({
    key: "match-opposite-changes-in-the-sum-of-solutions-by-altering-one-right-side",
    title: "어느 우변을 바꾸는지에 따라 해의 합 변화가 반대가 되게 하기",
    grade: "중2",
    section: applications,
    difficulty: "심화중",
    basis:
      "우변을 각각 바꾼 두 실험의 해에서 원래 해를 빼 변화량에 관한 연립방정식을 구성한다.",
    stem: "원래 연립방정식은 $2x+3y=a$, $4x-y=b$이다. 첫 실험에서 $a$만 $14$ 늘렸더니 연립방정식의 해에서 $x+y$가 증가했다. 둘째 실험에서는 원래 식으로 돌아가 $b$만 줄였다. 이때 $x+y$의 감소량이 첫 실험의 증가량과 같으려면 $b$를 얼마나 줄여야 하는가?",
    answer: 70,
    distractors: [14, 28, 56, 84],
    solution:
      "첫 실험에서 해의 변화량을 $p,q$라 하면 $2p+3q=14$, $4p-q=0$이다. 따라서 $p=1$, $q=4$이고 합은 $5$ 증가한다. 둘째 실험에서 해의 변화량을 $u,v$라 하면 $2u+3v=0$, $u+v=-5$이다. 두 식을 풀면 $u=-15$, $v=10$이다. $b$의 변화량은 $4u-v=-70$이므로 $70$만큼 줄여야 한다.",
    solve(stem) {
      const [a, b, c, increase] = readNumbers(
        stem,
        /\$(\d+)x\+(\d+)y=a\$, \$(\d+)x-y=b\$.*\$(\d+)\$ 늘렸더니/,
      );
      const determinant = -a - b * c;
      const changeFromA = (increase * (-1 - c)) / determinant;
      const changePerUnitOfB = (a - b) / determinant;
      return changeFromA / changePerUnitOfB;
    },
  }),
  construction({
    key: "recover-two-counts-from-an-exact-total-and-two-rounded-linear-readings",
    title: "한 정확한 합과 두 반올림 기록에서 자연수 순서쌍 복원",
    grade: "중2",
    section: applications,
    difficulty: "심화중",
    basis:
      "같은 두 수에 관한 반올림 기록을 실제 값의 범위로 바꾸고, 정확한 합을 이용해 두 범위의 공통 후보를 찾는다.",
    stem: "두 자연수 $x,y$의 합은 정확히 $19$이다. $2x+y$를 일의 자리에서 반올림하니 $30$이고, $x+3y$를 일의 자리에서 반올림하니 $50$이다. $xy$의 값은?",
    answer: 78,
    distractors: [70, 76, 84, 90],
    solution: tex`반올림 전의 값은 정수이므로 $25\le2x+y\le34$, $45\le x+3y\le54$이다. $y=19-x$를 대입하면 첫 식은 $25\le19+x\le34$가 되어 $6\le x\le15$이다. 둘째는 $45\le57-2x\le54$이므로 자연수 $x$는 $2$ 이상 $6$ 이하여야 한다. 두 범위가 겹치는 값은 $x=6$뿐이고 $y=13$이므로 $xy=78$이다.`,
    solve(stem) {
      const [sum, firstScale, firstRounded, secondScale, secondRounded] =
        readNumbers(
          stem,
          /합은 정확히 \$(\d+)\$.*\$(\d+)x\+y\$를.*반올림하니 \$(\d+)\$.*\$x\+(\d+)y\$를.*반올림하니 \$(\d+)\$/,
        );
      const roundToTen = (value: number) => 10 * Math.round(value / 10);
      const products = [];
      for (let x = 1; x < sum; x++) {
        const y = sum - x;
        if (
          roundToTen(firstScale * x + y) === firstRounded &&
          roundToTen(x + secondScale * y) === secondRounded
        )
          products.push(x * y);
      }
      return products.length === 1 ? products[0] : NaN;
    },
  }),
];
