import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { readGivens } from "../m2Phase2Written/readGivens";
import { numbers } from "../m2Systems/common";

function prompt(past: number, future: number) {
  return `형과 동생의 나이를 같은 날을 기준으로 비교한다. 형이 동생의 현재 나이였을 때 두 사람의 나이 합은 $${past}$살이었다. 앞으로 동생이 형의 현재 나이가 될 때에는 두 사람의 나이 합이 $${future}$살이 된다. 두 사람의 현재 나이를 각각 구하고, 형의 나이가 동생 나이의 $\\frac{3}{2}$배가 되는 때가 지금부터 몇 년 전 또는 몇 년 후인지 구하시오.`;
}

const when = (shift: number) =>
  `$${Math.abs(shift)}$년 ${shift < 0 ? "전" : "후"}`;
const result = (x: number, y: number, t: number) =>
  `현재 형은 $${x}$살, 동생은 $${y}$살이고, 형의 나이가 동생 나이의 $\\frac{3}{2}$배가 되는 때는 지금부터 ${when(t)}이다.`;

function make(x: number, y: number) {
  const d = x - y;
  const past = 3 * y - x;
  const future = 3 * x - y;
  const t = 2 * x - 3 * y;
  const answer = result(x, y, t);
  return {
    parameters: { past, future },
    branch:
      t < 0 ? "세 배와 두 배가 과거에 같음" : "세 배와 두 배가 미래에 같음",
    content: prompt(past, future),
    ...response(
      answer,
      mark(
        `형과 동생의 현재 나이를 각각 $x$살, $y$살이라 하면 나이 차는 항상 $x-y$살이다. 형이 $y$살이었던 때는 $x-y$년 전이므로 그때 동생은 $y-(x-y)=2y-x$살이었다. 동생이 $x$살이 되는 때는 $x-y$년 후이므로 그때 형은 $x+(x-y)=2x-y$살이다.`,
        "나이 차가 일정함을 써서 과거나 미래의 두 나이를 바르게 나타냈다.",
        "현재 나이와 나이 차를 두 문자로 놓고 과거와 미래의 나이를 정리해도 된다.",
        "같은 시점에서 두 사람의 나이 변화량을 서로 다르게 두었다.",
      ),
      "그 두 시점은 현재로부터 같은 햇수만큼 앞뒤에 있다.",
      mark(
        `두 시점에서 나이를 더하면 각각 $3y-x=${past}$, $3x-y=${future}$이다. 두 식을 더하면 $2(x+y)=${past + future}$이고, 둘째 식에서 첫째 식을 빼면 $4(x-y)=${future - past}$이다. 따라서 $x+y=${x + y}$, $x-y=${d}$이고 $x=${x}$, $y=${y}$이다. 두 시점은 각각 $${d}$년 전과 후이고, 그때의 나이 합은 $${y}+${y - d}=${past}$, $${x + d}+${x}=${future}$이다.`,
        "두 시점의 나이 합을 나타내는 연립방정식을 세웠다.",
        "과거의 합과 미래의 합의 차를 네 명분의 나이 차로 보고 계산해도 된다.",
        "두 식을 세울 때 조회 시점의 나이와 현재 나이를 섞어 더했다.",
      ),
      "원하는 나이 비에서 형의 나이의 두 배와 동생의 나이의 세 배는 서로 같다.",
      mark(
        `지금보다 $t$년 뒤의 나이를 $${x}+t$, $${y}+t$로 놓는다. 이 식에서 $t$가 음수이면 과거이다. 원하는 나이 비를 나타내면 $2(${x}+t)=3(${y}+t)$이므로 $t=${t}$이다. 따라서 지금부터 ${when(t)}이며, 그때 형은 $${x + t}$살이고 동생은 $${y + t}$살이므로 실제로 $2\\times${x + t}=3\\times${y + t}$이다. ${answer}`,
        "같은 시간 변화량을 두 나이에 반영해 비에 대한 식을 만들었다.",
        "맞는 나이 비에서는 동생 나이의 절반이 두 사람의 나이 차라는 사실을 써도 된다.",
        "시간 변화량의 부호를 현재보다 앞인지 뒤인지 판단할 때 거꾸로 적용했다.",
      ),
    ),
  };
}

export const crossedAgeSnapshots = written({
  id: "reasoning-m2-lower-crossed-age-snapshots",
  grade: "중2",
  section: numbers,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "서로의 현재 나이가 되는 시점의 나이 합",
  insight:
    "변하지 않는 나이 차가 두 시점까지의 시간도 결정한다. 과거와 미래의 나이 합으로 현재 나이를 찾고, 원하는 나이 비가 되는 시점을 다시 구한다.",
  prerequisites: ["m2-03-02-c3", "m2-03-02-c6"],
  cases: [
    make(16, 12),
    make(19, 12),
    make(19, 14),
    make(21, 13),
    make(22, 16),
    make(24, 15),
    make(26, 19),
    make(25, 16),
  ],
  inspect(content) {
    const [past, future] = readGivens(content, prompt);
    requireCondition(past > 0 && future > past && future < 100);
    const [x, y] = only(
      range(1, future - 1).flatMap((older) =>
        range(1, older - 1)
          .filter((younger) => {
            const gap = older - younger;
            return (
              younger >= gap &&
              younger + (younger - gap) === past &&
              older + (older + gap) === future
            );
          })
          .map((younger) => [older, younger]),
      ),
    );
    const t = only(
      range(-y, future).filter(
        (shift) => y + shift > 0 && (x + shift) * 2 === (y + shift) * 3,
      ),
    );
    requireCondition(t !== 0);
    return proof(
      result(x, y, t),
      ["$y-(x-y)=2y-x$", "$x+(x-y)=2x-y$"],
      [`$3y-x=${past}$`, `$3x-y=${future}$`, `$x=${x}$`, `$y=${y}$`],
      [`$2(${x}+t)=3(${y}+t)$`, `$t=${t}$`, when(t)],
    );
  },
});
