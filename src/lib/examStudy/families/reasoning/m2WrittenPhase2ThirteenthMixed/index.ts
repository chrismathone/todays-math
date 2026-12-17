import type { ReasoningFamily } from "../types";
import { swappedThermometers, wickMeeting } from "./applications";
import { areaWitness } from "./incenter";
import { joinedPanels } from "./joinedPanels";
import { midpointProjections } from "./rightTriangles";
import { trimmedTrapezoid } from "./trapezoid";

export const m2WrittenPhase2ThirteenthMixedFamilies: readonly ReasoningFamily[] =
  [
    swappedThermometers,
    wickMeeting,
    midpointProjections,
    areaWitness,
    joinedPanels,
    trimmedTrapezoid,
  ];
