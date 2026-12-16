import type { ReasoningFamily } from "../types";
import { ballotAudit } from "./ballotAudit";
import { condensedWater } from "./condensedWater";
import { crossedSums } from "./crossedSums";
import { distinguishingCard } from "./distinguishingCard";
import { reversedOddDigits } from "./reversedOddDigits";

export const m2WrittenPhase2TenthInequalitiesFamilies: readonly ReasoningFamily[] =
  [
    distinguishingCard,
    crossedSums,
    reversedOddDigits,
    ballotAudit,
    condensedWater,
  ];
