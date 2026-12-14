import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const REGISTRATION_CONSTRUCTIONS = [
  construction({
    key: "parabola-output-band-after-scale-recovery",
    title: "포물선의 한 점에서 계수를 정하고 함숫값 범위 합산",
    grade: "중3",
    section: "이차함수와 그래프",
    difficulty: "심화하",
    basis:
      "그래프 위의 점으로 계수를 정하고, 높이 범위의 두 경계를 서로 다르게 적용한다.",
    stem: "이차함수 $f(x)=a(x-2)^2-4$의 그래프가 점 $(5,23)$을 지난다. $-1\\le f(x)<23$을 만족하는 모든 정수 $x$에서의 함숫값을 더하면? (서로 다른 $x$의 함숫값이 같아도 각각 더한다.)",
    answer: 14,
    distractors: [7, 16, 10, 60],
    solution:
      "$f(5)=23$에서 $9a=27$이므로 $a=3$이다. 범위 조건을 정리하면 $1\\le(x-2)^2<9$이다. 정수 $x-2$는 $-2,-1,1,2$이고, 이에 대응하는 함숫값은 $8,-1,-1,8$이다. 모두 더하면 $14$이다.",
    solve(stem) {
      const [center, shift, px, py, lower, upper] = readNumbers(
        stem,
        /x-(\d+)\)\^2-(\d+).*점 \$\((\d+),(\d+)\).*\$(-?\d+)\\le f\(x\)<(\d+)/,
      );
      const a = (py + shift) / (px - center) ** 2;
      if (a <= 0) return NaN;
      const f = (x: number) => a * (x - center) ** 2 - shift;
      let sum = 0;
      for (let x = center; f(x) < upper; x++) {
        if (f(x) >= lower) sum += f(x) * (x === center ? 1 : 2);
      }
      return sum;
    },
  }),
  construction({
    key: "proportional-machines-with-discarded-units",
    title: "정비례 생산량에서 먼저 만든 수와 제외한 수 대조",
    grade: "중1",
    section: "정비례 관계 y=ax의 그래프",
    difficulty: "심화하",
    basis:
      "두 정비례식의 비례상수를 구하고 시작 시각 차와 제외된 생산량을 따로 반영한다.",
    stem: "두 기계 가와 나가 만든 부품 수는 각 기계의 작동 시간에 정비례한다. 가는 $5$분에 $20$개를, 나는 $7$분에 $21$개를 만든다. 나를 가보다 $6$분 먼저 켜고, 나가 만든 부품 중 $8$개는 집계에서 뺀다. 가가 만든 수와 나의 집계에 남은 수가 같아질 때, 가가 만든 부품은 몇 개인가?",
    answer: 40,
    distractors: [10, 30, 48, 72],
    solution:
      "가는 분당 $20\\div5=4$개를 만들고, 나는 분당 $21\\div7=3$개를 만든다. 가를 켠 순간에 나의 집계에는 $3\\times6-8=10$개가 있다. 이후 가는 분마다 그 차를 $4-3=1$개씩 좁히므로 $10$분 뒤 같아진다. 가가 만든 수는 $40$개이다.",
    solve(stem) {
      const [timeA, countA, timeB, countB, lead, discard] = readNumbers(
        stem,
        /가는 \$(\d+)\$분에 \$(\d+)\$개를, 나는 \$(\d+)\$분에 \$(\d+)\$개.*\$(\d+)\$분 먼저.*\$(\d+)\$개는 집계에서 뺀다/,
      );
      const a = countA / timeA;
      const b = countB / timeB;
      const time = (b * lead - discard) / (a - b);
      return time >= 0 ? a * time : NaN;
    },
  }),
  construction({
    key: "polygon-interior-angles-after-corner-cut",
    title: "정다각형에서 꼭짓점을 잘라 생긴 두 내각",
    grade: "중1",
    section: "다각형의 내각과 외각",
    difficulty: "심화하",
    basis:
      "잘라낸 꼭짓점 하나가 두 개로 바뀔 때 내각 합의 증가분과 두 새 내각의 차를 연결한다.",
    choiceUnit: "^\\circ",
    stem: "정육각형의 한 꼭짓점에 닿는 두 변의 내부에 점을 하나씩 찍는다. 두 점을 잇는 선분으로 그 꼭짓점 쪽 삼각형을 잘라 냈다. 남은 다각형에서 새로 생긴 두 내각의 크기의 차가 $20^\\circ$일 때, 두 새 내각 중 큰 각의 크기는?",
    answer: 160,
    distractors: [140, 150, 130, 170],
    solution:
      "꼭짓점 하나가 없어지고 두 개가 생겨 칠각형이 되므로 내각의 합은 $180^\\circ$ 늘어난다. 없어지는 내각은 정육각형의 한 내각인 $120^\\circ$이므로 새 내각 두 개의 합은 $300^\\circ$이다. 차가 $20^\\circ$이므로 큰 내각은 $(300^\\circ+20^\\circ)\\div2=160^\\circ$이다.",
    solve(stem) {
      const [gap] = readNumbers(stem, /차가 \$(\d+)\^\\circ/);
      if (!stem.includes("정육각형")) return NaN;
      // The two new angles supplement the two base angles of the removed triangle.
      const baseSum = 360 / 6;
      return 180 - (baseSum - gap) / 2;
    },
  }),
  construction({
    key: "complementary-repeating-decimals-reduce",
    title: "순환하는 두 소수의 합으로 빈 숫자를 찾고 기약분수 구하기",
    grade: "중2",
    section: "순환소수의 분수 표현",
    difficulty: "심화하",
    basis:
      "순환하지 않는 자리와 두 자리 순환마디를 구분해 두 빈 숫자를 결정한다.",
    stem: "$a,b$는 각각 $0$부터 $9$까지의 숫자이고, $0.1\\overline{a7}+0.2\\overline{4b}=0.4$이다. $0.1\\overline{a7}$을 기약분수로 나타냈을 때 분자와 분모의 합은?",
    answer: 191,
    distractors: [57, 26, 165, 1146],
    solution:
      "양변을 $10$배 하면 $1.\\overline{a7}+2.\\overline{4b}=4$이다. 순환하는 소수 부분의 합은 $1$이므로 순환마디를 분수로 바꾸면 $(10a+7+40+b)/99=1$이다. 따라서 $10a+b=52$이고 $a=5$, $b=2$이다. $0.1\\overline{57}$은 $(157-1)/990=26/165$이므로 분자와 분모의 합은 $191$이다.",
    solve(stem) {
      const [first, second, target] = readNumbers(
        stem,
        /0\.(\d)\\overline\{a7\}\+0\.(\d)\\overline\{4b\}=0\.(\d)/,
      );
      const n = 990;
      const matches = [];
      for (let a = 0; a < 10; a++) {
        const firstNumerator = 99 * first + 10 * a + 7;
        for (let b = 0; b < 10; b++) {
          if (firstNumerator + 99 * second + 40 + b !== 99 * target) continue;
          let divisor = firstNumerator;
          while (firstNumerator % divisor !== 0 || n % divisor !== 0) divisor--;
          matches.push((firstNumerator + n) / divisor);
        }
      }
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
  construction({
    key: "unknown-observation-with-mean-equal-to-median",
    title: "새 자료의 순서에 따라 평균과 중앙값이 같아지는 값",
    grade: "중1",
    section: "대푯값",
    difficulty: "심화하",
    basis:
      "새 자료의 순서에 따라 중앙값이 달라지는 세 경우를 구분하고 각 경우의 평균과 비교한다.",
    stem: "네 자료 $2,8,10,16$에 정수 자료 $x$를 하나 추가한다. 새 다섯 자료의 평균과 중앙값이 같아지는 모든 $x$의 합은?",
    answer: 27,
    distractors: [9, 18, 13, 23],
    solution:
      "새 평균은 $(36+x)/5$이다. $x$가 $8$ 이하이면 중앙값은 $8$이라서 $x=4$이다. $8<x<10$이면 중앙값은 $x$라서 $(36+x)/5=x$에서 $x=9$이다. $x$가 $10$ 이상이면 중앙값은 $10$이라서 $x=14$이다. 세 값은 해당하는 범위에 들어가므로 합은 $4+9+14=27$이다.",
    solve(stem) {
      const values = readNumbers(
        stem,
        /네 자료 \$(\d+),(\d+),(\d+),(\d+)\$/,
      ).sort((a, b) => a - b);
      const sum = values.reduce((total, value) => total + value, 0);
      // The median of five observations stays between the two middle givens.
      let total = 0;
      for (let x = 5 * values[1] - sum; x <= 5 * values[2] - sum; x++) {
        const sorted = [...values, x].sort((a, b) => a - b);
        if (5 * sorted[2] === sum + x) total += x;
      }
      return total;
    },
  }),
  construction({
    key: "compass-intersections-before-moving-a-center",
    title: "중심 사이 간격을 바꿨을 때 두 교점이 사라지는 컴퍼스 벌림",
    grade: "중1",
    section: "작도",
    difficulty: "심화하",
    basis:
      "컴퍼스 벌림을 유지한 두 작도에서 두 교점 조건과 교점이 없는 조건을 동시에 만족시킨다.",
    stem: "반지름이 각각 $r$, $r+2$인 두 원을 컴퍼스로 작도한다. 중심 사이 거리를 $10$으로 하면 두 원이 두 점에서 만나고, 반지름은 그대로 두고 중심 사이 거리를 $16$으로 바꾸면 두 원은 만나지 않는다. 가능한 자연수 $r$을 모두 더하면?",
    answer: 11,
    distractors: [2, 9, 13, 18],
    solution:
      "두 반지름의 차는 $2$이다. 중심 사이 거리 $10$은 차보다 크므로, 두 점에서 만나려면 반지름의 합 $2r+2$가 $10$보다 커야 한다. 중심 사이 거리 $16$도 차보다 크므로, 만나지 않으려면 반지름의 합은 $16$보다 작아야 한다. 따라서 $10<2r+2<16$에서 $r=5,6$이고 합은 $11$이다.",
    solve(stem) {
      const [offset, first, second] = readNumbers(
        stem,
        /r\+(\d+)\$인.*거리를 \$(\d+)\$으로.*거리를 \$(\d+)\$으로/,
      );
      if (offset >= first || first >= second) return NaN;
      let sum = 0;
      for (let r = 1; r <= second; r++) {
        const triangleCanBeBuilt = (d: number) =>
          [r, r + offset, d].every((side) => 2 * side < 2 * r + offset + d);
        if (
          triangleCanBeBuilt(first) &&
          !triangleCanBeBuilt(second) &&
          2 * r + offset !== second
        )
          sum += r;
      }
      return sum;
    },
  }),
  construction({
    key: "two-radical-comparisons-bound-an-integer",
    title: "두 무리수 비교에서 공통 정수 범위 찾기",
    grade: "중3",
    section: "무리수와 실수",
    difficulty: "심화하",
    basis:
      "같은 근호끼리 정리한 뒤 두 부등식이 공통으로 허용하는 정수를 골라 낸다.",
    stem: "$\\sqrt{50}<a+\\sqrt2<\\sqrt{98}$이고 $a-\\sqrt2<\\sqrt{32}$이다. 두 조건을 모두 만족하는 정수 $a$를 더하면?",
    answer: 13,
    distractors: [6, 7, 15, 21],
    solution:
      "첫 부등식을 정리하면 $4\\sqrt2<a<6\\sqrt2$이고, 두 번째 부등식은 $a<5\\sqrt2$이다. 따라서 $4\\sqrt2<a<5\\sqrt2$이다. $25<32<36$이고 $49<50<64$이므로 하한은 $5$와 $6$ 사이, 상한은 $7$과 $8$ 사이에 있다. 가능한 정수는 $6,7$이고 합은 $13$이다.",
    solve(stem) {
      const [lo, firstRoot, hi, secondRoot, ceiling] = readNumbers(
        stem,
        /sqrt\{(\d+)\}<a\+\\sqrt\{?(\d+)\}?<\\sqrt\{(\d+)\}.*a-\\sqrt\{?(\d+)\}?<\\sqrt\{(\d+)\}/,
      );
      let sum = 0;
      for (let a = -hi; a <= hi; a++) {
        const plus = a + Math.sqrt(firstRoot);
        const minus = a - Math.sqrt(secondRoot);
        if (
          Math.sqrt(lo) < plus &&
          plus < Math.sqrt(hi) &&
          minus < Math.sqrt(ceiling)
        )
          sum += a;
      }
      return sum;
    },
  }),
  construction({
    key: "prime-exponents-square-and-cube-quotients",
    title: "같은 수를 나눈 두 몫이 제곱수와 세제곱수가 되는 조건",
    grade: "중1",
    section: "소인수분해",
    difficulty: "심화하",
    basis:
      "나누는 수에 따라 달라지는 소인수 지수에 짝수 조건과 3의 배수 조건을 함께 적용한다.",
    stem: "$N=2^a\\times3^b$이고 $a,b$는 자연수이다. $N$을 $6$으로 나눈 몫은 어떤 자연수의 제곱이고, $N$을 $12$로 나눈 몫은 어떤 자연수의 세제곱이다. 이 조건을 만족하는 가장 작은 $N$은?",
    answer: 96,
    distractors: [12, 24, 48, 192],
    solution:
      "$N/6$의 두 지수 $a-1,b-1$은 짝수이고, $N/12$의 두 지수 $a-2,b-1$은 $0$ 또는 $3$의 양의 배수이다. $a$는 홀수이면서 $a-2$가 $3$의 배수여야 하므로 가장 작은 값은 $5$이다. $b=1$은 두 조건을 모두 만족하는 가장 작은 값이다. 따라서 가장 작은 수는 $2^5\\times3=96$이다.",
    solve(stem) {
      const [p, q, squareDivisor, cubeDivisor] = readNumbers(
        stem,
        /N=(\d+)\^a\\times(\d+)\^b.*\$(\d+)\$으로 나눈 몫.*\$(\d+)\$로 나눈 몫/,
      );
      // Try cube quotients in increasing order and reverse the factorization test.
      for (let k = 1; k <= 100; k++) {
        const n = cubeDivisor * k ** 3;
        if (n % p || n % q || !Number.isInteger(Math.sqrt(n / squareDivisor)))
          continue;
        let rest = n;
        for (const factor of [p, q]) while (rest % factor === 0) rest /= factor;
        if (rest === 1) return n;
      }
      return NaN;
    },
  }),
];
