import { z } from "zod";

// The left edge of the leaves, including repeated digits and individual
// squares, must be aligned with the stem. Blank leaves are never prefilled.
export function leafTable(firstStem: number, leaves: readonly string[]) {
  return {
    version: "elem-1",
    kind: "table",
    headers: ["줄기", "잎"],
    align: ["center", "left"],
    rows: leaves.map((text, i) => [String(firstStem + i), text]),
  };
}

const row = z.tuple([
  z.string().regex(/^[1-9]$/),
  z.string().regex(/^[0-9□](?: [0-9□]){0,5}$/),
]);
const leafDiagram = z.strictObject({
  version: z.literal("elem-1"),
  kind: z.literal("table"),
  headers: z.tuple([z.literal("줄기"), z.literal("잎")]),
  align: z.tuple([z.literal("center"), z.literal("left")]),
  rows: z.tuple([row, row, row]),
});

export function readLeaves(figure: Record<string, unknown> | undefined) {
  const { rows } = leafDiagram.parse(figure);
  return rows.map(([s, leaves], i) => {
    const stem = Number(s);
    const digits = leaves.split(" ").map((v) => (v === "□" ? null : Number(v)));
    const visible = digits.filter((v): v is number => v !== null);
    if (
      stem !== Number(rows[0][0]) + i ||
      visible.some((v, j) => j > 0 && v < visible[j - 1])
    )
      throw Error("줄기 또는 잎이 크기순이 아닙니다.");
    return { stem, digits };
  });
}
