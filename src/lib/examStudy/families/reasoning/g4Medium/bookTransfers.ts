import type { ReasoningCase } from "../types";
import { check, mark, medium, read } from "./common";

type Shelf = readonly [
  scale: number,
  bundle: number,
  sol: number,
  byeol: number,
  dal: number,
  compareWithDal: "별" | "솔",
  allowEqual: "없음" | "달" | "서로",
];

// Both equality boundaries must be reachable by whole transfers, even
// when the wording excludes one or both of them.
const shelves: readonly Shelf[] = [
  [2, 1, 12, 2, 5, "별", "없음"],
  [3, 1, 12, 4, 7, "별", "달"],
  [4, 1, 9, 3, 5, "별", "서로"],
  [3, 2, 10, 2, 4, "별", "없음"],
  [4, 3, 15, 3, 6, "별", "달"],
  [6, 4, 15, 3, 7, "별", "서로"],
  [6, 1, 8, 3, 6, "솔", "없음"],
  [4, 1, 12, 4, 9, "솔", "달"],
  [3, 1, 13, 3, 9, "솔", "서로"],
  [4, 2, 11, 3, 9, "솔", "없음"],
  [6, 3, 13, 4, 10, "솔", "달"],
  [3, 2, 14, 2, 10, "솔", "서로"],
];

function transfer([
  scale,
  bundle,
  sol,
  byeol,
  dal,
  compareWithDal,
  allowEqual,
]: Shelf): ReasoningCase {
  const a = sol * scale;
  const b = byeol * scale;
  const c = dal * scale;
  const up = compareWithDal === "별";
  const tieDal = allowEqual === "달";
  const tieOther = allowEqual === "서로";
  const firstRule = up
    ? tieDal
      ? "적지 않고"
      : "많고"
    : tieDal
      ? "많지 않고"
      : "적고";
  const secondRule = tieOther ? "적지 않아야" : "많아야";
  const cross = up ? c - b : a - c;
  const meet = (a - b) / 2;
  check(cross % bundle === 0 && meet % bundle === 0 && cross > bundle);
  const min = tieDal ? cross : cross + bundle;
  const max = tieOther ? meet : meet - bundle;
  const choices: number[] = [];
  for (let n = min; n <= max; n += bundle) choices.push(n);
  check(choices.length >= 2 && choices.length <= 4);
  const count = bundle === 1 ? "한 권씩" : `한 번에 $${bundle}$권씩만`;
  const unit = bundle === 1 ? "한 권" : `한 번에 옮기는 $${bundle}$권`;
  const answer = choices.map((n) => `$${n}$권`).join(", ");
  const compare = up ? `$${c}-${b}=${cross}$` : `$${a}-${c}=${cross}$`;
  const wrong = tieDal ? cross - bundle : cross;
  const excess = tieOther ? meet + bundle : meet;
  return {
    parameters: { scale, bundle, sol, byeol, dal, compareWithDal, allowEqual },
    branch: `${compareWithDal}반과 달반을 비교하고 ${tieDal ? "달반과 같은 수를 허용" : tieOther ? "솔반과 별반의 같은 수를 허용" : "같은 수를 제외"}`,
    content: `세 반의 책 수를 나타낸 막대그래프에서 눈금 한 칸은 $${scale}$권이다. $0$에서 시작한 솔반, 별반, 달반의 막대 길이는 차례로 $${sol}$칸, $${byeol}$칸, $${dal}$칸이다. 솔반에서 별반으로 책을 ${count} 옮긴다.\n\n옮긴 뒤 ${compareWithDal}반의 책은 달반보다 ${firstRule}, 솔반의 책은 별반보다 ${secondRule} 한다. 옮길 수 있는 책 수를 모두 구하고, 빠진 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `책을 옮기면 솔반과 별반의 막대만 달라진다. 먼저 같은 눈금으로 읽으면 솔반은 $${sol}\\times${scale}=${a}$권, 별반은 $${byeol}\\times${scale}=${b}$권, 달반은 $${dal}\\times${scale}=${c}$권이다.`,
      `${compareWithDal}반과 달반의 처음 차는 ${compare}권이다. 이만큼 옮기면 ${compareWithDal}반이 달반과 같아진다. 그보다 적게 옮기면 ${compareWithDal}반의 책이 달반보다 ${up ? "적어" : "많아"} 조건에 맞지 않는다.`,
      tieDal
        ? `두 반의 책 수가 같아도 되므로 가장 적게 옮길 수 있는 책 수는 $${cross}$권이다.`
        : `두 반의 책 수가 같아서는 안 되므로 여기에서 ${unit}을 더 옮겨야 한다. 따라서 가장 적게 옮길 수 있는 책 수는 $${cross}+${bundle}=${min}$권이다.`,
      `솔반과 별반의 처음 차는 $${a}-${b}=${a - b}$권이다. 한 권이 솔반에서 빠지고 별반에 더해질 때마다 차가 $2$권씩 줄어든다. 따라서 $${a - b}\\div2=${meet}$권을 옮기면 두 반의 책 수가 같아진다.`,
      `그보다 많이 옮기면 솔반이 별반보다 적어진다. ${tieOther ? `두 반이 같아도 되므로 가장 많이 옮길 수 있는 책 수는 $${meet}$권이다.` : `솔반의 책이 더 많아야 하므로 같아지는 때보다 ${unit}을 덜 옮겨야 한다. 가장 많이 옮길 수 있는 책 수는 $${meet}-${bundle}=${max}$권이다.`}`,
      ...(bundle > 1
        ? [
            `$${cross}\\div${bundle}=${cross / bundle}$이고 $${meet}\\div${bundle}=${meet / bundle}$이므로 $${cross}$권과 $${meet}$권은 각각 $${cross / bundle}$번과 $${meet / bundle}$번에 나누어 옮길 수 있다.`,
          ]
        : []),
      `$${min}$권부터 $${max}$권까지 $${bundle}$권씩 늘리며 옮긴 뒤의 책 수를 확인하면 다음과 같다. 달반의 책은 계속 $${c}$권이다.`,
      ...choices.map(
        (n) =>
          `$${n}$권을 옮기면 솔반은 $${a}-${n}=${a - n}$권, 별반은 $${b}+${n}=${b + n}$권이므로 두 조건에 모두 맞는다.`,
      ),
      `따라서 옮길 수 있는 책 수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${compareWithDal}반과 달반의 차 $${cross}$권을 읽고 두 반의 책 수가 같아도 되는지를 따져 가장 적은 양 $${min}$권을 구한다.`,
        `세 막대를 읽어 책 수를 구하거나 ${compareWithDal}반과 달반이 같아지는 양 $${cross}$권을 찾는다.`,
        `달반 막대의 끝에 이르기까지 필요한 $${Math.abs((up ? byeol : sol) - dal)}$칸을 세고, 한 칸에 $${scale}$권임을 이용하여 첫 조건을 판단한다.`,
        `$${wrong}$권을 옮겨 ${compareWithDal}반이 $${up ? b + wrong : a - wrong}$권이 되는 경우까지 허용한다.`,
      ),
      mark(
        `한 권마다 줄어드는 차와 솔반과 별반이 같아지는 $${meet}$권을 근거로 $${max}$권까지 $${bundle}$권씩 빠짐없이 확인한다.`,
        `솔반이 준 책만큼 별반의 책이 늘어남을 이용해 $${meet}$권에서 두 반이 같아짐을 보인다.`,
        `솔반과 별반을 합친 $${a + b}$권을 똑같이 나누면 한 반에 $${(a + b) / 2}$권임을 이용해 마지막으로 허용되는 양을 찾고 앞의 조건과 함께 확인한다.`,
        `$${excess}$권을 옮겨 솔반이 $${a - excess}$권, 별반이 $${b + excess}$권이 되는 경우도 넣는다.`,
      ),
    ],
  };
}

export const bookTransfersFamily = medium({
  id: "reasoning-g4-book-transfers",
  section: "1-5-3 막대그래프의 활용",
  title: "책을 옮긴 뒤 세 막대의 순서",
  insight:
    "움직이지 않는 막대와의 차는 옮긴 수만큼 달라지지만, 주고받는 두 막대의 차는 그 두 배만큼 줄어든다. 두 비교에서 같은 수를 허용하는지도 구별해야 한다.",
  cases: shelves.map(transfer),
  solve(content, figure) {
    const [unit, a, b, c, how, size, which, dal, other] = read(
      content,
      /^세 반의 책 수를 나타낸 막대그래프에서 눈금 한 칸은 \$([1-9])\$권이다\. \$0\$에서 시작한 솔반, 별반, 달반의 막대 길이는 차례로 \$([1-9]\d?)\$칸, \$([1-9]\d?)\$칸, \$([1-9]\d?)\$칸이다\. 솔반에서 별반으로 책을 (한 권씩|한 번에 \$([2-9])\$권씩만) 옮긴다\.\n\n옮긴 뒤 (솔|별)반의 책은 달반보다 (적지 않고|많고|많지 않고|적고), 솔반의 책은 별반보다 (적지 않아야|많아야) 한다\. 옮길 수 있는 책 수를 모두 구하고, 빠진 경우가 없는 이유를 설명하시오\.$/,
      figure,
    );
    check(+a > +c && +c > +b);
    check((which === "별") === (dal === "많고" || dal === "적지 않고"));
    const pack = how === "한 권씩" ? 1 : +size;
    const result: string[] = [];
    // Actually move each book, and only check the two ranks at a bundle boundary.
    let left = +a * +unit,
      right = +b * +unit;
    const fixed = +c * +unit;
    for (let moved = 1; left > 0; moved++) {
      left--;
      right++;
      if (moved % pack || (other === "많아야" ? left <= right : left < right))
        continue;
      if (
        dal === "많고"
          ? right <= fixed
          : dal === "적지 않고"
            ? right < fixed
            : dal === "적고"
              ? left >= fixed
              : left > fixed
      )
        continue;
      result.push(`$${moved}$권`);
    }
    check(result.length);
    return result.join(", ");
  },
});
