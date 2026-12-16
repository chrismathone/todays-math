import { balancedShift } from "./balancedShift";
import { chainCorrection } from "./chainCorrection";
import { integerIntercepts } from "./integerIntercepts";
import { midpointWitnesses } from "./midpointWitnesses";
import { missingDenominator } from "./missingDenominator";
import { shuffledCoordinates } from "./shuffledCoordinates";

export const m2WrittenPhase2TenthSystemsFamilies = [
  midpointWitnesses,
  shuffledCoordinates,
  balancedShift,
  integerIntercepts,
  missingDenominator,
  chainCorrection,
];
