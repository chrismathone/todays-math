import { crossedCevians } from "./crossedCevians";
import { diagonalCoverage } from "./diagonalCoverage";
import { sectorCutComparison } from "./sectorCutComparison";
import type { ReasoningFamily } from "../types";

export const m1WrittenPhase2SeventhFamilies: readonly ReasoningFamily[] = [
  diagonalCoverage,
  crossedCevians,
  sectorCutComparison,
];
