import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

export const DECEMBER_15_QUADRATIC_APPLICATION_AND_GRAPH_CONSTRUCTIONS = [
  construction({
    key: "recover-first-draw-from-two-different-refills-and-a-retained-fraction",
    title: "연속해서 두 번 희석한 뒤 남은 양에서 첫 교체량 구하기",
    grade: "중3",
    section: "이차방정식의 활용",
    difficulty: "심화중",
    basis:
      "첫 교체로 남은 소금의 양에 두 번째 남는 비율을 다시 곱해 방정식을 만들고, 가능한 교체량을 고른다.",
    stem: "통에 고르게 섞인 소금물 $20$ L가 있다. 첫 번째에는 소금물 $x$ L를 덜고 같은 양의 물을 채워 잘 섞었다. 두 번째에는 이번 소금물에서 $(x+4)$ L를 덜고 같은 양의 물을 채웠다. 두 번째 교체 후 남은 소금의 양은 처음의 $\\dfrac6{25}$이었다. 첫 번째에 덜어낸 양은 몇 L인가?",
    answer: 8,
    distractors: [4, 12, 16, 28],
    solution:
      "첫 교체 후 소금은 처음의 $(20-x)/20$만큼 남고, 두 번째에는 그중 $(16-x)/20$만큼 남는다. 따라서 $(20-x)(16-x)/400=6/25$이고, 정리하면 $x^2-36x+224=(x-8)(x-28)=0$이다. 두 번째에 $x+4$ L를 덜어낼 수 있어야 하므로 처음 교체량은 $8$ L이다.",
    solve(stem) {
      const [capacity, extra, top, bottom] = readNumbers(
        stem,
        /소금물 \$(\d+)\$ L.*\$\(x\+(\d+)\)\$ L.*\\dfrac(\d)\{(\d+)\}/,
      );
      // Solve the quadratic exactly and discard the fill level outside the container.
      const b = 2 * capacity - extra,
        c =
          capacity * (capacity - extra) - (capacity * capacity * top) / bottom;
      const radical = Math.sqrt(b * b - 4 * c);
      const hits = [(b - radical) / 2, (b + radical) / 2].filter(
        (x) => x > 0 && x + extra < capacity,
      );
      return hits.length === 1 ? hits[0] : NaN;
    },
  }),
  construction({
    key: "recover-riding-speed-from-swapped-segments-and-a-time-gap",
    title: "두 속력을 바꿔 달린 자전거의 도착 시각 차로 속력 되찾기",
    grade: "중3",
    section: "이차방정식의 활용",
    difficulty: "심화중",
    basis:
      "두 사람의 이동 시간에서 공통분을 상쇄하고 서로 다른 속력으로 달린 부분이 만드는 시간 차를 식으로 나타낸다.",
    stem: "가와 나는 같은 출발점에서 동시에 자전거를 타고 출발한다. 가는 처음 $24$ km를 시속 $v$ km로, 뒤의 $12$ km를 시속 $(v+6)$ km로 달린다. 나는 앞뒤 구간의 속력을 서로 바꾸어 달린다. 도착 시각의 차가 $20$분일 때, 먼저 도착한 사람의 주행 시간은 몇 분인가?",
    answer: 140,
    distractors: [120, 130, 150, 160],
    solution:
      "더 긴 구간을 빠르게 달린 나가 먼저 도착한다. 두 주행 시간의 차는 $12/v-12/(v+6)=1/3$시간이다. 통분하면 $v(v+6)=216$이므로 $(v-12)(v+18)=0$이다. 속력은 양수이므로 $v=12$이다. 나의 시간은 $24/18+12/12=7/3$시간으로 $140$분이다.",
    solve(stem) {
      const [first, second, extra, gap] = readNumbers(
        stem,
        /처음 \$(\d+)\$ km.*뒤의 \$(\d+)\$ km.*\$\(v\+(\d+)\)\$ km.*차가 \$(\d+)\$분/,
      );
      const product = (60 * Math.abs(first - second) * extra) / gap;
      const slow = (Math.sqrt(extra * extra + 4 * product) - extra) / 2;
      const fast = slow + extra;
      return Math.min(
        (60 * first) / slow + (60 * second) / fast,
        (60 * first) / fast + (60 * second) / slow,
      );
    },
  }),
  construction({
    key: "recover-group-awards-from-a-size-dependent-rate-and-a-group-bound",
    title: "선택한 학생 수에 따라 달라지는 지급액에서 알맞은 인원 고르기",
    grade: "중3",
    section: "이차방정식의 활용",
    difficulty: "심화중",
    basis:
      "A를 고른 학생 수가 인원과 1인당 보상에 모두 들어가는 식을 세우고, 두 인원 후보를 비교 조건으로 가려낸다.",
    stem: "학생 $20$명이 A나 B 중 하나를 고른다. A를 고른 학생 한 명에게는 A를 고른 학생 수에 $2$를 더한 만큼 포인트를 주고, B를 고른 학생 한 명에게는 $14$포인트를 준다. 전체에 $248$포인트를 주었고, A를 고른 학생 수가 B를 고른 학생 수의 절반보다 많았다. A를 고른 학생 한 명은 몇 포인트를 받았는가?",
    answer: 10,
    distractors: [4, 6, 8, 14],
    solution:
      "A를 고른 학생을 $x$명이라 하면 전체 포인트는 $x(x+2)+14(20-x)=248$이다. 정리하면 $(x-4)(x-8)=0$이라서 $x=4$ 또는 $8$이다. $4$명은 나머지 $16$명의 절반보다 적고, $8$명은 나머지 $12$명의 절반보다 많다. 따라서 한 명이 받는 포인트는 $8+2=10$이다.",
    solve(stem) {
      const [count, increment, fixed, total] = readNumbers(
        stem,
        /학생 \$(\d+)\$명이.*에 \$(\d+)\$를 더한.*\$(\d+)\$포인트를 준다.*\$(\d+)\$포인트를 주었고/,
      );
      const matches = [];
      for (let a = 0; a <= count; a++)
        if (
          2 * a > count - a &&
          (a + increment) * a + fixed * (count - a) === total
        )
          matches.push(a + increment);
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
  construction({
    key: "use-two-intersections-with-an-input-scaled-copy-to-recover-the-graph",
    title: "입력을 두 배로 바꾼 포물선과의 두 교점으로 함수 복원하기",
    grade: "중3",
    section: "이차함수와 그래프",
    difficulty: "심화상",
    basis:
      "입력이 같은 교점과 대칭인 입력에서 생긴 교점을 구별한 뒤, 두 높이에서 함수의 계수를 정한다.",
    stem: "$f(x)=a(x-h)^2+k$이고 $a\\ne0$이다. $y=f(x)$와 $y=f(2x-3)$의 그래프가 점 $(3,41)$, $(-1,9)$에서 만난다. $f(1)$의 값은?",
    answer: 21,
    distractors: [9, 16, 25, 41],
    solution:
      "$x=3$이면 두 함수에 넣는 수가 모두 $3$이다. $x=-1$일 때에는 $f(-1)=f(-5)$이므로 $-1$과 $-5$의 가운데인 $-3$이 대칭축의 $x$좌표이다. 따라서 $36a+k=41$, $4a+k=9$이고 $a=1,k=5$이다. 답은 $f(1)=16+5=21$이다.",
    solve(stem) {
      const [factor, shift, x1, y1, x2, y2, target] = readNumbers(
        stem,
        /f\((\d+)x-(\d+)\)\$의 그래프가 점 \$\((\d+),(\d+)\)\$, \$\((-\d+),(\d+)\)\$.*f\((\d+)\)\$의 값/,
      );
      const xf = factor * x2 - shift;
      // For f(x)=A x²+B x+C, f(x2)=f(xf) imposes B=-(x2+xf)A.
      const weight = (x: number) => x * x - (x2 + xf) * x;
      const a = (y1 - y2) / (weight(x1) - weight(x2));
      return y2 + a * (weight(target) - weight(x2));
    },
  }),
  construction({
    key: "distinct-swapped-input-output-points-on-a-single-parabola",
    title: "입력과 출력을 맞바꾼 두 점이 같은 포물선에 있을 때",
    grade: "중3",
    section: "이차함수와 그래프",
    difficulty: "심화상",
    basis:
      "두 점이 함수에 속한다는 두 등식을 비교하고, 서로 다른 입력 조건에서 공통인수를 나누어 관계를 구한다.",
    stem: "이차함수 $y=x^2-3x+1$의 그래프 위에 두 점 $(a,b)$, $(b,a)$가 있다. $a\\ne b$일 때, $ab$의 값은?",
    answer: -1,
    distractors: [-2, 0, 1, 2],
    solution:
      "$b=a^2-3a+1$이고 $a=b^2-3b+1$이다. 첫째 등식에서 둘째 등식을 빼면 $b-a=(a-b)(a+b-3)$이다. $a\\ne b$이므로 $a+b=2$이다. 이에 따라 $b=2-a$를 첫 등식에 넣으면 $a^2-2a-1=0$이다. $a(2-a)=2a-a^2=-1$이므로 $ab=-1$이다.",
    solve(stem) {
      const [linear, constant] = readNumbers(stem, /x\^2-(\d+)x\+(\d+)/);
      const total = linear - 1,
        product = constant - total;
      const difference = Math.sqrt(total * total - 4 * product);
      const lhs = (total - difference) / 2,
        rhs = (total + difference) / 2;
      const f = (x: number) => x * x - linear * x + constant;
      return lhs !== rhs &&
        Math.abs(f(lhs) - rhs) < 1e-9 &&
        Math.abs(f(rhs) - lhs) < 1e-9
        ? product
        : NaN;
    },
  }),
  construction({
    key: "recover-quadratic-scale-from-equal-successive-height-ratios",
    title: "그래프의 세 높이 비가 일정할 때 포물선의 폭 결정하기",
    grade: "중3",
    section: "이차함수와 그래프",
    difficulty: "심화상",
    basis:
      "좌우 대칭인 포물선의 세 함숫값의 비를 식으로 바꾸고, 이차항 계수가 0이 아니라는 조건으로 계수를 정한다.",
    stem: "이차함수 $f(x)=ax^2+7$에서 $f(1),f(2),f(3)$은 모두 $0$이 아니고 $\\dfrac{f(2)}{f(1)}=\\dfrac{f(3)}{f(2)}$이다. $f(4)$의 값은?",
    answer: 39,
    distractors: [25, 31, 35, 63],
    solution:
      "세 값은 $a+7,4a+7,9a+7$이다. 비의 등식에서 $(4a+7)^2=(a+7)(9a+7)$이다. 전개해 정리하면 $7a(a-2)=0$이다. 이차함수이므로 $a=0$은 제외하여 $a=2$이다. 따라서 $f(4)=32+7=39$이다.",
    solve(stem) {
      const [shift, x1, x2, x3, target] = readNumbers(
        stem,
        /ax\^2\+(\d+)\$에서 \$f\((\d+)\),f\((\d+)\),f\((\d+)\).*f\((\d+)\)\$의 값/,
      );
      const squares = [x1 * x1, x2 * x2, x3 * x3];
      const [u, v, w] = squares;
      const a = (shift * (u + w - 2 * v)) / (v * v - u * w);
      if (a === 0 || squares.some((x) => a * x + shift === 0)) return NaN;
      return a * target * target + shift;
    },
  }),
];
