import { readNumbers } from "../families/multipleChoice/shared";
import { construction } from "./constructions";

export const EXTENSION_MIDDLE = [
  construction({
    key: "histogram-transfer-uses-original-frequencies",
    title: "히스토그램의 두 막대 사이에 자료를 옮기기 전 도수 복원",
    grade: "중1",
    section: "히스토그램",
    difficulty: "심화중",
    basis:
      "누적 도수로 안쪽 두 계급의 합을 정한 뒤 이동 후의 비를 이동 전 도수에 적용한다.",
    stem: "기록 $50$개를 히스토그램으로 나타냈다. 계급은 $0$ 이상 $10$ 미만부터 너비가 $10$씩인 네 계급이고 막대 높이는 도수이다. $10$ 이상인 기록이 $39$개, $30$ 이상인 기록이 $9$개이다. 셋째 계급에 있던 기록 $4$개를 둘째 계급으로 옮긴 후 둘째 계급의 도수가 셋째 계급의 도수의 $2$배가 되었다. 옮기기 전 $20$ 이상인 기록은 몇 개인가?",
    answer: 23,
    distractors: [19, 21, 25, 30],
    solution:
      "$10$ 이상 $30$ 미만인 둘째·셋째 계급의 도수 합은 $39-9=30$이다. 옮긴 뒤에도 합은 같으므로 두 도수는 각각 $20,10$이다. 옮기기 전 셋째는 $10+4=14$개이며, $20$ 이상은 셋째와 넷째의 합인 $14+9=23$개이다.",
    solve(stem) {
      const [atLeast10, atLeast30, moved, ratio] = readNumbers(
        stem,
        /10\$ 이상인 기록이 \$(\d+)\$개, \$30\$ 이상인 기록이 \$(\d+)\$개.*기록 \$(\d+)\$개를.*도수의 \$(\d+)\$배/,
      );
      const middle = atLeast10 - atLeast30;
      for (let third = moved; third <= middle; third++)
        if (middle - third + moved === ratio * (third - moved))
          return third + atLeast30;
      return NaN;
    },
  }),
  construction({
    key: "mixture-concentration-from-used-and-leftover-portions",
    title: "먼저 섞은 소금물과 남은 소금물의 농도로 원래 농도 비교",
    grade: "중2",
    section: "연립방정식의 활용(농도, 비율, 합금)",
    difficulty: "심화중",
    basis:
      "혼합 전후 양이 달라진 두 용액을 구분하고, 소금의 양이 보존되는 두 식을 세운다.",
    stem: "가 통에 소금물 $200$ g, 나 통에 소금물 $300$ g이 있다. 각 통에서 $100$ g씩 꺼내 섞었더니 농도가 $9$%였다. 이후 두 통에 남은 소금물을 모두 섞었더니 농도가 $8$%였다. 원래 가와 나의 농도 차는 몇 %p인가?",
    answer: 6,
    distractors: [1, 3, 9, 12],
    solution:
      "원래 각 통의 소금물 $100$ g에 든 소금 양을 $x,y$ g이라 하면 첫 혼합에서 $x+y=18$이다. 남은 양은 가 $100$ g, 나 $200$ g이고 두 번째 혼합의 소금은 $300\\times0.08=24$ g이므로 $x+2y=24$이다. 따라서 $y=6$, $x=12$이고 농도 차는 $6$%p이다.",
    solve(stem) {
      const [first, second, used, initialPercent, restPercent] = readNumbers(
        stem,
        /소금물 \$(\d+)\$ g.*소금물 \$(\d+)\$ g.*\$(\d+)\$ g씩.*농도가 \$(\d+)\$%.*농도가 \$(\d+)\$%/,
      );
      const totalSalt =
        2 * used * (initialPercent - restPercent) +
        (first + second) * restPercent;
      const sumPercent = 2 * initialPercent;
      const b = (totalSalt - first * sumPercent) / (second - first);
      return Math.abs(sumPercent - 2 * b);
    },
  }),
  construction({
    key: "centroid-vertex-and-midpoint-distance-across-two-medians",
    title: "두 중선의 길이 합과 무게중심 거리 합을 함께 사용",
    grade: "중2",
    section: "삼각형의 무게중심",
    difficulty: "심화중",
    basis:
      "꼭짓점에서 무게중심까지와 무게중심에서 중점까지의 비율이 다름을 각 중선에 적용한다.",
    stem: "삼각형 $ABC$의 무게중심은 $G$, 변 $BC$와 $CA$의 중점은 각각 $M,N$이다. $AM+BN=39$, $AG+GN=20$일 때, $BG-GM$은?",
    answer: 5,
    distractors: [1, 6, 7, 12],
    solution:
      "$AG=2AM/3$, $GN=BN/3$이므로 $2AM+BN=60$이다. $AM+BN=39$를 빼면 $AM=21$이고 $BN=18$이다. 따라서 $BG=2\\times18/3=12$, $GM=21/3=7$이므로 차는 $5$이다.",
    solve(stem) {
      const [total, partial] = readNumbers(stem, /AM\+BN=(\d+).*AG\+GN=(\d+)/);
      const am = 3 * partial - total;
      const bn = total - am;
      return (2 * bn - am) / 3;
    },
  }),
  construction({
    key: "scatter-correction-changes-pair-order",
    title: "산점도 세로좌표 두 개를 바로잡았을 때 증가하는 짝 수",
    grade: "중3",
    section: "산점도와 상관관계",
    difficulty: "심화중",
    basis:
      "가로좌표 순서는 그대로 두고, 정정 전후 세로좌표의 순서가 같은 자료 쌍을 비교한다.",
    stem: "산점도에 $(1,1),(2,5),(3,4),(4,3),(5,2)$가 있다. 가로좌표가 더 큰 점의 세로좌표도 더 큰 두 점의 짝을 증가하는 짝이라고 하자. 가로좌표가 $2$인 점과 $5$인 점의 세로좌표가 서로 바뀌어 있었다면, 바로잡은 뒤 증가하는 짝은 몇 개 늘어나는가?",
    answer: 5,
    distractors: [4, 6, 8, 9],
    solution:
      "정정 전의 세로좌표 배열은 $1,5,4,3,2$이므로 첫 점을 포함한 네 쌍만 증가한다. 정정 후는 $1,2,4,3,5$이다. 첫 점에서 시작하는 증가 짝 네 개와 둘째에서 시작하는 세 개, 셋째 및 넷째에서 마지막 점으로 이어지는 한 개씩을 세면 $9$개이다. 따라서 $5$개 늘었다.",
    solve(stem) {
      const [y1, y2, y3, y4, y5, a, b] = readNumbers(
        stem,
        /\(1,(\d+)\),\(2,(\d+)\),\(3,(\d+)\),\(4,(\d+)\),\(5,(\d+)\).*가로좌표가 \$(\d+)\$인 점과 \$(\d+)\$인 점/,
      );
      const before = [y1, y2, y3, y4, y5];
      const after = [...before];
      [after[a - 1], after[b - 1]] = [after[b - 1], after[a - 1]];
      const inversions = (values: number[]) =>
        values.reduce(
          (sum, y, i) =>
            sum + values.slice(i + 1).filter((later) => later < y).length,
          0,
        );
      return inversions(before) - inversions(after);
    },
  }),
  construction({
    key: "uphill-and-downhill-trigonometric-grades",
    title: "오르막과 내리막을 이은 길에서 오른 높이만 구하기",
    grade: "중3",
    section: "삼각비의 활용",
    difficulty: "심화중",
    basis:
      "두 구간의 탄젠트를 수평 거리와 높이 변화로 해석하고 방향이 다른 변화를 구분한다.",
    stem: "한 길을 따라 먼저 일정한 각도로 올라가고, 이어 다른 일정한 각도로 내려갔다. 수평면에 대한 오르막 각의 탄젠트는 $1/2$, 내리막 각의 탄젠트는 $1/3$이다. 두 구간의 수평 거리 합은 $104$ m이고 도착 높이는 출발 높이보다 $7$ m 높다. 오르막에서 올라간 높이는 몇 m인가?",
    answer: 25,
    distractors: [7, 18, 32, 52],
    solution:
      "오르막의 수평 거리를 $x$ m라 하면 다른 구간은 $104-x$ m이다. 두 높이 변화의 차가 $7$ m이므로 $x/2-(104-x)/3=7$이다. 이를 풀면 $5x=250$, $x=50$이고 올라간 높이는 $25$ m이다.",
    solve(stem) {
      const [a, b, c, d, total, net] = readNumbers(
        stem,
        /탄젠트는 \$(\d+)\/(\d+)\$.*탄젠트는 \$(\d+)\/(\d+)\$.*합은 \$(\d+)\$ m.*\$(\d+)\$ m 높다/,
      );
      // Begin with descent height h. The ascent height is then h + net.
      const descent = (total - (net * b) / a) / (b / a + d / c);
      return descent + net;
    },
  }),
  construction({
    key: "cross-sections-frequency-maximum-before-after",
    title: "계급별 합이 고정일 때 수정한 도수의 최댓값",
    grade: "중1",
    section: "도수분포표",
    difficulty: "심화중",
    basis:
      "두 계급의 합과 수정 후 순서 조건에서 가능한 원래 도수의 상한을 찾는다.",
    stem: "세 계급이 있는 도수분포표에서 첫째와 둘째 도수의 합이 $21$이고 셋째 도수는 $8$이다. 둘째에 기록되어 있던 자료 $3$개를 첫째로 옮겼더니 세 도수가 모두 다르고 셋째가 가장 작아졌다. 옮기기 전 둘째 도수의 최댓값은?",
    answer: 15,
    distractors: [12, 13, 14, 16],
    solution:
      "옮긴 뒤 첫째와 둘째 도수의 합은 $21$이다. 둘 다 $8$보다 커야 하므로 옮긴 뒤 둘째의 최댓값은 $21-9=12$이다. 이때 첫째는 $9$이고 세 도수는 서로 다르다. 옮기기 전 둘째 도수의 최댓값은 $12+3=15$이다.",
    solve(stem) {
      const [sum, third, moved] = readNumbers(
        stem,
        /합이 \$(\d+)\$이고 셋째 도수는 \$(\d+)\$.*자료 \$(\d+)\$개를/,
      );
      let best = -Infinity;
      for (let second = moved; second <= sum; second++) {
        const values = [sum - second + moved, second - moved, third];
        if (new Set(values).size === 3 && third === Math.min(...values))
          best = second;
      }
      return best;
    },
  }),
];
