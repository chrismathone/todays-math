import type { ReasoningFamily } from "./types";
import { bagSets } from "./middle/bagSets";
import { flashIntervals } from "./middle/flashIntervals";
import { robotGaps } from "./middle/robotGaps";
import { tankLevels } from "./middle/tankLevels";

export const middleFamilies: readonly ReasoningFamily[] = [
  bagSets,
  flashIntervals,
  robotGaps,
  tankLevels,
];
