import type { ReasoningCase } from "../types";
import {
  fraction,
  mark,
  minus,
  parts,
  plus,
  read,
  requireGivens,
  shares,
} from "./common";

type Facts = readonly [
  first: number,
  second: number,
  red: number,
  yellow: number,
];
const cuts: readonly Facts[] = [
  [2, 3, 4, 4],
  [3, 5, 6, 7],
  [4, 6, 8, 8],
  [3, 7, 8, 9],
  [4, 5, 7, 7],
  [5, 6, 10, 9],
  [2, 5, 4, 10],
  [3, 6, 11, 5],
  [4, 7, 5, 12],
  [2, 4, 10, 3],
  [3, 5, 4, 10],
  [4, 6, 12, 5],
  [2, 4, 5, 8],
  [3, 4, 9, 5],
  [3, 5, 7, 9],
  [4, 5, 10, 6],
];

function make([first, second, red, yellow]: Facts): ReasoningCase {
  const total = red + yellow;
  const cut = first + second;
  const whole = total - cut + 2;
  const answers: string[] = [];
  const impossible: string[] = [];
  const trials: string[] = [];
  for (const [a, b] of [
    [true, true],
    [false, true],
    [true, false],
    [false, false],
  ]) {
    const redCut = (a ? first : 0) + (b ? second : 0);
    const yellowCut = cut - redCut;
    const count = Number(a) + Number(b);
    const choice = `${first}쪽으로 자른 조각이 ${a ? "빨간색" : "노란색"}이고 ${second}쪽으로 자른 조각이 ${b ? "빨간색" : "노란색"}`;
    if (redCut > red || yellowCut > yellow) {
      const short = redCut > red;
      const need = short ? redCut : yellowCut;
      impossible.push(`${short ? "빨간" : "노란"} 종이 ${need}쪽`);
      trials.push(
        `${choice}이면 ${short ? "빨간" : "노란"} 종이가 적어도 ${need === cut ? plus(first, second) : need}쪽이어야 한다. 실제로는 ${short ? red : yellow}쪽뿐이므로 이 경우는 불가능하다.`,
      );
      continue;
    }
    const r = red - redCut,
      y = yellow - yellowCut;
    const part = r + count;
    const value = fraction(part, whole);
    answers.push(value);
    trials.push(
      `${choice}인 경우이다. 그대로 둔 조각은 빨간색이 ${minus(red, redCut)}개, 노란색이 ${minus(yellow, yellowCut)}개이다. 자르기 전 빨간 조각은 ${plus(r, count)}개이므로 빨간 부분은 ${value}이다. 두 조각을 이대로 자르면 빨간 종이는 ${plus(r, redCut)}쪽, 노란 종이는 ${plus(y, yellowCut)}쪽으로 맞는다.`,
    );
  }
  const answer = answers.join(", ");
  return {
    parameters: { first, second, red, yellow },
    branch:
      answers.length === 3
        ? "두 조각이 같은 색인 경우도 한 가지 가능"
        : Math.min(red, yellow) >= second
          ? "서로 다른 색으로 두 가지 가능"
          : "더 잘게 자른 조각의 색만 결정",
    content: `도화지 한 장을 똑같이 나누어 조각마다 빨간색과 노란색 중 한 가지로 칠했습니다. 한 조각을 ${first}쪽으로, 다른 한 조각을 ${second}쪽으로 잘랐더니 빨간 종이가 ${red}쪽, 노란 종이가 ${yellow}쪽입니다. 처음 조각 수를 분모로 하여 빨간 부분의 분수를 모두 구하고, 지금의 쪽수로만 나타내면 안 되는 까닭도 쓰세요.`,
    answer,
    steps: [
      `종이를 조각 수로 세어 분수로 나타내려면 조각마다 넓이가 같아야 한다. 잘라 놓은 종이의 넓이가 쪽마다 같다면 ${first}쪽을 모은 조각이 ${second}쪽을 모은 조각보다 넓이가 작다. 이는 처음 두 조각의 넓이가 같다는 조건에 어긋난다.`,
      `지금 종이는 모두 ${plus(red, yellow)}쪽이고 두 조각에서 나온 종이는 ${plus(first, second)}쪽이다. 자르지 않은 조각은 ${minus(total, cut)}개이므로 처음에는 ${plus(total - cut, 2)}조각이었다.`,
      `처음 한 조각은 도화지의 ${fraction(1, whole)}이다. 자른 두 조각의 색을 알면 남겨 둔 빨간 조각에 자르기 전의 빨간 조각을 보태어 이 크기가 몇 개였는지 알 수 있다. 두 조각은 각각 빨간색 또는 노란색이므로 색을 정하는 방법은 모두 네 가지이다.`,
      ...trials,
      `네 가지를 모두 확인했고, 가능한 경우마다 처음 넓이가 같은 ${whole}조각 중 빨간 조각의 수를 분자로 썼다. 따라서 구하는 분수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `지금의 ${total}쪽은 크기가 모두 같지 않음을 설명하고 자른 두 조각을 되살려 처음 ${whole}조각을 구한다.`,
        `잘게 자른 종이 한 쪽의 넓이는 처음 한 조각의 넓이보다 작음을 밝힌다.`,
        `첫 조각을 자르며 늘어난 ${first - 1}쪽과 둘째 조각을 자르며 늘어난 ${second - 1}쪽을 차례로 뺀다.`,
        `지금 종이를 모두 같은 크기로 보아 ${fraction(red, total)}만 답한다.`,
      ),
      mark(
        `두 조각의 색을 각각 정하여 네 경우를 만들고 ${impossible[0]}이 필요한 경우처럼 주어진 쪽수가 모자란 경우를 뺀다.`,
        `${second}쪽으로 자른 한 조각에 필요한 쪽수를 각 색의 쪽수와 비교한다.`,
        `빨간 종이에서 ${first}쪽과 ${second}쪽을 모두, 하나만 또는 전혀 고르지 않고 나머지를 노란 종이에서 고를 수 있는지 확인한다.`,
        `${impossible[0]}을 모을 수 없는 경우까지 넣는다.`,
      ),
      mark(
        `가능한 ${answers.length}가지에서 빨간 조각 수를 되찾아 ${whole}조각 중 얼마인지 쓰고 두 색의 쪽수를 다시 확인한다.`,
        `${answers[0]}에 해당하는 빨간 조각 수를 바르게 구한다.`,
        `원래 노란 조각 수를 먼저 구해 ${whole}에서 빼고 빨간 부분의 분자를 확인한다.`,
        `잘라서 생긴 빨간 종이를 뺀 뒤 원래의 빨간 조각을 되돌려 놓지 않는다.`,
      ),
    ],
  };
}

export const scraps = shares({
  id: "reasoning-g3-shares-scraps",
  section: parts,
  difficulty: "심화중",
  title: "두 색으로 칠한 도화지",
  insight:
    "잘라 놓은 종이는 한 쪽씩 세어도 넓이가 서로 다를 수 있다. 원래 크기의 한 조각으로 되돌릴 수 있는 색을 두 조각에 대해 따로 가려야 한다.",
  cases: cuts.map(make),
  solve(content, figure) {
    const [p, q, r, y] = read(
      content,
      figure,
      /^도화지 한 장을 똑같이 나누어 조각마다 빨간색과 노란색 중 한 가지로 칠했습니다\. 한 조각을 \$([2-9])\$쪽으로, 다른 한 조각을 \$([2-9])\$쪽으로 잘랐더니 빨간 종이가 \$([1-9]\d?)\$쪽, 노란 종이가 \$([1-9]\d?)\$쪽입니다\. 처음 조각 수를 분모로 하여 빨간 부분의 분수를 모두 구하고, 지금의 쪽수로만 나타내면 안 되는 까닭도 쓰세요\.$/,
    ).map(Number);
    requireGivens(p !== q);
    // Run the cuts forward for each possible original red count. An
    // original used in the first cut is unavailable for the second.
    const results: string[] = [];
    for (let n = 2; n <= r + y; n++) {
      if (n - 2 + p + q !== r + y) continue;
      for (let m = 1; m < n; m++) {
        const remaining = [m, n - m];
        const pieces = [m, n - m];
        function fits(i: number): boolean {
          if (i === 2) return pieces[0] === r && pieces[1] === y;
          for (const color of [0, 1]) {
            if (!remaining[color]) continue;
            remaining[color]--;
            const extra = [p, q][i] - 1;
            pieces[color] += extra;
            if (fits(i + 1)) return true;
            pieces[color] -= extra;
            remaining[color]++;
          }
          return false;
        }
        if (fits(0)) results.push(fraction(m, n));
      }
    }
    requireGivens(results.length > 0);
    return results.join(", ");
  },
});
