import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const tex = String.raw;
const graphs = "이차함수 y=ax^2+bx+c의 그래프";
const trigonometry = "삼각비의 뜻";

export const DECEMBER_15_GRAPH_AND_TRIGONOMETRY_CONSTRUCTIONS = [
  construction({
    key: "recover-a-parabola-from-two-lines-each-meeting-it-once",
    title: "각각 한 점에서 만나는 두 직선으로 포물선 알아내기",
    grade: "중3",
    section: graphs,
    difficulty: "심화상",
    basis:
      "두 직선에 대한 교점의 일차항이 다르게 바뀌고 각 교점 방정식의 중근 조건이 결합된다.",
    stem: "이차함수 $f(x)=x^2+bx+c$의 그래프는 직선 $y=6x+1$과 한 점에서 만나고, 직선 $y=-2x+17$과도 한 점에서 만난다. $f(-3)$의 값은?",
    answer: 32,
    distractors: [14, 20, 26, 38],
    solution:
      "각 직선의 식을 이차함수의 식과 같게 놓으면 $x^2+(b-6)x+c-1=0$, $x^2+(b+2)x+c-17=0$이다. 각각 실근이 하나이므로 완전제곱식으로 정리했을 때 $4(c-1)=(b-6)^2$, $4(c-17)=(b+2)^2$이다. 두 식을 빼면 $64=32-16b$이므로 $b=-2$이다. 따라서 $c=17$이고, $f(-3)=9+6+17=32$이다.",
    solve(stem) {
      const [m, n, p, q, x] = readNumbers(
        stem,
        /\$y=(-?\d+)x\+(\d+)\$.*\$y=(-?\d+)x\+(\d+)\$.*\$f\((-?\d+)\)\$/,
      );
      const separation = p - m;
      if (!separation) return NaN;
      // The two intersection inputs have a fixed difference as the line slopes differ.
      const summedInputs = (2 * (n - q)) / separation;
      const u = (summedInputs - separation / 2) / 2;
      const b = m - 2 * u;
      const c = n + u ** 2;
      return x * (x + b) + c;
    },
  }),
  construction({
    key: "infer-a-parabola-from-its-crossings-with-its-own-forward-difference",
    title: "자기 함숫값의 증가량을 나타낸 직선과 만나는 포물선",
    grade: "중3",
    section: graphs,
    difficulty: "심화상",
    basis:
      "같은 포물선에서 만든 증가량의 일차식과 포물선의 교점으로 계수 간 관계를 찾아 꼭짓점을 구한다.",
    stem: "$f(x)=ax^2+bx+c$ ($a>0$)의 그래프와 $g(x)=f(x+2)-f(x)$의 그래프가 만나는 두 점의 $x$좌표는 $-2$와 $4$이다. $g(2)=32$일 때, $f(x)$의 그래프의 꼭짓점의 $y$좌표는?",
    answer: -2,
    distractors: [-16, -8, 0, 2],
    solution:
      "$g(x)=4ax+4a+2b$이고 $f(x)-g(x)$의 이차항 계수는 $a$이다. 교점의 $x$좌표가 $-2,4$이므로 $f(x)-g(x)=a(x+2)(x-4)$이다. 일차항의 계수를 비교하면 $b-4a=-2a$, 상수항을 비교하면 $c-4a-2b=-8a$이다. 따라서 $b=2a$, $c=0$이다. $g(2)=16a=32$이므로 $a=2$이다. $f(x)=2(x+1)^2-2$에서 꼭짓점의 $y$좌표는 $-2$이다.",
    solve(stem) {
      const [step, left, right, input, reading] = readNumbers(
        stem,
        /\$g\(x\)=f\(x\+(\d+)\)-f\(x\)\$.*\$(-?\d+)\$와 \$(-?\d+)\$.*\$g\((-?\d+)\)=(\d+)\$/,
      );
      // The difference line has slope 2as and vanishes at the original axis minus s/2.
      const zero = (left + right - 3 * step) / 2;
      const gSlope = reading / (input - zero);
      const g = (x: number) => reading + (x - input) * gSlope;
      const a = gSlope / (2 * step);
      const f = (x: number) => g(x) + a * (x - left) * (x - right);
      const center = (left + right) / 2 - step;
      return f(center);
    },
  }),
  construction({
    key: "find-an-integral-ramp-under-two-different-trigonometric-limits",
    title: "사인과 탄젠트의 허용 기준을 함께 만족하는 정수 길이",
    grade: "중3",
    section: trigonometry,
    difficulty: "심화상",
    basis:
      "같은 각을 재는 두 삼각비의 분모가 다름을 이용해 범위를 좁히고 빗변의 정수 길이까지 검토한다.",
    stem: tex`수평인 바닥에서 $12$ m 높이까지 곧게 이어지는 경사로가 있다. 경사로가 바닥과 이루는 예각을 $\theta$라 할 때, $\sin\theta\le\dfrac35$이고 $\tan\theta>\dfrac35$이다. 바닥에서 경사로가 시작하는 지점부터 경사로 끝 바로 아래까지의 수평 거리와 경사로의 길이가 각각 자연수 m일 때, 경사로의 길이는 몇 m인가?`,
    answer: 20,
    distractors: [15, 16, 19, 21],
    solution: tex`경사로의 길이를 $L$ m, 수평 거리를 $d$ m라 한다. $12/L\le3/5$이므로 $L\ge20$이고, $12/d>3/5$이므로 $d<20$이다. $L^2=d^2+144$에서 $d\ge16$이다. $d=16$이면 $L=20$이고, $d=17,18,19$이면 $L^2$은 각각 $433,468,505$로 제곱수가 아니다. 따라서 경사로의 길이는 $20$ m이다.`,
    solve(stem) {
      const [rise, sinTop, sinBottom, tanTop, tanBottom] = readNumbers(
        stem,
        /\$(\d+)\$ m 높이.*\\sin\\theta\\le\\dfrac(\d)(\d).*\\tan\\theta>\\dfrac(\d)(\d)/,
      );
      const lengths = [];
      for (let run = 1; tanTop * run < tanBottom * rise; run++) {
        const length = Math.hypot(rise, run);
        if (Number.isInteger(length) && sinTop * length >= sinBottom * rise)
          lengths.push(length);
      }
      return lengths.length === 1 ? lengths[0] : NaN;
    },
  }),
  construction({
    key: "determine-total-rise-of-two-ramps-by-integer-side-scale",
    title: "두 경사로의 삼각비와 전체 길이에서 높이의 합 찾기",
    grade: "중3",
    section: trigonometry,
    difficulty: "심화상",
    basis:
      "각 탄젠트에서 직각삼각형의 정수 길이 비를 복원하고 두 경사로에 붙는 서로 다른 배율을 제한한다.",
    stem: tex`높이가 서로 다를 수 있는 두 경사로가 있다. 수평 바닥과 이루는 예각의 탄젠트는 첫째가 $\dfrac34$, 둘째가 $\dfrac5{12}$이다. 각 경사로의 수평 거리와 높이, 경사로 길이는 각각 자연수 m이다. 두 경사로의 길이 합이 $155$ m이고 수평 거리의 합이 $134$ m 이상일 때, 높이의 합은 몇 m인가?`,
    answer: 65,
    distractors: [54, 60, 70, 79],
    solution: tex`탄젠트는 높이를 수평 거리로 나눈 값이다. 첫째의 높이, 수평 거리, 길이는 $3u,4u,5u$이고 둘째는 $5v,12v,13v$이다. 두 비가 모두 기약비이므로 $u,v$는 자연수이다. $5u+13v=155$에서 $v$는 $5$의 배수이고 $v<12$이므로 $v=5$ 또는 $10$이다. $v=5$이면 $u=18$이고 수평 거리의 합이 $132$ m이다. $v=10$이면 $u=5$이고 수평 거리의 합이 $140$ m이므로 조건을 만족한다. 이때 높이의 합은 $3\cdot5+5\cdot10=65$ m이다.`,
    solve(stem) {
      const [firstRise, firstRun, secondRise, secondRun, totalLength, minRun] =
        readNumbers(
          stem,
          /\\dfrac(\d)(\d).*\\dfrac(\d)\{(\d+)\}.*길이 합이 \$(\d+)\$ m.*거리의 합이 \$(\d+)\$ m/,
        );
      const heights = new Set<number>();
      for (let runA = 1; runA < totalLength; runA++) {
        const riseA = (firstRise * runA) / firstRun;
        const lengthA = Math.hypot(runA, riseA);
        if (!Number.isInteger(riseA) || !Number.isInteger(lengthA)) continue;
        const lengthB = totalLength - lengthA;
        if (lengthB <= 0) break;
        const runB = (lengthB * secondRun) / Math.hypot(secondRun, secondRise);
        const riseB = (secondRise * runB) / secondRun;
        if (
          Number.isInteger(runB) &&
          Number.isInteger(riseB) &&
          runA + runB >= minRun
        )
          heights.add(riseA + riseB);
      }
      return heights.size === 1 ? [...heights][0] : NaN;
    },
  }),
];
