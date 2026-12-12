import type { ReasoningFamily } from "./types";
import { admissions } from "./g5Reach/admissions";
import { theatre } from "./g5Reach/theatre";
import { pebbles } from "./g5Reach/pebbles";
import { draw } from "./g5Reach/draw";

export const g5ReachFamilies: readonly ReasoningFamily[] = [
  admissions,
  theatre,
  pebbles,
  draw,
];

export const g5ReachAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-g5-reach-admissions": ["e5-2-1-3-c2", "e5-2-1-3-c3"],
  "reasoning-g5-reach-theatre": ["e5-2-1-3-c2", "e5-2-1-3-c3"],
  "reasoning-g5-reach-pebbles": ["e5-2-6-3-c3", "e5-2-6-3-c4"],
  "reasoning-g5-reach-draw": ["e5-2-6-3-c3", "e5-2-6-3-c4"],
};
