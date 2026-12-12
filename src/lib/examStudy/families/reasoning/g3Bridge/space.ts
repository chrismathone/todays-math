import type { ReasoningCase } from "../types";
import { bridge, mark, minus, plus, read } from "./common";
import { capacity, litres, measurePattern as qty } from "./measure";

type Given = readonly [
  capacityA: number,
  capacityB: number,
  water: number,
  difference: number,
];
// These are the four printed quantities, expressed in mL.
const givens: readonly Given[] = [
  [2300, 1750, 2750, 1200],
  [1660, 2760, 2720, 1500],
  [2440, 1570, 2060, 1650],
  [1600, 2780, 2480, 1500],
  [2040, 1390, 1830, 1100],
  [1210, 2120, 1880, 850],
  [2360, 1510, 1970, 1200],
  [1120, 2480, 1800, 1000],
  [2540, 1690, 2480, 850],
  [1540, 2500, 2890, 1050],
  [2820, 1690, 2660, 1650],
  [1570, 2840, 2610, 1500],
  [2120, 1510, 1980, 1250],
  [1570, 2140, 1960, 1250],
  [2200, 1180, 1880, 900],
  [1090, 2300, 1440, 1750],
];
const { format: amount, unit } = litres;
const pair = (a: number, b: number) => `가 통 ${amount(a)}, 나 통 ${amount(b)}`;

function make([capacityA, capacityB, water, difference]: Given): ReasoningCase {
  const full = capacityA + capacityB;
  const space = full - water;
  const little = (space - difference) / 2;
  const much = little + difference;
  const trials = [
    [much, little],
    [little, much],
  ].map(([a, b]) => {
    const name = a === much ? "가" : "나";
    const cap = a === much ? capacityA : capacityB;
    if (much > cap)
      return {
        step: `${name} 통에 ${much}만큼 더 넣어야 한다면 빈 통의 들이 ${cap}보다도 ${minus(much, cap)}만큼 더 들어가야 하므로 안 된다.`,
      };
    const x = capacityA - a,
      y = capacityB - b;
    return {
      answer: pair(x, y),
      step: `${name} 통에 ${much}만큼 더 넣어야 한다면 지금 물은 가 통에 ${minus(capacityA, a)}, 나 통에 ${minus(capacityB, b)}만큼 있다. 합이 ${plus(x, y)}로 맞고, 각각 더 채우면 ${plus(x, a)}, ${plus(y, b)}로 두 통의 들이와 같다.`,
    };
  });
  const answer = trials
    .flatMap((t) => (t.answer ? [t.answer] : []))
    .join(" 또는 ");
  const both = trials.every((t) => t.answer);
  const smaller = capacityA < capacityB ? "가" : "나";
  return {
    parameters: { capacityA, capacityB, water, difference },
    branch: `${smaller} 통의 빈자리에 ${both ? "두 값 모두 가능" : "작은 값만 가능"}`,
    content: `가 통의 들이는 ${amount(capacityA)}, 나 통의 들이는 ${amount(capacityB)}입니다. 두 통에 든 물은 합해서 ${amount(water)}입니다. 두 통을 각각 가득 채우려면 한 통에는 다른 통보다 물을 ${amount(difference)} 더 넣어야 합니다. 지금 두 통에 든 물의 양을 가, 나 순서로 짝지어 모두 구하고, 다른 짝이 없는 이유를 써 보세요.`,
    answer,
    steps: [
      `두 통의 들이가 다르므로 더 넣을 물의 양이 다르다고 해서 지금 들어 있는 물의 양도 그만큼 차이 나는 것은 아니다. 두 통을 가득 채웠을 때의 양에서 지금 물의 양을 빼면 더 넣을 물의 양을 한꺼번에 알 수 있다.`,
      `두 통의 들이를 더한다. ${litres.add(capacityA, capacityB)}`,
      `여기에서 지금 물의 양 ${amount(water)}를 뺀다. ${litres.subtract(full, water)}`,
      litres.convert([capacityA, capacityB, water, space, difference]),
      `더 넣을 양이 많은 쪽에서 차이만큼 빼면 두 통에 더 넣을 양이 같아진다. 합에서 차를 빼면 ${minus(space, difference)}로 작은 쪽을 두 번 더한 양이다. ${plus(little, little)}이다. ${little}보다 작은 수를 두 번 더하면 모자라고 큰 수를 두 번 더하면 넘친다. 따라서 작은 쪽은 ${little}, 큰 쪽은 ${plus(little, difference)}이다.`,
      `두 양은 합이 ${plus(little, much)}, 차가 ${minus(much, little)}로 맞는다. 큰 쪽을 가 통과 나 통에 한 번씩 놓으면 두 경우를 빠짐없이 살필 수 있다.`,
      ...trials.map((t) => t.step),
      `따라서 지금 물의 양으로 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 통의 들이를 더한 ${amount(full)}에서 ${amount(water)}를 빼 더 넣을 물이 모두 ${amount(space)}임을 구한다.`,
        `두 통을 가득 채운 양이 ${amount(full)}임을 구한다.`,
        `모두 ${unit} 단위로 바꾸어 두 들이의 합 ${full}와 지금 있는 양 ${water}의 차를 구한다.`,
        `작은 단위에서 뺄 수 없다고 하여 ${water % 1000}에서 ${full % 1000}을 거꾸로 뺀다.`,
      ),
      mark(
        `두 빈자리의 합 ${space}에서 차 ${difference}를 빼고 똑같이 나누어 ${little}와 ${much}를 얻는다.`,
        `차를 뺀 ${2 * little}가 작은 빈자리 두 개를 합한 양임을 보인다.`,
        `작은 쪽에 ${difference}를 더하면 두 쪽 모두 ${much}가 되어 합이 ${2 * much}가 됨을 거꾸로 이용한다.`,
        `${difference}가 두 통에 더 넣을 양의 차인데 한 통의 빈자리로 그대로 쓴다.`,
      ),
      mark(
        `들어갈 물 ${much}를 ${smaller} 통의 들이 ${Math.min(capacityA, capacityB)}와 비교해 ${both ? "두 짝을 모두" : "한 짝만"} 남기고 지금 물의 합 ${water}를 확인한다.`,
        `큰 통에서 ${much}를 뺀 경우에 두 통의 물을 바르게 구한다.`,
        `두 통에 남을 물의 양을 먼저 짝지어 각 통에서 채울 양을 구하고 두 양의 차가 ${difference}인지 확인한다.`,
        both
          ? `작은 통에도 ${much}가 들어갈 수 있는데 들이가 큰 통에만 큰 빈자리를 둔다.`
          : `${smaller} 통의 들이를 넘는 ${much}도 가능한 빈자리로 본다.`,
      ),
    ],
  };
}
export const space = bridge({
  id: "reasoning-g3-bridge-water-space",
  title: "더 채울 물의 차이로 현재의 양 찾기",
  section: capacity,
  difficulty: "심화중",
  insight:
    "두 통의 들이가 달라 현재 물의 차이와 더 넣어야 할 물의 차이가 다를 수 있다. 빈자리를 먼저 구하고 작은 통에 들어가는 양을 확인해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, b, total, diff] = read(
      content,
      figure,
      new RegExp(
        String.raw`^가 통의 들이는 ${qty}, 나 통의 들이는 ${qty}입니다\. 두 통에 든 물은 합해서 ${qty}입니다\. 두 통을 각각 가득 채우려면 한 통에는 다른 통보다 물을 ${qty} 더 넣어야 합니다\. 지금 두 통에 든 물의 양을 가, 나 순서로 짝지어 모두 구하고, 다른 짝이 없는 이유를 써 보세요\.$`,
      ),
    ).map(litres.parse);
    // Test every split of the current water, including an empty vessel.
    // A half mL is possible when the two measured integers have odd sum.
    const answers: string[] = [];
    for (let x = 0; x <= a; x += 0.5) {
      const y = total - x;
      if (y < 0 || y > b) continue;
      if (Math.abs(a - x - (b - y)) === diff) answers.push(pair(x, y));
    }
    if (!answers.length) throw new Error("두 통의 물의 양이 맞지 않습니다.");
    return answers.join(" 또는 ");
  },
});
