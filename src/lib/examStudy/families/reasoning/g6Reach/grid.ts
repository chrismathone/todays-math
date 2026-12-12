import { printed } from "../g6Depth/print";
import { cm, square } from "../g6Depth/measures";
import { readPrompt } from "../upper/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Grid = [
  side: number,
  coarse: number,
  fine: number,
  difference: number,
  increased: boolean,
];
// Only observable counts go in the cases. The test reconstructs real circles,
// including a different geometric witness for each individual clue.
const grids: Grid[] = [
  [2, 36, 76, 4, true],
  [2, 46, 92, 8, true],
  [4, 36, 68, 8, true],
  [4, 18, 34, 4, true],
  [6, 46, 90, 9, true],
  [6, 44, 92, 9, true],
  [2, 42, 86, 4, false],
  [2, 18, 34, 4, false],
  [4, 34, 66, 4, false],
  [4, 28, 52, 8, false],
  [6, 24, 50, 9, false],
  [6, 20, 38, 9, false],
];
const result = (inside: number, outside: number) =>
  `원 안에 든 작은 칸 $${inside}$칸, 원 밖에 있는 작은 칸 $${outside}$칸`;

function refine([
  side,
  coarse,
  fine,
  difference,
  increased,
]: Grid): ReasoningCase {
  const half = side / 2,
    area = half * half,
    all = 4 * coarse,
    sure = all - fine;
  const extra = (difference * 2) / area;
  const paired = (sure - extra) / 2,
    larger = paired + extra;
  const inside = increased ? larger : paired,
    outside = increased ? paired : larger;
  const more = increased ? "안쪽" : "바깥쪽",
    less = increased ? "바깥쪽" : "안쪽";
  const before = 2 * coarse * area,
    after = (inside + fine / 2) * area;
  const change = increased ? "늘었다." : "줄었다.";
  const answer = result(inside, outside);
  return printed({
    parameters: { side, coarse, fine, difference, increased },
    branch: increased ? "안쪽에 든 칸이 더 많음" : "바깥쪽에 남은 칸이 더 많음",
    content: `한 변이 ${cm(side)}인 정사각형 모눈에 원을 그렸다. 원 안에 온전히 든 칸은 한 칸, 테두리가 칸 안을 지나는 칸은 반 칸으로 세어 넓이를 어림했다.\n\n테두리에 걸친 큰 칸 $${coarse}$칸만 각각 가로와 세로를 반씩 나누었다. 생긴 작은 칸 중 $${fine}$칸에 테두리가 걸쳤다. 같은 방법으로 다시 어림한 넓이는 처음보다 ${square(difference)} ${change} 작은 칸 중 원 안에 온전히 든 칸과 원 밖에 있는 칸은 각각 몇 칸인지 구하고 그 까닭을 설명하시오.`,
    answer,
    steps: [
      `테두리에 걸친 큰 칸만 나누었으므로 다른 큰 칸이 나타내는 넓이는 바뀌지 않는다. 나눈 곳에서만 처음과 나중의 어림값을 비교하면 된다.`,
      `큰 칸 하나마다 $2\\times2=4$개의 작은 칸이 생긴다. 작은 칸의 한 변은 ${cm(`${side}\\div2=${half}`)}이고 넓이는 ${square(`${half}\\times${half}=${area}`)}이다. 작은 칸은 모두 $${coarse}\\times4=${all}$칸이다.`,
      `작은 칸 중 걸친 $${fine}$칸을 빼면 원 안이나 밖에 온전히 놓인 것은 $${all}-${fine}=${sure}$칸이다. 처음에는 테두리에 걸친 큰 칸 하나를 반 칸으로 세었다. 작은 칸 네 개를 모두 반 칸씩 세어 $4\\div2=2$칸으로 본 것과 같다.`,
      `다시 세면 테두리에 걸친 작은 칸은 여전히 반 칸이다. 안쪽은 한 칸씩 세므로 한 칸마다 반 칸 늘고, 바깥쪽은 세지 않으므로 한 칸마다 반 칸 줄어든다. 안쪽과 바깥쪽을 하나씩 짝지으면 이 두 변화는 서로 없어진다.`,
      `어림한 넓이가 ${square(difference)} ${change} 따라서 ${more} 칸이 더 많다. 작은 칸의 반 칸 넓이는 ${square(`${area}\\div2=${area / 2}`)}이므로 짝이 없는 ${more} 칸은 $${difference}\\div${area / 2}=${extra}$칸이다.`,
      `짝이 없는 칸을 빼면 $${sure}-${extra}=${sure - extra}$칸이다. 한 쌍에 안쪽과 바깥쪽이 하나씩 들어가므로 ${less} 칸은 $${sure - extra}\\div2=${paired}$칸이고 ${more} 칸은 $${paired}+${extra}=${larger}$칸이다. 합과 짝이 없는 수가 정해졌으므로 다른 개수는 될 수 없다.`,
      `실제로 안쪽, 바깥쪽, 걸친 칸을 합하면 $${inside}+${outside}+${fine}=${all}$칸이다. 이 부분의 처음 어림값은 ${square(`${coarse}\\times${side}\\times${side}\\div2=${before}`)}이다. 다시 어림하면 작은 칸 $${inside}+${fine}\\div2=${inside + fine / 2}$칸에 해당하므로 ${square(`${inside + fine / 2}\\times${area}=${after}`)}이다.`,
      `${square(`${Math.max(before, after)}-${Math.min(before, after)}=${difference}`)}만큼 ${change} 방향과 넓이의 차가 모두 맞으므로 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `큰 칸 $${coarse}$칸을 나눈 뒤 안이나 밖에 온전히 놓인 작은 칸은 $${sure}$칸이고 한 칸은 ${square(area)}임을 밝힌다.`,
        partial: `나눈 뒤 생긴 작은 칸 $${all}$칸을 바르게 센다.`,
        alternative: `나눈 큰 칸의 전체 넓이 ${square(coarse * side * side)}에서 걸친 작은 칸의 넓이 ${square(fine * area)}를 빼고 한 칸의 넓이로 나눈다.`,
        error: `한 변이 반이 되었으므로 한 칸의 넓이도 처음의 반인 ${square((side * side) / 2)}로 본다.`,
      },
      {
        full: `안쪽과 바깥쪽을 한 칸씩 짝지으면 변화가 사라지므로 ${more} 칸이 $${extra}$칸 더 많음을 구한다.`,
        partial: `안쪽 한 칸과 바깥쪽 한 칸이 어림값을 각각 ${square(area / 2)}씩 반대로 바꾼다고 설명한다.`,
        alternative: `처음 어림값 ${square(before)}에서 ${square(difference)}를 ${increased ? "더하고" : "빼고"} 걸친 작은 칸을 반씩 센 ${square((fine * area) / 2)}를 빼어 안쪽의 넓이를 구한다.`,
        error: `어림값의 차 ${square(difference)}를 한 칸 전체의 넓이 ${square(area)}로 나누어 칸 수의 차를 구한다.`,
      },
      {
        full: `짝지은 수와 남은 수로 안쪽 $${inside}$칸, 바깥쪽 $${outside}$칸을 구하고 처음과 나중 어림값의 차를 확인한다.`,
        partial: `${less} 칸이 $${paired}$칸임을 구한다.`,
        alternative: `${more} 칸의 수를 두 번 세면 $${sure}+${extra}=${2 * larger}$칸이므로 이를 반으로 나눈 뒤 나머지를 구한다.`,
        error: `$${sure}$칸을 둘로 나눈 뒤 한쪽에 $${extra}$칸을 더하고 다른 쪽에서 그만큼 빼서 차가 두 배가 된다.`,
      },
    ],
  });
}
export const grid: ReasoningFamily = {
  id: "reasoning-g6-reach-grid",
  grade: "초6",
  difficulty: "심화중",
  section: "2-5-3 원의 넓이 어림하기",
  title: "모눈을 나누기 전과 후의 기록",
  insight:
    "한 변을 반으로 나누면 한 칸의 넓이는 처음의 $\\frac{1}{4}$이다. 걸친 칸의 어림 기준을 작은 칸으로 바꾸고 안쪽과 바깥쪽이 서로 보충하는 넓이를 찾아야 한다.",
  cases: grids.map(refine),
  solve(content, figure) {
    const [side, large, cut, gap, change] = readPrompt(
      content,
      /^한 변이 \$([1-9])\\,\\mathrm\{cm\}\$인 정사각형 모눈에 원을 그렸다\. 원 안에 온전히 든 칸은 한 칸, 테두리가 칸 안을 지나는 칸은 반 칸으로 세어 넓이를 어림했다\.\n\n테두리에 걸친 큰 칸 \$([1-9]\d?)\$칸만 각각 가로와 세로를 반씩 나누었다\. 생긴 작은 칸 중 \$([1-9]\d{0,2})\$칸에 테두리가 걸쳤다\. 같은 방법으로 다시 어림한 넓이는 처음보다 \$([1-9]\d?)\\,\\mathrm\{cm\}\^2\$ (늘었다|줄었다)\. 작은 칸 중 원 안에 온전히 든 칸과 원 밖에 있는 칸은 각각 몇 칸인지 구하고 그 까닭을 설명하시오\.$/,
      figure,
    );
    // Recount from scratch for every possible number of whole inner cells.
    // All areas are in eighths of a square centimetre to avoid rounding.
    if (+cut < +large)
      throw Error("큰 칸마다 테두리가 지나는 작은 칸이 필요합니다.");
    const before = 4 * +large * +side * +side;
    for (let inside = 0; inside + +cut <= 4 * +large; inside++) {
      const after = (2 * inside + +cut) * +side * +side;
      const increased = after > before;
      if (
        Math.abs(after - before) !== 8 * +gap ||
        increased !== (change === "늘었다")
      )
        continue;
      return result(inside, 4 * +large - +cut - inside);
    }
    throw Error("모눈을 나누기 전과 후의 기록이 맞지 않습니다.");
  },
};
