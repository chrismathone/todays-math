import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const tex = String.raw;
const plans = "일차부등식의 활용(개수, 예금액, 유리한 방법)";
const situations = "일차부등식의 활용(속력, 도형, 기타)";

export const DECEMBER_15_PLANNING_INEQUALITY_CONSTRUCTIONS = [
  construction({
    key: "bound-two-account-balances-after-a-final-fractional-transfer",
    title: "마지막에 잔액 일부를 이체할 때 두 통장 조건 맞추기",
    grade: "중2",
    section: plans,
    difficulty: "심화중",
    basis:
      "한 통장의 잔액에서 이체액을 빼고 다른 통장에 더해 각 잔액과 그 차의 범위를 구한다.",
    stem: tex`가, 나 두 통장에 처음 각각 $42000$원, $12000$원이 있다. 같은 날부터 매주 한 번 가 통장에 $7500$원, 나 통장에 $4500$원을 넣는다. 양쪽에 같은 횟수만큼 입금한 뒤 가 통장 잔액의 $\dfrac14$을 나 통장으로 한 번 이체한다. 이체 뒤 가 통장에는 $120000$원 이상이 남아야 하고, 나 통장 잔액에서 가 통장 잔액을 뺀 값은 $0$원 이상 $6000$원 이하여야 한다. 이자는 고려하지 않을 때, 가능한 입금 횟수는 몇 가지인가?`,
    answer: 5,
    distractors: [4, 6, 8, 9],
    solution: tex`입금 횟수를 $n$이라 하면 이체 후 가 통장은 $31500+5625n$원이고 나 통장은 $22500+6375n$원이다. 가 통장에 $120000$원 이상이 남으려면 $5625n\ge88500$이므로 $n\ge16$이다. 나 통장과 가 통장의 차는 $750n-9000$원이다. 이 차가 $0$ 이상 $6000$ 이하라면 $12\le n\le20$이다. 두 조건을 함께 만족하는 횟수는 $16$회부터 $20$회까지 $5$개이다.`,
    solve(stem) {
      const [left, right, leftDeposit, rightDeposit, num, den, reserve, gap] =
        readNumbers(
          stem,
          /각각 \$(\d+)\$원, \$(\d+)\$원.*가 통장에 \$(\d+)\$원, 나 통장에 \$(\d+)\$원.*\\dfrac(\d)(\d).*가 통장에는 \$(\d+)\$원 이상.*\$0\$원 이상 \$(\d+)\$원 이하/,
        );
      const delta = (rightDeposit - leftDeposit) * den + 2 * leftDeposit * num;
      if (delta <= 0) return NaN;
      const initialDelta = (right - left) * den + 2 * left * num;
      const maxWeeks = Math.floor((gap * den - initialDelta) / delta);
      let count = 0;
      for (let n = 1; n <= maxWeeks; n++) {
        const available = left + n * leftDeposit;
        const a = available - (available * num) / den;
        const b = right + n * rightDeposit + (available * num) / den;
        if (a >= reserve && b >= a && b - a <= gap) count++;
      }
      return count;
    },
  }),
  construction({
    key: "prepare-kits-under-two-inventory-limits-and-a-leftover-comparison",
    title: "꾸러미를 정해진 개수만큼 만들고 남은 두 재료 비교하기",
    grade: "중2",
    section: plans,
    difficulty: "심화중",
    basis:
      "꾸러미의 종류가 바뀔 때 두 재료의 소모량이 반대로 변하므로 잔량을 각각 식으로 나타낸다.",
    stem: "공책 $103$권과 연필 $82$자루로 꾸러미를 모두 $25$개 만든다. 기본형 한 꾸러미에는 공책 $2$권과 연필 $4$자루를 넣고, 확장형 한 꾸러미에는 공책 $5$권과 연필 $2$자루를 넣는다. 꾸러미를 만든 뒤 남은 공책의 권수가 남은 연필의 자루 수 이상이 되는 확장형 꾸러미 개수는 몇 가지인가?",
    answer: 6,
    distractors: [5, 8, 9, 14],
    solution: tex`확장형을 $x$개 만들면 기본형은 $25-x$개이다. 남는 공책은 $103-[2(25-x)+5x]=53-3x$권이고 남는 연필은 $82-[4(25-x)+2x]=2x-18$자루이다. 두 잔량이 모두 $0$ 이상이므로 $9\le x\le17$이다. 또 $53-3x\ge2x-18$에서 $5x\le71$이므로 $x\le14$이다. 따라서 $9$개부터 $14$개까지 $6$가지이다.`,
    solve(stem) {
      const [
        books,
        pencils,
        count,
        smallBooks,
        smallPencils,
        largeBooks,
        largePencils,
      ] = readNumbers(
        stem,
        /공책 \$(\d+)\$권과 연필 \$(\d+)\$자루로.*모두 \$(\d+)\$개.*공책 \$(\d+)\$권과 연필 \$(\d+)\$자루를 넣고.*공책 \$(\d+)\$권과 연필 \$(\d+)\$자루를 넣는다/,
      );
      let ways = 0;
      for (let large = 0; large <= count; large++) {
        const small = count - large;
        const remainingBooks = books - large * largeBooks - small * smallBooks;
        const remainingPencils =
          pencils - large * largePencils - small * smallPencils;
        if (remainingPencils >= 0 && remainingBooks >= remainingPencils) ways++;
      }
      return ways;
    },
  }),
  construction({
    key: "limit-the-change-in-total-area-after-revising-two-rectangles",
    title: "두 직사각형의 설계를 함께 바꾸면서 넓이 증가량 제한하기",
    grade: "중2",
    section: situations,
    difficulty: "심화상",
    basis:
      "두 직사각형의 가로와 세로가 서로 다르게 바뀐 뒤 전체 넓이의 증가량을 하나의 일차식으로 표현한다.",
    stem: tex`직사각형 화단 가의 가로는 $x$ m, 세로는 $18$ m이고 화단 나의 가로는 $(2x+4)$ m, 세로는 $12$ m이다. $x$는 자연수이다. 설계를 바꾸어 두 화단의 세로를 모두 $15$ m로 하고, 가의 가로는 $2$ m 늘리고 나의 가로는 $1$ m 줄인다. 두 넓이의 합이 처음보다 $48\,\mathrm{m}^2$ 이상 $69\,\mathrm{m}^2$ 이하로 늘어날 때, 바꾼 화단 나의 가로 길이의 최댓값은 몇 m인가?`,
    answer: 31,
    distractors: [17, 28, 30, 32],
    solution: tex`처음 넓이의 합은 $18x+12(2x+4)=42x+48$이다. 바꾼 뒤에는 $15(x+2)+15(2x+3)=45x+75$이다. 증가한 넓이가 $3x+27$이므로 $48\le3x+27\le69$에서 $7\le x\le14$이다. 바꾼 화단 나의 가로는 $2x+3$ m이므로 $x=14$일 때 가장 길고, 그 길이는 $31$ m이다.`,
    solve(stem) {
      const [
        aHeight,
        bScale,
        bOffset,
        bHeight,
        height,
        extend,
        shorten,
        low,
        high,
      ] = readNumbers(
        stem,
        /세로는 \$(\d+)\$ m.*\$\((\d+)x\+(\d+)\)\$ m, 세로는 \$(\d+)\$ m.*모두 \$(\d+)\$ m.*\$(\d+)\$ m 늘리고.*\$(\d+)\$ m 줄인다.*\$(\d+)\\,\\mathrm\{m\}\^2\$ 이상 \$(\d+)\\,\\mathrm\{m\}\^2\$ 이하/,
      );
      const increment = (x: number) =>
        (x + extend) * height +
        (bScale * x + bOffset - shorten) * height -
        x * aHeight -
        (bScale * x + bOffset) * bHeight;
      const slope = increment(1) - increment(0);
      if (slope <= 0) return NaN;
      const last = Math.floor((high - increment(0)) / slope);
      return last > 0 && increment(last) >= low
        ? bScale * last + bOffset - shorten
        : NaN;
    },
  }),
  construction({
    key: "infer-a-slow-segment-length-from-an-arrival-window-between-two-routes",
    title: "도착 시각의 차가 정해진 범위 안에 드는 공사 구간 길이",
    grade: "중2",
    section: situations,
    difficulty: "심화상",
    basis:
      "느리게 달리는 거리가 늘 때 같은 만큼 평소 속력으로 달리는 거리가 줄어드는 점을 시간 범위에 반영한다.",
    stem: "가와 나는 같은 시각에 자전거를 타고 출발하여 같은 목적지로 간다. 가의 경로는 $24$ km이며 공사 구간에서는 시속 $9$ km, 나머지에서는 시속 $18$ km로 달린다. 나의 경로는 $27$ km이며 시속 $18$ km로 달리고 도중에 $5$분 쉰다. 가가 나보다 $3$분 이상 $9$분 이하만큼 일찍 도착했다. 공사 구간의 길이가 자연수 km일 때, 가능한 길이를 모두 더하면 몇 km인가?",
    answer: 5,
    distractors: [2, 3, 4, 9],
    solution: tex`나는 달리는 데 $90$분이 걸리고 $5$분 쉬므로 출발 후 $95$분에 도착한다. 공사 구간이 $x$ km이면 가의 소요 시간은 $60[x/9+(24-x)/18]=80+10x/3$분이다. 가가 $86$분 이상 $92$분 이하에 도착해야 하므로 $6\le10x/3\le12$이다. 따라서 가능한 자연수 $x$는 $2,3$이고 그 합은 $5$이다.`,
    solve(stem) {
      const [
        aDistance,
        reduced,
        normal,
        bDistance,
        other,
        rest,
        minLead,
        maxLead,
      ] = readNumbers(
        stem,
        /경로는 \$(\d+)\$ km.*시속 \$(\d+)\$ km, 나머지에서는 시속 \$(\d+)\$ km.*경로는 \$(\d+)\$ km.*시속 \$(\d+)\$ km.*\$(\d+)\$분 쉰다.*\$(\d+)\$분 이상 \$(\d+)\$분 이하/,
      );
      let sum = 0;
      for (let slowDistance = 1; slowDistance <= aDistance; slowDistance++) {
        const clearDistance = aDistance - slowDistance;
        const scale = reduced * normal * other;
        const difference =
          60 * bDistance * reduced * normal +
          rest * scale -
          60 * slowDistance * normal * other -
          60 * clearDistance * reduced * other;
        if (difference >= minLead * scale && difference <= maxLead * scale)
          sum += slowDistance;
      }
      return sum;
    },
  }),
];
