import type { ReasoningFamily } from "./types";
import { lockers } from "./g5Reach/lockers";
import { switches } from "./g5Reach/switches";
import { sums } from "./g5Reach/sums";
import { notes } from "./g5Reach/notes";
import { matches } from "./g5Reach/matches";
import { flags } from "./g5Reach/flags";
import { window } from "./g5Reach/window";
import { diagonals } from "./g5Reach/diagonals";
import { admissions } from "./g5Reach/admissions";
import { theatre } from "./g5Reach/theatre";
import { pebbles } from "./g5Reach/pebbles";
import { draw } from "./g5Reach/draw";

export const g5ReachFamilies: readonly ReasoningFamily[] = [
  lockers,
  switches,
  sums,
  notes,
  matches,
  flags,
  window,
  diagonals,
  admissions,
  theatre,
  pebbles,
  draw,
];

export const g5ReachAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-g5-reach-lockers": ["e5-1-3-1-c1", "e5-1-3-1-c3"],
  "reasoning-g5-reach-switches": ["e5-1-3-1-c1", "e5-1-3-1-c3"],
  "reasoning-g5-reach-sums": ["e5-1-4-3-c1", "e5-1-4-3-c3"],
  "reasoning-g5-reach-notes": ["e5-1-4-3-c1", "e5-1-4-3-c2"],
  "reasoning-g5-reach-matches": ["e5-1-4-5-c2", "e5-1-4-5-c3"],
  "reasoning-g5-reach-flags": ["e5-1-4-5-c2", "e5-1-4-5-c3"],
  "reasoning-g5-reach-window": ["e5-1-6-5-c1", "e5-1-6-5-c7"],
  "reasoning-g5-reach-diagonals": ["e5-1-6-5-c1", "e5-1-6-5-c2"],
  "reasoning-g5-reach-admissions": ["e5-2-1-3-c2", "e5-2-1-3-c3"],
  "reasoning-g5-reach-theatre": ["e5-2-1-3-c2", "e5-2-1-3-c3"],
  "reasoning-g5-reach-pebbles": ["e5-2-6-3-c3", "e5-2-6-3-c4"],
  "reasoning-g5-reach-draw": ["e5-2-6-3-c3", "e5-2-6-3-c4"],
};
