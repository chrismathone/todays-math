import { stableStringify } from "../../../identity";
import { isDotGrid } from "../../../pointGrid";
import { check } from "../g4Medium/common";

// Paper convention: work with the occupied cells in each row, counting
// from one. Only the elementary renderer uses half-cell centre positions.
export type Rows = readonly (readonly number[])[];
export function grid(cols: number, lines: Rows) {
  const dots = lines.flatMap((row, i) =>
    row.map((col) => ({ c: col - 0.5, r: i + 0.5, label: "" })),
  );
  return {
    version: "elem-1",
    kind: "pointGrid",
    cols,
    rows: lines.length,
    dots,
  };
}

export function readGrid(spec: Record<string, unknown> | undefined) {
  check(spec && isDotGrid(spec));
  const { cols, rows, dots } = spec;
  check(
    typeof cols === "number" &&
      typeof rows === "number" &&
      Number.isInteger(cols) &&
      Number.isInteger(rows) &&
      cols > 0 &&
      cols <= 10 &&
      rows > 0 &&
      rows <= 10,
  );
  check(Array.isArray(dots) && dots.length > 0 && dots.length <= cols * rows);
  const lines = Array.from({ length: rows }, () => [] as number[]);
  for (const dot of dots) {
    const col = dot.c + 0.5,
      row = dot.r - 0.5;
    check(
      Number.isInteger(col) &&
        col > 0 &&
        col <= cols &&
        Number.isInteger(row) &&
        row >= 0 &&
        row < rows,
    );
    const onLine = lines[row];
    check((onLine.at(-1) ?? 0) < col);
    onLine.push(col);
  }
  check(stableStringify(grid(cols, lines)) === stableStringify(spec));
  return { cols, rows, lines };
}
export type Board = readonly [
  cols: number,
  rows: number,
  left: number,
  firstRow: number,
  right: number,
  lastRow: number,
];
export function twoDots([cols, rows, left, firstRow, right, lastRow]: Board) {
  const lines = Array.from({ length: rows }, () => [] as number[]);
  lines[firstRow - 1].push(left);
  lines[lastRow - 1].push(right);
  return { parameters: { cols, lines }, figureSpec: grid(cols, lines) };
}
export function readTwoDots(spec: Record<string, unknown> | undefined) {
  const { cols, rows, lines } = readGrid(spec);
  const spots = lines
    .flatMap((line, i) => line.map((col) => ({ col, row: i + 1 })))
    .sort((a, b) => a.col - b.col);
  check(spots.length === 2 && spots[0].col !== spots[1].col);
  return { cols, rows, left: spots[0], right: spots[1] };
}
