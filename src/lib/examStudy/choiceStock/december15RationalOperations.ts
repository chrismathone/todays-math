import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const DECEMBER_15_RATIONAL_OPERATION_CONSTRUCTIONS = [
  construction({
    key: "minimum-initial-lead-from-two-running-score-records",
    title: "두 점수 기록을 비교해 한 번도 뒤지지 않을 시작 점수 구하기",
    grade: "중1",
    section: "유리수의 덧셈과 뺄셈",
    difficulty: "심화중",
    basis:
      "매 경기의 두 변화량 차이를 누적하고, 경기 사이에 필요한 가장 큰 보충량을 선택한다.",
    stem: "가와 나는 네 경기를 한다. 한 경기가 끝날 때마다 그 경기의 점수 변화량을 각자의 점수에 더한다. 가의 변화량은 순서대로 $1.5,-2.5,0.25,1$, 나의 변화량은 $-0.5,1.75,-1,0.75$이다. 나가 $0$점에서 시작할 때, 가가 어느 경기가 끝난 뒤에도 나보다 점수가 낮지 않으려면 최소 몇 점에서 시작해야 하는가? 구한 값의 $4$배를 답한다.",
    answer: 9,
    distractors: [1, 3, 8, 17],
    solution:
      "가의 점수에서 나의 점수를 뺀 값은 경기마다 $2,-4.25,1.25,0.25$만큼 변한다. 이 변화량의 누적 합은 $2,-2.25,-1,-0.75$이다. 시작 점수가 $2.25$면 모든 경기 뒤의 점수 차는 $0$ 이상이다. 그보다 작으면 둘째 경기 뒤에 뒤지므로 구한 값의 $4$배는 $9$이다.",
    solve(stem) {
      const matches =
        /가의 변화량은 순서대로 \$([^$]+)\$, 나의 변화량은 \$([^$]+)\$/.exec(
          stem,
        )!;
      const a = matches[1].split(",").map(Number),
        b = matches[2].split(",").map(Number);
      const [scale] = readNumbers(stem, /구한 값의 \$(\d+)\$배/);
      let scoreA = 0,
        scoreB = 0,
        minimum = 0;
      for (let i = 0; i < a.length; i++) {
        scoreA += a[i];
        scoreB += b[i];
        minimum = Math.max(minimum, scoreB - scoreA);
      }
      return scale * minimum;
    },
  }),
  construction({
    key: "minimum-sum-of-pair-differences-in-a-rational-list",
    title: "여섯 유리수를 세 쌍으로 묶어 두 수의 차의 합 줄이기",
    grade: "중1",
    section: "유리수의 덧셈과 뺄셈",
    difficulty: "심화중",
    basis:
      "작은 쪽에서부터 가까운 두 수를 짝지어도 손해가 없음을 인접한 간격의 합으로 판단한다.",
    stem: "$-1.5,-0.75,0,0.25,1.25,2$를 각각 한 번씩 써서 세 쌍으로 나눈다. 각 쌍에서 큰 수에서 작은 수를 뺀 값을 구하고, 그렇게 구한 세 값을 더한다. 그 합의 최솟값을 $4$배 하면?",
    answer: 7,
    distractors: [4, 6, 9, 14],
    solution:
      "수직선에 여섯 수를 작은 순으로 놓는다. 첫째와 둘째 사이의 경계 왼쪽에는 한 수가 있다. 셋째와 넷째 사이의 경계 왼쪽에는 세 수, 다섯째와 여섯째 사이의 경계 왼쪽에는 다섯 수가 있다. 왼쪽 수가 홀수 개이면 양쪽을 잇는 짝이 적어도 하나 있으므로, 이 세 간격은 합에 각각 한 번 이상 들어간다. 이 세 이웃 쌍을 그대로 고르면 다른 간격은 들어가지 않는다. 최솟값은 $0.75+0.25+0.75=1.75$이고 네 배는 $7$이다.",
    solve(stem) {
      const values = /^\$([^$]+)\$를 각각/
        .exec(stem)![1]
        .split(",")
        .map(Number);
      const [scale] = readNumbers(stem, /최솟값을 \$(\d+)\$배/);
      const smallest = (remaining: number[]): number => {
        if (!remaining.length) return 0;
        const [first, ...rest] = remaining;
        return Math.min(
          ...rest.map(
            (other, i) =>
              Math.abs(first - other) +
              smallest(rest.filter((_, k) => k !== i)),
          ),
        );
      };
      return smallest(values) * scale;
    },
  }),
  construction({
    key: "maximize-a-rational-expression-by-grouping-one-subtraction",
    title: "한 번만 괄호를 넣어 덧셈과 뺄셈의 결과 최대화하기",
    grade: "중1",
    section: "유리수의 덧셈과 뺄셈",
    difficulty: "심화중",
    basis:
      "괄호 앞 뺄셈 때문에 바뀌는 부호를 구분하고, 허용되는 연속 구간별 변화량을 비교한다.",
    stem: "식 $1.75-1.25-2.25+0.5-0.75$의 수와 연산 기호는 그대로 두고 괄호 한 쌍을 넣는다. 여는 괄호는 뺄셈 기호 바로 뒤에 두고, 두 개 이상의 수를 괄호에 넣는다. 계산 결과의 최댓값은?",
    answer: 3,
    distractors: [-2, 1, 2, 4],
    solution:
      "그대로 계산하면 $-2$이다. $1.25$부터 묶으면 그 뒤의 $-2.25$, $-2.25+0.5$, $-2.25+0.5-0.75$ 중 하나의 부호가 통째로 반대가 된다. 가장 작은 묶음의 값은 $-2.5$이므로 가장 크게는 $5$만큼 증가한다. $2.25$부터 묶으면 뒤의 $0.5$ 또는 $0.5-0.75$가 반대가 되어 최대 $0.5$만 증가한다. 따라서 최댓값은 $-2+5=3$이다.",
    solve(stem) {
      const expression = /식 \$([^$]+)\$의/.exec(stem)![1];
      const values = (expression.match(/[+-]?\d+(?:\.\d+)?/g) ?? []).map(
        Number,
      );
      let best = -Infinity;
      for (let start = 1; start < values.length - 1; start++) {
        if (values[start] >= 0) continue;
        for (let end = start + 1; end < values.length; end++) {
          const inside =
            -values[start] +
            values.slice(start + 1, end + 1).reduce((a, b) => a + b, 0);
          const total = values
            .slice(0, start)
            .concat(-inside, values.slice(end + 1))
            .reduce((a, b) => a + b, 0);
          best = Math.max(best, total);
        }
      }
      return best;
    },
  }),
  construction({
    key: "largest-sum-when-each-signed-column-product-is-negative",
    title: "네 곱을 모두 음수로 유지하며 곱의 합을 최대화하기",
    grade: "중1",
    section: "유리수의 곱셈",
    difficulty: "심화상",
    basis:
      "서로 반대 부호를 짝지어야 하는 조건을 먼저 적용한 뒤, 두 절댓값의 크기에 따라 곱의 합을 비교한다.",
    stem: "윗줄에 $-1.5,-0.5,0.5,2$를 순서대로 놓는다. 아랫줄에는 $-2,-0.5,1,3$을 한 번씩 써서 순서를 자유롭게 놓는다. 각 열의 위아래 수를 곱한 네 값이 모두 음수일 때, 네 곱의 합의 최댓값은?",
    answer: -5,
    distractors: [-10, -9, -8, -6],
    solution:
      "윗줄의 두 음수에는 아랫줄의 $1,3$이 짝이다. 순서가 $1,3$이면 두 곱의 합은 $-3$, $3,1$이면 $-5$이다. 윗줄의 양수 $0.5,2$에는 $-2,-0.5$가 짝이다. 순서가 $-2,-0.5$이면 두 곱의 합은 $-2$, $-0.5,-2$이면 $-4.25$이다. 두 부분의 최댓값을 동시에 만들 수 있으므로 답은 $-3+(-2)=-5$이다.",
    solve(stem) {
      const [, upper, lower] =
        /윗줄에 \$([^$]+)\$.*아랫줄에는 \$([^$]+)\$/.exec(stem)!;
      const a = upper.split(",").map(Number),
        b = lower.split(",").map(Number);
      const best = (i: number, remaining: number[]): number => {
        if (!remaining.length) return 0;
        return Math.max(
          ...remaining.flatMap((value, j) =>
            value * a[i] < 0
              ? [
                  value * a[i] +
                    best(
                      i + 1,
                      remaining.filter((_, k) => k !== j),
                    ),
                ]
              : [],
          ),
        );
      };
      return best(0, b);
    },
  }),
  construction({
    key: "factor-orders-with-integer-intermediate-products",
    title: "중간 곱이 모두 정수로 남는 유리수 카드의 순서",
    grade: "중1",
    section: "유리수의 곱셈",
    difficulty: "심화상",
    basis:
      "최종 곱이 같아도 어느 소인수가 먼저 들어오는지에 따라 중간 몫이 정수가 되지 않을 수 있음을 설명한다.",
    stem: "$8$에서 시작하여 카드 $-\\dfrac12,-2,\\dfrac34,\\dfrac43$에 적힌 수를 하나씩 순서대로 곱한다. 네 장을 한 번씩 모두 쓰며, 한 장을 곱한 직후의 값은 언제나 정수여야 한다. 가능한 카드 순서는 몇 가지인가?",
    answer: 12,
    distractors: [6, 8, 18, 24],
    solution:
      "$4/3$을 $3/4$보다 먼저 곱하면 그때까지 곱한 수에는 소인수 $3$이 없으므로 분모의 $3$이 남는다. 반대로 $3/4$를 먼저 곱하면 분모의 $3$은 사라진다. 분모에 남을 수 있는 $2$의 인수는 많아도 $2\\times4=8$이므로 처음 수 $8$로 항상 약분된다. 두 카드 중 $3/4$가 먼저인 순서만 가능하여 전체 $24$가지의 절반인 $12$가지이다.",
    solve(stem) {
      const [start] = readNumbers(stem, /^\$(\d+)\$에서 시작하여/);
      const cards = [
        [-1, 2],
        [-2, 1],
        [3, 4],
        [4, 3],
      ];
      if (!stem.includes("$-\\dfrac12,-2,\\dfrac34,\\dfrac43$")) return NaN;
      const count = (current: number, remaining: number[][]): number => {
        if (!remaining.length) return 1;
        return remaining.reduce(
          (sum, [p, q], i) =>
            (current * p) % q === 0
              ? sum +
                count(
                  (current * p) / q,
                  remaining.filter((_, j) => i !== j),
                )
              : sum,
          0,
        );
      };
      return count(start, cards);
    },
  }),
  construction({
    key: "recover-equal-end-factors-from-a-chain-of-three-products",
    title: "서로 이웃한 세 곱에서 양끝의 수가 같을 때 가운데 두 수 구하기",
    grade: "중1",
    section: "유리수의 곱셈",
    difficulty: "심화상",
    basis:
      "세 곱의 부호와 크기에서 양끝 수의 곱을 얻고, 양수인 두 끝이 같다는 사실로 가운데 수를 복원한다.",
    stem: "유리수 $a,b,c,d$에서 $a=d>0$이고, $ab=-\\dfrac38$, $bc=\\dfrac34$, $cd=-\\dfrac98$이다. $b+c$의 값은?",
    answer: -2,
    distractors: [-3, -1, 1, 2],
    solution:
      "$ab$와 $cd$를 곱한 뒤 $bc$로 나누면 $ad$가 된다. 따라서 $ad=(27/64)/(3/4)=9/16$이다. $a$와 $d$는 같은 양수이므로 각각 $3/4$이다. $ab$와 $cd$를 각각 $3/4$로 나누면 $b=-1/2$, $c=-3/2$이고, 합은 $-2$이다.",
    solve(stem) {
      const [l, ld, m, md, r, rd] = readNumbers(
        stem,
        /ab=-\\dfrac(\d)(\d).*bc=\\dfrac(\d)(\d).*cd=-\\dfrac(\d)(\d)/,
      );
      const productB = -l / ld,
        productC = -r / rd;
      const ratio = productB / productC;
      const c = -Math.sqrt(m / md / ratio);
      const b = ratio * c;
      return b + c;
    },
  }),
];
