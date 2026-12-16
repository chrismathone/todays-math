import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "일차함수의 그래프와 연립방정식의 해";

const paren = (n: number) => (n < 0 ? `(${n})` : String(n));

export const M2_GRAPH_SYSTEM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "intersection-from-averaged-system-readings",
    title: "두 우변의 평균 기록에서 둘째 교점 복원",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "첫째 교점은 두 식의 공통해이므로 대입으로 첫째 우변을 읽는다. 각 우변의 평균을 거꾸로 적용하여 둘째 연립방정식 하나를 복원한다.",
    make(rng) {
      const a = intBetween(rng, 2, 5);
      const b = intBetween(rng, 2, 5);
      const x = intBetween(rng, 1, 6);
      const y = intBetween(rng, -4, 4);
      const xChange = intBetween(rng, 2, 6);
      const yChange = pick(rng, [-3, -2, -1, 1, 2, 3]);
      const meanX = x + xChange;
      const meanY = y + yChange;
      const firstU = a * x + y;
      const firstV = x + b * y;
      const meanU = a * meanX + meanY;
      const meanV = meanX + b * meanY;
      const secondU = 2 * meanU - firstU;
      const secondV = 2 * meanV - firstV;
      const coefficient = a * b - 1;
      const right = b * secondU - secondV;
      const answer = x + 2 * xChange;
      return {
        parameters: { a, b, x, y, meanU, meanV },
        stem: `첫째 기록과 둘째 기록에는 각각 왼쪽 식이 $${a}x+y$, $x+${b}y$인 두 일차방정식의 우변이 적혀 있다. 첫째 기록의 두 그래프의 교점은 $(${x},${y})$이다. 두 기록에서 왼쪽 식이 같은 것끼리 우변의 평균을 내어 얻은 두 식은 $${a}x+y=${meanU}$, $x+${b}y=${meanV}$이다. 둘째 기록으로 그린 두 그래프의 교점의 $x$좌표는?`,
        answer,
        distractors: [x, meanX, x - 2 * xChange, answer + 1],
        solution: `교점의 좌표는 두 일차방정식의 공통해이다. 따라서 첫째 기록의 교점 $(${x},${y})$을 왼쪽 식에 각각 대입하면 첫째 기록의 우변은 $${a}\\times${x}+${paren(y)}=${firstU}$, $${x}+${b}\\times${paren(y)}=${firstV}$이다.\n\n같은 왼쪽 식에 대응하는 두 우변의 합은 평균의 두 배이다. 그러므로 둘째 기록의 우변은 각각 $2\\times${paren(meanU)}-${paren(firstU)}=${secondU}$, $2\\times${paren(meanV)}-${paren(firstV)}=${secondV}$이다. 둘째 기록의 두 식은 $${a}x+y=${secondU}$, $x+${b}y=${secondV}$이다.\n\n첫째 식의 양변을 $${b}$배 한 뒤 둘째 식의 양변을 각각 빼면 $y$항이 없어진다. 따라서 $(${b}\\times${a}-1)x=${b}\\times${paren(secondU)}-${paren(secondV)}$에서 $${coefficient}x=${right}$이다. 이 공통해의 $x$좌표는 $${right}\\div${coefficient}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, x, , u, v] = readNumbers(
        stem,
        /왼쪽 식이 \$(\d+)x\+y\$, \$x\+(\d+)y\$인.*교점은 \$\((\d+),(-?\d+)\)\$이다.*평균을 내어 얻은 두 식은 \$\d+x\+y=(-?\d+)\$, \$x\+\d+y=(-?\d+)\$/,
      );
      // The common solution of the averaged equations is the midpoint of
      // the two original solutions: both left-hand sides preserve averages.
      const meanX = (b * u - v) / (a * b - 1);
      return 2 * meanX - x;
    },
  }),
  nativeNumericChoice({
    key: "intersection-from-signed-vertical-gaps",
    title: "두 곳에서 높이 차이가 뒤바뀐 기록으로 교점 찾기",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "두 그래프의 위아래 관계를 부호가 있는 함숫값의 차로 옮기고, 그 차가 0일 때 두 식의 공통해가 됨을 이용한다.",
    make(rng) {
      const slope = intBetween(rng, 4, 8);
      const differenceStep = intBetween(rng, 2, Math.min(5, slope - 1));
      const intercept = intBetween(rng, 3, 10);
      const at = pick(rng, [-5, -4, -3, -2, 2, 3, 4, 5, 6]);
      const fromLeft = intBetween(rng, 2, 4);
      const fromRight = fromLeft + intBetween(rng, 1, 4);
      const left = at - fromLeft;
      const right = at + fromRight;
      const above = fromLeft * differenceStep;
      const below = fromRight * differenceStep;
      const answer = slope * at + intercept;
      const width = right - left;
      const change = above + below;
      return {
        parameters: { slope, intercept, left, right, above, below },
        stem: `첫째 그래프는 직선 $y=${slope}x+${intercept}$이고, 둘째 그래프도 일차함수의 그래프이다. $x=${left}$에서는 둘째 그래프의 $y$좌표가 첫째보다 $${above}$만큼 크고, $x=${right}$에서는 둘째 그래프의 $y$좌표가 첫째보다 $${below}$만큼 작다. 두 그래프의 교점의 $y$좌표는?`,
        answer,
        distractors: [
          slope * left + intercept,
          slope * right + intercept,
          slope * (left + fromRight) + intercept,
          answer + 1,
        ],
        solution: `같은 $x$에서 둘째 그래프의 $y$좌표에서 첫째 그래프의 $y$좌표를 뺀다. $x=${left}$에서 그 차는 $${above}$, $x=${right}$에서는 $-${below}$이다. 두 함숫값이 각각 $x$에 따라 일정한 비율로 변하므로, 그 차도 $x$가 $1$씩 늘어날 때마다 일정하게 변한다.\n\n$x$가 $${right}-${paren(left)}=${width}$만큼 늘어나는 동안 차는 $${above}-(-${below})=${change}$만큼 줄었다. 따라서 $x$가 $1$ 늘어날 때마다 차는 $${change}\\div${width}=${differenceStep}$만큼 줄어든다. 두 그래프가 만나려면 같은 $x$에서 두 $y$좌표가 같아 그 차가 $0$이어야 한다. $x=${left}$에서부터 $${above}\\div${differenceStep}=${fromLeft}$만큼 늘어나면 차가 $0$이므로 교점의 $x$좌표는 $${left}+${fromLeft}=${at}$이다.\n\n교점의 좌표는 첫째 식도 만족한다. 첫째 식에 $x=${at}$를 대입하면 $y=${slope}\\times${paren(at)}+${intercept}=${answer}$이므로 교점의 $y$좌표는 $${answer}$이다.`,
      };
    },
    solve(stem) {
      const [slope, intercept, left, above, right, below] = readNumbers(
        stem,
        /첫째 그래프는 직선 \$y=(\d+)x\+(\d+)\$.*\$x=(-?\d+)\$에서는.*첫째보다 \$(\d+)\$만큼 크고, \$x=(-?\d+)\$에서는.*첫째보다 \$(\d+)\$만큼 작다/,
      );
      const leftY = slope * left + intercept + above;
      const rightY = slope * right + intercept - below;
      const otherSlope = (rightY - leftY) / (right - left);
      const otherIntercept = leftY - otherSlope * left;
      const commonX = (otherIntercept - intercept) / (slope - otherSlope);
      return slope * commonX + intercept;
    },
  }),
];
