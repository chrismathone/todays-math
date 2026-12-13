import type { ReasoningCase } from "../types";
import { cm, mark, read, third } from "./common";

const corners = ["왼쪽 위", "오른쪽 위", "왼쪽 아래", "오른쪽 아래"] as const;
type Facts = readonly [
  width: number,
  height: number,
  corner: (typeof corners)[number],
];
// An exact fit in the other direction leaves no room for a second row
// or column. Other rectangles allow either orientation of the square pair.
const facts: readonly Facts[] = [
  [12, 8, "왼쪽 위"],
  [14, 10, "오른쪽 아래"],
  [16, 12, "오른쪽 위"],
  [18, 10, "왼쪽 아래"],
  [8, 10, "오른쪽 아래"],
  [10, 16, "왼쪽 위"],
  [12, 20, "왼쪽 아래"],
  [14, 18, "오른쪽 위"],
  [16, 8, "오른쪽 위"],
  [22, 10, "왼쪽 아래"],
  [18, 6, "오른쪽 아래"],
  [14, 6, "왼쪽 위"],
  [8, 18, "왼쪽 위"],
  [10, 26, "오른쪽 아래"],
  [6, 16, "왼쪽 아래"],
  [12, 30, "오른쪽 위"],
];

function make([width, height, corner]: Facts): ReasoningCase {
  const [side, level] = corner.split(" ");
  const across = side === "왼쪽" ? "오른쪽" : "왼쪽";
  const away = level === "위" ? "아래" : "위";
  const opposite = `${across} ${away}`;
  const check = (horizontal: boolean) => {
    const neighbour = horizontal ? `${across} ${level}` : `${side} ${away}`;
    const extent = horizontal ? width : height,
      room = horizontal ? height : width;
    const along = horizontal ? "가로" : "세로",
      other = horizontal ? "세로" : "가로";
    const edge = extent / 2;
    const rest = room - edge;
    const reason = `${neighbour} 조각이 정사각형이면 두 정사각형은 ${other}의 길이가 같으므로 한 변의 길이도 같다. 종이의 ${along}가 두 변을 이은 길이이므로 한 변은 ${cm(`${extent}\\div2=${edge}`)}이다.`;
    const verify =
      rest > 0
        ? `종이의 ${other}에서 ${cm(`${room}-${edge}=${rest}`)}가 남는다. 나머지 두 조각은 각각 ${along}가 ${cm(edge)}, ${other}가 ${cm(rest)}여서 정사각형이 아니다. ${cm(`${edge}+${edge}=${extent}`)}와 ${cm(`${edge}+${rest}=${room}`)}로 원래 ${along}와 ${other}에도 맞는다.`
        : rest === 0
          ? `이 길이는 종이의 ${other}와 똑같다. 두 정사각형으로 종이를 다 채우면 다른 두 조각이 생기지 않으므로 이 자리는 안 된다.`
          : `이 길이는 종이의 ${other} ${cm(room)}보다 길다. 정사각형이 종이 밖으로 나가므로 이 자리는 안 된다.`;
    return { neighbour, edge, rest, reason, verify };
  };
  const row = check(true),
    column = check(false);
  const answer = [row, column]
    .filter((c) => c.rest > 0)
    .map((c) => `${c.neighbour} ${cm(c.edge)}`)
    .join(" 또는 ");
  const evaluate = (part: typeof row, extent: number, room: number) =>
    mark(
      `${part.neighbour} 조각을 고르면 한 변은 ${cm(part.edge)}여야 하며 ${part.rest > 0 ? `남은 길이 ${cm(part.rest)}로 다른 두 조각은 정사각형이 아님` : `다른 방향의 길이 ${cm(room)}로는 네 조각이 생기지 않음`}을 설명한다.`,
      `${cm(extent)}를 똑같이 둘로 나누어 ${cm(part.edge)}를 구한다.`,
      `${cm(part.edge)}인 정사각형 두 개를 나란히 그려 보면 ${cm(room)}인 쪽에 ${part.rest > 0 ? "두 직사각형이 더 생김" : "다른 직사각형 두 개를 그릴 자리가 없음"}을 보인다.`,
      part.rest > 0
        ? `남은 두 조각도 한 변이 ${cm(part.edge)}이므로 정사각형이라고 한다.`
        : `두 변의 합이 ${cm(extent)}라는 것만 확인하고 ${part.neighbour} 자리도 된다고 한다.`,
    );
  return {
    parameters: { width, height, corner },
    branch:
      row.rest > 0 && column.rest > 0
        ? "가로와 세로 모두 가능"
        : row.rest === 0 || column.rest === 0
          ? "두 조각으로 종이를 다 채워 제외"
          : "한 변이 종이 밖으로 나가 제외",
    content: `가로가 ${cm(width)}, 세로가 ${cm(height)}인 직사각형 종이에 가로로 한 줄, 세로로 한 줄을 각각 끝에서 끝까지 그어 네 직사각형으로 나누었습니다. 네 조각 중 두 조각만 정사각형이고, ${corner} 조각이 그중 하나입니다. 다른 정사각형의 자리와 한 변의 길이를 짝지어 모두 구하고, 각 경우에 정사각형이 두 개뿐인 이유를 써 보세요.`,
    answer,
    steps: [
      "네 조각은 모두 직사각형이므로 네 각이 직각이다. 따라서 가로와 세로의 길이가 같으면 네 변의 길이도 모두 같아 정사각형이 된다.",
      `${corner} 조각은 가로와 세로의 길이가 같다. 반대편 꼭짓점에 있는 ${opposite} 조각은 종이의 가로 ${cm(width)}와 세로 ${cm(height)}에서 각각 이 같은 길이를 뺀 만큼 남은 조각이다. 서로 다른 길이에서 같은 길이를 빼도 두 길이는 다르므로 이 조각은 정사각형이 아니다.`,
      `남은 자리는 같은 가로줄의 ${row.neighbour}와 같은 세로줄의 ${column.neighbour}뿐이다. 어느 쪽이든 두 정사각형은 한 변을 함께 쓴다.`,
      row.reason,
      row.verify,
      column.reason,
      column.verify,
      `따라서 다른 정사각형의 자리와 한 변의 길이는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `네 직사각형에서 가로와 세로를 비교하고 ${opposite} 조각은 두 길이가 달라 정사각형이 될 수 없음을 밝힌다.`,
        `${corner} 조각의 가로와 세로가 같음을 이용한다.`,
        `${opposite} 조각도 정사각형이라면 두 정사각형의 한 변씩을 더한 길이가 가로와 세로 모두가 되어 ${cm(width)}와 ${cm(height)}가 다른 것과 맞지 않음을 보인다.`,
        `${opposite} 조각의 각이 모두 직각인 것만 보고 정사각형이라고 한다.`,
      ),
      evaluate(row, width, height),
      evaluate(column, height, width),
    ],
  };
}

export const cutsFamily = third({
  id: "reasoning-g3-square-cuts",
  title: "네 직사각형 중 또 하나의 정사각형 찾기",
  section: "1-2-5 정사각형 알아보기",
  insight:
    "마주 보는 두 꼭짓점에는 정사각형이 함께 올 수 없음을 먼저 밝힌다. 한 변을 공유하는 두 배치를 따져 나머지 두 조각이 실제로 남는지도 확인한다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [w, h, anchor] = read(
      content,
      /^가로가 \$([1-9]\d?)\\,\\mathrm\{cm\}\$, 세로가 \$([1-9]\d?)\\,\\mathrm\{cm\}\$인 직사각형 종이에 가로로 한 줄, 세로로 한 줄을 각각 끝에서 끝까지 그어 네 직사각형으로 나누었습니다\. 네 조각 중 두 조각만 정사각형이고, (왼쪽 위|오른쪽 위|왼쪽 아래|오른쪽 아래) 조각이 그중 하나입니다\. 다른 정사각형의 자리와 한 변의 길이를 짝지어 모두 구하고, 각 경우에 정사각형이 두 개뿐인 이유를 써 보세요\.$/,
      figure,
    );
    if (w === h)
      throw new Error("정사각형 종이에서는 길이가 정해지지 않습니다.");
    // Enumerate the two cuts, including half units. With unequal dimensions
    // the two squares must be adjacent, hence integer or half-integer sides.
    const results: { sameRow: boolean; text: string }[] = [];
    for (let left = 0.5; left < Number(w); left += 0.5)
      for (let top = 0.5; top < Number(h); top += 0.5) {
        const widths = [left, Number(w) - left];
        const heights = [top, Number(h) - top];
        const squares = corners.filter(
          (_, i) => widths[i % 2] === heights[Math.floor(i / 2)],
        );
        if (squares.length !== 2 || !squares.some((name) => name === anchor))
          continue;
        const other = squares.find((name) => name !== anchor)!;
        const edge = widths[corners.indexOf(other) % 2];
        results.push({
          sameRow: other.split(" ")[1] === anchor.split(" ")[1],
          text: `${other} ${cm(edge)}`,
        });
      }
    if (!results.length) throw new Error("두 정사각형을 만들 수 없습니다.");
    return results
      .sort((a, b) => Number(b.sameRow) - Number(a.sameRow))
      .map((x) => x.text)
      .join(" 또는 ");
  },
});
