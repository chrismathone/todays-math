import type { ReasoningFamily } from "./types";
import { tickets } from "./g5Medium/tickets";
import { ribbons } from "./g5Medium/ribbons";
import { average } from "./g5Medium/average";
import { cups } from "./g5Medium/cups";
import { cube } from "./g5Medium/cube";
import { reversal } from "./g5Medium/reversal";
import { cuts } from "./g5Medium/cuts";
import { axis } from "./g5Medium/axis";
export const g5MediumFamilies: readonly ReasoningFamily[] = [
  tickets,
  ribbons,
  average,
  cups,
  axis,
  reversal,
  cuts,
  cube,
];
export const g5MediumAnchors: Readonly<Record<string, readonly string[]>> = {
  [tickets.id]: ["e5-1-2-5-c1", "e5-1-2-5-c3"],
  [ribbons.id]: ["e5-1-2-3-c1", "e5-1-2-3-c3"],
  [average.id]: ["e5-2-6-2-c1", "e5-2-6-2-c2"],
  [cube.id]: ["e5-2-5-5-c2", "e5-2-5-5-c3"],
  [reversal.id]: ["e5-1-4-4-c2", "e5-1-4-4-c1"],
  [cuts.id]: ["e5-1-6-1-c1", "e5-1-6-1-c3"],
  [axis.id]: ["e5-2-3-3-c2", "e5-2-3-3-c6"],
  [cups.id]: ["e5-1-3-2-c1", "e5-1-3-2-c3"],
};
