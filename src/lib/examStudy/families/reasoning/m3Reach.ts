import type { ReasoningFamily } from "./types";
import { swappedTerms } from "./m3Reach/swappedTerms";
import { largestCoefficient } from "./m3Reach/largestCoefficient";
import { twoRepairs } from "./m3Reach/twoRepairs";
import { squareCost } from "./m3Reach/squareCost";
import { pairedValues } from "./m3Reach/pairedValues";
import { commonMultiple } from "./m3Reach/commonMultiple";
import { sharedSolution } from "./m3Reach/sharedSolution";
import { repeatedRoots } from "./m3Reach/repeatedRoots";
import { rootTransfer } from "./m3Reach/rootTransfer";
import { integerAbove } from "./m3Reach/integerAbove";
import { scrambledValues } from "./m3Reach/scrambledValues";
import { graphBand } from "./m3Reach/graphBand";
import { windowRange } from "./m3Reach/windowRange";
import { sampledExtrema } from "./m3Reach/sampledExtrema";

export const m3ReachFamilies: readonly ReasoningFamily[] = [
  swappedTerms,
  largestCoefficient,
  twoRepairs,
  squareCost,
  pairedValues,
  commonMultiple,
  sharedSolution,
  repeatedRoots,
  rootTransfer,
  integerAbove,
  scrambledValues,
  graphBand,
  windowRange,
  sampledExtrema,
];

export const m3ReachAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-m3-reach-swapped-terms": ["m3-02-01-c7"],
  "reasoning-m3-reach-largest-coefficient": ["m3-02-01-c7"],
  "reasoning-m3-reach-two-repairs": ["m3-02-02-c8"],
  "reasoning-m3-reach-square-cost": ["m3-02-02-c8"],
  "reasoning-m3-reach-paired-values": ["m3-02-03-c4", "m3-02-03-c2"],
  "reasoning-m3-reach-common-multiple": ["m3-02-03-c4", "m3-02-03-c5"],
  "reasoning-m3-reach-shared-solution": ["m3-03-01-c2", "m3-03-01-c6"],
  "reasoning-m3-reach-repeated-roots": ["m3-03-01-c2", "m3-03-01-c7"],
  "reasoning-m3-reach-root-transfer": ["m3-03-02-c6"],
  "reasoning-m3-reach-integer-above": ["m3-03-02-c6"],
  "reasoning-m3-reach-scrambled-values": ["m3-04-01-c15", "m3-04-01-c16"],
  "reasoning-m3-reach-graph-band": ["m3-04-01-c15", "m3-04-01-c16"],
  "reasoning-m3-reach-window-range": ["m3-04-03-c5", "m3-04-03-c6"],
  "reasoning-m3-reach-sampled-extrema": ["m3-04-03-c3", "m3-04-03-c6"],
};
