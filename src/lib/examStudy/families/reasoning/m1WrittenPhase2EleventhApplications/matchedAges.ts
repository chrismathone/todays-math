import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const stem =
  /^두 형제의 생일은 같은 날짜이고 오늘은 두 사람의 생일이다\. 나이는 태어났을 때를 \$0\$살로 하고 생일마다 한 살씩 늘어난다\. 형이 지금 동생과 같은 나이였던 생일의 두 사람 나이의 합은 \$(\d+)\$살, 동생이 지금 형과 같은 나이가 되는 생일의 두 사람 나이의 합은 \$(\d+)\$살이라는 기록이 있다\. 두 생일에 두 사람 모두 태어난 상태여야 할 때, 이 기록이 가능한지 판단하시오\. 가능하면 지금 나이를 형, 동생 순으로 구하시오\. 풀이를 쓰시오\.$/u;

function answerText(older?: number, younger?: number) {
  return older === undefined
    ? "두 기록을 함께 만족하는 나이는 없다."
    : `지금 형은 $${older}$살, 동생은 $${younger}$살이다.`;
}

function sums(past: number, future: number) {
  return `$s-2d=${past}$, $s+2d=${future}$`;
}

function gapEquation(past: number, future: number) {
  return `$4d=${future - past}$`;
}

function make([past, future]: number[]): ReasoningCase {
  const gap = (future - past) / 4;
  const sum = (future + past) / 2;
  const younger = (sum - gap) / 2;
  const older = younger + gap;
  const agesAreIntegers =
    Number.isInteger(younger) && Number.isInteger(older) && gap > 0;
  const born = agesAreIntegers && younger >= gap;
  const time = `지금 두 사람의 나이 차를 $d$살, 합을 $s$살로 나타낸다. 나이 차는 늘 같으므로 형이 지금의 동생 나이였던 때는 $d$년 전이고, 동생이 지금의 형 나이가 되는 때는 $d$년 뒤이다. 두 나이의 합은 $d$년 전에는 $2d$만큼 작고 $d$년 뒤에는 $2d$만큼 크므로 ${sums(past, future)}이다.`;
  const gapRecovery = `두 번째 식에서 첫 번째 식을 빼면 ${gapEquation(past, future)}이다. 따라서 $d=${gap}$이다. 첫 번째 식에 넣으면 $s=${sum}$이다.`;
  const restored = `지금 동생의 나이를 $x$살이라 하면 형의 나이는 $(x+${gap})$살이므로 $2x+${gap}=${sum}$에서 $x=${younger}$, $x+${gap}=${older}$이다.`;
  const check = !agesAreIntegers
    ? `지금 나이가 각각 $${older}$살과 $${younger}$살이어야 하는데, 주어진 생일에서의 나이는 정수여야 한다.`
    : born
      ? `$${gap}$년 전 나이는 $${older - gap}$살과 $${younger - gap}$살로 둘 다 영 이상이며 합은 $${past}$살이다. $${gap}$년 뒤 나이는 $${older + gap}$살과 $${younger + gap}$살이고 합은 $${future}$살이다. 두 시점의 형과 동생 나이는 각각 지금 동생과 형의 나이와 같다.`
      : `$${gap}$년 전 동생의 나이를 계산하면 $${younger - gap}$살로 영보다 작다. 그때 동생이 태어난 상태여야 한다는 조건에 맞지 않는다.`;
  const answer = born ? answerText(older, younger) : answerText();
  return {
    parameters: { past, future },
    branch: !agesAreIntegers
      ? "생일 나이가 정수 아님"
      : !born
        ? "태어나기 전"
        : younger === gap
          ? "태어난 날"
          : "가능",
    content: `두 형제의 생일은 같은 날짜이고 오늘은 두 사람의 생일이다. 나이는 태어났을 때를 $0$살로 하고 생일마다 한 살씩 늘어난다. 형이 지금 동생과 같은 나이였던 생일의 두 사람 나이의 합은 $${past}$살, 동생이 지금 형과 같은 나이가 되는 생일의 두 사람 나이의 합은 $${future}$살이라는 기록이 있다. 두 생일에 두 사람 모두 태어난 상태여야 할 때, 이 기록이 가능한지 판단하시오. 가능하면 지금 나이를 형, 동생 순으로 구하시오. 풀이를 쓰시오.`,
    answer,
    steps: [time, gapRecovery, restored, check, answer],
    methods: [
      mark(
        time,
        "과거 또는 미래의 한 시점이 지금과 몇 년 차이 나는지를 두 사람의 나이 차로 나타냈다.",
        "두 나이의 시간 차이를 표시하여 기록 시점마다 두 나이를 더했다.",
        "두 기록에서 각 사람의 나이가 다르게 변한다고 놓았다.",
      ),
      mark(
        `${gapRecovery} ${restored}`,
        "두 합의 차에서 두 사람의 나이 차를 바르게 복원했다.",
        "두 기록의 합을 평균하여 지금의 합을 구한 뒤 나이 차와 함께 사용했다.",
        "두 기록의 합이 변한 양을 그대로 두 사람의 나이 차로 놓았다.",
      ),
      mark(
        `${check} ${answer}`,
        "지금 나이가 정수인지 또는 과거에 태어난 상태인지 한 조건을 바르게 확인했다.",
        "지금 나이에서 두 시점의 나이를 직접 복원해 정수 여부와 두 사람의 출생 여부를 확인했다.",
        "지금 나이만 양수이면 과거 기록도 가능하다고 판단했다.",
      ),
    ],
  };
}

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [past, future] = read(content, figure, stem).map(Number);
  for (let younger = 0; younger < future; younger++) {
    for (let older = younger + 1; older <= future; older++) {
      const years = older - younger;
      if (younger < years) continue;
      if (
        older - years + (younger - years) === past &&
        older + years + (younger + years) === future
      )
        return { past, future, answer: answerText(older, younger) };
    }
  }
  return { past, future, answer: answerText() };
}

export const matchedAges: ReasoningFamily = {
  id: "reasoning-m1-phase2-matched-present-ages",
  grade: "중1",
  section: "일차방정식의 활용(나이, 과부족, 예금)",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c5"],
  title: "서로의 지금 나이가 되는 두 생일의 기록",
  insight:
    "현재의 나이 차가 각 기록까지의 시간 차와 같으므로 과거와 미래의 합은 지금 합을 기준으로 대칭이다. 복원한 과거 나이의 실현 가능성을 확인한다.",
  cases: [
    [17, 29],
    [18, 34],
    [3, 23],
    [16, 30],
    [20, 32],
    [12, 20],
    [5, 25],
    [8, 32],
  ].map(make),
  solve(content, figure) {
    return fromPage(content, figure).answer;
  },
  methodEvidence(content, figure) {
    const { past, future, answer } = fromPage(content, figure);
    return [[sums(past, future)], [gapEquation(past, future)], [answer]];
  },
};
