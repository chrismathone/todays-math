import { intBetween } from "@/lib/elementary/rng";
import type { Rng } from "@/lib/elementary/types";
import { elementaryChoice, type NumericTask } from "../elementary";

const tiers = ["심화중", "심화상"] as const;
type Cell = [column: number, row: number];
const numbers = (stem: string) =>
  [...stem.matchAll(/\$(\d+)\$/g)].map((match) => Number(match[1]));
const gridSize = 6;
const bounds = gridSize - 1;
const key = ([column, row]: Cell) => `${column},${row}`;

function cellsOnGrid(rng: Rng) {
  const width = intBetween(rng, 2, 4);
  const height = intBetween(rng, 2, 4);
  const left = intBetween(rng, 0, gridSize - width);
  const top = intBetween(rng, 0, gridSize - height);
  // An asymmetric connected shape with a variable number of squares.
  const cells: Cell[] = [];
  for (let x = 0; x < width; x++)
    for (let y = 0; y < height; y++)
      if (x === 0 || y === 0 || (y === 1 && x < width - 1))
        cells.push([left + x, top + y]);
  return cells;
}

function grid(cells: Cell[], op: "flipH" | "flipV" | "rot90" = "flipH") {
  return {
    version: "elem-1",
    kind: "rotateFlip",
    n: gridSize,
    cells,
    op,
    showAfter: false,
  };
}

function readGrid(figure: NumericTask["figureSpec"] | null) {
  const cells = figure?.cells;
  if (
    !Array.isArray(cells) ||
    !cells.length ||
    figure?.n !== gridSize ||
    cells.some(
      (cell) =>
        !Array.isArray(cell) ||
        cell.length !== 2 ||
        cell.some((n) => !Number.isInteger(n) || n < 0 || n > bounds),
    ) ||
    new Set(cells.map(key)).size !== cells.length
  )
    throw Error("모눈의 색칠한 칸을 읽을 수 없습니다.");
  return cells as Cell[];
}

const pointMove = tiers.map((difficulty) =>
  elementaryChoice("초4", "1-4-1", {
    version: "2",
    difficulty,
    figure: "elem-1",
    figureKind: "pointGrid",
    title:
      difficulty === "심화중"
        ? "기준점에서 이동한 위치를 읽어 열 찾기"
        : "두 점이 만나도록 서로 다른 이동을 정하기",
    basis:
      difficulty === "심화중"
        ? "그림의 기준점에서 이동한 횟수를 가로와 세로로 분리한다."
        : "두 점을 같은 행에 놓았을 때 가로 차이를 읽어 두 이동을 맞춘다.",
    make(rng) {
      const x = intBetween(rng, 1, 3);
      const y = intBetween(rng, 2, 5);
      const q = x + intBetween(rng, 2, 5);
      const up = intBetween(rng, 1, 2);
      const right = intBetween(rng, 1, 2);
      const high = difficulty === "심화상";
      const answer = high ? q - x + 2 : x + right + 1;
      const spec = {
        version: "elem-1",
        kind: "pointGrid",
        cols: 10,
        rows: 6,
        dots: high
          ? [
              { c: x, r: y, label: "A" },
              { c: q, r: y - up, label: "B" },
            ]
          : [{ c: x, r: y, label: "A" }],
      };
      return {
        parameters: { x, y, q, up, right },
        figureSpec: spec,
        stem: high
          ? `그림에서 점 A를 위로 $${up}$칸, 점 B를 오른쪽으로 $2$칸 옮깁니다. 옮긴 점 A가 옮긴 점 B와 같은 자리에 오려면 오른쪽으로 몇 칸 더 가야 합니까?`
          : `그림의 점 A를 위로 $${up}$칸, 오른쪽으로 $${right}$칸 옮깁니다. 모눈의 맨 왼쪽 세로줄을 첫째 열이라 할 때, 도착점은 몇째 열에 놓입니까?`,
        answer,
        distractors: high
          ? [q - x, q - x - 2, q - x + 1, q - x + 3]
          : [answer - 2, answer - 1, answer + 1, answer + 2],
        solution: high
          ? `A를 위로 옮기면 B와 같은 가로줄에 놓이고, B는 오른쪽으로 더 갑니다. 처음 A와 B 사이 가로 방향의 $${q - x}$칸에 B의 이동 $2$칸을 더하면 $${q - x + 2}$칸입니다.`
          : `그림에서 A는 왼쪽부터 $${x + 1}$번째 세로줄에 있습니다. 위로 옮겨도 열은 같고 오른쪽으로 $${right}$칸 가면 $${answer}$째 열에 놓입니다.`,
      };
    },
    solve(stem, _, figure) {
      const dots = figure?.dots;
      if (
        !Array.isArray(dots) ||
        dots[0]?.label !== "A" ||
        !Number.isInteger(dots[0].c)
      )
        throw Error("점 A의 위치가 없습니다.");
      const [up, right] = numbers(stem);
      const a = dots[0];
      if (difficulty === "심화중") return a.c + right + 1;
      const b = dots[1];
      if (b?.label !== "B" || !Number.isInteger(b.c) || b.r !== a.r - up)
        return NaN;
      let moves = 0;
      while (a.c + moves < b.c + right) moves++;
      return moves;
    },
  }),
);

const sliding = tiers.map((difficulty) =>
  elementaryChoice("초4", "1-4-2", {
    version: "2",
    difficulty,
    figure: "elem-1",
    figureKind: "rotateFlip",
    title:
      difficulty === "심화중"
        ? "민 도형과 처음 도형의 겹친 칸"
        : "두 방향 중 어느 쪽으로 밀어도 덮이는 칸",
    basis:
      difficulty === "심화중"
        ? "밀면서 유지되는 모양을 옮겨 처음 색칠한 부분과 대조한다."
        : "서로 다른 두 번의 밀기를 시작 모양에서 따로 적용한 후 공통 부분을 찾는다.",
    make(rng) {
      const cells = cellsOnGrid(rng);
      const horizontal = intBetween(rng, 1, 2);
      const vertical = intBetween(rng, 1, 2);
      const high = difficulty === "심화상";
      const occupied = new Set(cells.map(key));
      const answer = high
        ? cells.filter(([x, y]) =>
            occupied.has(key([x + horizontal, y - vertical])),
          ).length
        : cells.filter(([x, y]) => occupied.has(key([x + horizontal, y])))
            .length;
      return {
        parameters: { cells, horizontal, vertical },
        figureSpec: grid(cells),
        stem: high
          ? `같은 색칠 도형을 두 장 준비하여 그림과 같은 자리에 겹쳐 놓았습니다. 한 장은 오른쪽으로 $${horizontal}$칸, 다른 장은 아래로 $${vertical}$칸 밉니다. 모눈 밖으로도 이어서 밀 수 있습니다. 옮긴 두 도형이 모두 덮는 칸은 몇 개입니까?`
          : `그림의 색칠 도형을 오른쪽으로 $${horizontal}$칸 밉니다. 모눈 밖으로도 이어서 밀 수 있습니다. 옮긴 도형과 처음 도형이 겹치는 칸은 몇 개입니까?`,
        answer,
        distractors: [answer + 1, answer + 2, answer + 3, answer + 4],
        solution: high
          ? `두 색칠 도형을 각각 시작 자리에서 움직입니다. 첫 장의 각 칸은 오른쪽으로 $${horizontal}$칸, 둘째 장의 각 칸은 아래로 $${vertical}$칸 갑니다. 옮긴 자리 두 벌을 하나씩 맞추어 보면 공통인 칸은 $${answer}$개입니다.`
          : `처음 색칠한 각 칸을 같은 줄에서 오른쪽으로 $${horizontal}$칸 옮깁니다. 옮긴 칸 중 원래도 색칠되어 있던 칸만 세면 $${answer}$개입니다.`,
      };
    },
    solve(stem, _, figure) {
      const cells = readGrid(figure);
      const [right, down = 0] = numbers(stem);
      const movedRight = cells.map(([x, y]) => [x + right, y]);
      const movedDown = cells.map(([x, y]) => [x, y + down]);
      return movedRight.filter(([x, y]) =>
        movedDown.some(([u, v]) => x === u && y === v),
      ).length;
    },
  }),
);

const flipping = (["기본", ...tiers] as const).map((difficulty) =>
  elementaryChoice("초4", "1-4-3", {
    version: "2",
    difficulty,
    figure: "elem-1",
    figureKind: "rotateFlip",
    title:
      difficulty === "기본"
        ? "뒤집은 도형의 가장 왼쪽 열"
        : difficulty === "심화중"
          ? "뒤집기 전후의 공통 칸"
          : "다른 뒤집기 두 결과에서 한쪽에만 있는 칸",
    basis:
      difficulty === "기본"
        ? "같은 행에서 내 위치가 왼쪽과 오른쪽으로 어떻게 바뀌는지 읽는다."
        : "뒤집는 방향에 따라 보존되는 위치를 구분해 칸들의 겹침을 판단한다.",
    make(rng) {
      const cells = cellsOnGrid(rng);
      const first = cells.map(([x, y]): Cell => [bounds - x, y]);
      const other =
        difficulty === "심화상"
          ? cells.map(([x, y]): Cell => [x, bounds - y])
          : cells;
      const target = new Set(other.map(key));
      const shared = first.filter((cell) => target.has(key(cell))).length;
      const basic = difficulty === "기본";
      const high = difficulty === "심화상";
      const end = Math.max(...cells.map(([x]) => x)) + 1;
      const answer = basic
        ? gridSize + 1 - end
        : high
          ? cells.length - shared
          : shared;
      return {
        parameters: { cells },
        figureSpec: grid(cells),
        stem: basic
          ? "그림의 색칠 도형을 모눈 전체의 가운데 세로줄을 기준으로 좌우로 뒤집습니다. 왼쪽부터 세면 뒤집힌 도형이 처음 나타나는 것은 몇째 열입니까?"
          : high
            ? "처음 색칠 상태에서 좌우로 뒤집은 결과와, 처음 색칠 상태에서 위아래로 뒤집은 결과를 비교합니다. 두 뒤집기 모두 모눈 전체의 가운데 줄을 기준으로 합니다. 좌우로 뒤집은 쪽에만 색칠되는 칸은 몇 개입니까?"
            : "그림의 색칠 도형을 모눈 전체의 가운데 세로줄을 기준으로 좌우로 뒤집습니다. 뒤집은 뒤에도 색칠되어 있는 원래의 칸은 몇 개입니까?",
        answer,
        distractors: basic
          ? ([1, 2, 3, 4, 5, 6]
              .filter((value) => value !== answer)
              .slice(0, 4) as [number, number, number, number])
          : [answer + 1, answer + 2, answer + 3, answer + 4],
        solution: basic
          ? `처음 도형의 가장 오른쪽은 $${end}$째 열입니다. 좌우로 뒤집으면 왼쪽에서 센 순서와 오른쪽에서 센 순서가 바뀝니다. 처음 $${end}$째 열은 뒤집은 뒤 $${answer}$째 열에 오고, 이 열이 뒤집힌 도형의 맨 왼쪽입니다.`
          : high
            ? `좌우로 뒤집으면 행은 그대로이고 열 순서가 뒤집힙니다. 위아래로 뒤집으면 그 반대입니다. 좌우로 뒤집어 색칠하는 $${cells.length}$칸 중 두 그림에서 함께 칠하는 $${shared}$칸을 빼면 $${answer}$칸입니다.`
            : `뒤집으면 각 칸은 같은 행에서 반대쪽으로 같은 거리만큼 갑니다. 처음 색칠 목록과 뒤집은 색칠 목록을 겹치면 두 목록에 모두 있는 칸은 $${answer}$개입니다.`,
      };
    },
    solve(_, __, figure) {
      const cells = readGrid(figure);
      let count = 0;
      for (let x = 0; x < gridSize; x++)
        for (let y = 0; y < gridSize; y++) {
          if (!cells.some(([c, r]) => c + x === bounds && r === y)) continue;
          if (difficulty === "기본") return x + 1;
          if (
            difficulty === "심화중" &&
            cells.some(([c, r]) => c === x && r === y)
          )
            count++;
          if (
            difficulty === "심화상" &&
            !cells.some(([c, r]) => c === x && r + y === bounds)
          )
            count++;
        }
      return count;
    },
  }),
);

const rotating = tiers.map((difficulty) =>
  elementaryChoice("초4", "1-4-4", {
    version: "2",
    difficulty,
    figure: "elem-1",
    figureKind: "rotateFlip",
    title:
      difficulty === "심화중"
        ? "회전 후 색칠 도형의 맨 오른쪽 열"
        : "회전 방향이 다를 때 한쪽에만 색칠되는 칸",
    basis:
      difficulty === "심화중"
        ? "직각만큼 돌리면 위쪽에 있던 칸이 오른쪽으로 가는 관계를 적용한다."
        : "같은 중심의 반대 방향 회전 두 가지를 각각 적용해 결과를 비교한다.",
    make(rng) {
      const cells = cellsOnGrid(rng);
      const high = difficulty === "심화상";
      const clockwise = cells.map(([x, y]): Cell => [bounds - y, x]);
      const counter = new Set(cells.map(([x, y]) => key([y, bounds - x])));
      const answer = high
        ? clockwise.filter((cell) => !counter.has(key(cell))).length
        : Math.max(...clockwise.map(([x]) => x + 1));
      return {
        parameters: { cells },
        figureSpec: grid(cells, "rot90"),
        stem: high
          ? "그림의 색칠 도형을 모눈 전체의 한가운데를 중심으로 시계 방향으로 직각만큼 돌린 결과와, 처음 그림을 시계 반대 방향으로 직각만큼 돌린 결과를 비교합니다. 시계 방향으로 돌린 쪽에만 색칠되는 칸은 몇 개입니까?"
          : "그림의 색칠 도형을 모눈 전체의 한가운데를 중심으로 시계 방향으로 직각만큼 돌립니다. 왼쪽부터 세면 돌린 도형의 맨 오른쪽 칸은 몇째 열에 있습니까?",
        answer,
        distractors: high
          ? [answer + 1, answer + 2, answer + 3, answer + 4]
          : ([1, 2, 3, 4, 5, 6]
              .filter((value) => value !== answer)
              .slice(0, 4) as [number, number, number, number]),
        solution: high
          ? `시계 방향으로 직각만큼 돌리면 위쪽이 오른쪽으로, 시계 반대 방향으로 돌리면 위쪽이 왼쪽으로 갑니다. 그림에 같은 중심을 잡아 두 결과를 각각 그려 겹치면 시계 방향 결과에만 있는 칸은 $${answer}$개입니다.`
          : `위에서부터 센 행 순서는 돌리고 나면 오른쪽에서부터 센 열 순서가 됩니다. 처음 도형의 맨 위는 위에서 $${cells[0][1] + 1}$째 행입니다. 따라서 돌린 도형의 맨 오른쪽 열은 왼쪽에서 $${answer}$째 열입니다.`,
      };
    },
    solve(_, __, figure) {
      const cells = readGrid(figure);
      let rightmost = 0;
      let exclusive = 0;
      for (let x = 0; x < gridSize; x++)
        for (let y = 0; y < gridSize; y++) {
          if (!cells.some(([c, r]) => c === y && r + x === bounds)) continue;
          rightmost = x + 1;
          if (!cells.some(([c, r]) => c + y === bounds && r === x)) exclusive++;
        }
      return difficulty === "심화상" ? exclusive : rightmost;
    },
  }),
);

export const E4_MOVE_MCQ = [...pointMove, ...sliding, ...flipping, ...rotating];
