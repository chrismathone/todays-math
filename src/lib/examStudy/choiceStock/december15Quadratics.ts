import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const DECEMBER_15_QUADRATIC_CONSTRUCTIONS = [
  construction({
    key: "recover-final-factor-from-telescoping-square-differences",
    title: "연속된 제곱의 차가 있는 분수를 곱해 마지막 항 찾기",
    grade: "중3",
    section: "인수분해의 응용",
    difficulty: "심화중",
    basis:
      "제곱의 차를 두 인수로 바꾸고 이웃한 항 사이의 약분을 이용해 끝항을 복원한다.",
    stem: "$k=2,3,\\ldots,n$에 대해 $B_k=\\dfrac{k^2-1}{k^2}$이다. $B_2B_3\\cdots B_n=\\dfrac{7}{12}$일 때, 자연수 $n$은? (단, $n\\ge 2$이다.)",
    answer: 6,
    distractors: [5, 7, 11, 12],
    solution:
      "$B_k=\\dfrac{k-1}{k}\\times\\dfrac{k+1}{k}$이다. 첫 번째 분수들만 곱하면 $\\dfrac1n$, 두 번째 분수들만 곱하면 $\\dfrac{n+1}{2}$가 남는다. 전체는 $\\dfrac{n+1}{2n}$이고 이 값이 $\\dfrac7{12}$이므로 $12(n+1)=14n$에서 $n=6$이다.",
    solve(stem) {
      const [first, targetTop, targetBottom] = readNumbers(
        stem,
        /k=(\d+),3,\\ldots,n.*=\\dfrac\{(\d+)\}\{(\d+)\}\$일 때/,
      );
      let numerator = BigInt(1);
      let denominator = BigInt(1);
      const top = BigInt(targetTop),
        bottom = BigInt(targetBottom);
      for (
        let k = BigInt(first);
        k <= bottom && numerator * bottom > denominator * top;
        k++
      ) {
        numerator *= k * k - BigInt(1);
        denominator *= k * k;
        if (numerator * bottom === denominator * top) return Number(k);
      }
      return NaN;
    },
  }),
  construction({
    key: "factor-the-difference-to-order-two-area-expressions",
    title: "넓이 식의 차를 인수분해하여 크기가 바뀌는 범위 찾기",
    grade: "중3",
    section: "인수분해의 응용",
    difficulty: "심화중",
    basis:
      "두 넓이의 차를 두 일차인수의 곱으로 정리한 뒤 같은 넓이가 되는 양쪽 경계를 제외한다.",
    stem: "자연수 $x$에 대해 정사각형 가의 넓이는 $(x+5)^2$이다. 도형 나는 넓이가 $x(x+1)$인 직사각형 $2$개와 넓이가 $32$인 정사각형 하나가 서로 겹치지 않게 이어진 도형이다. 가의 넓이가 나의 넓이보다 큰 모든 $x$의 합은?",
    answer: 20,
    distractors: [14, 21, 27, 28],
    solution:
      "가의 넓이에서 나의 넓이를 빼면 $(x+5)^2-2x(x+1)-32=-x^2+8x-7=(x-1)(7-x)$이다. 두 인수가 모두 양수가 되는 $1<x<7$일 때만 이 곱이 양수이다. 가능한 자연수는 $2,3,4,5,6$이므로 합은 $20$이다.",
    solve(stem) {
      const [offset, height, copies, fixed] = readNumbers(
        stem,
        /\(x\+(\d+)\)\^2.*x\(x\+(\d+)\).*직사각형 \$(\d+)\$개.*\$(\d+)\$인 정사각형/,
      );
      let total = 0;
      for (let x = 1; x <= 2 * offset + offset ** 2; x++) {
        if ((x + offset) ** 2 > copies * x * (x + height) + fixed) total += x;
      }
      return total;
    },
  }),
  construction({
    key: "all-extremizing-integers-after-excluding-nearest-inputs",
    title: "꼭짓점에 가까운 두 정수가 빠졌을 때 극값 위치 모두 찾기",
    grade: "중3",
    section: "이차함수의 최댓값과 최솟값",
    difficulty: "심화중",
    basis:
      "제외된 정수를 반영한 뒤 꼭짓점에서 같은 거리에 놓인 입력값의 중복을 빠짐없이 다룬다.",
    stem: "이차함수 $f(x)=(2x-7)^2+2$에서 $x$는 $-1$ 이상 $8$ 이하의 정수이다. 단, $x=3$과 $x=4$는 제외한다. $f(x)$를 최대로 만드는 $x$와 최소로 만드는 $x$를 모두 찾아 그 $x$들을 더하면?",
    answer: 14,
    distractors: [7, 9, 10, 16],
    solution:
      "$f(x)$는 $x$와 $\\dfrac72$ 사이의 거리가 클수록 커진다. 가장 가까운 $3,4$가 빠졌으므로 가장 가까운 남은 정수는 $2,5$이다. 가장 먼 정수는 양끝 $-1,8$이고 두 거리는 같다. 구하는 합은 $2+5+(-1)+8=14$이다.",
    solve(stem) {
      const [factor, shift, offset, low, high, first, second] = readNumbers(
        stem,
        /f\(x\)=\((\d+)x-(\d+)\)\^2\+(\d+).*\$(-?\d+)\$ 이상 \$(\d+)\$ 이하.*x=(\d+)\$과 \$x=(\d+)/,
      );
      const points = Array.from(
        { length: high - low + 1 },
        (_, index) => low + index,
      ).filter((x) => x !== first && x !== second);
      const values = points.map((x) => (factor * x - shift) ** 2 + offset);
      const extremes = [Math.min(...values), Math.max(...values)];
      return points.reduce(
        (sum, x, index) => (extremes.includes(values[index]) ? sum + x : sum),
        0,
      );
    },
  }),
  construction({
    key: "maximize-difference-and-read-the-sum-at-the-same-point",
    title: "두 함수의 차가 최대인 순간의 함숫값 합 구하기",
    grade: "중3",
    section: "이차함수의 최댓값과 최솟값",
    difficulty: "심화중",
    basis:
      "차를 새 이차함수로 만든 뒤 제한된 구간에서 최대가 되는 위치를 먼저 결정하고 원래 두 값을 되돌려 구한다.",
    stem: "$f(x)=2x^2-3x+10$, $g(x)=3x^2-9x+14$이다. $4\\le x\\le 8$에서 두 함숫값의 차 $f(x)-g(x)$가 가장 클 때, $f(x)+g(x)$의 값은?",
    answer: 56,
    distractors: [4, 5, 30, 33],
    solution:
      "$f(x)-g(x)=-x^2+6x-4=-(x-3)^2+5$이다. 구간에 $3$이 없고 $4$가 $3$에 가장 가까우므로 차는 $x=4$에서 가장 크다. 이때 $f(4)=30$, $g(4)=26$이므로 두 값의 합은 $56$이다.",
    solve(stem) {
      const [a, b, c, d, e, f, low, high] = readNumbers(
        stem,
        /f\(x\)=(\d+)x\^2(-\d+)x\+(\d+).*g\(x\)=(\d+)x\^2(-\d+)x\+(\d+).*\$(\d+)\\le x\\le (\d+)/,
      );
      const contrast = (x: number) => (a - d) * x * x + (b - e) * x + c - f;
      if (a === d) return NaN;
      const axis = (e - b) / (2 * (a - d));
      const points = [
        low,
        high,
        ...(low <= axis && axis <= high ? [axis] : []),
      ];
      points.sort((left, right) => contrast(right) - contrast(left));
      const [x] = points;
      return (a + d) * x * x + (b + e) * x + c + f;
    },
  }),
  construction({
    key: "minimize-the-larger-of-two-quadratic-costs",
    title: "두 이차함숫값 중 큰 값의 최솟값 찾기",
    grade: "중3",
    section: "이차함수의 최댓값과 최솟값",
    difficulty: "심화상",
    basis:
      "서로 다른 꼭짓점 사이에서 한 함수는 증가하고 다른 함수는 감소하는 구간을 나누어 큰 값의 하한을 확인한다.",
    stem: "$1$ 이상 $7$ 이하의 정수 $x$에서 $f(x)=(x-1)^2+4$, $g(x)=2(x-7)^2-3$이다. 각 $x$에서 두 함숫값 중 큰 값을 고를 때, 그렇게 고른 값 중 가장 작은 값은?",
    answer: 15,
    distractors: [4, 13, 16, 20],
    solution:
      "$x=4$에서 두 값은 $13$과 $15$이므로 큰 값은 $15$이다. $1\\le x\\le3$이면 $g(x)\\ge g(3)=29$이다. $5\\le x\\le7$이면 $f(x)\\ge f(5)=20$이다. 어느 쪽도 $15$ 이하가 될 수 없으므로 가장 작은 값은 $15$이다.",
    solve(stem) {
      const [low, high, h, a, scale, k, b] = readNumbers(
        stem,
        /\$(\d+)\$ 이상 \$(\d+)\$ 이하.*f\(x\)=\(x-(\d+)\)\^2\+(\d+).*g\(x\)=(\d+)\(x-(\d+)\)\^2-(\d+)/,
      );
      return Math.min(
        ...Array.from({ length: high - low + 1 }, (_, index) => {
          const x = low + index;
          return Math.max((x - h) ** 2 + a, scale * (x - k) ** 2 - b);
        }),
      );
    },
  }),
  construction({
    key: "greatest-vertical-shift-under-a-line",
    title: "구간 전체에서 직선을 넘지 않는 최대 높이 이동 구하기",
    grade: "중3",
    section: "이차함수의 최댓값과 최솟값",
    difficulty: "심화상",
    basis:
      "두 그래프의 높이 차를 이차식으로 만들고 구간에서 가장 엄격한 실수 입력의 조건을 정수 매개변수에 적용한다.",
    stem: "정수 $b$에 대하여 $f(x)=-x^2+6x+b$, $g(x)=x+11$이다. $0\\le x\\le 5$인 모든 실수 $x$에서 $f(x)\\le g(x)$가 되도록 하는 가장 큰 $b$는?",
    answer: 4,
    distractors: [0, 3, 5, 11],
    solution:
      "조건은 구간의 모든 $x$에서 $b\\le x^2-5x+11$이어야 한다는 뜻이다. 오른쪽은 $(x-\\dfrac52)^2+\\dfrac{19}4$이고 $\\dfrac52$가 구간에 포함되므로 최솟값은 $\\dfrac{19}4$이다. 이 값 이하인 가장 큰 정수는 $4$이다.",
    solve(stem) {
      const [linear, ceiling, low, high] = readNumbers(
        stem,
        /-x\^2\+(\d+)x\+b.*g\(x\)=x\+(\d+).*\$(\d+)\\le x\\le (\d+)/,
      );
      const meets = (level: number) => {
        const gap = (x: number) => x * x + (1 - linear) * x + ceiling - level;
        if (gap(low) < 0 || gap(high) < 0) return false;
        const delta = (1 - linear) ** 2 - 4 * (ceiling - level);
        if (delta <= 0) return true;
        const root = (linear - 1 - Math.sqrt(delta)) / 2;
        const otherRoot = (linear - 1 + Math.sqrt(delta)) / 2;
        return otherRoot <= low || root >= high;
      };
      for (let level = ceiling; ; level--) if (meets(level)) return level;
    },
  }),
  construction({
    key: "maximize-a-quadratic-on-a-range-produced-by-another",
    title: "이차함수로 가능한 입력을 먼저 정해 두 번째 이차함수 최적화하기",
    grade: "중3",
    section: "이차함수의 최댓값과 최솟값",
    difficulty: "심화상",
    basis:
      "첫 이차함수가 만드는 실제 함숫값 범위를 구하고, 두 번째 이차함수의 꼭짓점이 그 범위에 있는지 판단한다.",
    stem: "$2\\le x\\le 7$인 실수 $x$에 대해 $t=(x-4)^2+3$이다. 이때 $t(30-t)$가 가질 수 있는 가장 큰 값은?",
    answer: 216,
    distractors: [81, 161, 200, 225],
    solution:
      "$t$의 최솟값은 $x=4$일 때 $3$이고 최댓값은 꼭짓점에서 더 먼 $x=7$일 때 $12$이다. $t(30-t)=225-(t-15)^2$이므로, 가능한 $t$ 중 $15$와 가장 가까운 $12$에서 가장 크다. 그 값은 $12\\times18=216$이다.",
    solve(stem) {
      const [low, high, center, shift, coef] = readNumbers(
        stem,
        /\$(\d+)\\le x\\le (\d+)\$.*t=\(x-(\d+)\)\^2\+(\d+).*t\((\d+)-t\)/,
      );
      const from = (x: number) => (x - center) ** 2 + shift;
      const score = (t: number) => t * (coef - t);
      const reachesPeak = (coef / 2 - shift >= 0 ? [-1, 1] : []).some(
        (sign) => {
          const x = center + sign * Math.sqrt(coef / 2 - shift);
          return low <= x && x <= high;
        },
      );
      if (reachesPeak) return score(coef / 2);
      return Math.max(
        score(from(low)),
        score(from(high)),
        ...(low <= center && center <= high ? [score(from(center))] : []),
      );
    },
  }),
];
