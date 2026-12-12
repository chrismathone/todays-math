import type { ReasoningFamily } from "./types";
import { rings } from "./g3Reach/rings";
import { clips } from "./g3Reach/clips";
import { notepaper } from "./g3Reach/notepaper";
import { folds } from "./g3Reach/folds";

export const g3ReachFamilies: readonly ReasoningFamily[] = [
  rings,
  clips,
  notepaper,
  folds,
];

export const g3ReachAnchors: Readonly<Record<string, readonly string[]>> = {
  [rings.id]: ["e3-1-3-1-c4", "e3-1-3-1-c1"],
  [clips.id]: ["e3-1-3-1-c4", "e3-1-3-1-c1"],
  [notepaper.id]: ["e3-1-6-1-c1"],
  [folds.id]: ["e3-1-6-1-c1"],
};
