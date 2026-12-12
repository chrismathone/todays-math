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

export { g5ReachAnchors } from "./concepts";
