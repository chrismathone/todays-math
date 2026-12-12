import type { ReasoningFamily } from "./types";
import { extraSolution } from "./m3Roots/extraSolution";
import { barLength } from "./m3Roots/barLength";
import { negativeTotal } from "./m3Roots/negativeTotal";
import { negativeCounts } from "./m3Roots/negativeCounts";
import { orderedGaps } from "./m3Roots/orderedGaps";
import { nestedSquares } from "./m3Roots/nestedSquares";
import { erasedSum } from "./m3Roots/erasedSum";
import { smallestSums } from "./m3Roots/smallestSums";
import { neighbourFlips } from "./m3Roots/neighbourFlips";
import { forbiddenRoots } from "./m3Roots/forbiddenRoots";

export const m3RootsFamilies: readonly ReasoningFamily[] = [
  extraSolution,
  barLength,
  negativeTotal,
  negativeCounts,
  orderedGaps,
  nestedSquares,
  erasedSum,
  smallestSums,
  neighbourFlips,
  forbiddenRoots,
];

export const m3RootsAnchors: Readonly<Record<string, readonly string[]>> = {
  [extraSolution.id]: ["m3-01-01-c6", "m3-01-01-c7"],
  [barLength.id]: ["m3-01-01-c2"],
  [negativeTotal.id]: ["m3-01-01-c4"],
  [negativeCounts.id]: ["m3-01-01-c7"],
  [orderedGaps.id]: ["m3-01-01-c6", "m3-01-01-c3"],
  [nestedSquares.id]: ["m3-01-01-c2", "m3-01-01-c3"],
  [erasedSum.id]: ["m3-01-01-c4"],
  [smallestSums.id]: ["m3-01-01-c7", "m3-01-01-c3"],
  [neighbourFlips.id]: ["m3-01-01-c7", "m3-01-01-c3"],
  [forbiddenRoots.id]: ["m3-01-01-c6", "m3-01-01-c4"],
};
