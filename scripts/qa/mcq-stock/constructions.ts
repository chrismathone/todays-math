import {
  nativeNumericChoice,
  readNumbers,
  type NumericFamily,
} from "@/lib/examStudy/families/multipleChoice/shared";

type Construction = Omit<NumericFamily, "make"> & {
  stem: string;
  solution: string;
  answer: number;
  distractors: [number, number, number, number];
};

function construction({
  stem,
  solution,
  answer,
  distractors,
  ...config
}: Construction) {
  return nativeNumericChoice({
    ...config,
    key: "stock-" + config.key,
    make: () => ({ stem, solution, answer, distractors, parameters: {} }),
  });
}

export const STOCK_CONSTRUCTIONS = [
  construction({
    key: "ordered-absolute-values",
    title: "절댓값 조건과 이웃 수의 합",
    grade: "중1",
    section: "수의 대소관계",
    difficulty: "심화하",
    basis: "절댓값의 두 부호 후보를 수직선 순서와 합 조건으로 걸러 낸다.",
    stem: "정수 $a,b,c$는 $a<b<c$이고 $|a|=9$, $|b|=4$, $|c|=7$이다. $a+b$가 $-10$보다 클 때, $b+c$의 값은?",
    answer: 11,
    distractors: [3, -3, -11, 2],
    solution:
      "$a=9$이면 $|c|=7$인 $c$가 $a$보다 클 수 없으므로 $a=-9$이다. $a+b>-10$에 대입하면 $b>-1$이라서 $b=4$이다. $c>b$이고 $|c|=7$이므로 $c=7$이다. 따라서 $b+c=4+7=11$이다.",
    solve(stem) {
      const [a, b, c, bound] = readNumbers(
        stem,
        /\|a\|=(\d+).*\|b\|=(\d+).*\|c\|=(\d+).*\$(-?\d+)\$보다 클/,
      );
      const answers = [-a, a].flatMap((x) =>
        [-b, b].flatMap((y) =>
          [-c, c]
            .filter((z) => x < y && y < z && x + y > bound)
            .map((z) => y + z),
        ),
      );
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
  construction({
    key: "count-linear-polynomials",
    title: "정리한 뒤 차수가 1인 식 골라 세기",
    grade: "중1",
    section: "일차식의 뜻Ⅰ",
    difficulty: "심화하",
    basis: "다섯 식에서 최고차항과 일차항의 소거를 각각 확인한다.",
    stem: "다음 다섯 식을 각각 정리할 때, $x$에 대한 일차식은 모두 몇 개인가?\n\n$(x^2+3x)-x^2$, $(2x-5)-2x$, $(x^2+x)+(-x^2+2x)$, $(x^2-2x)+2x$, $(4x-1)-(3x+2)$",
    answer: 3,
    distractors: [2, 4, 1, 5],
    solution:
      "왼쪽부터 차례대로 정리하면 $3x$, $-5$, $3x$, $x^2$, $x-3$이다. $-5$는 상수이고 $x^2$의 차수는 $2$이다. 나머지 세 식은 $x$의 계수가 $0$이 아니고 차수가 $1$이므로 일차식은 $3$개이다.",
    solve(stem) {
      const terms = [...stem.matchAll(/\$([^$]*\([^$]*)\$/g)].map(
        (match) => match[1],
      );
      if (terms.length !== 5) return NaN;
      return terms.filter((term) => {
        const read = (x: number) => {
          const groups = [
            ...term.matchAll(/(^|[+-])?\(([^)]+)\)|([+-])([^()+]+)$/g),
          ];
          return groups.reduce((sum, [, sign, group, tailSign, tail]) => {
            const values =
              (group ?? tail).match(/[+-]?(?:\d*x\^2|\d*x|\d+)/g) ?? [];
            return (
              sum +
              (sign === "-" || tailSign === "-" ? -1 : 1) *
                values.reduce((total, token) => {
                  const [, coefficient, variable, square] =
                    /^([+-]?\d*)(x?)(\^2)?$/.exec(token)!;
                  const factor = Number(
                    coefficient + (/[0-9]$/.test(coefficient) ? "" : "1"),
                  );
                  return total + factor * (square ? x * x : variable ? x : 1);
                }, 0)
            );
          }, 0);
        };
        const left = read(0),
          middle = read(1),
          right = read(2);
        return middle !== left && right - middle === middle - left;
      }).length;
    },
  }),
  construction({
    key: "cancellation-exception",
    title: "등식을 곱할 때 같은 해를 잃는 경우",
    grade: "중1",
    section: "등식의 성질",
    difficulty: "심화하",
    basis:
      "매개변수에 따라 곱하는 수가 0이 되는 예외와 원래 해의 보존을 판단한다.",
    stem: "정수 $k$가 $-4\\leq k\\leq 5$를 만족시킨다. 등식 $2x+3=11$의 양변에 $(k-2)(k+3)$을 곱하여 만든 $x$의 등식이 처음 등식과 같은 해를 갖는 $k$는 모두 몇 개인가?",
    answer: 8,
    distractors: [2, 10, 9, 7],
    solution:
      "처음 등식의 해는 $x=4$이다. 곱하는 수가 $0$이 아니면 다시 그 수로 나누어 처음 등식으로 돌아올 수 있으므로 해가 같다. $k=2$ 또는 $k=-3$이면 새 등식이 $0=0$이 되어 모든 $x$가 해가 된다. 정수 $-4$부터 $5$까지 $10$개 중 두 값을 제외하면 $8$개이다.",
    solve(stem) {
      const [lo, hi, a, b, rhs, p, q] = readNumbers(
        stem,
        /\$(-?\d+)\\leq k\\leq (-?\d+)\$.*\$(\d+)x\+(\d+)=(\d+)\$.*\$\((?:k)-(\d+)\)\(k\+(\d+)\)\$/,
      );
      const x = (rhs - b) / a;
      let count = 0;
      for (let k = lo; k <= hi; k++) {
        const m = (k - p) * (k + q);
        if (m * (a * x + b) === m * rhs && m * (a * (x + 1) + b) !== m * rhs)
          count++;
      }
      return count;
    },
  }),
  construction({
    key: "axis-distance-sum-and-ratio",
    title: "두 축까지 거리에서 순서쌍 복원",
    grade: "중1",
    section: "순서쌍과 좌표평면(기본)",
    difficulty: "심화하",
    basis: "축까지 거리와 좌표의 순서를 구별하고 제2사분면에서 부호를 정한다.",
    stem: "제2사분면에 있는 점 $P(a,b)$에서 $x$축까지의 거리는 $y$축까지의 거리의 $2$배이다. 두 거리의 합이 $15$일 때, $ab$의 값은?",
    answer: -50,
    distractors: [50, -25, -100, -10],
    solution:
      "$P$에서 $x$축까지의 거리는 $|b|$, $y$축까지의 거리는 $|a|$이다. 두 거리의 비는 $2:1$이고 합이 $15$이므로 거리는 각각 $10$, $5$이다. 제2사분면에서는 $a<0$, $b>0$이므로 $a=-5$, $b=10$이다. 따라서 $ab=-50$이다.",
    solve(stem) {
      const [ratio, sum] = readNumbers(stem, /\$(\d+)\$배.*\$(\d+)\$일 때/);
      const hits: number[] = [];
      for (let a = -sum; a < 0; a++)
        for (let b = 1; b <= sum; b++)
          if (b === -ratio * a && b - a === sum) hits.push(a * b);
      return hits.length === 1 ? hits[0] : NaN;
    },
  }),
  construction({
    key: "rectangle-across-axes",
    title: "두 축으로 나눈 직사각형의 사분면 넓이",
    grade: "중1",
    section: "순서쌍과 좌표평면(응용)",
    difficulty: "심화하",
    basis:
      "대각선 맞은편 꼭짓점을 이용하여 두 축으로 잘린 부분의 가로와 세로를 복원한다.",
    stem: "각 변이 좌표축과 평행한 직사각형에서 대각선의 두 끝점은 $(-5,-3)$, $(4,7)$이다. 이 직사각형을 $x$축과 $y$축으로 나눌 때, 제2사분면 부분의 넓이는 제4사분면 부분의 넓이보다 얼마나 큰가?",
    answer: 23,
    distractors: [17, 15, 47, 7],
    solution:
      "제2사분면 부분은 $x$가 $-5$에서 $0$, $y$가 $0$에서 $7$까지여서 넓이가 $5\\times 7=35$이다. 제4사분면 부분은 $x$가 $0$에서 $4$, $y$가 $-3$에서 $0$까지여서 넓이가 $4\\times 3=12$이다. 넓이의 차는 $35-12=23$이다.",
    solve(stem) {
      const [left, bottom, right, top] = readNumbers(
        stem,
        /\$\((-?\d+),(-?\d+)\)\$, \$\((\d+),(\d+)\)\$/,
      );
      let balance = 0;
      for (let x = left; x < right; x++)
        for (let y = bottom; y < top; y++)
          balance += Number(x < 0 && y >= 0) - Number(x >= 0 && y < 0);
      return balance;
    },
  }),
  construction({
    key: "bisectors-across-a-straight-line",
    title: "이웃한 두 각의 이등분선 사이 각",
    grade: "중1",
    section: "각",
    difficulty: "심화하",
    basis: "펴진각과 이웃한 두 각의 이등분을 연결하고 미지의 각을 없앤다.",
    choiceUnit: "^\\circ",
    stem: "점 $O$에서 시작하는 두 반직선 $OA$, $OC$가 서로 반대 방향이다. 반직선 $OB$는 이 직선 위에 있지 않다. $OP$는 $\\angle AOB$를, $OQ$는 $\\angle BOC$를 각각 이등분한다. $\\angle POQ$의 크기는?",
    answer: 90,
    distractors: [45, 60, 120, 180],
    solution:
      "$\\angle AOB+\\angle BOC=180^\\circ$이다. 두 이등분선은 $OB$ 양옆에 있고, $\\angle POB=\\frac12\\angle AOB$, $\\angle BOQ=\\frac12\\angle BOC$이다. 따라서 $\\angle POQ$는 두 각의 합인 $\\frac12\\times 180^\\circ=90^\\circ$이다.",
    solve(stem) {
      if (!stem.includes("서로 반대 방향") || !stem.includes("각각 이등분"))
        return NaN;
      // Orient OA along 0°, OC along 180°, and move OB through admissible directions.
      const measured = new Set<number>();
      for (const b of [22, 75, 128, 173]) measured.add((b + 180) / 2 - b / 2);
      return measured.size === 1 ? [...measured][0] : NaN;
    },
  }),
  construction({
    key: "equal-sector-arcs-area-difference",
    title: "같은 호 길이를 가진 부채꼴의 넓이 차",
    grade: "중1",
    section: "부채꼴의 호의 길이와 넓이",
    difficulty: "심화하",
    basis: "같은 호 길이에서 반지름의 비를 넓이의 비와 연결한다.",
    stem: "두 부채꼴의 호 길이는 서로 같고, 반지름은 각각 $6\\,\\mathrm{cm}$, $10\\,\\mathrm{cm}$이다. 넓이의 차가 $12\\,\\mathrm{cm}^2$일 때, 넓이가 더 큰 부채꼴의 넓이는 몇 $\\mathrm{cm}^2$인가?",
    answer: 30,
    distractors: [12, 18, 24, 48],
    solution:
      "반지름이 $r$이고 호 길이가 $l$인 부채꼴의 넓이는 $\\frac12rl$이다. 호 길이가 같으므로 넓이의 비는 반지름의 비인 $6:10=3:5$이다. 넓이의 차 $12\\,\\mathrm{cm}^2$가 비의 $2$에 해당하므로 큰 넓이는 $12\\div 2\\times 5=30\\,\\mathrm{cm}^2$이다.",
    solve(stem) {
      const [r, R, difference] = readNumbers(
        stem,
        /\$(\d+)\\,\\mathrm\{cm\}\$, \$(\d+)\\,\\mathrm\{cm\}\$.*\$(\d+)\\,\\mathrm\{cm\}\^2\$/,
      );
      for (let l = 1; l <= difference * 2; l++)
        if ((R * l) / 2 - (r * l) / 2 === difference) return (R * l) / 2;
      return NaN;
    },
  }),
  construction({
    key: "pyramid-on-prism",
    title: "붙인 입체에서 바깥 모서리 세기",
    grade: "중1",
    section: "다면체",
    difficulty: "심화하",
    basis:
      "겹치는 밑면은 사라져도 맞닿은 옆면 사이의 경계 모서리는 남음을 판단한다.",
    stem: "정육면체의 윗면에 밑면이 그 윗면과 정확히 겹치는 정사각뿔을 붙였다. 정사각뿔의 꼭짓점은 밑면 중심 바로 위에 있다. 겹친 두 면은 내부에 들어간다. 만든 다면체의 바깥 모서리는 모두 몇 개인가?",
    answer: 16,
    distractors: [12, 20, 13, 8],
    solution:
      "정육면체의 모서리 $12$개는 모두 남는다. 그중 윗면의 모서리 $4$개는 정육면체의 옆면과 정사각뿔의 비스듬한 옆면 사이의 경계가 된다. 정사각뿔의 밑면 모서리는 이 $4$개와 겹치므로 새로 더할 것은 꼭짓점으로 뻗는 모서리 $4$개뿐이다. 따라서 $12+4=16$개이다.",
    solve(stem) {
      if (
        !stem.includes("정육면체") ||
        !stem.includes("정사각뿔") ||
        !stem.includes("정확히 겹치는")
      )
        return NaN;
      // Sum the incident edges of vertices on the bottom, at the seam, and at the apex.
      return (4 * 3 + 4 * 4 + 4) / 2;
    },
  }),
  construction({
    key: "first-different-repeating-digit",
    title: "다른 길이의 순환마디에서 최초로 다른 자리",
    grade: "중2",
    section: "순환소수",
    difficulty: "심화하",
    basis:
      "두 순환마디를 동시에 반복하여 공통 접두 부분 다음의 첫 차이를 찾는다.",
    stem: "두 순환소수 $0.\\overline{313}$과 $0.\\overline{3133}$을 소수점 아래 첫째 자리부터 차례로 비교한다. 처음으로 서로 다른 숫자가 나타나는 자리는 소수점 아래 몇째 자리인가?",
    answer: 5,
    distractors: [3, 4, 6, 7],
    solution:
      "첫 번째 수는 $0.313313313\\cdots$, 두 번째 수는 $0.313331333133\\cdots$이다. 첫째부터 넷째 자리까지는 둘 다 차례로 $3,1,3,3$이다. 다섯째 자리에서 첫 번째 수는 $1$, 두 번째 수는 $3$이므로 처음으로 달라지는 자리는 다섯째이다.",
    solve(stem) {
      const blocks = [...stem.matchAll(/0\.\\overline\{(\d+)\}/g)].map(
        (match) => match[1],
      );
      if (blocks.length !== 2) return NaN;
      const [a, b] = blocks;
      for (let i = 0; i < a.length * b.length; i++)
        if (a[i % a.length] !== b[i % b.length]) return i + 1;
      return NaN;
    },
  }),
  construction({
    key: "polynomial-correct-subtraction-order",
    title: "뺄셈의 순서를 고쳐 식의 값 복원",
    grade: "중2",
    section: "다항식의 덧셈과 뺄셈",
    difficulty: "심화하",
    basis: "덧셈과 순서가 뒤바뀐 뺄셈에서 원하는 선형 결합을 만든다.",
    stem: "두 다항식 $A$, $B$에 대하여 $A+B=5x^2+2x-4$이다. $A-B$를 구해야 했는데 순서를 바꾸어 $B-A=-x^2+4x+2$를 구했다. $2A-B$에서 $x^2$의 계수와 상수항의 합은?",
    answer: -1,
    distractors: [5, 1, -4, 4],
    solution:
      "$A-B=x^2-4x-2$이다. $A+B$와 $A-B$를 더해 $2$로 나누면 $A=3x^2-x-3$이다. $2A-B=A+(A-B)=4x^2-5x-5$이므로 구하는 합은 $4+(-5)=-1$이다.",
    solve(stem) {
      const [sum2, sum0, reverse0] = readNumbers(
        stem,
        /\$A\+B=(\d+)x\^2\+\d+x-(\d+)\$.*\$B-A=-x\^2\+\d+x\+(\d+)\$/,
      );
      return (sum2 - sum0 - 3 * (reverse0 - 1)) / 2;
    },
  }),
  construction({
    key: "vertical-translation-and-output-difference",
    title: "이차함수의 함숫값 차로 움직인 그래프 되읽기",
    grade: "중3",
    section: "이차함수 y=ax^2+bx+c의 그래프",
    difficulty: "심화하",
    basis: "수직 이동에 불변인 함숫값 차로 일차항의 계수를 복원한다.",
    stem: "이차함수 $f(x)=2x^2+bx+c$의 그래프를 위로 $3$만큼 평행이동한 그래프가 두 점 $(1,4)$, $(3,12)$를 지난다. $f(-1)$의 값은?",
    answer: 9,
    distractors: [7, 12, 1, -7],
    solution:
      "이동한 그래프에서 $x=3$과 $x=1$의 함숫값 차는 $12-4=8$이다. 위로 이동한 $3$은 빼면 없어지므로 $2(9-1)+b(3-1)=8$이다. 따라서 $b=-4$이다. 처음 그래프의 $x=1$에서 함숫값은 $4-3=1$이므로 $2-4+c=1$에서 $c=3$이다. 따라서 $f(-1)=2+4+3=9$이다.",
    solve(stem) {
      const [a, shift, x1, y1, x2, y2, target] = readNumbers(
        stem,
        /f\(x\)=(\d+)x\^2\+bx\+c.*\$(\d+)\$만큼.*\$\((\d+),(\d+)\)\$, \$\((\d+),(\d+)\)\$.*f\((-?\d+)\)/,
      );
      const g1 = y1 - a * x1 * x1;
      const g2 = y2 - a * x2 * x2;
      return (
        a * target * target +
        ((x2 - target) * g1 + (target - x1) * g2) / (x2 - x1) -
        shift
      );
    },
  }),
];
