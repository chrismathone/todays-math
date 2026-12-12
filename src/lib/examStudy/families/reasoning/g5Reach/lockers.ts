import type { ReasoningCase } from "../types";
import {
  fifth,
  list,
  mark,
  pairs,
  range,
  read,
  requireList,
} from "../g5Depth/common";

const plans = [
  [7, 2, 13, 1, 22],
  [9, 1, 11, 2, 19],
  [10, 3, 15, 1, 20],
  [13, 1, 21, 3, 27],
  [11, 2, 19, 1, 29],
  [14, 2, 18, 1, 23],
  [13, 4, 22, 3, 35],
  [18, 2, 23, 3, 31],
  [16, 5, 17, 2, 32],
  [20, 4, 27, 3, 38],
  [16, 5, 27, 4, 43],
  [24, 4, 31, 5, 37],
];

function locate(number: number, width: number, side: "왼쪽" | "오른쪽") {
  const above = Math.floor((number - 1) / width);
  const row = above + 1,
    offset = number - above * width;
  const direction = row % 2 ? "왼쪽" : "오른쪽";
  const column = direction === side ? offset : width - offset + 1;
  const rule =
    direction === side ? `$${offset}$` : `$${width}-${offset}+1=${column}$`;
  const proof = `$${number}=${width}\\times${above}+${offset}$이므로 위에서 $${above}+1=${row}$번째 줄에 있다. 이 줄은 ${direction}부터 번호를 매기므로 ${side}에서 세면 ${rule}번째이다.`;
  return { row, column, proof };
}

function make([first, left, second, right, target]: number[]): ReasoningCase {
  const before = first - left,
    through = first + left - 1;
  const forward = before % 2 === 0;
  const even = forward ? before : through;
  const half = even / 2;
  const least = Math.max(left, right);
  const widths = range(least, half).filter((w) => half % w === 0);
  const exclusions = range(least, half)
    .filter((w) => half % w !== 0)
    .map((w) => `$${half}=${w}\\times${Math.floor(half / w)}+${half % w}$`);
  const records = widths.map((w) => ({
    w,
    early: locate(first, w, "왼쪽"),
    later: locate(second, w, "오른쪽"),
    final: locate(target, w, "왼쪽"),
  }));
  const possible = records.filter((r) => r.later.column === right);
  const answer = pairs(
    possible.map(({ w, final }) => [w, final.row, final.column]),
  );
  return {
    parameters: { first, left, second, right, target },
    branch: forward ? "before-an-odd-row" : "end-of-an-even-row",
    content: `보관함은 가로 한 줄마다 칸 수가 같다. 맨 위에서 아래로 한 줄씩 채우며 $1$번부터 번호를 이어서 매긴다. 홀수 번째 줄은 왼쪽부터, 짝수 번째 줄은 오른쪽부터 매긴다. $${first}$번은 그 줄의 왼쪽에서 $${left}$번째, $${second}$번은 그 줄의 오른쪽에서 $${right}$번째이다.\n\n$${target}$번 보관함의 위치를 알아보려고 한다. (한 줄의 칸 수, 위에서 몇 번째 줄, 왼쪽에서 몇 번째 칸)의 순서로 가능한 답을 모두 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `두 줄씩 묶으면 칸 수의 합이 짝수이다. $${first}$번이 있는 줄의 방향에 따라 어디까지가 두 줄씩 묶이는지 달라진다.`,
      `왼쪽부터 매기는 홀수 번째 줄이라면 $${first}$번까지 이 줄에서 $${left}$칸을 썼다. 위에 있는 짝수 개의 줄에는 $${first}-${left}=${before}$칸이 있어야 한다.`,
      `오른쪽부터 매기는 짝수 번째 줄이라면 $${first}$번 왼쪽에 $${left}-1=${left - 1}$칸이 남는다. 이 줄 끝까지 모두 합하면 $${first}+${left - 1}=${through}$칸이고 여기까지가 짝수 개의 줄이다.`,
      `$${forward ? through : before}$은 홀수라서 두 줄씩 묶이지 않는다. 따라서 $${first}$번은 ${forward ? "홀수" : "짝수"} 번째 줄에 있고, ${forward ? "바로 윗줄" : "이 줄"}까지 $${even}$칸이다. 두 줄씩 묶어 한 줄씩만 세면 $${even}\\div2=${half}$칸이다.`,
      `$${half}$를 한 줄의 칸 수로 나누면 나머지가 없어야 한다. 왼쪽에서 $${left}$번째와 오른쪽에서 $${right}$번째가 모두 있으므로 한 줄은 적어도 $${least}$칸이다. $${least}$부터 $${half}$까지 살피면 ${exclusions.join(", ")}이므로 나머지가 생기는 경우를 빼면 ${list(widths)}만 남는다. ${widths.map((w) => `$${w}\\times${half / w}=${half}$`).join(", ")}이므로 모두 줄을 채울 수 있다.`,
      `각 번호 바로 앞줄까지 몇 칸이 꽉 찼는지 세고 그다음 줄에서 몇 번째로 번호를 받는지 찾는다. 반대쪽에서 셀 때는 먼저 센 칸 수를 한 줄의 칸 수에서 빼고 그 칸 자체를 한 번 더 센다.`,
      ...records.map(
        ({ w, early, later }) =>
          `한 줄이 $${w}$칸이면 $${first}$번은 ${early.proof} $${second}$번은 ${later.proof} 따라서 ${later.column === right ? "두 기록이 모두 맞는다." : `오른쪽에서 $${right}$번째라는 기록과 다르다.`}`,
      ),
      ...possible.map(
        ({ w, final }) => `한 줄이 $${w}$칸이면 $${target}$번은 ${final.proof}`,
      ),
      `한 줄의 칸 수를 정하면 각 번호의 자리는 하나로 정해진다. 따라서 가능한 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 줄씩 묶은 칸 수는 짝수라는 점으로 $${first}$번이 ${forward ? "홀수" : "짝수"} 번째 줄임을 밝히고 $${half}$칸을 한 줄씩 나누는 조건을 얻는다.`,
        `줄의 방향에 따라 $${before}$칸 또는 $${through}$칸을 두 줄씩 묶을 수 있어야 한다는 점을 짚었다.`,
        `한 줄이 $${first}$칸 이상이면 $${first}$번은 맨 윗줄 왼쪽에서 $${first}$번째가 됨을 이용하여 $${least}$칸부터 $${first - 1}$칸까지 직접 그린다.`,
        `오른쪽부터 매기는 줄에서도 왼쪽에 $${left}$칸이 더 남았다고 센다.`,
      ),
      mark(
        `${list(widths)}에서 두 기록에 모두 맞는 한 줄의 칸 수 ${list(possible.map((p) => p.w))}을 찾고 $${target}$번까지의 줄과 칸을 설명한다.`,
        `한 줄이 $${possible[0].w}$칸일 때 두 관찰이 맞는지 확인했다.`,
        `왼쪽에서 센 순번이 한 줄마다 거꾸로 바뀌는 대응표를 만들어 $${second}$번의 오른쪽 순번과 $${target}$번의 왼쪽 순번을 읽는다.`,
        `끝 칸 다음 번호가 바로 아래의 같은 쪽 끝 칸이라는 것을 놓쳐 한 칸 안쪽에서 시작한다.`,
      ),
    ],
  };
}

export const lockers = fifth({
  id: "reasoning-g5-reach-lockers",
  section: "1-3-1 두 양 사이의 대응 관계",
  title: "보관함의 번호와 자리",
  difficulty: "심화중",
  insight:
    "번호와 칸의 대응이 줄의 방향에 따라 달라진다. 두 줄씩 묶어 한 줄의 칸 수를 좁힌 후 다른 쪽에서 센 자리와도 일치하는지 확인한다.",
  cases: plans.map(make),
  solve(content, figure) {
    const [first, left, second, right, target] = read(
      content,
      /^보관함은 가로 한 줄마다 칸 수가 같다\. 맨 위에서 아래로 한 줄씩 채우며 \$1\$번부터 번호를 이어서 매긴다\. 홀수 번째 줄은 왼쪽부터, 짝수 번째 줄은 오른쪽부터 매긴다\. \$([1-9]\d?)\$번은 그 줄의 왼쪽에서 \$([1-9]\d?)\$번째, \$([1-9]\d?)\$번은 그 줄의 오른쪽에서 \$([1-9]\d?)\$번째이다\.\n\n\$([1-9]\d?)\$번 보관함의 위치를 알아보려고 한다\. \(한 줄의 칸 수, 위에서 몇 번째 줄, 왼쪽에서 몇 번째 칸\)의 순서로 가능한 답을 모두 쓰고 그 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    if (!(left < first && first < second && second < target))
      throw Error("보관함 번호와 순번 확인");
    const matches: number[][] = [];
    // With first or more columns the first observation would be on row one.
    for (let width = 1; width < first; width++) {
      let row = 1,
        column = 1,
        step = 1;
      for (let number = 1; number <= target; number++) {
        if (number === first && column !== left) break;
        if (number === second && width + 1 - column !== right) break;
        if (number === target) matches.push([width, row, column]);
        if (column + step < 1 || column + step > width) {
          row++;
          step *= -1;
        } else column += step;
      }
    }
    return pairs(requireList(matches));
  },
});
