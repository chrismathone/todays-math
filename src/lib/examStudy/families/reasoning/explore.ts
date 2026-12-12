import type { ReasoningFamily } from "./types";
import { digitInsertion } from "./explore/digitInsertion";
import { missingAngles } from "./explore/missingAngles";
import { stoppedGame } from "./explore/stoppedGame";
import { festivalBooths } from "./explore/festivalBooths";

export const exploreFamilies: readonly ReasoningFamily[] = [
  digitInsertion,
  missingAngles,
  stoppedGame,
  festivalBooths,
];
