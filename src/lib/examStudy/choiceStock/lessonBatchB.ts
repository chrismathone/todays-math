import { readNumbers } from "../families/multipleChoice/shared";
import { construction } from "./constructions";

export const LESSON_BATCH_B = [
  construction({
    key: "fixed-book-block-and-endpoint",
    title: "연속한 책을 한 덩어리로 보고 양끝 조건과 순서 적용",
    grade: "중2",
    section: "여러 가지 경우의 수",
    difficulty: "심화하",
    basis:
      "지정된 두 책을 한 묶음으로 줄인 뒤 양끝 선택과 상대적 순서를 각각 제한한다.",
    stem: "서로 다른 책 $A,B,C,D,E$를 책꽂이에 한 줄로 세운다. $C$는 $D$의 바로 오른쪽에 있고, $A$는 $B$보다 왼쪽에 있다. $E$가 맨 왼쪽이나 맨 오른쪽일 때 가능한 배열은 몇 가지인가?",
    answer: 6,
    distractors: [3, 8, 12, 24],
    solution:
      "$DC$를 한 덩어리로 본다. $E$의 자리는 양끝 중 하나로 $2$가지이다. 나머지 세 자리 중 $DC$의 자리를 고르는 방법은 $3$가지이고, 남은 두 자리는 $A,B$ 순으로 정해진다. 따라서 $2\\times3=6$가지이다.",
    solve(stem) {
      if (
        !stem.includes("$C$는 $D$의 바로 오른쪽") ||
        !stem.includes("$A$는 $B$보다 왼쪽")
      )
        return NaN;
      const order = (letters: string): string[] =>
        letters.length === 0
          ? [""]
          : [...letters].flatMap((letter) =>
              order(letters.replace(letter, "")).map((tail) => letter + tail),
            );
      return order("ABCDE").filter(
        (s) =>
          s.includes("DC") &&
          s.indexOf("A") < s.indexOf("B") &&
          (s.startsWith("E") || s.endsWith("E")),
      ).length;
    },
  }),
  construction({
    key: "similar-containers-with-preexisting-fill",
    title: "닮은 용기의 부피비와 이미 든 물을 함께 계산",
    grade: "중2",
    section: "닮은 도형의 넓이의 비와 부피의 비",
    difficulty: "심화하",
    basis:
      "길이의 비를 세제곱하여 부피를 비교하고 큰 용기에 이미 들어 있던 양을 반영한다.",
    stem: "내부 모양이 닮은 두 용기에서 작은 용기와 큰 용기의 대응하는 길이의 비는 $2:3$이다. 큰 용기의 용량은 $540$ mL이며 처음에 용량의 $1/3$만큼 물이 들어 있다. 작은 용기에 물을 가득 채워 큰 용기에 붓는 일을 두 번 했다. 큰 용기에 더 넣을 수 있는 물은 몇 mL인가?",
    answer: 40,
    distractors: [20, 160, 180, 360],
    solution:
      "길이의 비가 $2:3$이므로 용량의 비는 $8:27$이다. 작은 용기의 용량은 $540\\times8/27=160$ mL이다. 큰 용기에 처음 $180$ mL가 있었고 $320$ mL를 더 부었으므로, 더 넣을 수 있는 양은 $540-500=40$ mL이다.",
    solve(stem) {
      const [a, b, capacity, p, q] = readNumbers(
        stem,
        /비는 \$(\d+):(\d+)\$.*용량은 \$(\d+)\$.*용량의 \$(\d+)\/(\d+)\$/,
      );
      const largeVolumeUnits = b ** 3;
      const remainingUnits = (largeVolumeUnits * (q - p)) / q - 2 * a ** 3;
      return (remainingUnits * capacity) / largeVolumeUnits;
    },
  }),
  construction({
    key: "signs-of-linear-readings-on-either-side",
    title: "같은 직선에서 두 입력의 함숫값 부호 대조",
    grade: "중2",
    section: "일차함수의 그래프의 성질",
    difficulty: "심화하",
    basis:
      "감소하는 직선의 영점을 구해 두 입력이 영점의 서로 다른 쪽에 있는 조건을 구한다.",
    stem: "일차함수 $f(x)$가 $f(2)=5$, $f(5)=-4$를 만족한다. $f(n-1)$과 $f(n+1)$의 부호가 서로 다른 모든 정수 $n$의 합은?",
    answer: 7,
    distractors: [3, 4, 6, 9],
    solution:
      "기울기는 $(-4-5)/(5-2)=-3$이므로 $f(x)=-3x+11$이다. 영점은 $11/3$이고 두 함숫값의 부호가 다르려면 $n-1<11/3<n+1$이다. 이를 만족하는 정수는 $3,4$이므로 합은 $7$이다.",
    solve(stem) {
      const [x1, y1, x2, y2, left, right] = readNumbers(
        stem,
        /f\((\d+)\)=(-?\d+).*f\((\d+)\)=(-?\d+).*f\(n-(\d+)\).*f\(n\+(\d+)\)/,
      );
      if (y1 * y2 >= 0) return NaN;
      const evaluate = (x: number) => (x2 - x) * y1 + (x - x1) * y2;
      let sum = 0;
      for (let n = x1 - right; n <= x2 + left; n++) {
        if (evaluate(n - left) * evaluate(n + right) < 0) sum += n;
      }
      return sum;
    },
  }),
  construction({
    key: "rhombus-half-diagonal-sum-and-area",
    title: "대각선의 합과 한 조각의 넓이로 긴 대각선 정하기",
    grade: "중2",
    section: "직사각형, 마름모, 정사각형",
    difficulty: "심화하",
    basis:
      "마름모의 두 대각선이 서로 수직이등분하는 성질을 이용해 반대각선의 합과 곱을 구한다.",
    stem: "마름모의 두 대각선 길이는 모두 짝수이고 길이의 합은 $28$이다. 대각선 두 개로 나뉜 네 삼각형 중 하나의 넓이는 $24$이다. 더 긴 대각선의 길이는?",
    answer: 16,
    distractors: [8, 12, 14, 20],
    solution:
      "마름모의 대각선은 서로 수직이등분하므로 작은 삼각형의 직각을 끼는 두 변은 각각 대각선의 절반이다. 이 두 길이의 합은 $14$이고 곱은 $48$이다. 자연수인 두 길이를 찾으면 $6,8$이므로 긴 대각선은 $16$이다.",
    solve(stem) {
      const [sum, area] = readNumbers(
        stem,
        /길이의 합은 \$(\d+)\$.*넓이는 \$(\d+)\$/,
      );
      for (let long = sum - 2; long > sum / 2; long -= 2) {
        const short = sum - long;
        if (long * short === 8 * area) return long;
      }
      return NaN;
    },
  }),
  construction({
    key: "two-sided-inequality-with-reversed-sign",
    title: "상수항을 옮기고 음수 계수로 나눈 정수 범위",
    grade: "중2",
    section: "일차부등식의 풀이",
    difficulty: "심화하",
    basis:
      "하한과 상한이 하나씩 열린 범위에서 음수로 나눌 때 부등호 방향과 끝점 포함을 함께 판단한다.",
    stem: "$-5<7-3x\\le10$을 만족하는 모든 정수 $x$의 합은?",
    answer: 5,
    distractors: [4, 6, 9, -5],
    solution:
      "각 변에서 $7$을 빼면 $-12<-3x\\le3$이다. 모두 $-3$으로 나누면 부등호 방향이 바뀌어 $-1\\le x<4$이다. 따라서 $-1+0+1+2+3=5$이다.",
    solve(stem) {
      const [lo, value, slope, hi] = readNumbers(
        stem,
        /\$(-?\d+)<(\d+)-(\d+)x\\le(\d+)\$/,
      );
      let sum = 0;
      const bound = Math.abs(lo) + Math.abs(hi) + value;
      for (let x = -bound; x <= bound; x++) {
        const expression = value - slope * x;
        if (lo < expression && expression <= hi) sum += x;
      }
      return sum;
    },
  }),
  construction({
    key: "coefficient-from-difference-of-two-quadratic-roots",
    title: "두 근 사이의 차로 근의 공식의 근호 복원",
    grade: "중3",
    section: "이차방정식의 근의 공식과 응용",
    difficulty: "심화하",
    basis: "근의 공식에서 두 근의 차가 근호 부분에 의해 정해짐을 이용한다.",
    stem: "이차방정식 $2x^2+8x+a=0$의 서로 다른 두 실근에서 큰 근에서 작은 근을 뺀 값은 $2\\sqrt3$이다. $a$의 값은?",
    answer: 2,
    distractors: [-2, 4, 6, 8],
    solution:
      "근의 공식으로 두 근은 $(-8\\pm\\sqrt{64-8a})/4$이다. 두 근의 차는 $\\sqrt{64-8a}/2$이다. 이 값이 $2\\sqrt3$이므로 $64-8a=48$이고 $a=2$이다.",
    solve(stem) {
      const [p, q, k, radicand] = readNumbers(
        stem,
        /\$(\d+)x\^2\+(\d+)x\+a=0.*값은 \$(\d+)\\sqrt\{?(\d+)\}?/,
      );
      // Complete the square: the two roots lie symmetrically about -q/(2p).
      const halfGapSquared = (k ** 2 * radicand) / 4;
      const rootCenter = -q / (2 * p);
      return p * (rootCenter ** 2 - halfGapSquared);
    },
  }),
  construction({
    key: "factor-pair-with-a-larger-positive-root",
    title: "반대 부호인 두 근의 크기 차로 일차항 계수 결정",
    grade: "중3",
    section: "이차방정식의 풀이",
    difficulty: "심화하",
    basis:
      "정수 인수의 크기와 부호를 구분해 곱과 크기 차를 동시에 맞춘 뒤 일차항을 찾는다.",
    stem: "$x^2+ax-45=0$의 두 해는 정수이다. 양수인 해의 절댓값이 음수인 해의 절댓값보다 $4$만큼 클 때, $a$의 값은?",
    answer: -4,
    distractors: [4, -14, 14, -45],
    solution:
      "두 해를 $p,-q$라 하면 $p,q$는 자연수이고 $pq=45$, $p-q=4$이다. $45$의 인수 짝으로 확인하면 $p=9,q=5$이다. $(x-9)(x+5)=x^2-4x-45$이므로 $a=-4$이다.",
    solve(stem) {
      const [product, difference] = readNumbers(
        stem,
        /x\^2\+ax-(\d+)=0.*보다 \$(\d+)\$만큼 클/,
      );
      for (let q = 1; q <= product; q++) {
        const p = q + difference;
        if (p * q === product) return -p + q;
      }
      return NaN;
    },
  }),
  construction({
    key: "signed-square-roots-with-an-upper-bound",
    title: "합의 제곱에서 부호를 갈라 낸 뒤 남은 제곱 계산",
    grade: "중3",
    section: "제곱근의 뜻과 성질",
    difficulty: "심화하",
    basis:
      "제곱으로 주어진 두 수의 부호 가능성을 나누고 미지수의 범위로 하나를 고른다.",
    stem: "$a<0$, $b>0$, $a^2=49$, $(a+b)^2=25$이고 $b<3$이다. $b^2$의 값은?",
    answer: 4,
    distractors: [2, 25, 49, 144],
    solution:
      "$a$가 음수이므로 $a=-7$이다. $a+b$는 $5$ 또는 $-5$이므로 $b$는 각각 $12$ 또는 $2$이다. $0<b<3$인 것은 $2$이므로 $b^2=4$이다.",
    solve(stem) {
      const [aa, sumSquared, upper] = readNumbers(
        stem,
        /a\^2=(\d+).*\(a\+b\)\^2=(\d+).*b<(\d+)/,
      );
      const values = [Math.sqrt(sumSquared), -Math.sqrt(sumSquared)]
        .map((sum) => sum + Math.sqrt(aa))
        .filter((b) => 0 < b && b < upper);
      return values.length === 1 ? values[0] ** 2 : NaN;
    },
  }),
  construction({
    key: "scatter-compare-group-averages-after-revision",
    title: "정정한 자료점을 두 집단 평균의 관계로 복원",
    grade: "중3",
    section: "산점도와 상관관계",
    difficulty: "심화하",
    basis:
      "가로좌표로 집단을 나눈 뒤 세로좌표의 평균을 만들고 한 점의 수정값을 복원한다.",
    stem: "산점도에 $(1,4),(2,7),(3,10),(4,5),(5,8),(6,t)$가 있다. 가로좌표가 $4$ 이상인 집단의 세로좌표 평균은 나머지 집단보다 $2$만큼 높다. $t$의 값은?",
    answer: 14,
    distractors: [7, 8, 11, 27],
    solution:
      "가로좌표가 $4$보다 작은 집단의 세로좌표 평균은 $(4+7+10)/3=7$이다. 나머지 집단의 평균은 $9$이고 점이 세 개이므로 세로좌표 합은 $27$이다. $5+8+t=27$에서 $t=14$이다.",
    solve(stem) {
      const [x1, y1, x2, y2, x3, y3, x4, y4, x5, y5, x6, cut, difference] =
        readNumbers(
          stem,
          /\((\d+),(\d+)\),\((\d+),(\d+)\),\((\d+),(\d+)\),\((\d+),(\d+)\),\((\d+),(\d+)\),\((\d+),t\).*가로좌표가 \$(\d+)\$ 이상.*\$(\d+)\$만큼 높다/,
        );
      const points = [
        [x1, y1],
        [x2, y2],
        [x3, y3],
        [x4, y4],
        [x5, y5],
      ];
      if (x6 < cut) return NaN;
      const low = points.filter(([x]) => x < cut);
      const high = points.filter(([x]) => x >= cut);
      const sum = (group: number[][]) =>
        group.reduce((total, [, y]) => total + y, 0);
      return (
        (sum(low) / low.length + difference) * (high.length + 1) - sum(high)
      );
    },
  }),
  construction({
    key: "two-tangents-of-complementary-angles",
    title: "밑변과 높이를 바꿔 보는 두 예각의 탄젠트 합",
    grade: "중3",
    section: "삼각비의 값",
    difficulty: "심화하",
    basis:
      "같은 직각삼각형의 두 예각에서 맞은편 변과 이웃한 변의 역할을 바꾸어 계산한다.",
    stem: "한 직각삼각형에서 직각을 끼는 두 변의 길이가 $5$와 $12$이다. 두 예각을 각각 $A$, $B$라 하자. $\\tan A+\\tan B=\\dfrac{k}{60}$일 때 $k$의 값은?",
    answer: 169,
    distractors: [119, 120, 144, 180],
    solution:
      "예각 하나에서는 탄젠트가 $5/12$, 다른 예각에서는 $12/5$이다. 분모를 $60$으로 통일하면 두 탄젠트의 합은 $(25+144)/60=169/60$이다.",
    solve(stem) {
      const [a, b, scale] = readNumbers(
        stem,
        /길이가 \$(\d+)\$와 \$(\d+)\$.*dfrac\{k\}\{(\d+)\}/,
      );
      return (scale * (a ** 2 + b ** 2)) / (a * b);
    },
  }),
];
