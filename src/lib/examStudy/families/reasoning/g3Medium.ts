import type { ReasoningFamily } from "./types";
import { booksFamily } from "./g3Medium/books";
import { rowsFamily } from "./g3Medium/rows";
import { stickersFamily } from "./g3Medium/stickers";
import { unfinishedFamily } from "./g3Medium/unfinished";

export const g3MediumFamilies: readonly ReasoningFamily[] = [
  rowsFamily,
  unfinishedFamily,
  booksFamily,
  stickersFamily,
];

export const g3MediumAnchors: Readonly<Record<string, readonly string[]>> = {
  [rowsFamily.id]: ["e3-2-2-3-c1", "e3-2-2-3-c3"],
  [unfinishedFamily.id]: ["e3-2-2-3-c5", "e3-2-2-3-c3"],
  [booksFamily.id]: ["e3-2-2-3-c1", "e3-2-2-3-c2"],
  [stickersFamily.id]: ["e3-1-2-5-c1", "e3-1-2-5-c2"],
};
