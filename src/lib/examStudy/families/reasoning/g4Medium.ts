import type { ReasoningFamily } from "./types";
import { barScaleFamily } from "./g4Medium/barScale";
import { bookTransfersFamily } from "./g4Medium/bookTransfers";
import { bottlesFamily } from "./g4Medium/bottles";
import { cordsFamily } from "./g4Medium/cords";
import { decimalOrderFamily } from "./g4Medium/decimalOrder";
import { hiddenReadingFamily } from "./g4Medium/hiddenReading";
import { misalignedFamily } from "./g4Medium/misaligned";
import { placeJumpsFamily } from "./g4Medium/placeJumps";
import { runningRouteFamily } from "./g4Medium/runningRoute";
import { swappedRowsFamily } from "./g4Medium/swappedRows";
import { tankLevelsFamily } from "./g4Medium/tankLevels";

export const g4MediumFamilies: readonly ReasoningFamily[] = [
  placeJumpsFamily,
  misalignedFamily,
  swappedRowsFamily,
  barScaleFamily,
  bookTransfersFamily,
  bottlesFamily,
  cordsFamily,
  runningRouteFamily,
  decimalOrderFamily,
  hiddenReadingFamily,
  tankLevelsFamily,
];

export const g4MediumAnchors: Readonly<Record<string, readonly string[]>> = {
  [placeJumpsFamily.id]: ["e4-1-1-6-c1", "e4-1-1-6-c2"],
  [misalignedFamily.id]: ["e4-1-3-2-c1"],
  [swappedRowsFamily.id]: ["e4-1-3-2-c1"],
  [barScaleFamily.id]: ["e4-1-5-2-c1", "e4-1-5-2-c2"],
  [bookTransfersFamily.id]: ["e4-1-5-3-c2", "e4-1-5-3-c1"],
  [bottlesFamily.id]: ["e4-2-1-3-c1", "e4-2-1-3-c2"],
  [cordsFamily.id]: ["e4-2-1-4-c2"],
  [runningRouteFamily.id]: ["e4-2-1-4-c2"],
  [decimalOrderFamily.id]: ["e4-2-3-2-c1", "e4-2-3-2-c2"],
  [hiddenReadingFamily.id]: ["e4-2-5-2-c1", "e4-2-5-2-c2"],
  [tankLevelsFamily.id]: ["e4-2-5-2-c2"],
};
