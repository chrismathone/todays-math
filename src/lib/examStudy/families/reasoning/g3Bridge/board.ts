import type { ReasoningCase } from "../types";
import { bridge, list, mark, minus, plus, range, read, square } from "./common";

type Given = readonly [
  width: number,
  height: number,
  left: number,
  top: number,
  right: number,
  bottom: number,
];
// Both outer bands and both gaps are too narrow for a largest square.
// The two surviving rectangles may tie, or only one can hold a winner.
const givens: readonly Given[] = [
  [8, 9, 3, 4, 3, 4],
  [7, 10, 2, 4, 3, 3],
  [8, 11, 4, 3, 3, 4],
  [9, 9, 2, 3, 4, 4],
  [12, 9, 5, 4, 5, 3],
  [9, 12, 5, 4, 3, 3],
  [9, 9, 2, 2, 3, 3],
  [9, 13, 3, 5, 5, 3],
  [13, 11, 4, 4, 5, 5],
  [13, 10, 6, 3, 5, 3],
  [10, 14, 3, 6, 4, 4],
  [13, 9, 5, 2, 2, 3],
  [12, 12, 4, 4, 4, 4],
  [11, 14, 3, 4, 4, 4],
  [14, 10, 6, 2, 3, 6],
  [12, 12, 2, 3, 4, 4],
];
function make([width, height, left, top, right, bottom]: Given): ReasoningCase {
  const upper = {
    name: "오른쪽 위",
    wide: width - left,
    high: height - bottom,
  };
  const lower = { name: "왼쪽 아래", wide: width - right, high: height - top };
  const regions = [upper, lower];
  const sizes = regions.map((room) => Math.min(room.wide, room.high));
  const side = Math.max(...sizes);
  const [u, v] = sizes;
  const counts = regions.map((room, i) =>
    sizes[i] === side ? Math.max(room.wide, room.high) - side + 1 : 0,
  );
  const ways = counts[0] + counts[1];
  const answer = `한 변 ${side}칸, ${ways}가지`;
  const slips = regions.map(({ name, wide, high }, i) => {
    const row = wide > high;
    const space = Math.max(wide, high);
    if (!counts[i])
      return `${name}에서는 ${row ? "세로" : "가로"}가 ${sizes[i]}칸뿐이므로 한 변이 ${side}칸인 정사각형은 그릴 수 없다.`;
    if (wide === high)
      return `${name}에서는 가로와 세로가 모두 ${side}칸이므로 그 자리를 꽉 채우는 한 가지뿐이다.`;
    return `${name}에서는 ${row ? "세로" : "가로"} ${side}칸을 다 써야 한다. ${row ? "가로" : "세로"}로는 ${minus(space, side)}칸이 남는다. 이 자리의 ${row ? "왼쪽" : "위쪽"}에 ${list(range(0, space - side), "칸")}을 차례로 비우면 마지막에는 $${space - side}+${side}=${space}$칸을 다 쓴다. 더 옮기면 벗어나므로 모두 ${plus(space - side, 1)}가지이다.`;
  });
  return {
    parameters: { width, height, left, top, right, bottom },
    branch:
      u === v
        ? "두 모퉁이 모두 가능"
        : u > v
          ? "오른쪽 위만 가능"
          : "왼쪽 아래만 가능",
    content: `가로 ${width}칸, 세로 ${height}칸인 모눈판에 검은 칸이 두 개 있습니다. 하나는 왼쪽에서 ${left}번째이면서 위에서 ${top}번째이고, 다른 하나는 오른쪽에서 ${right}번째이면서 아래에서 ${bottom}번째입니다. 검은 칸을 하나도 넣지 않고 모눈선을 따라 정사각형을 그립니다. 가장 큰 정사각형의 한 변이 몇 칸인지와 그 크기로 그릴 수 있는 위치의 수를 구하고, 빠짐없이 센 이유를 써 보세요.`,
    answer,
    steps: [
      `모눈선을 따라 가로와 세로로 그리면 네 각은 직각이다. 정사각형은 네 변의 길이도 같아야 하므로 가로와 세로 중 짧은 쪽까지만 한 변을 늘릴 수 있다. 먼저 검은 두 칸을 서로 다른 방향으로 피하는 자리를 찾는다.`,
      `첫째 검은 칸의 오른쪽이면서 둘째 검은 칸의 위쪽인 자리는 가로 ${minus(width, left)}칸, 세로 ${minus(height, bottom)}칸이다. 이 오른쪽 위 모퉁이에서는 가로와 세로를 똑같이 ${u}칸까지 쓸 수 있다.`,
      `첫째의 아래쪽이면서 둘째의 왼쪽인 자리는 가로 ${minus(width, right)}칸, 세로 ${minus(height, top)}칸이다. 이 왼쪽 아래 모퉁이에서는 한 변이 ${v}칸까지 된다. 따라서 ${u === v ? "두 모퉁이에 모두" : u > v ? "오른쪽 위에" : "왼쪽 아래에"} 한 변이 ${side}칸인 정사각형을 그릴 수 있다.`,
      `이제 한 변이 적어도 ${side}칸인 경우만 살피면 된다. 첫째 칸의 왼쪽에만 그리면 ${minus(left, 1)}칸, 위쪽에만 그리면 ${minus(top, 1)}칸밖에 없다. 둘째 칸의 오른쪽도 ${minus(right, 1)}칸, 아래쪽도 ${minus(bottom, 1)}칸뿐이다. 모두 ${side}칸보다 짧다.`,
      `정사각형이 검은 칸이 있는 가로줄과 세로줄을 모두 지나면 그 칸이 안에 들어간다. 따라서 첫째 칸을 피하려면 그 오른쪽이나 아래쪽, 둘째 칸을 피하려면 그 왼쪽이나 위쪽에 있어야 한다.`,
      `첫째의 오른쪽과 둘째의 왼쪽을 함께 고르면 가로가 $${width}-${left}-${right}=${width - left - right}$칸뿐이다. 첫째의 아래쪽과 둘째의 위쪽을 함께 고르면 세로가 $${height}-${top}-${bottom}=${height - top - bottom}$칸뿐이다. 둘 다 ${side}칸보다 짧아 앞에서 구한 두 모퉁이만 남는다.`,
      ...slips,
      `두 모퉁이에 함께 들어가려면 두 검은 칸 사이에 들어가야 하므로 두 번 센 위치는 없다. 센 위치에서는 모두 한 변이 ${side}칸이고 두 검은 칸을 피한다. 위치는 ${plus(counts[0], counts[1])}가지이다.`,
      `따라서 구하는 한 변의 길이와 위치의 수는 ${answer}이다.`,
    ],

    methods: [
      mark(
        `모눈선으로 직각을 만들고 가로와 세로를 같게 하여 두 모퉁이에서 각각 한 변이 ${u}칸, ${v}칸까지 가능함을 보인다.`,
        `오른쪽 위에서 가로 ${upper.wide}칸과 세로 ${upper.high}칸을 올바르게 잰다.`,
        `각 모퉁이에 같은 길이의 가로선과 세로선을 그어 한 칸씩 늘려 보며 처음으로 검은 칸을 만나거나 모눈판을 벗어나는 곳을 찾는다.`,
        `모퉁이에 있는 직사각형에서 긴 쪽만 보고 다른 쪽의 길이를 확인하지 않는다.`,
      ),
      mark(
        `네 바깥쪽과 검은 두 칸 사이의 가로 ${width - left - right}칸, 세로 ${height - top - bottom}칸이 모두 ${side}칸보다 짧아 다른 위치가 없음을 보인다.`,
        `검은 칸이 있는 두 줄을 모두 지나면 그 칸이 들어감을 설명한다.`,
        `한 변이 ${side}칸인 정사각형을 한 칸씩 밀어 가능한 자리를 전부 표시하고 그 자리를 어느 쪽으로도 한 칸 더 늘릴 수 없음을 보인다.`,
        `첫째 칸의 왼쪽에 ${left}칸을 다 쓸 수 있다고 하여 검은 칸을 포함한다.`,
      ),
      mark(
        `오른쪽 위 ${counts[0]}가지와 왼쪽 아래 ${counts[1]}가지에서 두 번 센 곳이 없음을 밝힌다.`,
        `한 변 ${side}칸이 들어가는 한 모퉁이에서 가능한 위치를 하나라도 정확하게 표시한다.`,
        `모눈판 전체에 정사각형의 왼쪽 위 칸이 될 수 있는 칸을 표시해 검은 칸을 피하는 자리 ${ways}개를 센다.`,
        `한쪽 끝에 붙여 놓은 첫 위치를 빼고 옮긴 횟수만 센다.`,
      ),
    ],
  };
}

export const board = bridge({
  id: "reasoning-g3-bridge-square-board",
  section: square,
  title: "검은 두 칸을 피하는 가장 큰 정사각형",
  difficulty: "심화상",
  insight:
    "한 칸을 피하려면 그 칸이 있는 가로줄과 세로줄 중 적어도 한 줄을 피해 그려야 한다. 두 칸을 피하는 방향을 함께 따져 한 변의 한계를 정하고, 그 크기를 유지하며 옮길 수 있는 자리를 센다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [w, h, l, t, r, b] = read(
      content,
      figure,
      /^가로 \$([1-9]\d?)\$칸, 세로 \$([1-9]\d?)\$칸인 모눈판에 검은 칸이 두 개 있습니다\. 하나는 왼쪽에서 \$([1-9]\d?)\$번째이면서 위에서 \$([1-9]\d?)\$번째이고, 다른 하나는 오른쪽에서 \$([1-9]\d?)\$번째이면서 아래에서 \$([1-9]\d?)\$번째입니다\. 검은 칸을 하나도 넣지 않고 모눈선을 따라 정사각형을 그립니다\. 가장 큰 정사각형의 한 변이 몇 칸인지와 그 크기로 그릴 수 있는 위치의 수를 구하고, 빠짐없이 센 이유를 써 보세요\.$/,
    ).map(Number);
    if (
      l > w ||
      r > w ||
      t > h ||
      b > h ||
      (l + r === w + 1 && t + b === h + 1)
    )
      throw new Error("두 칸의 자리를 확인하세요.");
    // The largest clear square ending at each cell extends the three
    // neighbouring clear squares by one cell. No corner split is assumed.
    const edges = Array<number>(w + 1).fill(0);
    let longest = 0,
      ways = 0;
    for (let row = 1; row <= h; row++) {
      let diagonal = 0;
      for (let col = 1; col <= w; col++) {
        const above = edges[col];
        const blocked =
          (row === t && col === l) || (h - row + 1 === b && w - col + 1 === r);
        const size = blocked
          ? 0
          : 1 + Math.min(above, diagonal, edges[col - 1]);
        diagonal = above;
        edges[col] = size;
        if (size > longest) {
          longest = size;
          ways = 1;
        } else if (size === longest) ways++;
      }
    }
    if (!longest) throw new Error("빈 칸이 없습니다.");
    return `한 변 $${longest}$칸, $${ways}$가지`;
  },
});
