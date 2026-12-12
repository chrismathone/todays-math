import type { ReasoningFamily } from "./types";
import { misalignedFamily } from "./g4Medium/misaligned";
import { swappedRowsFamily } from "./g4Medium/swappedRows";
import { bookTransfersFamily } from "./g4Medium/bookTransfers";
import { cordsFamily } from "./g4Medium/cords";
import { runningRouteFamily } from "./g4Medium/runningRoute";
import { hiddenReadingFamily } from "./g4Medium/hiddenReading";
import { tankLevelsFamily } from "./g4Medium/tankLevels";
import { barScaleFamily } from "./g4Medium/barScale";

export const g4MediumFamilies: readonly ReasoningFamily[] = [
  misalignedFamily,
  swappedRowsFamily,
  bookTransfersFamily,
  barScaleFamily,
  cordsFamily,
  runningRouteFamily,
  hiddenReadingFamily,
  tankLevelsFamily,
];

export const g4MediumAnchors: Readonly<Record<string, readonly string[]>> = {
  [misalignedFamily.id]: ["e4-1-3-2-c1"],
  [swappedRowsFamily.id]: ["e4-1-3-2-c1"],
  [bookTransfersFamily.id]: ["e4-1-5-3-c2", "e4-1-5-3-c1"],
  [cordsFamily.id]: ["e4-2-1-4-c2"],
  [runningRouteFamily.id]: ["e4-2-1-4-c2"],
  [hiddenReadingFamily.id]: ["e4-2-5-2-c1", "e4-2-5-2-c2"],
  [tankLevelsFamily.id]: ["e4-2-5-2-c2"],
  [barScaleFamily.id]: ["e4-1-5-2-c1", "e4-1-5-2-c2"],
};
