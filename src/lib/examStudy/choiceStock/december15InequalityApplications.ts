import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const tex = String.raw;

export const DECEMBER_15_INEQUALITY_APPLICATION_CONSTRUCTIONS = [
  construction({
    key: "cover-the-real-line-with-two-inequalities-overlapping-at-one-integer",
    title: "실수 전체를 덮고 정수 한 개만 겹치는 두 부등식",
    grade: "중2",
    section: "일차부등식의 응용",
    difficulty: "심화중",
    basis:
      "두 해가 실수 전체를 덮는 데 필요한 경계의 순서와 겹치는 정수의 개수를 구별한다.",
    stem: tex`정수 $a$에 대해 두 부등식 $2x+a<7$, $3x-a\ge 5$이 있다. 모든 실수 $x$는 두 부등식 중 적어도 하나를 만족하고, 두 부등식을 모두 만족하는 정수 $x$는 정확히 한 개이다. $a$의 값은?`,
    answer: 1,
    distractors: [-2, -1, 0, 2],
    solution: tex`두 해는 $x<(7-a)/2$, $x\ge(5+a)/3$이다. 실수 전체를 덮으려면 $(5+a)/3\le(7-a)/2$이므로 $5a\le11$, 즉 $a\le2$이다. $a\le0$이면 $x=2,3$이 둘 다 겹친다. $a=1$일 때 겹치는 구간은 $2\le x<3$이고, $a=2$일 때는 $7/3\le x<5/2$이다. 겹치는 정수가 한 개일 때는 $a=1$이다.`,
    solve(stem) {
      const [p, q, r, s] = readNumbers(
        stem,
        /\$(\d+)x\+a<(\d+)\$, \$(\d+)x-a\\ge (\d+)\$/,
      );
      const upper = Math.floor((r * q - p * s) / (p + r));
      const answers = [];
      for (let a = upper; ; a--) {
        const first = Math.ceil((s + a) / r);
        const last = Math.ceil((q - a) / p) - 1;
        if (last > first) break;
        if (first === last) answers.push(a);
      }
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
  construction({
    key: "separate-the-sign-of-a-common-variable-factor-in-an-inequality",
    title: "공통으로 곱해진 일차식의 부호에 따라 두 구간 가르기",
    grade: "중2",
    section: "일차부등식의 응용",
    difficulty: "심화중",
    basis:
      "공통 인수가 양수, 음수, 0인 경우를 나누어 부등호의 방향과 빠지는 경계를 함께 판단한다.",
    stem: tex`$-6\le x\le9$인 정수 $x$ 중 $(3x-6)(2x+1)>(3x-6)(x+5)$를 만족하는 수를 모두 더하면?`,
    answer: 15,
    distractors: [17, 19, 24, 35],
    solution: tex`$x>2$이면 $3x-6$이 양수이므로 $2x+1>x+5$, 즉 $x>4$여야 한다. $x<2$이면 $3x-6$이 음수이므로 $2x+1<x+5$, 즉 $x<4$이고 $x<2$인 수는 모두 만족한다. $x=2$에서는 양변이 모두 $0$이라 부등식이 성립하지 않는다. 따라서 $-6$부터 $9$까지의 합 $24$에서 $2,3,4$를 뺀 $15$가 답이다.`,
    solve(stem) {
      const [low, high, a, b, c, d, e] = readNumbers(
        stem,
        /\$(-?\d+)\\le x\\le(-?\d+)\$.*\$\((\d+)x-(\d+)\)\((\d+)x\+(\d+)\)>\(\3x-\4\)\(x\+(\d+)\)\$/,
      );
      let sum = 0;
      for (let x = low; x <= high; x++) {
        const factor = a * x - b;
        if (factor * (c * x + d) > factor * (x + e)) sum += x;
      }
      return sum;
    },
  }),
  construction({
    key: "bound-one-transferred-score-using-two-changed-team-means",
    title: "한 참가자가 팀을 옮겼을 때 새 평균 두 개 맞추기",
    grade: "중2",
    section: "일차부등식의 활용(수, 평균, 정가)",
    difficulty: "심화중",
    basis:
      "같은 점수를 한 팀에서 빼고 다른 팀에 더해 두 평균을 표현한 뒤 평균의 차를 추가로 제한한다.",
    stem: "$A$팀 $5$명의 평균 점수는 $72$점, $B$팀 $7$명의 평균 점수는 $80$점이다. 모든 점수는 $0$점 이상 $100$점 이하의 정수이다. $A$팀 한 명이 점수를 그대로 가지고 $B$팀으로 옮겼더니 $A$팀의 평균은 처음보다 $2$점 이상 높아졌고, $B$팀의 새 평균은 $77$점 이상이다. 두 새 평균의 차가 $2$점 이상일 때, 옮긴 사람의 점수로 가능한 값은 몇 개인가?",
    answer: 6,
    distractors: [4, 5, 8, 9],
    solution: tex`옮긴 사람의 점수를 $x$라 하면 새 평균은 각각 $(360-x)/4$와 $(560+x)/8$이다. 첫 평균은 $74$ 이상이어서 $x\le64$이고 둘째 평균은 $77$ 이상이어서 $x\ge56$이다. 이 범위에서 둘째 평균에서 첫째 평균을 뺀 $(3x-160)/8$은 양수이다. 차가 $2$ 이상이려면 $3x\ge176$이므로 정수 $x$는 $59$ 이상이다. 따라서 $59$부터 $64$까지 $6$개가 가능하다. 이 범위에서 $A$팀의 나머지 네 사람은 $72,72,72,144-x$점을, 처음 $B$팀의 일곱 사람은 각각 $80$점을 받는 경우로 모든 점수를 실제로 만들 수 있다.`,
    solve(stem) {
      const [countA, meanA, countB, meanB, min, max, rise, newMin, gap] =
        readNumbers(
          stem,
          /\$A\$팀 \$(\d+)\$명의 평균 점수는 \$(\d+)\$점, \$B\$팀 \$(\d+)\$명의 평균 점수는 \$(\d+)\$점.*\$(\d+)\$점 이상 \$(\d+)\$점 이하.*처음보다 \$(\d+)\$점 이상.*새 평균은 \$(\d+)\$점 이상.*차가 \$(\d+)\$점 이상/,
        );
      const sumA = countA * meanA;
      const sumB = countB * meanB;
      const remaining = countA - 1;
      const combined = countB + 1;
      return Array.from({ length: max - min + 1 }, (_, i) => i + min).filter(
        (score) => {
          const afterA = sumA - score;
          const afterB = sumB + score;
          return (
            afterA >= (meanA + rise) * remaining &&
            afterA >= min * remaining &&
            afterA <= max * remaining &&
            afterB >= newMin * combined &&
            Math.abs(afterB * remaining - afterA * combined) >=
              gap * remaining * combined
          );
        },
      ).length;
    },
  }),
  construction({
    key: "choose-a-list-price-under-the-larger-of-two-automatic-discounts",
    title: "두 할인 중 큰 금액을 적용할 때 두 상품의 정가 정하기",
    grade: "중2",
    section: "일차부등식의 활용(수, 평균, 정가)",
    difficulty: "심화중",
    basis:
      "두 할인 중 큰 금액이 자동으로 적용되므로 두 방식 모두에서 이익 기준을 만족하는 정가를 고른다.",
    stem: tex`원가가 각각 $11000$원, $7000$원인 두 상품의 정가를 같게 정한다. 첫째 상품은 정가의 $25\%$와 $4000$원 중 더 큰 금액을 할인하고, 둘째 상품은 정가에서 $1000$원을 할인한다. 두 상품을 하나씩 팔아 이익의 합이 $11000$원 이상이 되도록 하려면 $100$원 단위인 정가는 최소 몇 원이어야 하는가?`,
    answer: 17200,
    distractors: [16500, 17000, 17100, 17500],
    solution: tex`정가를 $p$원이라 하면 판매 금액의 합은 $29000$원 이상이어야 한다. 할인액으로 더 큰 금액을 쓰므로 $2p-4000-1000\ge29000$과 $2p-0.25p-1000\ge29000$이 모두 성립해야 한다. 첫 조건에서 $p\ge17000$이고 둘째는 $7p\ge120000$이므로 $p=17100$은 부족하고 $p=17200$은 충분하다. 따라서 최소 정가는 $17200$원이다.`,
    solve(stem) {
      const [costA, costB, percent, coupon, other, margin, step] = readNumbers(
        stem,
        /각각 \$(\d+)\$원, \$(\d+)\$원.*\$(\d+)\\%\$와 \$(\d+)\$원.*에서 \$(\d+)\$원을.*합이 \$(\d+)\$원.*\$(\d+)\$원 단위/,
      );
      const required = costA + costB + margin;
      for (
        let price = step;
        price <= required + coupon + other;
        price += step
      ) {
        const discount = Math.max(percent * price, 100 * coupon);
        if (200 * price - discount - 100 * other >= 100 * required)
          return price;
      }
      return NaN;
    },
  }),
];
