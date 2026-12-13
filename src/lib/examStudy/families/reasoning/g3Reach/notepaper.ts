import type { ReasoningCase } from "../types";
import {
  divide,
  mark,
  minus,
  partition,
  plus,
  reach,
  read,
  times,
  tuple,
} from "./common";

type Given = readonly [top: number, bottom: number, mixed: number];
const sheets: readonly Given[] = [
  [11, 7, 5],
  [6, 4, 3],
  [7, 5, 2],
  [9, 5, 3],
  [8, 6, 5],
  [10, 6, 2],
  [9, 7, 4],
  [10, 8, 3],
  [7, 3, 2],
  [8, 4, 3],
  [10, 4, 2],
  [9, 5, 4],
  [11, 5, 3],
  [13, 5, 2],
  [12, 6, 4],
  [11, 7, 6],
];

function make([top, bottom, mixed]: Given): ReasoningCase {
  const half = (top + bottom) / 2;
  const same = bottom - mixed;
  const most = 2 * same + mixed;
  const tail = half > most;
  const paired = tail ? same : (half - mixed) / 2;
  const wide = half - paired;
  const pairs = tail
    ? [[wide, paired]]
    : [
        [paired, wide],
        [wide, paired],
      ];
  const answer = pairs.map(tuple).join(", ");
  const proof = tail
    ? [
        `${half}칸을 파랗게 칠하려면 ${most}칸으로는 모자라므로 윗줄만 있는 곳까지 파란색이 이어져야 한다. 그러면 그 앞의 윗줄 ${bottom}칸은 모두 파란색이다.`,
        `두 칸의 색이 다르려면 아랫칸이 노란색이어야 한다. 따라서 아랫줄에서 파란색은 ${minus(bottom, mixed)}칸이고 윗줄에서 파란색은 ${minus(half, same)}칸으로 정해진다. 이는 ${bottom}칸을 지나서도 ${minus(wide, bottom)}칸 더 칠한 것으로 윗줄의 ${top}칸 안에 들어간다.`,
      ]
    : [
        `윗줄만 있는 곳까지 파란색이 이어지면 그 앞의 윗줄 ${bottom}칸은 모두 파란색이다. 그러면 색이 같은 ${same}줄도 모두 파란색이므로 두 칸씩 있는 곳에만 벌써 ${most}칸이 파란색이다. 한 칸만 더 칠해도 ${plus(most, 1)}칸으로 ${half}칸을 넘는다.`,
        `따라서 파란 칸은 모두 두 줄이 나란히 있는 곳에 있다. 색이 다른 곳에 들어간 ${mixed}칸을 빼면 ${minus(half, mixed)}칸이 남는다. 이들은 위아래로 두 칸씩 짝을 이루므로 두 칸이 모두 파란 세로줄은 ${divide(half - mixed, 2)}줄이다.`,
        `왼쪽부터 칠했으므로 두 줄 모두 처음 ${paired}칸이 파란색이다. 그 뒤에는 한쪽 줄에서만 ${mixed}칸 더 이어져야 한다. 파란 칸이 많은 쪽도 ${plus(paired, mixed)}칸으로 아랫줄의 ${bottom}칸을 넘지 않으므로 어느 쪽이 더 많아도 된다.`,
      ];
  return {
    parameters: { top, bottom, mixed },
    branch: tail
      ? "윗줄만 있는 곳까지 이어짐"
      : wide === bottom
        ? "짧은 줄의 끝까지 가능"
        : "두 끝에 모두 못 미침",
    content: `크기가 같은 모눈으로 된 종이에 윗줄은 ${top}칸, 아랫줄은 ${bottom}칸이 왼쪽 끝을 맞추어 놓여 있습니다. 각 줄에서 왼쪽부터 빈틈없이 파란색을 칠하고 나머지는 노란색을 칠해 종이를 두 색으로 똑같이 나누었습니다. 위아래 두 칸의 색이 다른 세로줄은 ${mixed}줄입니다. 각 줄의 맨 오른쪽 파란 칸이 왼쪽에서 몇 번째인지 윗줄, 아랫줄 순서로 짝지어 모두 구하고, 다른 짝이 없는 이유를 써 보세요.`,
    answer,
    steps: [
      `모눈 한 칸의 크기가 모두 같으므로 두 색의 모양이 달라도 칸 수가 같으면 똑같이 나눈 것이다. 전체가 ${plus(top, bottom)}칸이므로 한 색은 ${divide(top + bottom, 2)}칸씩이다.`,
      `윗줄이 더 길어서 오른쪽 ${minus(top, bottom)}칸에는 아랫칸이 없다. 위아래 두 칸이 있는 세로줄은 왼쪽부터 ${bottom}줄뿐이므로 이곳에 파란 칸이 얼마나 들어갈 수 있는지 살핀다.`,
      `색이 다른 ${mixed}줄에는 파란 칸이 한 칸씩 모두 ${mixed}칸 있다. 색이 같은 ${minus(bottom, mixed)}줄에는 많아야 ${times(same, 2)}칸이 파란색이다. 이 두 곳의 파란 칸은 합해서 많아야 ${plus(mixed, 2 * same)}칸이다.`,
      ...proof,
      ...pairs.map(
        ([up, down]) =>
          `${tuple([up, down])}까지 칠하면 파란 칸이 ${plus(up, down)}칸, 노란 칸이 ${minus(top + bottom, up + down)}칸이다. 두 줄이 나란히 있는 곳에서 파란 칸은 윗줄 ${Math.min(up, bottom)}칸, 아랫줄 ${down}칸이므로 색이 다른 세로줄은 ${minus(Math.max(Math.min(up, bottom), down), Math.min(up, down))}줄로 맞는다.`,
      ),
      `왼쪽부터 파란색을 칠했으므로 각 줄의 마지막 파란 칸의 번호는 그 줄의 파란 칸 수와 같다. 따라서 구하는 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `같은 크기의 모눈을 세어 ${top + bottom}칸을 두 색으로 똑같이 나누면 한 색이 ${half}칸임을 밝힌다.`,
        `종이 전체에 크기가 같은 칸이 ${top + bottom}개 있음을 구한다.`,
        `두 줄에서 ${bottom}칸씩 한 색에 하나씩 짝지어 주고 남은 ${top - bottom}칸을 두 색에 똑같이 나누어 한 색의 크기를 구한다.`,
        `윗줄의 ${top}칸과 아랫줄의 ${bottom}칸을 각각 따로 반으로 나누어야 한다고 생각한다.`,
      ),
      mark(
        `색이 다른 ${mixed}줄의 파란 칸과 같은 색 ${same}줄의 파란 칸을 세어 윗줄만 있는 곳에 파란 칸이 ${tail ? wide - bottom : 0}개임을 보인다.`,
        `위아래 색을 비교할 수 있는 세로줄이 ${bottom}줄뿐임을 구분한다.`,
        `아랫줄에서 파란 칸 수를 하나씩 바꾸어 가며 두 줄에서 ${half}칸을 파랗게 칠한 모습을 그리고 색이 다른 ${mixed}줄을 직접 표시한다.`,
        `아랫칸이 없는 ${top - bottom}칸도 위아래 색이 다른 곳으로 센다.`,
      ),
      mark(
        `왼쪽부터 이어져야 하므로 ${tail ? "윗줄에서만 더 길게 칠할 수 있음을" : "윗줄과 아랫줄 중 어느 쪽을 더 길게 칠해도 됨을"} 확인하여 ${pairs.length}가지가 전부임을 보인다.`,
        `윗줄부터 ${wide}칸, ${paired}칸을 칠한 예가 맞음을 보인다.`,
        `노란 칸을 각 줄의 오른쪽부터 세어 ${top - wide}칸과 ${bottom - paired}칸인 경우를 포함한 모든 배치를 확인하고 파란 칸의 끝을 찾는다.`,
        tail
          ? `아랫줄이 ${bottom}칸뿐인데도 아랫줄을 ${wide}칸 칠할 수 있다고 본다.`
          : `윗줄의 길이가 ${top}칸으로 더 길다는 이유로 파란 칸도 윗줄에만 ${wide}칸 있다고 본다.`,
      ),
    ],
  };
}

export const notepaper = reach({
  id: "reasoning-g3-reach-notepaper",
  section: partition,
  title: "두 색으로 꾸민 모눈종이",
  difficulty: "심화중",
  insight:
    "두 부분의 크기는 전체 모눈 수로 비교하지만 색이 다른 세로줄은 두 칸이 나란한 곳에서만 센다. 짧은 줄의 끝을 지나서도 파란색이 이어질 수 있는지 구별해야 한다.",
  cases: sheets.map(make),
  solve(content, figure) {
    const [width, length, diff] = read(
      content,
      figure,
      /^크기가 같은 모눈으로 된 종이에 윗줄은 \$([1-9]\d?)\$칸, 아랫줄은 \$([1-9]\d?)\$칸이 왼쪽 끝을 맞추어 놓여 있습니다\. 각 줄에서 왼쪽부터 빈틈없이 파란색을 칠하고 나머지는 노란색을 칠해 종이를 두 색으로 똑같이 나누었습니다\. 위아래 두 칸의 색이 다른 세로줄은 \$([1-9]\d?)\$줄입니다\. 각 줄의 맨 오른쪽 파란 칸이 왼쪽에서 몇 번째인지 윗줄, 아랫줄 순서로 짝지어 모두 구하고, 다른 짝이 없는 이유를 써 보세요\.$/,
    ).map(Number);
    const matches: string[] = [];
    // Paint the two prefixes independently; test actual colours per column.
    for (let up = 1; up <= width; up++)
      for (let down = 1; down <= length; down++) {
        if (up + down !== width - up + length - down) continue;
        let different = 0;
        for (let col = 1; col <= Math.min(width, length); col++)
          if (col <= up !== col <= down) different++;
        if (different === diff) matches.push(tuple([up, down]));
      }
    if (!matches.length) throw new Error("두 색을 똑같이 칠할 수 없습니다.");
    return matches.join(", ");
  },
});
