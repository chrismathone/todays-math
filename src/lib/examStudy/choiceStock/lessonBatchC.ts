import { readNumbers } from "../families/multipleChoice/shared";
import { construction } from "./constructions";

export const LESSON_BATCH_C = [
  construction({
    key: "all-skew-edge-pairs-in-square-pyramid",
    title: "사각뿔의 모서리가 만드는 꼬인 위치 쌍",
    grade: "중1",
    section: "두 직선의 위치 관계",
    difficulty: "심화하",
    basis:
      "밑면 모서리끼리, 옆 모서리끼리, 두 종류가 섞인 쌍을 나누어 세며 평면의 교점을 사용한다.",
    stem: "밑면이 정사각형인 사각뿔의 여덟 모서리를 각각 양쪽으로 연장해 직선 여덟 개를 만든다. 그중 꼬인 위치에 있는 두 직선을 고르는 방법은 몇 가지인가? (고르는 순서는 무시한다.)",
    answer: 8,
    distractors: [4, 6, 12, 16],
    solution:
      "밑면 모서리에서 만든 직선끼리는 같은 평면에 있고, 옆 모서리에서 만든 직선끼리는 꼭대기에서 만난다. 밑면 모서리 한 개를 고르면 그 양 끝점에 닿지 않는 옆 모서리는 두 개이다. 각 옆 직선이 밑면과 만나는 점은 밑면 직선 위에 없고, 밑면을 가로지르므로 두 직선은 평행할 수도 없다. 밑면 모서리가 네 개여서 $4\\times2=8$쌍이다.",
    solve(stem) {
      if (!stem.includes("정사각형인 사각뿔")) return NaN;
      const bases = ["AB", "BC", "CD", "DA"];
      const sideVertices = [..."ABCD"];
      return bases.flatMap((base) =>
        sideVertices.filter((vertex) => !base.includes(vertex)),
      ).length;
    },
  }),
  construction({
    key: "planes-generated-by-collinear-base-points",
    title: "한 직선 위의 세 점 때문에 같은 평면이 되는 경우",
    grade: "중1",
    section: "점, 선, 면",
    difficulty: "심화하",
    basis:
      "한 직선 위의 세 점은 평면을 정하지 못하고, 그 직선과 바깥의 한 점은 평면 하나를 정한다는 차이를 이용한다.",
    stem: "평면 위에 서로 다른 네 점 $A,B,C,D$가 있다. $A,B,C$는 한 직선 위에 있고 $D$는 그 직선 위에 있지 않다. 점 $E$는 이 평면 밖에 있다. 이 다섯 점 중 한 직선 위에 있지 않은 세 점으로 정할 수 있는 서로 다른 평면은 몇 개인가?",
    answer: 5,
    distractors: [4, 6, 7, 9],
    solution:
      "$E$를 고르지 않으면 처음의 평면 하나만 생긴다. $E$와 $A,B,C$ 중 두 점을 고르면 늘 직선 $AB$와 $E$가 정하는 같은 평면이다. $E,D$와 $A,B,C$ 중 한 점을 고르면 처음 평면과의 교선이 각각 $DA,DB,DC$이므로 평면 세 개가 서로 다르다. 합해 $5$개이다.",
    solve(stem) {
      if (
        !stem.includes("$A,B,C$는 한 직선") ||
        !stem.includes("$E$는 이 평면 밖")
      )
        return NaN;
      const planes = new Set<string>();
      for (const triple of [
        "ABD",
        "ACD",
        "BCD",
        "ABE",
        "ACE",
        "BCE",
        "ADE",
        "BDE",
        "CDE",
      ]) {
        if (!triple.includes("E")) planes.add("ABCD");
        else if (!triple.includes("D")) planes.add("ABCE");
        else planes.add(triple);
      }
      return planes.size;
    },
  }),
  construction({
    key: "overlap-of-diagonals-from-non-neighbor-vertices",
    title: "떨어진 꼭짓점 두 개의 대각선 중복으로 다각형 복원",
    grade: "중1",
    section: "다각형",
    difficulty: "심화하",
    basis:
      "두 꼭짓점에서 나온 대각선 목록의 공통 항목 하나로 꼭짓점 수를 되찾고 전체 개수를 구한다.",
    stem: "다각형의 이웃하지 않는 두 꼭짓점에서 각각 대각선을 모두 그렸다. 두 번 그은 선분을 한 개로 세면 대각선은 $17$개였다. 이 다각형의 대각선은 모두 몇 개인가?",
    answer: 54,
    distractors: [48, 60, 108, 17],
    solution:
      "꼭짓점이 $n$개이면 한 꼭짓점에서 대각선 $n-3$개를 그을 수 있다. 고른 두 꼭짓점을 잇는 대각선 하나만 두 번 세었으므로 $2(n-3)-1=17$, 즉 $n=12$이다. 전체 대각선 수는 $12\\times9\\div2=54$이다.",
    solve(stem) {
      const [visible] = readNumbers(stem, /대각선은 \$(\d+)\$개였다/);
      for (let n = 4; n <= visible + 3; n++) {
        const diagonals = [];
        for (let a = 0; a < n; a++)
          for (let b = a + 2; b < n; b++) {
            if (b - a !== n - 1) diagonals.push([a, b]);
          }
        if (
          diagonals.filter((pair) => pair.includes(0) || pair.includes(2))
            .length === visible
        )
          return diagonals.length;
      }
      return NaN;
    },
  }),
  construction({
    key: "sphere-recasting-after-reserving-metal",
    title: "일부 금속을 남긴 뒤 다시 만든 구들의 겉넓이",
    grade: "중1",
    section: "구의 겉넓이와 부피",
    difficulty: "심화하",
    basis:
      "떼어 둔 금속의 부피를 제외하여 구 개수를 정한 뒤 새 겉넓이의 합과 원래 겉넓이를 비교한다.",
    stem: "반지름 $9$인 금속구를 녹여 금속의 $1/3$을 다른 용도로 떼어 두고, 나머지 전부로 반지름 $3$인 구를 여러 개 만들었다. 새 구들의 겉넓이 합에서 원래 구의 겉넓이를 빼면 $k\\pi$이다. $k$는?",
    answer: 324,
    distractors: [162, 648, 972, 36],
    solution:
      "반지름 $9$인 구의 부피는 반지름 $3$인 구의 $3^3=27$배이다. 그중 $2/3$만 쓰므로 작은 구는 $18$개이다. 작은 구 하나의 겉넓이는 $36\\pi$, 원래 구의 겉넓이는 $324\\pi$이므로 차는 $(18\\times36-324)\\pi=324\\pi$이다.",
    solve(stem) {
      const [big, numerator, denominator, small] = readNumbers(
        stem,
        /반지름 \$(\d+)\$인 금속구.*금속의 \$(\d+)\/(\d+)\$.*반지름 \$(\d+)\$인 구/,
      );
      const keptVolume =
        (4 * big ** 3 * (denominator - numerator)) / (3 * denominator);
      const count = keptVolume / ((4 * small ** 3) / 3);
      return Number.isInteger(count)
        ? 4 * (count * small ** 2 - big ** 2)
        : NaN;
    },
  }),
  construction({
    key: "two-full-bottle-counts-from-the-same-liquid",
    title: "두 병 크기에서 달라진 병 수로 옮겨 담은 양 복원",
    grade: "중1",
    section: "유리수의 나눗셈",
    difficulty: "심화하",
    basis:
      "같은 양을 두 분수 용량으로 나눈 몫의 차를 이용해 처음 액체의 양을 구한다.",
    stem: "같은 양의 주스를 각각 $3/4$ L 병에만 담는 경우와 $2/3$ L 병에만 담는 경우를 비교했다. 어느 경우에도 주스가 남지 않고 사용한 병은 모두 가득 찬다. 작은 병을 쓰면 큰 병을 쓸 때보다 병이 $2$개 더 필요하다. 주스는 몇 L인가?",
    answer: 12,
    distractors: [6, 8, 16, 18],
    solution:
      "주스 $1$ L에 해당하는 병 수는 작은 병에서 $1\\div(2/3)=3/2$, 큰 병에서 $1\\div(3/4)=4/3$이다. 같은 주스 $1$ L당 병 수의 차는 $3/2-4/3=1/6$이다. 차가 $2$개이려면 주스는 $2\\div(1/6)=12$ L이다.",
    solve(stem) {
      const [a, b, c, d, gap] = readNumbers(
        stem,
        /\$(\d+)\/(\d+)\$ L 병에만.*\$(\d+)\/(\d+)\$ L 병에만.*\$(\d+)\$개 더/,
      );
      for (let filledBig = 1; filledBig <= 200; filledBig++) {
        if (filledBig * a * d === (filledBig + gap) * c * b)
          return (filledBig * a) / b;
      }
      return NaN;
    },
  }),
  construction({
    key: "dependent-system-plus-recorded-solution",
    title: "해가 무수히 많은 연립방정식과 한 해로 계수 복원",
    grade: "중2",
    section: "해가 특수한 연립방정식",
    difficulty: "심화하",
    basis:
      "두 식이 같은 직선을 나타내는 조건과 기록된 한 해의 대입 조건을 분리해 적용한다.",
    stem: "연립방정식 $ax+(b-1)y=c$, $2ax+(b+4)y=18$은 해가 무수히 많고 $(x,y)=(2,1)$도 해이다. $a$가 자연수일 때 $a+b+c$의 값은?",
    answer: 17,
    distractors: [14, 15, 19, 21],
    solution:
      "$a$는 $0$이 아니므로 해가 무수히 많으려면 둘째 식이 첫째 식의 $2$배여야 한다. 따라서 $b+4=2(b-1)$에서 $b=6$이고 $2c=18$에서 $c=9$이다. 첫째 식에 $(x,y)=(2,1)$을 대입하면 $2a+5=9$, 즉 $a=2$이다. 합은 $17$이다.",
    solve(stem) {
      const [subtract, scale, add, rhs, x, y] = readNumbers(
        stem,
        /b-(\d+)\)y=c.*\$(\d+)ax\+\(b\+(\d+)\)y=(\d+).*\(x,y\)=\((\d+),(\d+)\)/,
      );
      // Eliminate x to get the identity in y. Then the second equation
      // alone fixes a from its recorded solution.
      const b = (add + scale * subtract) / (scale - 1);
      const c = rhs / scale;
      const a = (rhs - (b + add) * y) / (scale * x);
      return a + b + c;
    },
  }),
  construction({
    key: "linear-function-from-sum-and-change-of-readings",
    title: "두 함숫값의 합과 차를 모두 써서 절편 읽기",
    grade: "중2",
    section: "일차함수의 식 구하기",
    difficulty: "심화하",
    basis:
      "관측값의 합과 변화를 서로 다른 정보로 사용하여 기울기와 절편을 정한다.",
    stem: "일차함수 $f(x)$가 $f(3)+f(7)=40$, $f(7)-f(3)=12$를 만족한다. $f(0)$은?",
    answer: 5,
    distractors: [3, 8, 14, 26],
    solution:
      "두 식을 더하면 $2f(7)=52$이므로 $f(7)=26$이고 $f(3)=14$이다. 기울기는 $12/(7-3)=3$이므로 $f(0)=14-3\\times3=5$이다.",
    solve(stem) {
      const [left, right, sum, end, start, delta] = readNumbers(
        stem,
        /f\((\d+)\)\+f\((\d+)\)=(\d+).*f\((\d+)\)-f\((\d+)\)=(\d+)/,
      );
      if (start !== left || end !== right) return NaN;
      const slope = delta / (right - left);
      return (sum - slope * (left + right)) / 2;
    },
  }),
  construction({
    key: "right-triangles-corresponding-legs-in-different-order",
    title: "직각과 예각을 대응시켜 두 직각변 구별",
    grade: "중2",
    section: "직각삼각형의 합동",
    difficulty: "심화하",
    basis:
      "RHA 합동에서 꼭짓점의 표기 순서와 실제 대응 관계를 구별해 서로 다른 두 변을 가중해 더한다.",
    stem: "직각삼각형 $ABC$와 $DEF$의 직각은 각각 $B$, $E$에 있다. 두 빗변 $AC$와 $DF$의 길이가 같고 $\\angle A=\\angle F$이다. $AB=12$, $BC=5$일 때, $EF+2DE$의 값은?",
    answer: 22,
    distractors: [17, 24, 29, 34],
    solution:
      "두 직각삼각형은 빗변과 예각 한 쌍의 크기가 같으므로 합동이다. $A$와 $F$, $B$와 $E$가 대응하므로 $C$와 $D$가 대응한다. 따라서 $EF=AB=12$, $DE=BC=5$이고 구하는 값은 $12+2\\times5=22$이다.",
    solve(stem) {
      const [ab, bc, multiplier] = readNumbers(
        stem,
        /AB=(\d+)\$.*, \$BC=(\d+)\$.*EF\+(\d+)DE/,
      );
      if (
        !stem.includes("각각 $B$, $E$") ||
        !stem.includes("angle A=\\angle F")
      )
        return NaN;
      const sides = new Map([
        ["EF", ab],
        ["DE", bc],
      ]);
      return sides.get("EF")! + multiplier * sides.get("DE")!;
    },
  }),
  construction({
    key: "two-exterior-points-on-one-tangent-ray",
    title: "한 접선 위의 두 점에서 그은 접선 길이 비교",
    grade: "중3",
    section: "원의 접선",
    difficulty: "심화하",
    basis:
      "한 외부 점에서 그은 두 접선의 길이가 같음을 각각 적용하고, 같은 반직선의 길이 차를 이용한다.",
    stem: "원에 점 $A$에서 접하는 직선 위에 점 $A,P,Q$가 이 순서로 있다. $P$에서 이 원에 그은 다른 접선의 접점은 $B$, $Q$에서 그은 다른 접선의 접점은 $C$이다. $PQ=6$이고 $PB:QC=3:5$일 때, $PB+QC$의 값은?",
    answer: 24,
    distractors: [6, 15, 18, 30],
    solution:
      "$PB=PA$이고 $QC=QA$이다. 점의 순서에서 $QC-PB=QA-PA=PQ=6$이다. 비가 $3:5$이므로 한 비의 몫은 $6/(5-3)=3$이다. 두 길이는 $9,15$이므로 합은 $24$이다.",
    solve(stem) {
      const [gap, a, b] = readNumbers(stem, /PQ=(\d+)\$.*PB:QC=(\d+):(\d+)/);
      for (let short = 1; short <= gap * Math.max(a, b); short++)
        if (b * short === a * (short + gap)) return 2 * short + gap;
      return (gap * (a + b)) / (b - a);
    },
  }),
  construction({
    key: "two-parabolas-vertex-inside-one-interval",
    title: "꼭짓점 포함 여부가 다른 두 포물선의 값 범위 비교",
    grade: "중3",
    section: "이차함수의 최댓값과 최솟값",
    difficulty: "심화하",
    basis:
      "같은 닫힌 구간에서 한 함수는 내부 꼭짓점을, 다른 함수는 구간 양 끝을 사용해 범위를 비교한다.",
    stem: "$0\\le x\\le3$에서 $f(x)=(x-2)^2+3$, $g(x)=(x+1)^2-2$를 비교한다. 각 함수에서 최댓값과 최솟값의 차를 구하고, $g$에서 구한 차에서 $f$에서 구한 차를 빼면?",
    answer: 11,
    distractors: [10, 12, 15, 19],
    solution:
      "$f$는 $x=2$에서 최솟값 $3$을, 꼭짓점에서 더 먼 끝점인 $x=0$에서 최댓값 $7$을 가져 차가 $4$이다. $g$는 꼭짓점이 $x=-1$에 있어 구간에서 증가하므로 $x=0$에서 최솟값 $-1$, $x=3$에서 최댓값 $14$를 갖는다. 두 차를 빼면 $15-4=11$이다.",
    solve(stem) {
      const [lo, hi, f, fc, g, gc] = readNumbers(
        stem,
        /\$(\d+)\\le x\\le(\d+)\$.*f\(x\)=\(x-(\d+)\)\^2\+(\d+).*g\(x\)=\(x\+(\d+)\)\^2-(\d+)/,
      );
      const spread = (center: number, offset: number) => {
        const values = Array.from(
          { length: hi - lo + 1 },
          (_, i) => (lo + i - center) ** 2 + offset,
        );
        return Math.max(...values) - Math.min(...values);
      };
      return spread(-g, -gc) - spread(f, fc);
    },
  }),
];
