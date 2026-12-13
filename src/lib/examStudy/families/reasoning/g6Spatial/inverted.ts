import { printed } from "../g6Depth/print";
import { numbers, range, readPrompt, requireResults } from "../space/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Level = [
  left: number,
  middle: number,
  right: number,
  level: number,
  middlePresent: boolean,
];
const records: Level[] = [
  [1, 3, 5, 4, false],
  [2, 5, 8, 6, false],
  [1, 5, 9, 8, false],
  [2, 3, 4, 3, true],
  [3, 6, 9, 5, true],
  [4, 6, 8, 5, true],
  [1, 4, 8, 8, false],
  [3, 5, 6, 7, false],
  [4, 6, 7, 4, false],
  [1, 2, 4, 4, true],
  [1, 4, 7, 5, true],
  [2, 5, 7, 9, true],
];
function report(fb: number[], lr: number[]) {
  return [
    fb.length ? `앞뒤를 바꾸면 ${numbers(fb, "층")}` : "",
    lr.length ? `좌우를 바꾸면 ${numbers(lr, "층")}` : "",
  ]
    .filter(Boolean)
    .join(" / ");
}

function invertedCase([
  left,
  middle,
  right,
  level,
  middlePresent,
]: Level): ReasoningCase {
  const lower = middlePresent ? middle : left,
    upper = middlePresent ? right : middle;
  const low = Math.max(right + 1, lower + level),
    high = upper + level - 1;
  const frontBack = range(low, high);
  const across = left + right;
  const leftRight =
    across === 2 * middle &&
    middle >= level === middlePresent &&
    across > level;
  const observed = middlePresent ? "왼쪽과 가운데 두 칸" : "왼쪽 한 칸";
  const answer = report(frontBack, leftRight ? [across] : []);
  const examples = frontBack.map((h) => {
    const rear = [h - left, h - middle, h - right];
    return `완성된 높이가 $${h}$층일 때 뒷줄을 왼쪽부터 $${h}-${left}=${rear[0]}$층, $${h}-${middle}=${rear[1]}$층, $${h}-${right}=${rear[2]}$층으로 쌓는다. $${level}$층에는 ${observed}만 남는다. 같은 줄끼리 합치면 $${left}+${rear[0]}=${h}$층, $${middle}+${rear[1]}=${h}$층, $${right}+${rear[2]}=${h}$층으로 모두 맞는다.`;
  });
  const sideCheck = `좌우를 바꾸면 앞줄의 양 끝끼리 만나고 가운데는 같은 높이끼리 만난다. 양 끝에서는 $${left}+${right}=${across}$층, 가운데에서는 $${middle}+${middle}=${2 * middle}$층이 된다.`;
  const flipped =
    across !== 2 * middle
      ? `두 높이가 다르므로 뒷줄을 어떻게 쌓아도 직육면체가 되지 않는다.`
      : `따라서 이때는 완성된 높이가 $${across}$층으로 정해진다. 뒷줄 가운데도 같은 높이끼리 만나므로 $${across}\\div2=${middle}$층이어야 한다. ` +
        (leftRight
          ? `이 높이는 $${level}$층에 쌓기나무가 ${middlePresent ? "있는" : "없는"} 조건과 맞는다. 뒷줄 왼쪽을 $${across}-1=${across - 1}$층, 오른쪽을 $1$층으로 놓으면 $${level}$층에는 ${observed}만 있다. 양 끝은 $${across - 1}+1=${across}$층이고 가운데도 $${middle}+${middle}=${across}$층이므로 빈틈없이 맞는다.`
          : `그러나 가운데가 $${middle}$층이면 $${level}$층에 쌓기나무가 ${middlePresent ? "없어서" : "있어서"} 뒷줄 기록과 맞지 않는다.`);
  return printed({
    parameters: { front: [left, middle, right], level, middlePresent },
    branch: leftRight ? "두 뒤집기가 모두 가능함" : "앞뒤를 바꾸어야만 맞음",
    content: `앞뒤 두 줄에 가로로 세 칸씩 있다. 칸마다 쌓기나무를 바닥부터 빈틈없이 한 기둥씩 쌓아 붙였다. 앞줄은 왼쪽부터 $${left}$층, $${middle}$층, $${right}$층이고 뒷줄의 $${level}$층에는 ${observed}에만 쌓기나무가 있다.\n\n똑같은 덩어리 하나를 위아래로 뒤집어 여섯 칸을 맞추어 얹는다. 뒤집을 때 앞뒤만 또는 좌우만 서로 바뀐다. 빈틈없는 직육면체가 되는 뒤집기 방법과 완성된 높이를 짝지어 모두 구하고 까닭을 설명하시오.`,
    answer,
    steps: [
      `아래 덩어리의 각 기둥은 바닥부터, 뒤집은 덩어리의 각 기둥은 맨 위부터 빈틈없이 이어진다. 아래위로 만나는 두 높이의 합이 여섯 칸에서 모두 같아야 하며, 같으면 그 높이로 딱 맞는다.`,
      `뒷줄의 $${level}$층에 쌓기나무가 있는 칸은 아래에도 모두 받침이 있으므로 적어도 $${level}$층이다. 이 층이 비어 있는 칸은 더 높은 층도 비어 있어 많아야 $${level}-1=${level - 1}$층이다. 모든 칸에 기둥이 있으므로 적어도 한 층은 있다.`,
      `앞뒤를 바꾸면 앞줄과 뒷줄이 왼쪽끼리, 가운데끼리, 오른쪽끼리 만난다. 앞줄의 가장 높은 곳이 $${right}$층이므로 완성된 높이는 적어도 $${right}+1=${right + 1}$층이다.`,
      `뒷줄 $${level}$층에 쌓기나무가 있는 곳과 만나는 앞 기둥 중 가장 높은 것은 $${lower}$층이다. 그러므로 적어도 $${lower}+${level}=${lower + level}$층이 필요하다. 두 조건을 함께 지키려면 적어도 $${low}$층이어야 한다.`,
      `반대로 뒷줄 $${level}$층이 빈 곳과 만나는 앞 기둥 중 가장 낮은 것은 $${upper}$층이다. 여기에 많아야 $${level - 1}$층을 보탤 수 있으므로 $${upper}+${level - 1}=${high}$층보다 높일 수 없다. 따라서 확인할 높이는 ${numbers(frontBack, "층")}이다.`,
      ...examples,
      sideCheck + " " + flipped,
      `앞뒤를 바꾸면 각 쌍의 두 높이를 반대로 더한 곳도 합이 같고 좌우를 바꿀 때도 양 끝에서 더하는 순서만 달라진다. 두 방향을 모두 확인했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `뒷줄 $${level}$층에 있는 자리는 최소 $${level}$층, 없는 자리는 한 층부터 $${level - 1}$층까지임을 받침과 연결해 밝힌다.`,
        partial: `뒷줄 오른쪽이 $${level - 1}$층을 넘지 못함을 안다.`,
        alternative: `뒷줄을 층별로 표시해 $${level}$층에서 ${observed}만 채운 뒤 그 밑 모든 층의 같은 자리를 채운다.`,
        error: `$${level}$층에 쌓기나무가 있는 곳은 그보다 높을 수 없다고 단정한다.`,
      },
      {
        full: `앞뒤를 바꾸면 만나는 두 기둥의 합이 같아야 하므로 완성된 높이가 $${low}$층 이상 $${high}$층 이하임을 보인다.`,
        partial: `앞줄 $${right}$층짜리와 만날 뒷기둥이 적어도 한 층이므로 $${right + 1}$층 이상이어야 함을 찾는다.`,
        alternative: `앞줄 $${upper}$층짜리와 만나는 뒷기둥을 한 층부터 $${level - 1}$층까지 늘리며 다른 두 뒷기둥의 높이를 거꾸로 찾아 걸러 낸다.`,
        error: `뒷줄이 낮은 곳에도 $${level}$층까지 들어갈 수 있다고 보아 $${high + 1}$층을 허용한다.`,
      },
      {
        full: `좌우를 바꿀 때 앞줄 양 끝의 합 $${across}$층과 가운데 합 $${2 * middle}$층을 비교하고 ${leftRight ? "뒷줄에도 같은 높이를 만들 수 있음을 보인다" : "맞지 않는 곳을 밝힌다"}.`,
        partial: `좌우를 바꿀 때 가운데 기둥끼리 만나 앞줄 가운데가 $${2 * middle}$층이 됨을 설명한다.`,
        alternative: `앞줄 왼쪽과 오른쪽이 $${middle}$층에서 각각 $${middle - left}$층, $${right - middle}$층 차이 나는 점으로 양 끝의 합을 비교한 뒤 뒷줄도 살핀다.`,
        error: `좌우를 바꾸면서도 앞줄 왼쪽 $${left}$층짜리를 뒷줄 왼쪽과 짝짓는다.`,
      },
      {
        full: `가능한 각 높이마다 뒷줄의 예를 구성하여 여섯 칸의 합과 뒷줄 $${level}$층의 모양을 확인한다.`,
        partial: `앞뒤를 바꾸어 $${low}$층이 되는 뒷줄 한 가지를 보인다.`,
        alternative: `완성된 직육면체에서 뒤집어 얹은 덩어리를 다시 떼어 내고 앞줄이 $${left}$층, $${middle}$층, $${right}$층으로 돌아오며 뒷줄도 아래쪽과 같음을 확인한다.`,
        error: `세 기둥의 높이만 따로 더해 보고 $${level}$층에서 ${observed}만 있는지 검사하지 않는다.`,
      },
    ],
  });
}

export const inverted: ReasoningFamily = {
  id: "reasoning-g6-spatial-inverted",
  grade: "초6",
  difficulty: "심화상",
  section: "2-3-5 쌓은 모양과 쌓기나무의 개수 알아보기 (4)",
  title: "두 덩어리로 만든 직육면체",
  insight:
    "한 층의 빈자리와 받침에서 각 기둥의 높이를 제한한 뒤 뒤집은 방향별로 짝이 되는 기둥을 찾아 빈틈없이 채울 수 있는 높이를 모두 증명해야 한다.",
  cases: records.map(invertedCase),
  solve(content, figure) {
    const [a, b, c, k, pattern] = readPrompt(
      content,
      /^앞뒤 두 줄에 가로로 세 칸씩 있다\. 칸마다 쌓기나무를 바닥부터 빈틈없이 한 기둥씩 쌓아 붙였다\. 앞줄은 왼쪽부터 \$([1-9])\$층, \$([1-9])\$층, \$([1-9])\$층이고 뒷줄의 \$([2-9])\$층에는 (왼쪽과 가운데 두 칸|왼쪽 한 칸)에만 쌓기나무가 있다\.\n\n똑같은 덩어리 하나를 위아래로 뒤집어 여섯 칸을 맞추어 얹는다\. 뒤집을 때 앞뒤만 또는 좌우만 서로 바뀐다\. 빈틈없는 직육면체가 되는 뒤집기 방법과 완성된 높이를 짝지어 모두 구하고 까닭을 설명하시오\.$/,
      figure,
    );
    // In one orientation two front columns meet. In the other a front
    // column meets the rear right below layer k. Thus height is at most 18.
    const matches = [new Set<number>(), new Set<number>()];
    for (const x of range(+k, 17))
      for (const y of range(1, 17))
        for (const z of range(1, +k - 1)) {
          if (y >= +k !== pattern.includes("가운데")) continue;
          const cells = [+a, +b, +c, x, y, z];
          for (const [i, flip] of [
            [3, 4, 5, 0, 1, 2],
            [2, 1, 0, 5, 4, 3],
          ].entries()) {
            const totals = cells.map((n, j) => n + cells[flip[j]]);
            if (new Set(totals).size === 1) matches[i].add(totals[0]);
          }
        }
    const [first, second] = matches.map((set) =>
      [...set].sort((a, b) => a - b),
    );
    requireResults(first.concat(second));
    return report(first, second);
  },
};
