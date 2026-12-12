import type { ReasoningFamily } from "./types";
import { misalignedFamily } from "./g4Medium/misaligned";
import { swappedRowsFamily } from "./g4Medium/swappedRows";
import { bookTransfersFamily } from "./g4Medium/bookTransfers";
import { barScaleFamily } from "./g4Medium/barScale";

export const g4MediumFamilies: readonly ReasoningFamily[] = [
  misalignedFamily,
  swappedRowsFamily,
  bookTransfersFamily,
  barScaleFamily,
];

export const g4MediumAnchors: Readonly<Record<string, readonly string[]>> = {
  [misalignedFamily.id]: ["e4-1-3-2-c1"],
  [swappedRowsFamily.id]: ["e4-1-3-2-c1"],
  [bookTransfersFamily.id]: ["e4-1-5-3-c2", "e4-1-5-3-c1"],
  [barScaleFamily.id]: ["e4-1-5-2-c1", "e4-1-5-2-c2"],
};
