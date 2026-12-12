import type { ReasoningCase } from "../types";
import { readPrompt } from "../upper/shared";
import { mark, sixth } from "./common";

type Strip = [
  direction: "왼쪽" | "오른쪽",
  total: number,
  animals: number,
  left: number,
  right: number,
];

function repair([
  direction,
  total,
  animals,
  left,
  right,
]: Strip): ReasoningCase {
  const actual = (animals * 100) / total;
  const shown = right - left;
  const wide = shown > actual;
  const toLeft = direction === "오른쪽";
  const first = wide !== toLeft;
  const original = first ? left : right;
  const start = first ? right - actual : left;
  const end = first ? right : left + actual;
  const position = first ? start : end;
  const side = first ? "왼쪽" : "오른쪽";
  const correction = toLeft ? "왼쪽" : "오른쪽";
  const people = (total * start) / 100;
  const scenes = (total * (100 - end)) / 100;
  const answer = `$${original}\\%$에서 $${position}\\%$로 수정, 인물 $${people}$장, 동물 $${animals}$장, 풍경 $${scenes}$장`;
  return {
    parameters: { total, animals, left, right, direction },
    branch: `동물 부분이 ${wide ? "길어져" : "짧아져"} ${side} 경계를 고치는 경우`,
    content: `엽서 $${total}$장을 그림에 따라 나누어 띠그래프에 왼쪽부터 인물, 동물, 풍경 순으로 나타냈다. 왼쪽 끝을 $0\\%$, 오른쪽 끝을 $100\\%$로 할 때 두 경계를 각각 $${left}\\%$, $${right}\\%$에 그렸다.\n\n동물 엽서는 실제로 $${animals}$장이다. 두 경계 중 하나만 알맞은 위치보다 ${direction}에 잘못 그렸다. 어느 경계를 어디로 고쳐야 하는지와 세 종류의 엽서 수를 구하고, 다른 경계를 고치면 안 되는 이유를 설명하시오.`,
    answer,
    steps: [
      `띠의 눈금은 왼쪽 끝부터 잰 비율을 나타낸다. 동물 부분은 두 경계 사이이므로 지금 그림에서 차지하는 비율은 $${right}\\%-${left}\\%=${shown}\\%$이다.`,
      `실제 동물 엽서의 비율은 $${animals}\\div${total}=${actual / 100}$이다. $${actual / 100}\\times100=${actual}$이므로 전체의 $${actual}\\%$를 차지해야 한다. 지금보다 동물 부분을 ${wide ? "줄여야" : "늘려야"} 한다.`,
      `한 경계를 제자리보다 ${direction}에 그렸으므로 고칠 때는 ${correction}으로 옮겨야 한다. 왼쪽 경계를 ${correction}으로 옮기면 동물 부분은 ${toLeft ? "늘어나고" : "줄어들고"}, 오른쪽 경계를 ${correction}으로 옮기면 ${toLeft ? "줄어든다" : "늘어난다"}. 따라서 ${side} 경계만 고칠 수 있다.`,
      first
        ? `오른쪽 경계가 $${right}\\%$로 맞으므로 왼쪽 경계는 $${right}\\%-${actual}\\%=${start}\\%$에 놓아야 한다. 이 위치는 처음 그린 $${left}\\%$보다 ${correction}에 있다.`
        : `왼쪽 경계가 $${left}\\%$로 맞으므로 오른쪽 경계는 $${left}\\%+${actual}\\%=${end}\\%$에 놓아야 한다. 이 위치는 처음 그린 $${right}\\%$보다 ${correction}에 있다.`,
      `인물은 왼쪽 끝부터 $${start}\\%$까지이므로 $${total}\\times${start / 100}=${people}$장이다. 풍경은 $100\\%-${end}\\%=${100 - end}\\%$를 차지하므로 $${total}\\times${(100 - end) / 100}=${scenes}$장이다.`,
      `세 종류를 더하면 $${people}+${animals}+${scenes}=${total}$장이다. 고친 두 경계의 차는 $${end}\\%-${start}\\%=${actual}\\%$이고 $${total}\\times${actual / 100}=${animals}$장이므로 동물 엽서 수도 맞는다.`,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 눈금의 차 $${shown}\\%$와 실제 비율 $${actual}\\%$를 비교하여 동물 부분을 ${wide ? "줄여야" : "늘려야"} 함을 밝힌다.`,
        `동물 엽서 $${animals}$장의 실제 백분율을 구한다.`,
        `지금 그린 동물 부분의 장수 $${(total * shown) / 100}$장을 실제 $${animals}$장과 비교한다.`,
        `오른쪽 경계의 눈금 $${right}\\%$를 동물 부분의 비율로 읽는다.`,
      ),
      mark(
        `두 경계를 각각 ${correction}으로 옮길 때 길이 변화를 따져 ${side} 경계를 $${position}\\%$로 고친다.`,
        `잘못 그린 방향을 거슬러 ${correction}으로 옮겨야 함을 보인다.`,
        `왼쪽을 고치면 $${right - actual}\\%$, 오른쪽을 고치면 $${left + actual}\\%$임을 구한 뒤 처음 잘못 그린 방향으로 한 경우를 지운다.`,
        `잘못 그린 방향과 고쳐야 할 방향을 혼동해 ${direction}으로 옮긴다.`,
      ),
      mark(
        `인물과 풍경의 비율을 $${start}\\%$와 $${100 - end}\\%$로 읽어 장수를 구하고 합과 동물 부분을 검산한다.`,
        `고친 경계로 인물 또는 풍경 한 종류의 장수를 구한다.`,
        `인물과 동물의 합 $${people + animals}$장을 오른쪽 경계에서 구한 다음 전체에서 빼서 풍경 수를 찾는다.`,
        `전체에서 인물의 비율만 빼서 동물 엽서 $${animals}$장까지 풍경에 넣는다.`,
      ),
    ],
  };
}

const diagrams: Strip[] = [
  ["왼쪽", 40, 14, 20, 60],
  ["오른쪽", 80, 28, 20, 65],
  ["왼쪽", 50, 17, 24, 52],
  ["오른쪽", 60, 24, 25, 55],
  ["왼쪽", 60, 15, 30, 70],
  ["오른쪽", 60, 18, 35, 80],
  ["왼쪽", 75, 21, 32, 52],
  ["오른쪽", 90, 36, 40, 70],
  ["왼쪽", 80, 24, 15, 50],
  ["오른쪽", 50, 19, 14, 56],
  ["왼쪽", 25, 11, 20, 56],
  ["오른쪽", 200, 56, 32, 51],
  ["왼쪽", 120, 24, 35, 65],
  ["오른쪽", 120, 42, 15, 55],
  ["왼쪽", 150, 36, 44, 64],
  ["오른쪽", 125, 45, 36, 60],
];

export const stripFamily = sixth({
  id: "reasoning-g6-strip-repair",
  section: "1-5-2 띠그래프로 나타내기",
  title: "한쪽으로 밀린 띠그래프 경계",
  insight:
    "가운데 항목의 비율은 두 경계의 차라는 점을 이용하고, 같은 방향으로 옮겨도 어느 경계를 옮기느냐에 따라 조각의 길이가 반대로 바뀜을 판단한다.",
  cases: diagrams.map(repair),
  solve(content, figure) {
    const [n, l, r, m, direction] = readPrompt(
      content,
      /^엽서 \$([1-9]\d{1,2})\$장을 그림에 따라 나누어 띠그래프에 왼쪽부터 인물, 동물, 풍경 순으로 나타냈다\. 왼쪽 끝을 \$0\\%\$, 오른쪽 끝을 \$100\\%\$로 할 때 두 경계를 각각 \$([1-9]\d?)\\%\$, \$([1-9]\d?)\\%\$에 그렸다\.\n\n동물 엽서는 실제로 \$([1-9]\d{0,2})\$장이다\. 두 경계 중 하나만 알맞은 위치보다 (왼쪽|오른쪽)에 잘못 그렸다\. 어느 경계를 어디로 고쳐야 하는지와 세 종류의 엽서 수를 구하고, 다른 경계를 고치면 안 되는 이유를 설명하시오\.$/,
      figure,
    );
    const [all, first, second, animals] = [n, l, r, m].map(Number);
    if (first >= second) throw Error("경계 순서가 잘못되었습니다.");
    // Redraw from each possible set of actual counts, comparing the two
    // cumulative positions directly with the drawn marks in the question.
    const hits: string[] = [];
    for (let people = 1; people + animals < all; people++) {
      const boundaries = [people * 100, (people + animals) * 100];
      const moves = boundaries.map((v, i) => v - [first, second][i] * all);
      if (moves.filter((v) => v === 0).length !== 1) continue;
      const i = moves[0] === 0 ? 1 : 0;
      if (moves[i] > 0 !== (direction === "왼쪽")) continue;
      hits.push(
        `$${[first, second][i]}\\%$에서 $${boundaries[i] / all}\\%$로 수정, 인물 $${people}$장, 동물 $${animals}$장, 풍경 $${all - animals - people}$장`,
      );
    }
    if (hits.length !== 1) throw Error("고칠 경계가 하나로 정해지지 않습니다.");
    return hits[0];
  },
});
