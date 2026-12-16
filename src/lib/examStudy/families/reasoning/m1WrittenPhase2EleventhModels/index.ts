import type { ReasoningFamily } from "../types";
import { bonusUnits } from "./bonusUnits";
import { cornerMat } from "./cornerMat";
import { platformWindows } from "./platformWindows";
import { recoveredDelay } from "./recoveredDelay";
import { restoredStock } from "./restoredStock";
import { sharedDilution } from "./sharedDilution";

export const m1WrittenPhase2EleventhModelsFamilies: readonly ReasoningFamily[] =
  [
    restoredStock,
    bonusUnits,
    platformWindows,
    recoveredDelay,
    cornerMat,
    sharedDilution,
  ];
