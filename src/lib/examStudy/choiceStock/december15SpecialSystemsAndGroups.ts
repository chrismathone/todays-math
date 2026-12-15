import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const tex = String.raw;
const special = "해가 특수한 연립방정식";
const groups = "연립방정식의 활용(수, 평균, 나이)";

export const DECEMBER_15_SPECIAL_SYSTEM_AND_GROUP_CONSTRUCTIONS = [
  construction({
    key: "distinguish-inconsistent-and-identical-rows-when-two-coefficient-pairs-align",
    title: "두 계수의 비가 같은 경우 중 해가 없는 연립방정식 가려내기",
    grade: "중2",
    section: special,
    difficulty: "심화중",
    basis:
      "두 일차항의 계수가 비례하는 후보를 찾은 뒤 양변의 상수까지 같은 비로 변하는지 비교한다.",
    stem: tex`정수 $a$가 $0\le a\le6$을 만족한다. 연립방정식 $(a-1)x+2y=3$, $2x+(a-4)y=-6$에서 해가 없는 경우의 $a$는?`,
    answer: 5,
    distractors: [0, 1, 3, 6],
    solution: tex`두 식에서 $x$와 $y$의 계수가 같은 비가 되려면 $(a-1)(a-4)=4$이다. 이 곱은 $a=0,5$에서 $4$이다. $a=1,4$에서는 $0$, $a=2,3$에서는 음수이고, $a=6$에서는 $10$이다. $a=0$이면 둘째 식은 첫째 식의 양변에 모두 $-2$를 곱한 식이므로 해가 무수히 많다. $a=5$이면 둘째 식의 왼쪽은 첫째 식의 왼쪽의 절반이지만 오른쪽은 $3/2$가 아니라 $-6$이다. 따라서 해가 없는 값은 $a=5$이다.`,
    solve(stem) {
      const [
        min,
        max,
        firstShift,
        firstY,
        firstRight,
        secondX,
        secondShift,
        secondRight,
      ] = readNumbers(
        stem,
        /\$(\d+)\\le a\\le(\d+)\$.*\$\(a-(\d+)\)x\+(\d+)y=(\d+)\$, \$(\d+)x\+\(a-(\d+)\)y=(-?\d+)\$/,
      );
      const answers = [];
      for (let a = min; a <= max; a++) {
        const eliminatedY =
          secondX * firstY - (a - firstShift) * (a - secondShift);
        const leftover = secondX * firstRight - (a - firstShift) * secondRight;
        if (eliminatedY === 0 && leftover !== 0) answers.push(a);
      }
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
  construction({
    key: "select-a-bounded-natural-solution-on-an-infinite-solution-line",
    title: "해가 무수히 많은 연립방정식에서 조건에 맞는 자연수 해 고르기",
    grade: "중2",
    section: special,
    difficulty: "심화중",
    basis:
      "두 식이 같은 조건을 나타내게 하는 계수를 정한 뒤 한 직선 위의 자연수 해를 차의 조건으로 제한한다.",
    stem: tex`연립방정식 $3x+4y=39$, $6x+ky=78$의 해가 무수히 많다. 그중 $x,y$가 모두 자연수이고 $|x-y|\le3$인 해를 사용했을 때, $kx+y$의 값은?`,
    answer: 46,
    distractors: [14, 40, 54, 75],
    solution:
      "둘째 식의 $x$의 계수와 오른쪽 수는 첫째 식의 두 배이다. 두 식이 같은 조건을 나타내려면 $y$의 계수도 두 배여야 하므로 $k=8$이다. 첫째 식에서 $4y=39-3x$는 $3$의 배수이므로 $y$도 $3$의 배수이다. 두 미지수가 자연수이면 $y$는 $3,6,9$ 가운데 하나이고, 해당하는 $(x,y)$는 $(9,3),(5,6),(1,9)$이다. 두 수의 차가 $3$ 이하인 것은 $(5,6)$뿐이므로 $kx+y=8\\cdot5+6=46$이다.",
    solve(stem) {
      const [a, b, first, c, second, gap] = readNumbers(
        stem,
        /\$(\d+)x\+(\d+)y=(\d+)\$, \$(\d+)x\+ky=(\d+)\$.*\$\|x-y\|\\le(\d+)\$/,
      );
      if (first * c !== second * a) return NaN;
      const k = (c * b) / a;
      const answers = [];
      for (let x = 1; a * x < first; x++) {
        const y = (first - a * x) / b;
        if (
          Number.isSafeInteger(y) &&
          y > 0 &&
          Math.abs(x - y) <= gap &&
          c * x + k * y === second
        )
          answers.push(k * x + y);
      }
      return answers.length === 1 ? answers[0] : NaN;
    },
  }),
  construction({
    key: "recover-group-size-by-removing-overlapping-people-from-a-weighted-mean",
    title: "겹치는 학생을 한 번만 센 전체 평균으로 모둠 인원 구하기",
    grade: "중2",
    section: groups,
    difficulty: "심화상",
    basis:
      "두 모둠의 점수 합과 인원을 더하면 공통 학생이 두 번 들어가므로 공통 부분을 각각 한 번 뺀다.",
    stem: "같은 시험을 본 가 모둠과 나 모둠의 평균 점수는 각각 $14$점과 $18$점이다. 두 모둠에 모두 속한 학생은 $4$명이고 그들의 평균은 $16$점이다. 두 모둠에 속한 학생을 중복 없이 세면 모두 $20$명이고 이들의 평균은 $17$점이다. 나 모둠에는 몇 명이 있는가?",
    answer: 17,
    distractors: [7, 13, 16, 21],
    solution:
      "가, 나의 인원을 각각 $x,y$라 하자. 두 인원을 더하면 겹치는 $4$명을 두 번 세므로 $x+y-4=20$이다. 두 모둠 점수의 합에서도 겹친 점수 $4\\cdot16=64$점을 한 번 빼야 한다. 따라서 $14x+18y-64=20\\cdot17$이다. $x+y=24$, $14x+18y=404$에서 둘째 식에서 첫째 식의 $14$배를 빼면 $4y=68$이므로 나 모둠은 $17$명이다.",
    solve(stem) {
      const [meanA, meanB, common, meanCommon, distinct, meanAll] = readNumbers(
        stem,
        /각각 \$(\d+)\$점과 \$(\d+)\$점.*모두 속한 학생은 \$(\d+)\$명.*평균은 \$(\d+)\$점.*모두 \$(\d+)\$명.*평균은 \$(\d+)\$점/,
      );
      const candidates = [];
      for (let b = common; b <= distinct; b++) {
        const a = distinct - (b - common);
        const score = a * meanA + b * meanB - common * meanCommon;
        if (score === distinct * meanAll) candidates.push(b);
      }
      return candidates.length === 1 ? candidates[0] : NaN;
    },
  }),
  construction({
    key: "infer-the-age-gap-when-two-recorded-times-are-defined-by-ages",
    title: "몇 년 전과 몇 년 뒤가 두 사람의 나이로 정해지는 기록",
    grade: "중2",
    section: groups,
    difficulty: "심화상",
    basis:
      "두 시점까지의 기간을 지금의 나이로 나타내야 두 기록을 연립방정식으로 연결할 수 있다.",
    stem: "딸이 $10$살이었을 때 어머니의 나이는 지금 딸 나이의 두 배였다. 딸이 지금 어머니의 나이가 되는 해에는 어머니와 딸의 나이의 합이 $114$살이다. 지금 두 사람의 나이 차는 몇 살인가? 두 사람의 나이는 해가 지날 때마다 각각 한 살씩 늘어난다.",
    answer: 26,
    distractors: [18, 24, 28, 44],
    solution:
      "지금 딸의 나이를 $x$, 어머니의 나이를 $y$라 하자. 딸이 $10$살일 때까지 거슬러 가는 기간은 $x-10$년이므로 $y-(x-10)=2x$이다. 딸이 $y$살에 도달하려면 $y-x$년이 지나므로 그때 어머니는 $2y-x$살이다. 따라서 $3y-x=114$이다. $y=3x-10$을 대입하면 $8x-30=114$이므로 $x=18$, $y=44$이다. 나이 차는 $26$살이다.",
    solve(stem) {
      const [pastDaughter, futureTotal] = readNumbers(
        stem,
        /딸이 \$(\d+)\$살이었을 때.*합이 \$(\d+)\$살/,
      );
      const results = [];
      for (let gap = 1; gap < futureTotal; gap++) {
        const nowDaughter = (futureTotal - 3 * gap) / 2;
        const nowMother = nowDaughter + gap;
        if (
          nowDaughter > pastDaughter &&
          Number.isSafeInteger(nowDaughter) &&
          pastDaughter + gap === 2 * nowDaughter &&
          nowMother + (nowMother + gap) === futureTotal
        )
          results.push(gap);
      }
      return results.length === 1 ? results[0] : NaN;
    },
  }),
];
