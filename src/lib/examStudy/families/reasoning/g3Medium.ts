import type { ReasoningFamily } from "./types";
import { booksFamily } from "./g3Medium/books";
import { cutsFamily } from "./g3Medium/cuts";
import { diametersFamily } from "./g3Medium/diameters";
import { flowersFamily } from "./g3Medium/flowers";
import { lengthsFamily } from "./g3Medium/lengths";
import { overlapFamily } from "./g3Medium/overlap";
import { piecesFamily } from "./g3Medium/pieces";
import { recordsFamily } from "./g3Medium/records";
import { reverseFamily } from "./g3Medium/reverse";
import { rowsFamily } from "./g3Medium/rows";
import { stickersFamily } from "./g3Medium/stickers";
import { unfinishedFamily } from "./g3Medium/unfinished";

export const g3MediumFamilies: readonly ReasoningFamily[] = [
  rowsFamily,
  unfinishedFamily,
  booksFamily,
  stickersFamily,
  overlapFamily,
  reverseFamily,
  lengthsFamily,
  flowersFamily,
  diametersFamily,
  recordsFamily,
  cutsFamily,
  piecesFamily,
];

export const g3MediumAnchors: Readonly<Record<string, readonly string[]>> = {
  [rowsFamily.id]: ["e3-2-2-3-c1", "e3-2-2-3-c3"],
  [unfinishedFamily.id]: ["e3-2-2-3-c5", "e3-2-2-3-c3"],
  [booksFamily.id]: ["e3-2-2-3-c1", "e3-2-2-3-c2"],
  [stickersFamily.id]: ["e3-1-2-5-c1", "e3-1-2-5-c2"],
  [overlapFamily.id]: ["e3-1-6-2-c1", "e3-1-6-2-c5"],
  [reverseFamily.id]: ["e3-1-6-4-c2", "e3-1-6-4-c1"],
  [lengthsFamily.id]: ["e3-1-6-4-c2", "e3-1-6-4-c3"],
  [flowersFamily.id]: ["e3-2-4-3-c1", "e3-2-4-3-c3"],
  [diametersFamily.id]: ["e3-2-3-2-c2", "e3-2-3-2-c1"],
  [recordsFamily.id]: ["e3-2-3-2-c2", "e3-2-3-2-c3"],
  [cutsFamily.id]: ["e3-1-2-5-c1"],
  [piecesFamily.id]: ["e3-1-6-5-c2", "e3-1-6-5-c3"],
};
