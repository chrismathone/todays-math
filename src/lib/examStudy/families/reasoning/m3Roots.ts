import type { ReasoningFamily } from "./types";
import { extraSolution } from "./m3Roots/extraSolution";
import { barLength } from "./m3Roots/barLength";
import { negativeTotal } from "./m3Roots/negativeTotal";
import { negativeCounts } from "./m3Roots/negativeCounts";
import { orderedGaps } from "./m3Roots/orderedGaps";

export const m3RootsFamilies: readonly ReasoningFamily[] = [
  extraSolution,
  barLength,
  negativeTotal,
  negativeCounts,
  orderedGaps,
];

export const m3RootsAnchors: Readonly<Record<string, readonly string[]>> = {
  [extraSolution.id]: ["m3-01-01-c6", "m3-01-01-c7"],
  [barLength.id]: ["m3-01-01-c2"],
  [negativeTotal.id]: ["m3-01-01-c4"],
  [negativeCounts.id]: ["m3-01-01-c7"],
  [orderedGaps.id]: ["m3-01-01-c6", "m3-01-01-c3"],
};
