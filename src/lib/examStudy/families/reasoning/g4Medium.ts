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

export { g4MediumAnchors } from "./concepts";
