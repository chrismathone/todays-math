import { stableStringify } from "../../../identity";

export type Grid = boolean[][];
export function drawing(grid: Grid) {
  const dots = grid.flatMap((row, r) =>
    row.flatMap((occupied, c) =>
      occupied ? [{ c: c + 0.5, r: r + 0.5, label: "" }] : [],
    ),
  );
  return { version: "elem-1", kind: "pointGrid", cols: 5, rows: 5, dots };
}
/** The solver only sees printable dots and their measured coordinates. */
export function readDots(figure: Record<string, unknown> | undefined): Grid {
  if (!figure || !Array.isArray(figure.dots) || !figure.dots.length)
    throw Error("점 그림이 없습니다.");
  const grid = Array.from({ length: 5 }, () => Array<boolean>(5).fill(false));
  for (const dot of figure.dots) {
    const x = dot.c - 0.5,
      y = dot.r - 0.5;
    if (
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      x < 0 ||
      y < 0 ||
      x >= 5 ||
      y >= 5 ||
      grid[y][x]
    )
      throw Error("점은 빈칸 한가운데만 찍을 수 있습니다.");
    grid[y][x] = true;
  }
  if (stableStringify(drawing(grid)) !== stableStringify(figure))
    throw Error("모눈 또는 점의 위치가 달라졌습니다.");
  return grid;
}
