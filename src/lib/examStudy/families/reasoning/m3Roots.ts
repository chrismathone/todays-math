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

export { m3RootsAnchors } from "./concepts";
