import type { ReasoningFamily } from "./types";
import { rehearsalFamily } from "./g6Ratios/rehearsal";
import { workshopFamily } from "./g6Ratios/workshop";
import { digitRepairFamily } from "./g6Ratios/digitRepair";
import { numberPairsFamily } from "./g6Ratios/numberPairs";

export const g6RatiosFamilies: readonly ReasoningFamily[] = [
  rehearsalFamily,
  workshopFamily,
  digitRepairFamily,
  numberPairsFamily,
];

export const g6RatiosAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-g6-ratios-rehearsal": ["e6-1-4-5-c1", "e6-1-4-5-c3"],
  "reasoning-g6-ratios-workshop": ["e6-1-4-5-c1", "e6-1-4-5-c4"],
  "reasoning-g6-ratios-digit-repair": ["e6-2-4-1-c3", "e6-2-4-1-c5"],
  "reasoning-g6-ratios-number-pairs": ["e6-2-4-1-c3", "e6-2-4-1-c6"],
};
