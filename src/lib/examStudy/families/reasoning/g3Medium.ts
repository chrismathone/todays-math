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

export { g3MediumAnchors } from "./concepts";
