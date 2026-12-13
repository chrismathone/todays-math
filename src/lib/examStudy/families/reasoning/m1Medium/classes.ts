import { read } from "./shared";

export function band(lo: number, hi: number) {
  return `$${lo}$쪽 이상 $${hi}$쪽 미만`;
}

export function table(edges: readonly number[], counts: readonly number[]) {
  return counts
    .map((n, i) => `${band(edges[i], edges[i + 1])}은 $${n}$명`)
    .join(", ");
}

/** Check the entire list, both copies of class boundaries and uniform width. */
export function readTable(raw: string, size: number) {
  const rows = raw
    .split(", ")
    .map((line) =>
      read(
        line,
        undefined,
        /^\$([1-9]\d?)\$쪽 이상 \$([1-9]\d?)\$쪽 미만은 \$([1-9]\d?)\$명$/,
      ).map(Number),
    );
  const width = rows[0][1] - rows[0][0];
  if (
    rows.length !== size ||
    width <= 0 ||
    rows.some(
      ([lo, hi], i) => hi - lo !== width || (i > 0 && lo !== rows[i - 1][1]),
    )
  )
    throw new Error("계급의 개수, 연결 또는 크기가 맞지 않습니다.");
  return rows;
}
