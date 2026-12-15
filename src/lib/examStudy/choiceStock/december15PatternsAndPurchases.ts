import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const tex = String.raw;
const patterns = "일차방정식의 활용(비율, 시계, 규칙)";
const purchases = "연립방정식의 활용(가격, 개수, 증감, 도형)";

export const DECEMBER_15_PATTERN_AND_PURCHASE_CONSTRUCTIONS = [
  construction({
    key: "recover-the-first-angle-when-clock-hands-exchange-their-order",
    title: "시침과 분침의 앞뒤가 바뀌기 전 두 바늘의 각",
    grade: "중1",
    section: patterns,
    difficulty: "심화중",
    basis:
      "두 바늘이 순서를 뒤집으면 상대적으로 움직인 각의 크기가 처음 벌어진 각과 나중에 벌어진 각의 합이 된다.",
    stem: "정확히 움직이는 시계에서 $3$시와 $4$시 사이에 두 바늘을 $12$분 간격으로 두 번 보았다. $12$ 눈금에서 시계 방향으로 재었을 때 처음에는 시침이 분침보다 더 멀리 있었고 나중에는 분침이 시침보다 더 멀리 있었다. 나중에 두 바늘이 벌어진 작은 각은 처음에 벌어진 작은 각의 두 배이다. 처음 작은 각은 몇 도인가?",
    answer: 22,
    distractors: [18, 24, 33, 44],
    solution: tex`분침은 $1$분에 $6^{\circ}$, 시침은 $1$분에 $0.5^{\circ}$ 움직이므로 분침은 $12$분 동안 시침에 비해 $66^{\circ}$ 더 움직인다. $3$시와 $4$시 사이에 처음 시침이 앞선 차이는 $90^{\circ}$보다 작다. 나중에 분침이 앞선 차이는 처음 차이를 $66^{\circ}$에서 뺀 것이어서 역시 $180^{\circ}$보다 작다. 처음 차이를 $x$도라 하면 $x+2x=66$이므로 처음 작은 각은 $22^{\circ}$이다.`,
    solve(stem) {
      const [hour, end, minutes] = readNumbers(
        stem,
        /\$(\d+)\$시와 \$(\d+)\$시 사이에.*\$(\d+)\$분 간격/,
      );
      const relativePerMinute = 360 / 60 - 360 / (12 * 60);
      const firstGap = (relativePerMinute * minutes) / 3;
      const firstMinute = (30 * (hour % 12) - firstGap) / relativePerMinute;
      if (end - hour !== 1 || firstMinute <= 0 || firstMinute + minutes >= 60)
        return NaN;
      const finalGap =
        relativePerMinute * (firstMinute + minutes) - 30 * (hour % 12);
      return finalGap === firstGap * 2 && finalGap < 180 ? firstGap : NaN;
    },
  }),
  construction({
    key: "restore-a-pattern-length-from-exclusive-colors-and-an-incomplete-period",
    title: "두 규칙이 겹치는 표시를 빼고 한 가지 색의 개수 비 비교",
    grade: "중1",
    section: patterns,
    difficulty: "심화중",
    basis:
      "두 배수 규칙이 함께 반복되는 묶음과 끝의 남는 구간을 구분하고, 둘 다 해당하는 수를 각 색에서 뺀다.",
    stem: "발판에 $1$부터 $n$까지 차례로 번호를 붙였다. $4$의 배수이면 노란 표시를, $6$의 배수이면 파란 표시를 해서 두 표시를 모두 한 발판도 있다. 노란 표시만 있는 발판 수와 파란 표시만 있는 발판 수의 비는 $9:4$이다. $n$을 $12$로 나눈 나머지가 $5$일 때, $n$의 값은?",
    answer: 53,
    distractors: [41, 48, 50, 65],
    solution: tex`$n=12k+5$라 하자. 번호 $12$개씩 나누어 보면 노란 표시만 있는 번호는 매 묶음에서 $2$개, 파란 표시만 있는 번호는 $1$개이다. 묶음의 마지막 번호는 두 표시가 모두 있어 이 비에 넣지 않는다. 끝에 남는 $5$개에는 노란 표시만 있는 번호가 하나 더 있다. $(2k+1):k=9:4$이므로 $4(2k+1)=9k$에서 $k=4$, 따라서 $n=53$이다.`,
    solve(stem) {
      const [yellow, blue, ratioYellow, ratioBlue, period, remainder] =
        readNumbers(
          stem,
          /\$(\d+)\$의 배수이면 노란.*\$(\d+)\$의 배수이면 파란.*비는 \$(\d+):(\d+)\$.*\$(\d+)\$로 나눈 나머지가 \$(\d+)\$/,
        );
      const counts = (end: number) => {
        let yellowOnly = 0;
        let blueOnly = 0;
        for (let number = 1; number <= end; number++) {
          const isYellow = number % yellow === 0;
          const isBlue = number % blue === 0;
          if (isYellow && !isBlue) yellowOnly++;
          if (isBlue && !isYellow) blueOnly++;
        }
        return yellowOnly * ratioBlue - blueOnly * ratioYellow;
      };
      const base = counts(remainder);
      const change = counts(remainder + period) - base;
      const periods = -base / change;
      return Number.isSafeInteger(periods) && periods > 0
        ? periods * period + remainder
        : NaN;
    },
  }),
  construction({
    key: "recover-sheet-area-from-two-perimeters-after-joining-congruent-rectangles",
    title: "짧은 변과 긴 변을 맞붙인 두 배열에서 종이 한 장 넓이 찾기",
    grade: "중2",
    section: purchases,
    difficulty: "심화중",
    basis:
      "같은 세 장을 방향을 바꿔 이으면 새 직사각형에서 세 배가 되는 변이 바뀐다.",
    stem: tex`가로와 세로가 서로 다른 직사각형 종이 $3$장이 모두 합동이다. 종이를 겹치지 않고 한 줄로 이으면서, 이웃한 두 장의 짧은 변 전체를 맞붙이면 큰 직사각형의 둘레가 $82\,\mathrm{cm}$이다. 같은 종이로 이웃한 두 장의 긴 변 전체를 맞붙이면 둘레가 $54\,\mathrm{cm}$이다. 종이 한 장의 넓이는 몇 $\mathrm{cm}^2$인가?`,
    answer: 60,
    distractors: [45, 54, 68, 72],
    solution: tex`종이 한 장의 짧은 변과 긴 변을 각각 $x,y$라 하자. 짧은 변끼리 맞붙일 때에는 짧은 변 길이가 $x$, 이은 쪽 길이가 $3y$여서 $2(x+3y)=82$이다. 긴 변끼리 붙일 때는 $2(3x+y)=54$이다. 따라서 $x+3y=41$, $3x+y=27$이다. 첫째 식의 세 배에서 둘째 식을 빼면 $8y=96$이므로 $y=12$, $x=5$이다. 한 장의 넓이는 $5\cdot12=60\,\mathrm{cm}^2$이다.`,
    solve(stem) {
      const [sheets, shortJoint, longJoint] = readNumbers(
        stem,
        /종이 \$(\d+)\$장.*둘레가 \$(\d+)\\,\\mathrm\{cm\}\$.*둘레가 \$(\d+)\\,\\mathrm\{cm\}\$/,
      );
      const sum = (shortJoint + longJoint) / (2 * (sheets + 1));
      const gap = (shortJoint - longJoint) / (2 * (sheets - 1));
      if (sum <= gap || gap <= 0) return NaN;
      return (sum ** 2 - gap ** 2) / 4;
    },
  }),
  construction({
    key: "recover-either-basket-size-from-discounts-on-matched-pairs",
    title: "짝을 이룬 두 상품만 할인할 때 가능한 총개수 비교",
    grade: "중2",
    section: purchases,
    difficulty: "심화중",
    basis:
      "할인할 수 있는 쌍의 수는 두 상품 중 사는 개수가 작은 쪽으로 정해져 어느 쪽이 작은지 두 경우를 따진다.",
    stem: "개당 $1000$원인 가 상품과 개당 $1500$원인 나 상품을 각각 한 개 이상 샀다. 할인 전 합계는 $26000$원이다. 서로 다른 상품 두 개를 한 쌍으로 묶을 때 만들 수 있는 쌍을 최대한 만들었고, 한 상품을 두 쌍에 쓰지 않았다. 만든 쌍마다 $500$원을 한 번 할인하여 $22000$원을 냈다. 두 상품을 합친 개수로 가능한 값을 모두 더하면?",
    answer: 42,
    distractors: [20, 22, 34, 44],
    solution:
      "할인액이 $4000$원이므로 쌍을 $8$개 만들었다. 두 상품 가운데 개수가 적은 쪽이 $8$개이다. 가가 $8$개이면 $8000+1500y=26000$에서 나는 $12$개이고 합계는 $20$개이다. 나가 $8$개이면 $1000x+12000=26000$에서 가는 $14$개이고 합계는 $22$개이다. 두 값의 합은 $42$이다.",
    solve(stem) {
      const [priceA, priceB, before, discount, after] = readNumbers(
        stem,
        /개당 \$(\d+)\$원인 가 상품과 개당 \$(\d+)\$원인 나 상품.*합계는 \$(\d+)\$원.*쌍마다 \$(\d+)\$원을.*\$(\d+)\$원을 냈다/,
      );
      const totals = new Set<number>();
      for (let a = 1; priceA * a < before; a++) {
        const b = (before - priceA * a) / priceB;
        if (
          Number.isSafeInteger(b) &&
          b > 0 &&
          before - discount * Math.min(a, b) === after
        )
          totals.add(a + b);
      }
      return [...totals].reduce((sum, total) => sum + total, 0);
    },
  }),
];
