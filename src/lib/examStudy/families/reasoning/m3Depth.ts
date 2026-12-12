import type { ReasoningFamily } from "./types";
import { rootCensus } from "./m3Depth/rootCensus";
import { signAudit } from "./m3Depth/signAudit";
import { largestPair } from "./m3Depth/largestPair";
import { leastDenominator } from "./m3Depth/leastDenominator";
import { rationalChain } from "./m3Depth/rationalChain";
import { fractionalDrops } from "./m3Depth/fractionalDrops";
import { missingRun } from "./m3Depth/missingRun";
import { radicalSplit } from "./m3Depth/radicalSplit";
import { pairing } from "./m3Depth/pairing";

export const m3DepthFamilies: readonly ReasoningFamily[] = [
  rootCensus,
  signAudit,
  largestPair,
  leastDenominator,
  rationalChain,
  fractionalDrops,
  missingRun,
  radicalSplit,
  pairing,
];

export const m3DepthAnchors: Readonly<Record<string, readonly string[]>> = {
  [rootCensus.id]: ["m3-01-01-c5", "m3-01-01-c8"],
  [signAudit.id]: ["m3-01-01-c10"],
  [largestPair.id]: ["m3-01-01-c9", "m3-01-01-c10"],
  [leastDenominator.id]: ["m3-01-02-c1", "m3-01-02-c8"],
  [rationalChain.id]: ["m3-01-02-c1", "m3-01-02-c2"],
  [fractionalDrops.id]: ["m3-01-02-c2", "m3-01-02-c8"],
  [missingRun.id]: ["m3-01-03-c4", "m3-01-03-c5"],
  [radicalSplit.id]: ["m3-01-03-c3", "m3-01-03-c5"],
  [pairing.id]: ["m3-01-03-c2", "m3-01-03-c4"],
};
