import { readNumbers } from "../families/multipleChoice/shared";
import { construction } from "./constructions";

export const EXTENSION_UPPER = [
  construction({
    key: "quadrant-translation-and-coordinate-order",
    title: "대칭 뒤 두 좌표의 부호와 절댓값 순서로 격자점 거르기",
    grade: "중1",
    section: "순서쌍과 좌표평면(응용)",
    difficulty: "심화상",
    basis:
      "대칭과 평행이동을 좌표에 순서대로 적용하고, 두 사분면 조건과 좌표의 절댓값 비교를 함께 사용한다.",
    stem: "점 $P(x,y)$는 제2사분면에 있고 두 좌표가 모두 $-5$ 이상 $5$ 이하의 정수이다. $P$를 $x$축에 대하여 대칭이동한 뒤 오른쪽으로 $4$만큼, 위로 $3$만큼 옮긴 점을 $Q$라 하자. $Q$가 제4사분면에 속하고 $Q$의 세로좌표 절댓값이 가로좌표보다 작을 때, 가능한 $P$는 몇 개인가?",
    answer: 3,
    distractors: [2, 4, 5, 6],
    solution:
      "$Q=(x+4,3-y)$이다. $P$가 제2사분면이고 $Q$가 제4사분면이려면 $x=-3,-2,-1$이고 $y=4,5$이다. $Q$의 가로좌표가 차례로 $1,2,3$일 때 가능한 세로좌표 절댓값 $1,2$ 중 가로좌표보다 작은 수는 각각 $0,1,2$개이다. 합은 $3$이다.",
    solve(stem) {
      const [lo, hi, right, up] = readNumbers(
        stem,
        /\$(-?\d+)\$ 이상 \$(\d+)\$ 이하.*오른쪽으로 \$(\d+)\$만큼, 위로 \$(\d+)\$만큼/,
      );
      let total = 0;
      for (let x = lo; x < 0; x++)
        for (let y = 1; y <= hi; y++) {
          const horizontal = x + right;
          const vertical = up - y;
          if (horizontal > 0 && vertical < 0 && vertical + horizontal > 0)
            total++;
        }
      return total;
    },
  }),
  construction({
    key: "interleaved-histograms-with-frequency-ratio",
    title: "계급 경계가 엇갈리는 두 히스토그램의 겹치는 도수 복원",
    grade: "중1",
    section: "히스토그램",
    difficulty: "심화상",
    basis: "너비가 다른 계급을 공통 경계에서 나누어 도수 합과 비를 적용한다.",
    stem: "같은 자료를 두 히스토그램으로 그렸다. 막대 높이는 모두 도수이고, 어떤 자료도 범위 밖에 있지 않다. 가의 세 계급 경계는 $0,4,8,12$이고 도수는 순서대로 $8,13,11$이다. 나의 네 계급 경계는 $0,3,6,9,12$이다. 나의 첫째와 셋째 도수는 각각 $5,7$이고 둘째와 넷째 도수의 비는 $3:2$이다. 모든 계급은 왼쪽 경계 이상 오른쪽 경계 미만일 때, $6$ 이상 $8$ 미만인 자료는 몇 개인가?",
    answer: 4,
    distractors: [3, 6, 7, 9],
    solution:
      "두 그림의 전체 도수는 $8+13+11=32$이다. 나의 둘째와 넷째 도수 합은 $32-5-7=20$이고 비가 $3:2$이므로 둘째 도수는 $12$이다. $3$ 이상 $4$ 미만은 $8-5=3$개이다. 따라서 $4$ 이상 $6$ 미만은 $12-3=9$개이고, $6$ 이상 $8$ 미만은 $13-9=4$개이다.",
    solve(stem) {
      const [a, b, c, first, third, p, q] = readNumbers(
        stem,
        /도수는 순서대로 \$(\d+),(\d+),(\d+)\$.*각각 \$(\d+),(\d+)\$.*비는 \$(\d+):(\d+)\$/,
      );
      // Both diagrams count all measurements below the given endpoints.
      const below6 = first + ((a + b + c - first - third) * p) / (p + q);
      return a + b - below6;
    },
  }),
  construction({
    key: "shifted-quadratic-roots-in-a-ratio-band",
    title: "매개변수에 따라 함께 변하는 두 근과 배수 범위",
    grade: "중3",
    section: "이차방정식의 근의 공식과 응용",
    difficulty: "심화상",
    basis:
      "고정된 두 근의 차를 식의 구조에서 읽고 양의 근과 두 배수 경계를 모두 적용한다.",
    stem: "$1$ 이상 $15$ 이하의 정수 $k$에 대해 $x^2-(2k+1)x+k(k+1)-12=0$을 생각하자. 두 근이 모두 양수이며 큰 근이 작은 근의 $2$배 이상, $3$배 미만일 때 가능한 $k$의 값을 모두 더하면?",
    answer: 34,
    distractors: [17, 24, 45, 55],
    solution:
      "식을 $(x-k)(x-k-1)=12$로 나타내면 $x-k=4$ 또는 $x-k=-3$이다. 두 근은 $k+4,k-3$이다. $k-3>0$, $2(k-3)\\le k+4<3(k-3)$이므로 가능한 정수는 $7,8,9,10$이다. 합은 $34$이다.",
    solve(stem) {
      const [lo, hi, offset, factor, bound] = readNumbers(
        stem,
        /\$(\d+)\$ 이상 \$(\d+)\$ 이하.*k\(k\+1\)-(\d+)=0.*\$(\d+)\$배 이상, \$(\d+)\$배 미만/,
      );
      let sum = 0;
      for (let k = lo; k <= hi; k++) {
        const linear = 2 * k + 1;
        const discriminant = linear ** 2 - 4 * (k * (k + 1) - offset);
        if (discriminant <= 0) continue;
        const a = (linear - Math.sqrt(discriminant)) / 2;
        const b = (linear + Math.sqrt(discriminant)) / 2;
        if (a > 0 && factor * a <= b && b < bound * a) sum += k;
      }
      return sum;
    },
  }),
  construction({
    key: "count-of-similar-blocks-from-total-volume",
    title: "세 크기의 닮은 블록 개수를 전체 부피에서 복원",
    grade: "중2",
    section: "닮은 도형의 넓이의 비와 부피의 비",
    difficulty: "심화상",
    basis:
      "닮음비를 부피비로 바꾸고 전체 개수와 부피의 두 조건을 만족하는 정수 개수를 찾는다.",
    stem: "서로 닮은 블록 세 종류에서 작은 것, 중간 것, 큰 것의 대응하는 길이의 비는 $1:2:3$이다. 각각 적어도 한 개씩 사용하여 블록을 합해 $9$개 놓았더니 전체 부피가 작은 블록 하나 부피의 $82$배이다. 중간 블록과 큰 블록의 개수를 더하면?",
    answer: 5,
    distractors: [2, 3, 4, 7],
    solution:
      "부피의 비는 $1:8:27$이다. 작은·중간·큰 블록의 개수를 $a,b,c$라 하면 $a+b+c=9$, $a+8b+27c=82$이므로 $7b+26c=73$이다. $b,c$는 양의 정수이고 $26c<73$이므로 $c$는 $1$ 또는 $2$이다. $c=2$일 때만 $b=3$이므로 $b+c=5$이다.",
    solve(stem) {
      const [p, q, r, count, volume] = readNumbers(
        stem,
        /비는 \$(\d+):(\d+):(\d+)\$.*합해 \$(\d+)\$개.*\$(\d+)\$배/,
      );
      const matches = [];
      for (let b = 1; b < count; b++)
        for (let c = 1; b + c < count; c++) {
          const a = count - b - c;
          if (a * p ** 3 + b * q ** 3 + c * r ** 3 === volume * p ** 3)
            matches.push(b + c);
        }
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
  construction({
    key: "integer-parabola-outputs-with-two-preimages",
    title: "같은 함숫값이 두 번 나타나는 수로 대칭축 복원",
    grade: "중3",
    section: "이차함수와 그래프",
    difficulty: "심화상",
    basis:
      "정수 입력 범위에서 대칭축 좌우에 짝이 모두 남는 거리만 세어 가능한 축을 찾는다.",
    stem: "$h$는 $1$ 이상 $7$ 이하의 정수이고 $f(x)=(x-h)^2$이다. $0$ 이상 $8$ 이하의 모든 정수 $x$에서 함숫값을 구했더니 정확히 두 번 나타나는 서로 다른 함숫값이 $2$개이다. 가능한 각 $h$에서의 $f(1)$을 모두 더하면?",
    answer: 26,
    distractors: [10, 16, 25, 36],
    solution:
      "$h$에서 거리가 $d>0$인 두 정수 $h-d,h+d$가 모두 범위 안에 있을 때만 $d^2$이 두 번 나타난다. 가능한 자연수 $d$의 개수는 $h$와 $8-h$ 중 작은 수이므로 그것이 $2$일 때 $h=2$ 또는 $h=6$이다. 각각 $f(1)=1,25$이므로 합은 $26$이다.",
    solve(stem) {
      const [from, to, low, high, multiplicity, at] = readNumbers(
        stem,
        /\$(\d+)\$ 이상 \$(\d+)\$ 이하의 정수이고.*\$(\d+)\$ 이상 \$(\d+)\$ 이하의 모든 정수.*함숫값이 \$(\d+)\$개.*f\((\d+)\)/,
      );
      let sum = 0;
      for (let h = from; h <= to; h++) {
        const counts = new Map<number, number>();
        for (let x = low; x <= high; x++) {
          const v = (x - h) ** 2;
          counts.set(v, (counts.get(v) ?? 0) + 1);
        }
        if ([...counts.values()].filter((n) => n === 2).length === multiplicity)
          sum += (at - h) ** 2;
      }
      return sum;
    },
  }),
  construction({
    key: "integer-intersection-with-variable-intercept-and-slope",
    title: "기울기와 절편이 함께 바뀌는 두 직선의 정수 교점",
    grade: "중2",
    section: "일차함수의 그래프와 연립방정식의 해",
    difficulty: "심화상",
    basis:
      "같은 가로좌표에서 함숫값을 같게 놓고, 정수 해와 교점이 없는 경우를 함께 판정한다.",
    stem: "정수 $m$은 $1$ 이상 $10$ 이하이다. 두 직선 $y=(m-1)x+8$, $y=3x+m$의 교점이 하나이고 그 교점의 $x$좌표는 $1$ 이상 $5$ 이하의 정수이다. 가능한 각 $m$에서 교점의 $y$좌표를 모두 더하면?",
    answer: 29,
    distractors: [11, 18, 27, 33],
    solution:
      "두 식을 같게 두면 $(m-4)x=m-8$이다. $m=4$는 해가 없다. 나머지는 $x=1-4/(m-4)$이므로 $m-4$는 $4$의 약수 또는 음의 약수여야 한다. 범위 안에서 양의 정수 $x$가 $5$ 이하인 경우는 $(m,x)=(2,3),(3,5)$뿐이다. $y=3x+m$으로 구한 두 값은 $11,18$이므로 합은 $29$이다.",
    solve(stem) {
      const [lo, hi, delta, intercept, slope, startX, endX] = readNumbers(
        stem,
        /\$(\d+)\$ 이상 \$(\d+)\$ 이하.*y=\(m-(\d+)\)x\+(\d+).*y=(\d+)x\+m.*\$(\d+)\$ 이상 \$(\d+)\$ 이하/,
      );
      let sum = 0;
      for (let x = startX; x <= endX; x++) {
        for (let m = lo; m <= hi; m++) {
          if (m - delta === slope) continue;
          const second = slope * x + m;
          if ((m - delta) * x + intercept === second) sum += second;
        }
      }
      return sum;
    },
  }),
];
