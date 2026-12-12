import type { ReasoningFamily } from "./types";
import { rootCensus } from "./m3Depth/rootCensus";
import { signAudit } from "./m3Depth/signAudit";
import { leastDenominator } from "./m3Depth/leastDenominator";
import { missingRun } from "./m3Depth/missingRun";

export const m3DepthFamilies: readonly ReasoningFamily[] = [
  rootCensus,
  signAudit,
  leastDenominator,
  missingRun,
];

export const m3DepthAnchors: Readonly<Record<string, readonly string[]>> = {
  [rootCensus.id]: ["m3-01-01-c5", "m3-01-01-c8"],
  [signAudit.id]: ["m3-01-01-c10"],
  [leastDenominator.id]: ["m3-01-02-c1", "m3-01-02-c8"],
  [missingRun.id]: ["m3-01-03-c4", "m3-01-03-c5"],
};
