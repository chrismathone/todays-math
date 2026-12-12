import type { ReasoningCase } from "../types";
import { bridge, list, mark, minus, plus, range, read, square } from "./common";

type Given = readonly [
  sticks: number,
  redStart: number,
  redEnd: number,
  blueStart: number,
  blueEnd: number,
];
// Each arc between the two marks of a colour is shorter than a side.
// Thus the blue arc must contain exactly one turn and the red arc none.
const givens: readonly Given[] = [
  [20, 13, 14, 7, 10],
  [20, 7, 8, 12, 15],
  [20, 3, 5, 16, 19],
  [20, 18, 20, 7, 11],
  [24, 10, 12, 2, 7],
  [24, 21, 22, 9, 14],
  [24, 21, 23, 6, 10],
  [24, 2, 3, 20, 24],
  [28, 17, 18, 16, 21],
  [28, 7, 9, 14, 19],
  [28, 7, 9, 12, 15],
  [28, 1, 4, 19, 25],
  [32, 14, 15, 12, 17],
  [32, 9, 12, 19, 22],
  [32, 3, 7, 16, 22],
  [32, 1, 4, 16, 22],
];
const turns = (values: number[]) => `$(${values.join(", ")})$`;

function make([
  sticks,
  redStart,
  redEnd,
  blueStart,
  blueEnd,
]: Given): ReasoningCase {
  const side = sticks / 4;
  const red = range(redStart, redEnd - 1);
  const blue = range(blueStart, blueEnd - 1);
  const trials = blue.map((turn) => {
    let first = turn;
    const goingBack: string[] = [];
    while (first > side) {
      goingBack.push(minus(first, side));
      first -= side;
    }
    const four = range(0, 3).map((i) => first + side * i);
    const forward = four.slice(1).map((_, i) => plus(four[i], side));
    const clash = four.find((x) => red.includes(x));
    const back = goingBack.length
      ? `${goingBack.join(", ")}이므로 첫 번호는 ${first}이다.`
      : `${turn}은 ${side}보다 크지 않아 네 번호 중 첫 번호이다.`;
    return {
      turn,
      four,
      clash,
      step: `${turn}번을 꺾으면 ${back} 여기서 ${forward.join(", ")}이므로 꺾는 곳은 ${turns(four)}이다. ${clash ? `${clash}번이 두 빨간 막대 사이에 있어 안 된다.` : `${turn}번은 두 파란 막대 사이에 있고 네 곳 모두 두 빨간 막대 사이는 아니므로 알맞다.`}`,
    };
  });
  const valid = trials
    .filter((t) => !t.clash)
    .sort((a, b) => a.four[0] - b.four[0]);
  const rejected = trials.find((t) => t.clash)!;
  const answer = valid.map((t) => turns(t.four)).join(", ");
  const first = trials[0].clash,
    last = trials.at(-1)!.clash;
  return {
    parameters: { sticks, redStart, redEnd, blueStart, blueEnd },
    branch: first ? "앞쪽 제외" : last ? "뒤쪽 제외" : "가운데 제외",
    content: `길이가 같은 막대에 1부터 ${sticks}까지 번호를 붙여 번호순으로 잇고 마지막과 처음도 이었습니다. 막대 바로 다음 이음새를 그 막대의 번호로 부릅니다. 네 이음새만 직각으로 꺾고 나머지는 곧게 펴 정사각형을 만듭니다. 빨간 막대 ${redStart}번과 ${redEnd}번은 같은 변에, 파란 막대 ${blueStart}번과 ${blueEnd}번은 서로 다른 변에 놓습니다. 꺾는 네 곳의 번호를 작은 것부터 묶어 모두 구하고, 빠짐없이 찾은 이유를 써 보세요.`,
    answer,
    steps: [
      `정사각형은 네 각이 모두 직각이고 네 변의 길이가 모두 같다. 길이가 같은 막대 ${sticks}개를 네 변에 똑같이 놓아야 한다. $${side}\\times4=${sticks}$이므로 한 변에는 ${side}개씩 들어간다. 꺾은 곳에서 ${side}개를 지날 때마다 다시 꺾는다.`,
      `두 파란 막대가 다른 변에 있으려면 ${blueStart}번 막대가 끝난 뒤부터 ${blueEnd}번 막대가 시작하기 전까지 한 번은 꺾어야 한다. 그 이음새는 ${list(blue, "번")}이다. ${blueEnd}번 이음새는 이미 둘째 파란 막대를 지난 곳이다.`,
      `이 사이에는 ${minus(blueEnd, blueStart)}곳만 있다. 간격이 ${side}인 두 곳을 함께 넣을 수 없으므로 이 중 딱 한 곳에서 꺾는다. 반대로 두 빨간 막대 사이는 ${minus(redEnd, redStart)}곳으로 한 변보다 짧다. ${list(red, "번")} 중 한 곳이라도 꺾으면 두 빨간 막대가 다른 변에 놓인다.`,
      `파란 막대 사이에서 꺾을 곳을 고른 뒤 번호가 ${side}보다 큰 동안 ${side}씩 빼면 가장 작은 번호가 나온다. 그 번호부터 ${side}씩 더해 나머지 세 곳을 찾는다.`,
      ...trials.map((t) => t.step),
      ...valid.map(
        ({ four }) =>
          `${turns(four)}에서 마지막에 꺾은 뒤 남는 막대는 ${minus(sticks, four[3])}개이다. 처음으로 돌아와 ${four[0]}개를 더 이으면 ${plus(sticks - four[3], four[0])}개로 이 변도 다른 세 변과 길이가 같다.`,
      ),
      `따라서 남은 경우마다 막대 ${side}개씩을 곧게 펴고 네 곳을 같은 쪽으로 직각이 되게 꺾으면 정사각형이 된다. 두 색의 조건도 맞으므로 구하는 번호는 ${answer}이다.`,
    ],

    methods: [
      mark(
        `네 변이 같으므로 ${side}개씩 묶고 직각으로 꺾어야 한다는 두 조건을 잇는다.`,
        `${sticks}개를 똑같이 네 묶음으로 나누어 한 변에 들어갈 막대 수를 구한다.`,
        `막대 ${side}개로 만든 곧은 변을 네 번 놓아 ${sticks}개가 되는지 확인한다.`,
        `네 곳만 직각이면 충분하다고 생각해 한 변에 ${side + 1}개를 넣는다.`,
      ),
      mark(
        `${list(blue, "번")} 중 한 곳만 꺾고 ${list(red, "번")}에서는 꺾지 못하는 이유를 설명한다.`,
        `파란 막대를 갈라놓을 수 있는 ${blue.length}곳을 모두 표시한다.`,
        `네 변을 서로 다른 색으로 칠해 보고 막대 ${blueStart}번과 ${blueEnd}번의 바탕색이 다르고 ${redStart}번과 ${redEnd}번은 같은지 살핀다.`,
        `${blueEnd}번 이음새에서 꺾어도 파란 막대 사이에서 꺾은 셈이라고 본다.`,
      ),
      mark(
        `${rejected.turn}번은 ${rejected.clash}번도 꺾게 되어 안 됨을 비롯해 후보를 모두 판정하고 가능한 ${valid.length}가지에서 끝과 처음이 이어지는 변까지 확인한다.`,
        `${turns(valid[0].four)}에서 한 변마다 ${side}개이고 두 색의 조건도 맞음을 보인다.`,
        `가장 작은 번호를 1부터 ${side}까지 바꾸어 가며 네 변에 들어가는 막대 번호를 적고 두 색의 조건으로 가려낸다.`,
        `파란 막대만 보고 ${turns(rejected.four)}도 답에 포함한다.`,
      ),
    ],
  };
}

export const rods = bridge({
  id: "reasoning-g3-bridge-square-loop",
  section: square,
  title: "두 색 막대가 들어 있는 정사각형 고리",
  difficulty: "심화상",
  insight:
    "네 변의 길이가 같아서 한 곳을 꺾으면 나머지 세 곳도 정해진다. 서로 다른 변에 놓일 두 막대로 후보를 만들고 같은 변에 있어야 할 두 막대로 걸러 낸다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [n, a, b, c, d] = read(
      content,
      figure,
      /^길이가 같은 막대에 \$1\$부터 \$([1-9]\d?)\$까지 번호를 붙여 번호순으로 잇고 마지막과 처음도 이었습니다\. 막대 바로 다음 이음새를 그 막대의 번호로 부릅니다\. 네 이음새만 직각으로 꺾고 나머지는 곧게 펴 정사각형을 만듭니다\. 빨간 막대 \$([1-9]\d?)\$번과 \$([1-9]\d?)\$번은 같은 변에, 파란 막대 \$([1-9]\d?)\$번과 \$([1-9]\d?)\$번은 서로 다른 변에 놓습니다\. 꺾는 네 곳의 번호를 작은 것부터 묶어 모두 구하고, 빠짐없이 찾은 이유를 써 보세요\.$/,
    ).map(Number);
    if (
      n % 4 !== 0 ||
      new Set([a, b, c, d]).size !== 4 ||
      Math.max(a, b, c, d) > n
    )
      throw new Error("막대의 길이나 번호를 확인하세요.");
    // Rotate the numbered sticks through a stationary square. Compare
    // actual side membership, including the side containing the join.
    const choices = new Map<number, string>();
    for (let start = 0; start < n; start++) {
      const side: number[] = [],
        ends: number[] = [];
      for (let i = 0; i < n; i++) {
        const stick = ((i + start) % n) + 1;
        side[stick] = Math.floor((i * 4) / n);
        if (Math.floor(((i + 1) * 4) / n) !== side[stick]) ends.push(stick);
      }
      if (side[a] !== side[b] || side[c] === side[d]) continue;
      ends.sort((x, y) => x - y);
      choices.set(ends[0], turns(ends));
    }
    if (!choices.size)
      throw new Error("두 색의 조건에 맞는 정사각형이 없습니다.");
    return [...choices]
      .sort(([x], [y]) => x - y)
      .map(([, answer]) => answer)
      .join(", ");
  },
});
