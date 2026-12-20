import type { Cell } from "./figures";
import { only, requireCondition } from "./shared";

type Vector = readonly [number, number, number];
type Frame = readonly [right: Vector, down: Vector, outward: Vector];
const opposite = (v: Vector): Vector => [-v[0], -v[1], -v[2]];
const key = (v: Vector) => v.join(",");
const root: Frame = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const moves = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

export function fold(cells: readonly Cell[]) {
  const frames = new Map<number, Frame>([[0, root]]);
  const visit = (index: number) => {
    const [x, y] = cells[index];
    const [u, v, n] = frames.get(index)!;
    const turned: Frame[] = [
      [opposite(n), v, u],
      [u, opposite(n), v],
      [n, v, opposite(u)],
      [u, n, opposite(v)],
    ];
    for (const [i, [dx, dy]] of moves.entries()) {
      const next = cells.findIndex(([a, b]) => a === x + dx && b === y + dy);
      if (next < 0 || frames.has(next)) continue;
      frames.set(next, turned[i]);
      visit(next);
    }
  };
  visit(0);
  return frames;
}

export function validNet(cells: readonly Cell[]) {
  if (cells.length !== 6 || new Set(cells.map((p) => p.join(","))).size !== 6)
    return false;
  const joins = cells.flatMap(([x, y], i) =>
    cells
      .slice(i + 1)
      .filter(([a, b]) => Math.abs(a - x) + Math.abs(b - y) === 1),
  ).length;
  if (joins !== 5) return false;
  const frames = fold(cells);
  return new Set([...frames.values()].map(([, , n]) => key(n))).size === 6;
}

export function oppositeFace(cells: readonly Cell[], face: number) {
  const frames = fold(cells);
  const target = key(opposite(frames.get(face)![2]));
  const [index] = only([...frames].filter(([, f]) => key(f[2]) === target));
  return index;
}

/** Corner numbers run clockwise from the top left in the flat drawing. */
export function cornerKey(
  cells: readonly Cell[],
  face: number,
  corner: number,
) {
  const [u, v, n] = fold(cells).get(face)!;
  const [dx, dy] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ][corner];
  return n.map((w, i) => w + dx * u[i] + dy * v[i]).join(",");
}

export function meetingSides(
  cells: readonly Cell[],
  face: number,
  side: number,
) {
  requireCondition(validNet(cells));
  const edgeKey = (f: number, s: number) =>
    [cornerKey(cells, f, s), cornerKey(cells, f, (s + 1) % 4)].sort().join("/");
  const target = edgeKey(face, side);
  return only(
    cells.flatMap((_, i) =>
      i === face
        ? []
        : [0, 1, 2, 3]
            .filter((s) => edgeKey(i, s) === target)
            .map((s) => [i, s]),
    ),
  );
}

export const snake = [
  [0, 0],
  [1, 0],
  [1, 1],
  [2, 1],
  [2, 2],
  [3, 2],
] as const;
export const sides = ["윗변", "오른쪽 변", "아랫변", "왼쪽 변"];
