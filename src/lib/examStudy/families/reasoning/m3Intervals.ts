import type { ReasoningFamily } from "./types";
import { balancedDistances } from "./m3Intervals/balancedDistances";
import { decimalCensus } from "./m3Intervals/decimalCensus";
import { midpointArrival } from "./m3Intervals/midpointArrival";
import { conjugateDivisors } from "./m3Intervals/conjugateDivisors";

export const m3IntervalsFamilies: readonly ReasoningFamily[] = [
  balancedDistances,
  decimalCensus,
  midpointArrival,
  conjugateDivisors,
];
export const m3IntervalsAnchors: Readonly<Record<string, readonly string[]>> = {
  [balancedDistances.id]: ["m3-01-02-c10", "m3-01-02-c1"],
  [decimalCensus.id]: ["m3-01-02-c6", "m3-01-02-c2"],
  [midpointArrival.id]: ["m3-01-02-c10", "m3-01-02-c2"],
  [conjugateDivisors.id]: ["m3-01-03-c4", "m3-01-03-c6"],
};
