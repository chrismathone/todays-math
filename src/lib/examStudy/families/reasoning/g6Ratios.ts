import type { ReasoningFamily } from "./types";
import { rehearsalFamily } from "./g6Ratios/rehearsal";
import { workshopFamily } from "./g6Ratios/workshop";
import { digitRepairFamily } from "./g6Ratios/digitRepair";
import { numberPairsFamily } from "./g6Ratios/numberPairs";
import { notebookFamily } from "./g6Ratios/notebook";
import { duetFamily } from "./g6Ratios/duet";
import { playBoxesFamily } from "./g6Ratios/playBoxes";
import { dotCardsFamily } from "./g6Ratios/dotCards";
import { oneEntryFamily } from "./g6Ratios/oneEntry";
import { orderedGapsFamily } from "./g6Ratios/orderedGaps";

export const g6RatiosFamilies: readonly ReasoningFamily[] = [
  rehearsalFamily,
  workshopFamily,
  digitRepairFamily,
  numberPairsFamily,
  notebookFamily,
  duetFamily,
  playBoxesFamily,
  dotCardsFamily,
  oneEntryFamily,
  orderedGapsFamily,
];

export const g6RatiosAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-g6-ratios-rehearsal": ["e6-1-4-5-c1", "e6-1-4-5-c3"],
  "reasoning-g6-ratios-workshop": ["e6-1-4-5-c1", "e6-1-4-5-c4"],
  "reasoning-g6-ratios-digit-repair": ["e6-2-4-1-c3", "e6-2-4-1-c5"],
  "reasoning-g6-ratios-number-pairs": ["e6-2-4-1-c3", "e6-2-4-1-c6"],
  "reasoning-g6-ratios-notebook": ["e6-2-4-2-c1", "e6-2-4-2-c3"],
  "reasoning-g6-ratios-duet": ["e6-2-4-2-c1", "e6-2-4-2-c2"],
  "reasoning-g6-ratios-play-boxes": ["e6-2-4-3-c1", "e6-2-4-3-c6"],
  "reasoning-g6-ratios-dot-cards": ["e6-2-4-3-c1", "e6-2-4-3-c2"],
  "reasoning-g6-ratios-one-entry": ["e6-2-4-4-c2", "e6-2-4-4-c3"],
  "reasoning-g6-ratios-ordered-gaps": ["e6-2-4-4-c1", "e6-2-4-4-c2"],
};
