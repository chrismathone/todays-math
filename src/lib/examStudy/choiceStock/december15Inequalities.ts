import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const DECEMBER_15_INEQUALITY_CONSTRUCTIONS = [
  construction({
    key: "count-card-pairs-that-describe-the-same-integer-range",
    title: "같은 정수 해를 나타내는 부등식 카드 두 장 세기",
    grade: "중2",
    section: "부등식",
    difficulty: "심화상",
    basis:
      "부등호가 달라도 정수로 한정하면 같은 경계를 나타낼 수 있음을 적용해 필요한 두 방향의 카드를 조합한다.",
    stem: "부등식 카드 다섯 장에 $x\\ge-2$, $x>-3$, $x\\le3$, $x<4$, $x>-4$가 하나씩 적혀 있다. 두 장을 골랐을 때, 두 부등식을 동시에 만족하는 정수가 $-2,-1,0,1,2,3$뿐인 조합은 몇 개인가?",
    answer: 4,
    distractors: [2, 3, 5, 6],
    solution:
      "왼쪽 끝을 $-2$로 정하는 카드는 $x\\ge-2$와 $x>-3$이다. $x>-4$를 쓰면 $-3$도 남는다. 오른쪽 끝을 $3$으로 정하는 카드는 $x\\le3$와 $x<4$이다. 양쪽에서 한 장씩 골라야 하므로 $2\\times2=4$가지이다.",
    solve(stem) {
      const [a, b, c, d, e, lo, l1, l2, l3, l4, hi] = readNumbers(
        stem,
        /x\\ge(-\d+).*x>(-\d+).*x\\le(\d+).*x<(\d+).*x>(-\d+).*\$(-\d+),(-\d+),(\d+),(\d+),(\d+),(\d+)\$/,
      );
      const rules = [
        (x: number) => x >= a,
        (x: number) => x > b,
        (x: number) => x <= c,
        (x: number) => x < d,
        (x: number) => x > e,
      ];
      const seen = [lo, l1, l2, l3, l4, hi];
      let count = 0;
      for (let i = 0; i < rules.length; i++)
        for (let j = i + 1; j < rules.length; j++) {
          if (
            Array.from({ length: 21 }, (_, k) => k - 10).every(
              (x) => (rules[i](x) && rules[j](x)) === seen.includes(x),
            )
          )
            count++;
        }
      return count;
    },
  }),
  construction({
    key: "count-positive-integer-pairs-from-correlated-sum-and-difference-bands",
    title: "합과 차의 범위에 동시에 맞는 자연수 쌍 세기",
    grade: "중2",
    section: "부등식",
    difficulty: "심화상",
    basis:
      "합과 차를 따로 골라도 홀짝이 맞고 작은 수가 양수여야 실제 정수쌍이 된다는 점을 적용한다.",
    stem: "두 자연수 $a,b$가 $1<a+b<9$이고 $1\\le a-b\\le3$을 만족한다. 가능한 순서쌍 $(a,b)$는 몇 개인가?",
    answer: 8,
    distractors: [6, 9, 10, 12],
    solution:
      "합을 $s$, 차를 $d$라고 하면 $a=(s+d)/2$, $b=(s-d)/2$이다. 따라서 $s,d$는 홀짝이 같고 $s>d$여야 한다. $d=1$이면 $s=3,5,7$, $d=2$이면 $s=4,6,8$, $d=3$이면 $s=5,7$이다. 각 경우에 순서쌍이 하나씩 정해지므로 $3+3+2=8$개이다.",
    solve(stem) {
      const [lower, upper, first, last] = readNumbers(
        stem,
        /(\d+)<a\+b<(\d+).*\$(\d+)\\le a-b\\le(\d+)/,
      );
      let count = 0;
      for (let a = 1; a < upper; a++)
        for (let b = 1; b < upper; b++) {
          if (lower < a + b && a + b < upper && first <= a - b && a - b <= last)
            count++;
        }
      return count;
    },
  }),
  construction({
    key: "largest-universal-margin-from-the-smallest-integer-gap",
    title: "이웃한 정수에서 한계가 되는 엄격한 부등식의 여유 찾기",
    grade: "중2",
    section: "부등식",
    difficulty: "심화중",
    basis:
      "두 정수의 차가 최소가 되는 경우를 찾아 모든 정수쌍에서 성립하는 엄격한 경계를 정한다.",
    stem: "$x<y$인 모든 정수 $x,y$에서 $2x+y<3y-k$가 성립하도록 하는 가장 큰 정수 $k$는?",
    answer: 1,
    distractors: [-1, 0, 2, 3],
    solution:
      "양변을 정리하면 $k<2(y-x)$이다. $x<y$인 정수에서 $y-x$는 최소 $1$이고, 이웃한 두 정수이면 실제로 $1$이다. 따라서 모든 경우에 부등식이 성립하려면 $k<2$여야 하므로 가장 큰 정수 $k$는 $1$이다.",
    solve(stem) {
      const [factor, total] = readNumbers(stem, /(\d+)x\+y<(\d+)y-k/);
      if (factor + 1 !== total) return NaN;
      // The tight case can be translated to x = 0, y = 1, whose strict bound is k < total - 1.
      return total - 2;
    },
  }),
  construction({
    key: "sum-of-integer-solutions-on-two-branches-of-a-linear-absolute-inequality",
    title: "절댓값을 두 일차부등식으로 나누고 양쪽 정수 해를 합하기",
    grade: "중2",
    section: "일차부등식의 풀이",
    difficulty: "심화상",
    basis:
      "절댓값 조건을 두 방향의 일차부등식으로 처리하고, 주어진 전체 구간 안에서 두 부분의 정수를 센다.",
    stem: "$-4\\le x\\le10$인 정수 $x$가 $|2x-3|\\ge x+5$를 만족할 때 가능한 $x$를 모두 더하면?",
    answer: 17,
    distractors: [-10, 9, 24, 27],
    solution:
      "이 구간에서 $x+5$는 양수이다. 따라서 $2x-3\\ge x+5$ 또는 $2x-3\\le -(x+5)$여야 한다. 각각 $x\\ge8$ 또는 $x\\le-2/3$이다. 주어진 범위의 정수는 $-4,-3,-2,-1,8,9,10$이며 합은 $17$이다.",
    solve(stem) {
      const [low, high, a, b, c] = readNumbers(
        stem,
        /(-\d+)\\le x\\le(\d+).*\|(\d+)x-(\d+)\|\\ge x\+(\d+)/,
      );
      let sum = 0;
      for (let x = low; x <= high; x++)
        if (Math.abs(a * x - b) >= x + c) sum += x;
      return sum;
    },
  }),
  construction({
    key: "fit-a-linear-inequality-solution-ray-inside-another-and-keep-a-point",
    title: "한 일차부등식의 해를 다른 해의 범위 안에 넣기",
    grade: "중2",
    section: "일차부등식의 풀이",
    difficulty: "심화상",
    basis:
      "미지수의 계수가 음수·영·양수일 때 해가 어느 방향으로 뻗는지 판단하고, 해의 포함과 한 점의 성립을 각각 적용한다.",
    stem: "$k$는 정수이다. 부등식 가는 $2(3x-1)>4x+6$, 나는 $(k-1)x\\ge6k-17$이다. 나를 만족하는 모든 실수 $x$가 가도 만족하고, $x=5$는 나를 만족한다. 가능한 모든 $k$를 더하면?",
    answer: 57,
    distractors: [45, 50, 63, 70],
    solution:
      "가의 해는 $x>4$이다. 나에서 $k<1$이면 해가 왼쪽으로 계속 이어져 가에 들어가지 않는 해가 있고, $k=1$이면 모든 실수가 해이다. $k>1$이면 나는 $x\\ge (6k-17)/(k-1)$이다. 경계도 나의 해이므로 이 값은 $4$보다 커야 한다. 즉 $6k-17>4(k-1)$에서 $k\\ge7$이다. $x=5$를 나에 대입하면 $5k-5\\ge6k-17$이어서 $k\\le12$이다. 합은 $7+8+9+10+11+12=57$이다.",
    solve(stem) {
      const [a, b, c, r, s, d, e, point] = readNumbers(
        stem,
        /(\d+)\((\d+)x-(\d+)\)>(\d+)x\+(\d+).*\\ge(\d+)k-(\d+).*x=(\d+)\$는/,
      );
      const boundary = (s + a * c) / (a * b - r);
      let total = 0;
      // Keeping the point bounds k above; a left-infinite solution ray is never contained in 가.
      for (let k = 2; k <= (e - point) / (d - point); k++) {
        if ((k - 1) * boundary < d * k - e && (k - 1) * point >= d * k - e)
          total += k;
      }
      return total;
    },
  }),
  construction({
    key: "same-parameter-yields-a-fixed-gap-between-two-solution-counts",
    title: "서로 반대 방향의 두 정수 해 개수 차이 맞추기",
    grade: "중2",
    section: "일차부등식의 풀이",
    difficulty: "심화상",
    basis:
      "왼쪽 해의 개수와 오른쪽 해의 개수가 다른 경계에서 바뀜을 이용해 조건을 충족하는 매개변수를 구한다.",
    stem: "$1$ 이상 $10$ 이하의 자연수 $n$에 대해 두 부등식 가 $3x-n<6$과 나 $-2x+n<3$을 생각한다. $-5\\le x\\le8$인 정수 중 가를 만족하는 수가 나를 만족하는 수보다 $2$개 많아지는 모든 $n$의 합은?",
    answer: 11,
    distractors: [5, 6, 13, 15],
    solution:
      "가의 해는 $x<(n+6)/3$이다. $n=1$부터 $3$까지는 범위 안의 정수 해가 $8$개, $4$부터 $6$까지는 $9$개, $7$부터 $9$까지는 $10$개, $10$이면 $11$개이다. 나의 해는 $x>(n-3)/2$이다. $n=1,2$에서는 $9$개, $3,4$에서는 $8$개, $5,6$에서는 $7$개, $7,8$에서는 $6$개, $9,10$에서는 $5$개이다. 개수의 차가 $2$인 경우는 $n=5,6$이고, 합은 $11$이다.",
    solve(stem) {
      const [start, end, a, b, c, d, low, high, gap] = readNumbers(
        stem,
        /\$(\d+)\$ 이상 \$(\d+)\$ 이하.*\$(\d+)x-n<(\d+)\$.*\$(-\d+)x\+n<(\d+)\$.*\$(-\d+)\\le x\\le(\d+).*보다 \$(\d+)\$개/,
      );
      let sum = 0;
      for (let n = start; n <= end; n++) {
        let difference = 0;
        for (let x = low; x <= high; x++)
          difference += Number(a * x - n < b) - Number(c * x + n < d);
        if (difference === gap) sum += n;
      }
      return sum;
    },
  }),
];
