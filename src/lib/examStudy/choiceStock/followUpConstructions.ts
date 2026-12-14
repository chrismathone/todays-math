import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const startPosition = construction({
  key: "two-recorded-positions",
  title: "두 수직선 이동 기록과 도착점의 합으로 시작점 복원",
  grade: "중1",
  section: "유리수의 덧셈과 뺄셈",
  difficulty: "심화하",
  basis:
    "같은 시작점에서 출발한 두 이동에서 각각의 순이동을 구하고 도착점의 합으로 시작점을 되찾는다.",
  stem: "가와 나가 수직선의 같은 점에서 출발했다. 가는 차례로 $-8$, $+15$만큼 이동했고, 나는 차례로 $+6$, $-5$만큼 이동했다. 두 도착점에 대응하는 수의 합이 $20$일 때, 두 사람의 처음 위치에 대응하는 수는?",
  answer: 6,
  distractors: [8, 12, 14, 16],
  solution:
    "가는 처음 위치보다 $-8+15=7$만큼 오른쪽, 나는 $6-5=1$만큼 오른쪽에 도착했다. 도착점의 합에는 처음 위치가 두 번 들어 있고, 순이동 값의 합은 $8$이다. 처음 위치에 대응하는 수는 $(20-8)\\div2=6$이다.",
  solve(stem) {
    const [a, b, c, d, total] = readNumbers(
      stem,
      /가는 차례로 \$([+-]\d+)\$, \$([+-]\d+)\$.*나는 차례로 \$([+-]\d+)\$, \$([+-]\d+)\$.*합이 \$(\d+)\$/,
    );
    const bound =
      Math.abs(total) + Math.abs(a) + Math.abs(b) + Math.abs(c) + Math.abs(d);
    for (let x = -bound; x <= bound; x++)
      if (x + a + b + (x + c + d) === total) return x;
    return NaN;
  },
});

const wrongMove = construction({
  key: "two-recorded-positions",
  title: "두 수직선 도착점의 위치 관계에서 이동량 복원",
  grade: "중1",
  section: "유리수의 덧셈과 뺄셈",
  difficulty: "심화하",
  basis:
    "공통 시작점은 소거하고 두 최종 위치의 차에서 비어 있는 부호 있는 이동을 구한다.",
  stem: "수직선의 같은 점에서 출발한 가는 차례로 $-6$, $+15$만큼 이동했고, 나는 먼저 $+8$만큼 이동했다. 나의 두 번째 이동 뒤 도착점은 가의 도착점보다 $4$만큼 왼쪽이다. 나의 두 번째 이동량을 음수 또는 양수로 나타내면?",
  answer: -3,
  distractors: [5, -5, 3, -4],
  solution:
    "가의 도착점은 출발점보다 $-6+15=9$만큼 오른쪽이다. 나의 도착점은 가보다 $4$만큼 왼쪽이므로 출발점보다 $9-4=5$만큼 오른쪽이다. 나는 처음에 $8$만큼 오른쪽으로 움직였으므로 두 번째에는 $5-8=-3$만큼 이동했다.",
  solve(stem) {
    const [a, b, c, difference] = readNumbers(
      stem,
      /가는 차례로 \$([+-]\d+)\$, \$([+-]\d+)\$.*나는 먼저 \$([+-]\d+)\$.*도착점보다 \$(\d+)\$만큼 왼쪽/,
    );
    const bound = Math.abs(a) + Math.abs(b) + Math.abs(c) + difference;
    for (let move = -bound; move <= bound; move++)
      if (c + move + difference === a + b) return move;
    return NaN;
  },
});

const twoRecordedPositions = {
  ...startPosition,
  title: "두 사람의 수직선 이동 기록",
  generate(seed: number, variant: number) {
    const input = variant % 2 ? wrongMove : startPosition;
    const item = input.generate(seed, variant);
    return {
      ...item,
      parameters: { demand: variant % 2 ? "missing-move" : "start" },
    };
  },
  verify(item: Parameters<typeof startPosition.verify>[0]) {
    const input = item.content.includes("두 번째 이동량")
      ? wrongMove
      : startPosition;
    return input.verify(item);
  },
};

export const FOLLOW_UP_CONSTRUCTIONS = [
  twoRecordedPositions,
  construction({
    key: "reflect-with-unknown-coordinates",
    title: "원점 대칭과 이동을 거꾸로 이어 두 좌표 찾기",
    grade: "중1",
    section: "순서쌍과 좌표평면(응용)",
    difficulty: "심화하",
    basis:
      "원점 대칭에서 두 부호를 바꾼 뒤 가로와 세로의 평행이동으로 미지 좌표를 각각 찾는다.",
    stem: "점 $P(-6,a)$를 원점에 대하여 대칭이동한 점에서 오른쪽으로 $4$만큼, 아래로 $3$만큼 이동하면 점 $Q(b,7)$이 된다. $b-a$의 값은?",
    answer: 20,
    distractors: [0, 14, 12, -20],
    solution:
      "원점에 대하여 대칭이동하면 $(6,-a)$이다. 오른쪽으로 $4$, 아래로 $3$만큼 이동한 점은 $(10,-a-3)$이다. 따라서 $b=10$이고 $-a-3=7$이므로 $a=-10$이다. 구하는 값은 $10-(-10)=20$이다.",
    solve(stem) {
      const [x, dx, dy, y] = readNumbers(
        stem,
        /P\((-?\d+),a\).*오른쪽으로 \$(\d+)\$.*아래로 \$(\d+)\$.*Q\(b,(\d+)\)/,
      );
      const beforeTranslation = [-x, y + dy];
      return beforeTranslation[0] + dx + beforeTranslation[1];
    },
  }),
  construction({
    key: "ray-reflection-smaller-angle",
    title: "반직선을 대칭이동한 뒤 작은 각 선택",
    grade: "중1",
    section: "각",
    difficulty: "심화하",
    basis:
      "기준 반직선 양쪽에서 잰 각을 더한 뒤 반 바퀴보다 작게 돌아가는 각을 고른다.",
    choiceUnit: "^\\circ",
    stem: "점 $O$에서 시작하는 반직선 $OB$, $OC$는 직선 $OA$의 같은 쪽에 있다. $\\angle AOB=65^\\circ$, $\\angle AOC=130^\\circ$이다. $OB$를 직선 $OA$에 대하여 대칭이동한 반직선을 $OD$라 할 때, $\\angle DOC$의 크기는?",
    answer: 165,
    distractors: [65, 115, 130, 195],
    solution:
      "$OD$와 $OB$는 직선 $OA$의 반대쪽에 있고 $\\angle AOD=65^\\circ$이다. $OD$에서 $OA$를 지나 $OC$로 도는 각은 $65^\\circ+130^\\circ=195^\\circ$이다. 한 바퀴의 나머지 각이 더 작으므로 $\\angle DOC=360^\\circ-195^\\circ=165^\\circ$이다.",
    solve(stem) {
      const [b, c] = readNumbers(stem, /AOB=(\d+)\^\\circ.*AOC=(\d+)\^\\circ/);
      return Math.min((360 - b - c) % 360, (b + c) % 360);
    },
  }),
  construction({
    key: "cut-pyramid-top-vertices",
    title: "각뿔 꼭대기를 잘라 생기는 꼭짓점 변화",
    grade: "중1",
    section: "다면체",
    difficulty: "심화하",
    basis:
      "면 수로 밑면의 꼭짓점 수를 찾고 절단면에 새 꼭짓점이 생기는 모서리를 센다.",
    stem: "면이 $8$개인 각뿔이 있다. 옆 모서리를 모두 한 번씩 지나도록 밑면과 평행한 평면으로 잘라 꼭대기 쪽 조각을 떼어 냈다. 남은 다면체의 꼭짓점 수는 원래 각뿔보다 몇 개 많은가?",
    answer: 6,
    distractors: [7, 8, 5, 14],
    solution:
      "각뿔의 옆면은 밑면의 변마다 하나씩 있다. 전체 면이 $8$개이므로 밑면은 칠각형이고 밑면 꼭짓점과 꼭대기 하나를 합해 처음에는 꼭짓점이 $8$개다. 자르면 밑면의 꼭짓점 $7$개는 남고 옆 모서리 $7$개에서 새 꼭짓점이 하나씩 생긴다. 따라서 $14-8=6$개 늘어난다.",
    solve(stem) {
      const [faces] = readNumbers(stem, /면이 \$(\d+)\$개/);
      const edgesFromApex = Array.from(
        { length: faces - 1 },
        (_, vertex) => [vertex, "apex"] as const,
      );
      const before = new Set(edgesFromApex.flat()).size;
      const after = new Set(
        edgesFromApex.flatMap(([base]) => [base, "cut-" + base]),
      ).size;
      return after - before;
    },
  }),
  construction({
    key: "histogram-cumulative-boundaries",
    title: "두 경계의 누적 도수와 양 끝 계급으로 가운데 도수 복원",
    grade: "중1",
    section: "히스토그램",
    difficulty: "심화하",
    basis: "두 누적 도수의 차와 첫째·끝 계급의 관계로 비어 있는 계급을 찾는다.",
    stem: "한 히스토그램의 계급은 $0$ 이상 $5$ 미만부터 계급의 크기가 $5$씩인 네 개이며, 전체 도수는 $32$이다. 값이 $5$ 이상인 자료는 $26$개, $10$ 이상인 자료는 $18$개이다. 첫째와 넷째 계급의 도수의 합이 둘째 계급 도수의 $2$배일 때, 셋째 계급의 도수는?",
    answer: 8,
    distractors: [6, 10, 14, 18],
    solution:
      "첫째 계급의 도수는 $32-26=6$, 둘째 계급의 도수는 $26-18=8$이다. 첫째와 넷째 계급 도수의 합이 $2\\times 8=16$이므로 넷째 계급의 도수는 $16-6=10$이다. 셋째와 넷째의 합은 $18$이므로 셋째의 도수는 $18-10=8$이다.",
    solve(stem) {
      const [total, tail2, tail3, multiple] = readNumbers(
        stem,
        /전체 도수는 \$(\d+)\$.*자료는 \$(\d+)\$개.*자료는 \$(\d+)\$개.*도수의 \$(\d+)\$배/,
      );
      for (let n = 0; n <= tail3; n++)
        if (total - tail2 + (tail3 - n) === multiple * (tail2 - tail3))
          return n;
      return NaN;
    },
  }),
  construction({
    key: "frequency-polygon-transfer-and-ratio",
    title: "두 계급 사이의 이동과 새 도수비로 원래 도수 찾기",
    grade: "중1",
    section: "도수분포다각형",
    difficulty: "심화중",
    basis:
      "전체 도수는 보존됨을 활용해 옮긴 뒤의 비를 읽고 원래의 도수로 돌아간다.",
    stem: "도수분포다각형에 표시된 네 계급의 도수 중 첫째는 $6$, 넷째는 $9$이고 전체 도수는 $45$이다. 둘째 계급의 자료 $3$개를 셋째 계급으로 옮겨 그렸더니 둘째와 셋째 계급의 도수의 비가 $1:2$가 되었다. 옮기기 전 셋째와 넷째 계급 도수의 합은?",
    answer: 26,
    distractors: [17, 20, 23, 29],
    solution:
      "둘째와 셋째의 도수의 합은 $45-6-9=30$이다. 두 계급 사이에서 자료를 옮겨도 합은 같다. 옮긴 뒤 도수의 비가 $1:2$이므로 셋째 도수는 $20$이다. 옮기기 전에는 $20-3=17$이었으므로 넷째의 도수 $9$를 더하면 $26$이다.",
    solve(stem) {
      const [a, d, total, moved, l, r] = readNumbers(
        stem,
        /첫째는 \$(\d+)\$, 넷째는 \$(\d+)\$.*전체 도수는 \$(\d+)\$.*자료 \$(\d+)\$개.*비가 \$(\d+):(\d+)\$/,
      );
      for (let c = 0; c <= total; c++) {
        const b = total - a - c - d;
        if (b >= moved && (b - moved) * r === (c + moved) * l) return c + d;
      }
      return NaN;
    },
  }),
  construction({
    key: "inverse-function-two-adjacent-inputs",
    title: "반비례 그래프의 양의 정수 함숫값 두 개 비교",
    grade: "중1",
    section: "반비례 관계 y=a/x의 그래프",
    difficulty: "심화상",
    basis:
      "떨어진 두 입력 모두에서 자연수 함숫값을 얻는 약수만 찾고 함숫값 차를 대조한다.",
    stem: "반비례 그래프 $y=\\dfrac{60}{x}$에서 자연수 $x$는 $2$ 이상이다. $x$와 $x+3$에서의 함숫값이 모두 자연수이고, 두 함숫값의 차가 $2$보다 크다. 이 조건을 만족하는 모든 $x$의 합은?",
    answer: 5,
    distractors: [3, 6, 15, 17],
    solution:
      "두 함숫값이 자연수이려면 입력 $x$와 $x+3$은 모두 $60$의 약수여야 한다. $2$ 이상인 약수는 $2,3,4,5,6,10,12,15,20,30,60$이다. 차이가 $3$인 두 약수를 작은 것부터 짝지으면 $(2,5)$, $(3,6)$, $(12,15)$이다. 각 짝의 함숫값 차는 $18$, $10$, $1$이므로 처음 두 짝만 조건을 만족한다. 합은 $2+3=5$이다.",
    solve(stem) {
      const [value, min, distance, gap] = readNumbers(
        stem,
        /dfrac\{(\d+)\}\{x\}.*\$(\d+)\$ 이상.*x\+(\d+).*함숫값의 차가 \$(\d+)\$보다/,
      );
      let sum = 0;
      for (let x = min; x + distance <= value; x++)
        if (
          value % x === 0 &&
          value % (x + distance) === 0 &&
          value / x - value / (x + distance) > gap
        )
          sum += x;
      return sum;
    },
  }),
  construction({
    key: "linear-intercepts-feed-each-other",
    title: "한 직선의 절편을 다른 직선의 조건으로 연결",
    grade: "중2",
    section: "일차함수의 그래프와 절편",
    difficulty: "심화중",
    basis:
      "두 직선이 축을 만나는 함숫값을 식으로 표현해 절편이 서로 의존하는 조건을 푼다.",
    stem: "일차함수 $f(x)=-3x+b$, $g(x)=2x+c$가 있다. $g$의 $y$절편은 $f$의 $x$절편과 같고, $f$의 $y$절편은 $g$의 $x$절편보다 $14$만큼 크다. $f$의 $x$절편에서 $g$의 $x$절편을 빼면?",
    answer: 6,
    distractors: [2, 4, 8, 12],
    solution:
      "$f$의 $x$절편은 $b/3$이므로 $c=b/3$이다. $g$의 $x$절편은 $-c/2=-b/6$이다. 따라서 $b=-b/6+14$이므로 $b=12$이다. 두 $x$절편은 $4$, $-2$이므로 차는 $4-(-2)=6$이다.",
    solve(stem) {
      const [m, n, offset] = readNumbers(
        stem,
        /f\(x\)=(-?\d+)x\+b.*g\(x\)=(\d+)x\+c.*\$(\d+)\$만큼 크다/,
      );
      // Start with q = f's x-intercept. Then g's intercepts are q and -q/n.
      const q = offset / (-m + 1 / n);
      return Math.round((q + q / n) * 1e9) / 1e9;
    },
  }),
  construction({
    key: "sort-repeating-decimals-by-digit",
    title: "두 순환소수의 첫 차이 자리로 빈 숫자 찾기",
    grade: "중2",
    section: "순환소수",
    difficulty: "심화하",
    basis:
      "두 번째 자리가 같은 경계를 따로 비교하고 순환마디 속 홀수 숫자만 골라 낸다.",
    stem: "홀수 숫자 $a$에 대하여 $0.\\overline{2a}$가 $0.2\\overline{3a}$보다 크다. 가능한 모든 $a$의 합은?",
    answer: 21,
    distractors: [12, 16, 24, 25],
    solution:
      "두 수의 소수점 아래 첫째 자리는 $2$로 같다. 둘째 자리는 첫 수가 $a$, 둘째 수가 $3$이다. $a=3$일 때에는 셋째 자리가 첫 수는 $2$, 둘째 수는 $3$이어서 첫 수가 더 작다. 따라서 $a>3$인 홀수 숫자 $5,7,9$가 가능하며 합은 $21$이다.",
    solve(stem) {
      const [first, prefix, second] = readNumbers(
        stem,
        /0\.\\overline\{(\d+)a\}.*0\.(\d+)\\overline\{(\d+)a\}/,
      );
      return [1, 3, 5, 7, 9]
        .filter(
          (a) =>
            (String(first) + a).repeat(4) >
            String(prefix) + (String(second) + a).repeat(4).slice(0, 7),
        )
        .reduce((a, b) => a + b, 0);
    },
  }),
  construction({
    key: "difference-is-a-constant",
    title: "다항식의 차가 상수가 되는 두 조건",
    grade: "중2",
    section: "다항식의 덧셈과 뺄셈",
    difficulty: "심화하",
    basis: "차에서 일차항이 없어지는 조건과 남은 상수의 값을 따로 확인한다.",
    stem: "$P=3x^2+(a+2)x-5$, $Q=3x^2+(2a-1)x+b$이다. $P-Q$를 정리하니 $x$와 관계없이 항상 $-9$이었다. $a+b$의 값은?",
    answer: 7,
    distractors: [-1, 1, 4, -7],
    solution:
      "$P-Q=(3-a)x-5-b$이다. 모든 $x$에서 같은 값이므로 $3-a=0$에서 $a=3$이다. 상수항은 $-5-b=-9$이므로 $b=4$이다. 따라서 $a+b=7$이다.",
    solve(stem) {
      const [p, s, c, q, t, u, output] = readNumbers(
        stem,
        /P=(\d+)x\^2\+\(a\+(\d+)\)x(-\d+).*Q=(\d+)x\^2\+\((\d+)a(-\d+)\)x\+b.*항상 \$(\-?\d+)\$/,
      );
      if (p !== q || t === 1) return NaN;
      // Evaluate at x=0 and x=1; subtract the two displayed equalities.
      return c - output + (s - u) / (t - 1);
    },
  }),
  construction({
    key: "two-cards-overlapping-conditions",
    title: "합과 곱 조건에 동시에 든 카드 짝의 중복 제거",
    grade: "중2",
    section: "경우의 수",
    difficulty: "심화하",
    basis: "합 조건과 곱 조건을 따로 세고 중복으로 들어간 짝은 한 번만 센다.",
    stem: "$1$부터 $6$까지 적힌 카드가 한 장씩 있다. 순서 없이 서로 다른 두 장을 고를 때, 두 수의 합이 $7$이거나 두 수의 곱이 $6$의 배수가 되는 경우는 모두 몇 가지인가?",
    answer: 8,
    distractors: [10, 7, 9, 6],
    solution:
      "합이 $7$인 짝은 $(1,6)$, $(2,5)$, $(3,4)$이다. 곱이 $6$의 배수인 짝은 어느 한 장이 $6$인 경우 $5$가지와 $(2,3)$, $(3,4)$를 합쳐 $7$가지다. 이 중 $(1,6)$, $(3,4)$는 두 조건을 모두 만족하므로 전체는 $3+7-2=8$가지이다.",
    solve(stem) {
      const [min, max, sum, divisor] = readNumbers(
        stem,
        /\$(\d+)\$부터 \$(\d+)\$.*합이 \$(\d+)\$.*곱이 \$(\d+)\$/,
      );
      let count = 0;
      for (let a = min; a <= max; a++)
        for (let b = a + 1; b <= max; b++)
          count += Number(a + b === sum || (a * b) % divisor === 0);
      return count;
    },
  }),
  construction({
    key: "equal-readings-locate-vertex",
    title: "서로 다른 두 입력의 같은 함숫값으로 꼭짓점 찾기",
    grade: "중3",
    section: "이차함수 y=ax^2+bx+c의 그래프",
    difficulty: "심화하",
    basis:
      "같은 함수값을 갖는 두 입력의 평균에서 대칭축을 복원하고 꼭짓점의 출력값을 계산한다.",
    stem: "이차함수 $f(x)=2x^2+bx+c$가 $f(-1)=f(5)$, $f(0)=11$을 만족한다. 이 그래프의 꼭짓점의 $y$좌표는?",
    answer: 3,
    distractors: [11, 19, 7, -3],
    solution:
      "서로 다른 두 입력 $-1$, $5$에서 함숫값이 같으므로 대칭축은 $x=(-1+5)/2=2$이다. 따라서 $f(x)=2(x-2)^2+k$로 쓸 수 있다. $f(0)=8+k=11$에서 $k=3$을 얻으므로 꼭짓점의 $y$좌표는 $3$이다.",
    solve(stem) {
      const [a, x, y, c] = readNumbers(
        stem,
        /f\(x\)=(\d+)x\^2\+bx\+c.*f\((-?\d+)\)=f\((-?\d+)\).*f\(0\)=(\d+)/,
      );
      const b = (a * (y ** 2 - x ** 2)) / (x - y);
      return c - b ** 2 / (4 * a);
    },
  }),
  construction({
    key: "factor-pairs-bounded-coefficient",
    title: "인수의 곱과 일차항 범위로 계수 후보 걸러내기",
    grade: "중3",
    section: "인수분해",
    difficulty: "심화하",
    basis:
      "상수항의 인수쌍에서 부호가 다른 두 수를 정하고 일차항 조건으로 범위를 좁힌다.",
    stem: "다항식 $x^2+ax-24$가 양의 정수 $m,n$에 대하여 $(x-m)(x+n)$으로 인수분해된다. $0<a<8$일 때 가능한 모든 정수 $a$의 합은?",
    answer: 7,
    distractors: [5, 10, 12, 17],
    solution:
      "전개하여 계수를 비교하면 $mn=24$이고 $a=n-m$이다. $a>0$이므로 $n>m$이다. 가능한 $(m,n)$은 $(1,24)$, $(2,12)$, $(3,8)$, $(4,6)$이고 차는 $23,10,5,2$이다. $8$보다 작은 양의 차는 $5$, $2$이므로 합은 $7$이다.",
    solve(stem) {
      const [constant, lo, hi] = readNumbers(
        stem,
        /x\^2\+ax-(\d+).*?\$(\d+)<a<(\d+)\$/,
      );
      let total = 0;
      for (let a = lo + 1; a < hi; a++)
        for (let n = 1; n <= constant; n++)
          if ((n - a) * n === constant) total += a;
      return total;
    },
  }),
  construction({
    key: "box-quartile-after-middle-change",
    title: "중앙값이 바뀐 뒤 사분위수 두 개 복원",
    grade: "중3",
    section: "상자그림",
    difficulty: "심화상",
    basis:
      "정렬 순서를 다시 만들고 전체 중앙값을 제외한 두 부분의 중앙값을 각각 계산한다.",
    stem: "자료 $3,7,8,12,14,19,23$에서 $8$을 정수 $x$로 고쳤다. 새 중앙값은 $14$이고, 제3사분위수와 제1사분위수의 차는 $12$이다. 사분위수는 전체 중앙값을 제외한 아래쪽과 위쪽 자료의 중앙값으로 정한다. 가능한 $x$의 최솟값은?",
    answer: 14,
    distractors: [12, 19, 18, 23],
    solution:
      "중앙값이 $14$가 되려면 고친 값 $x$는 $14$ 이상이어야 한다. 이때 아래쪽 세 값은 $3,7,12$이므로 제1사분위수는 $7$이다. 따라서 제3사분위수는 $19$여야 한다. 위쪽 세 값은 $x,19,23$이므로 가운데 값이 $19$가 되려면 $x\\leq 19$이다. 가능한 최솟값은 $14$이다.",
    solve(stem) {
      const [a, b, c, d, e, f, g, replaced, target, spread] = readNumbers(
        stem,
        /자료 \$(\d+),(\d+),(\d+),(\d+),(\d+),(\d+),(\d+)\$에서 \$(\d+)\$.*새 중앙값은 \$(\d+)\$.*차는 \$(\d+)\$/,
      );
      const rest = [a, b, c, d, e, f, g].filter((value) => value !== replaced);
      for (let x = a - 1; x <= g + 1; x++) {
        const row = [...rest, x].sort((m, n) => m - n);
        if (row[3] === target && row[5] - row[1] === spread) return x;
      }
      return NaN;
    },
  }),
  construction({
    key: "separate-reflections-equal-abscissa",
    title: "서로 다른 대칭과 이동 뒤 좌표를 대조하여 원래 점 복원",
    grade: "중1",
    section: "순서쌍과 좌표평면(응용)",
    difficulty: "심화중",
    basis:
      "두 축 대칭에서 각기 다른 부호가 바뀌는 점을 비교하고 미지 좌표 두 개를 찾는다.",
    stem: "점 $P(a,b)$를 $y$축에 대하여 대칭이동한 점을 $Q$라 한다. 같은 점 $P$를 $x$축에 대하여 대칭이동한 뒤 오른쪽으로 $8$만큼, 위로 $9$만큼 옮긴 점을 $R$이라 한다. $Q$와 $R$의 $x$좌표는 같고, $R$의 $y$좌표는 $Q$의 $y$좌표보다 $3$만큼 클 때, $b-a$의 값은?",
    answer: 7,
    distractors: [-7, -1, 1, 10],
    solution:
      "$Q=(-a,b)$이고 $R=(a+8,-b+9)$이다. 두 $x$좌표를 같게 놓으면 $-a=a+8$이어서 $a=-4$이다. $y$좌표의 관계는 $-b+9=b+3$이므로 $b=3$이다. 따라서 $b-a=3-(-4)=7$이다.",
    solve(stem) {
      const [dx, dy, gap] = readNumbers(
        stem,
        /오른쪽으로 \$(\d+)\$.*위로 \$(\d+)\$.*좌표보다 \$(\d+)\$만큼 클/,
      );
      for (let x = -dx; x <= dx; x++)
        for (let y = -(dy + gap); y <= dy + gap; y++)
          if (-x === x + dx && -y + dy - y === gap) return y - x;
      return NaN;
    },
  }),
  construction({
    key: "histogram-class-by-class-comparison",
    title: "두 반 히스토그램의 계급별 도수 관계로 누락값 복원",
    grade: "중1",
    section: "히스토그램",
    difficulty: "심화상",
    basis:
      "한 반의 누적 도수로 첫 계급을 정하고 다른 반의 도수 합으로 나머지 두 계급을 분리한다.",
    stem: "가반과 나반의 히스토그램에는 같은 세 계급이 있다. 가반은 전체 $32$명이고, 둘째와 셋째 계급을 합해 $20$명이다. 나반의 첫째 계급 도수는 가반의 절반, 둘째는 가반보다 $2$명 많고, 셋째는 가반의 $2$배이다. 나반은 전체 $45$명이다. 두 반을 합쳤을 때 둘째 계급 도수는?",
    answer: 8,
    distractors: [3, 5, 18, 22],
    solution:
      "가반 첫째 계급은 $32-20=12$명이고, 나반 첫째는 그 절반인 $6$명이다. 나반의 둘째·셋째 합은 $45-6=39$명이다. 이 $39$명은 가반의 둘째·셋째 합 $20$명에 $2$명과 가반 셋째 도수 한 번을 더한 값이다. 가반 셋째는 $39-20-2=17$명, 둘째는 $20-17=3$명이다. 나반 둘째는 $5$명이므로 합은 $8$명이다.",
    solve(stem) {
      const [aTotal, aTail, delta, multiple, bTotal] = readNumbers(
        stem,
        /가반은 전체 \$(\d+)\$명.*합해 \$(\d+)\$명.*가반보다 \$(\d+)\$명.*가반의 \$(\d+)\$배.*전체 \$(\d+)\$명/,
      );
      for (let a2 = 0; a2 <= aTail; a2++) {
        const b2 = a2 + delta,
          b3 = multiple * (aTail - a2);
        if ((aTotal - aTail) / 2 + b2 + b3 === bTotal) return a2 + b2;
      }
      return NaN;
    },
  }),
  construction({
    key: "two-orders-of-similar-sides",
    title: "두 변의 비가 같은 두 대응에서 빠진 변 찾기",
    grade: "중2",
    section: "삼각형의 닮음 조건",
    difficulty: "심화하",
    basis:
      "주어진 두 길이의 비가 원래 삼각형의 서로 다른 두 변쌍과 대응할 수 있음을 확인한다.",
    stem: "한 삼각형의 세 변의 길이는 $8$, $12$, $18$이다. 이 삼각형과 닮은 다른 삼각형의 두 변의 길이가 $12$, $18$일 때, 나머지 한 변의 가능한 서로 다른 길이를 모두 더하면?",
    answer: 35,
    distractors: [8, 27, 20, 30],
    solution:
      "두 변의 비 $12:18=2:3$은 원래 삼각형의 $8:12$와 $12:18$에 모두 맞는다. $8,12$에 대응하면 닮음비가 $3:2$이므로 나머지 변은 $18\\times 3/2=27$이다. $12,18$에 대응하면 닮음비가 $1:1$이므로 나머지는 $8$이다. 따라서 합은 $27+8=35$이다.",
    solve(stem) {
      const [a, b, c, d, e] = readNumbers(
        stem,
        /길이는 \$(\d+)\$, \$(\d+)\$, \$(\d+)\$.*길이가 \$(\d+)\$, \$(\d+)\$/,
      );
      let sum = 0;
      for (let x = 1; x < d + e; x++) {
        const [p, q, r] = [d, e, x].sort((m, n) => m - n);
        if (p * b === q * a && p * c === r * a) sum += x;
      }
      return sum;
    },
  }),
  construction({
    key: "probability-opposite-colors-at-ends",
    title: "처음과 끝 색이 다를 때 가운데 뽑은 색의 확률",
    grade: "중2",
    section: "확률의 계산",
    difficulty: "심화상",
    basis:
      "처음과 끝의 순서에 따라 겹치지 않는 두 가지 경로를 세고 비복원 확률을 더한다.",
    stem: "주머니에 빨간 공 $3$개, 파란 공 $2$개가 있다. 공을 한 번에 한 개씩 꺼내고 되넣지 않으며 세 번째에서 멈춘다. 첫째 공과 셋째 공의 색이 다르고 둘째 공은 빨간색일 확률을 기약분수로 나타낼 때, 분자와 분모의 합은?",
    answer: 7,
    distractors: [6, 8, 9, 11],
    solution:
      "가능한 순서는 빨강-빨강-파랑, 파랑-빨강-빨강이다. 첫 번째 순서의 확률은 $\\dfrac35\\times\\dfrac24\\times\\dfrac23=\\dfrac15$이고, 두 번째 순서의 확률은 $\\dfrac25\\times\\dfrac34\\times\\dfrac23=\\dfrac15$이다. 두 순서가 겹치지 않으므로 확률은 $2/5$이다. 분자와 분모의 합은 $7$이다.",
    solve(stem) {
      const [red, blue] = readNumbers(
        stem,
        /빨간 공 \$(\d+)\$개, 파란 공 \$(\d+)\$개/,
      );
      const balls = Array.from({ length: red + blue }, (_, i) => i < red);
      let successes = 0,
        all = 0;
      for (const [i, a] of balls.entries())
        for (const [j, b] of balls.entries())
          for (const [k, c] of balls.entries()) {
            if (i === j || i === k || j === k) continue;
            all++;
            successes += Number(a !== c && b);
          }
      for (let d = successes; d >= 1; d--)
        if (all % d === 0 && successes % d === 0) return (all + successes) / d;
      return NaN;
    },
  }),
  construction({
    key: "chord-difference-excludes-diameter",
    title: "현 길이 차의 두 경우에서 지름을 제외하고 중심거리 복원",
    grade: "중3",
    section: "원과 현",
    difficulty: "심화중",
    basis:
      "현의 길이 차에서 두 후보를 얻고 지름 조건으로 하나를 제외한 뒤 중심거리를 구한다.",
    stem: "반지름이 $25$인 원에서, 현 $AB$의 중점과 원의 중심 사이의 거리는 $15$이다. 현 $CD$의 길이와 $AB$의 길이의 차는 $10$이고 $CD$는 원의 중심을 지나지 않는다. 현 $CD$의 중점과 원의 중심 사이의 거리는?",
    answer: 20,
    distractors: [0, 10, 15, 30],
    solution:
      "원의 중심과 현의 중점을 이으면 현에 수직이다. 따라서 현 $AB$ 절반의 길이는 $\\sqrt{25^2-15^2}=20$이므로 $AB=40$이다. 현 $CD$의 길이는 $30$ 또는 $50$인데 길이 $50$은 지름이므로 중심을 지나게 된다. $CD=30$이어서 절반은 $15$이다. 중심과 그 중점 사이의 거리는 $\\sqrt{25^2-15^2}=20$이다.",
    solve(stem) {
      const [r, d, diff] = readNumbers(
        stem,
        /반지름이 \$(\d+)\$.*거리는 \$(\d+)\$.*차는 \$(\d+)\$/,
      );
      const first = 2 * Math.sqrt(r * r - d * d);
      for (let distance = 1; distance < r; distance++) {
        const chord = 2 * Math.sqrt(r * r - distance * distance);
        if (Math.abs(chord - first) === diff) return distance;
      }
      return NaN;
    },
  }),
  construction({
    key: "fixed-mean-with-two-corrections",
    title: "평균이 유지되는 양 끝값 수정에서 분산 변화",
    grade: "중3",
    section: "대푯값과 산포도",
    difficulty: "심화하",
    basis:
      "양 끝값을 반대 방향으로 같은 양만큼 고치면 평균은 유지되며 편차의 제곱만 바뀐다.",
    stem: "네 측정값 $2,4,8,10$ 중 $2$를 $4$로 고쳤다. 평균이 그대로 유지되도록 $10$도 함께 고친다. 두 값을 고친 뒤 분산은 전보다 얼마만큼 작아지는가?",
    answer: 6,
    distractors: [2, 4, 8, 10],
    solution:
      "평균이 유지되려면 합이 같아야 한다. $2$를 $4$로 늘렸으므로 $10$은 $8$로 줄여야 한다. 두 자료의 평균은 모두 $6$이다. 처음 편차는 $-4,-2,2,4$이므로 분산은 $40/4=10$이다. 고친 뒤 편차는 $-2,-2,2,2$이므로 분산은 $16/4=4$이다. 분산의 차는 $6$이다.",
    solve(stem) {
      const [a, b, c, d, before, after, second] = readNumbers(
        stem,
        /측정값 \$(\d+),(\d+),(\d+),(\d+)\$ 중 \$(\d+)\$를 \$(\d+)\$로.*\$(\d+)\$도/,
      );
      const values = [a, b, c, d];
      const variance = (data: number[]) =>
        data.reduce((sum, n) => sum + n * n, 0) / data.length -
        (data.reduce((sum, n) => sum + n, 0) / data.length) ** 2;
      return (
        variance(values) -
        variance(
          values.map((value) =>
            value === before
              ? after
              : value === second
                ? second + before - after
                : value,
          ),
        )
      );
    },
  }),
];
