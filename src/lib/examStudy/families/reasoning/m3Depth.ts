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

export { m3DepthAnchors } from "./concepts";
