import type { ReasoningFamily } from "./types";
import { signedCircuit } from "./m3Intervals/signedCircuit";
import { balancedDistances } from "./m3Intervals/balancedDistances";
import { decimalCensus } from "./m3Intervals/decimalCensus";
import { midpointArrival } from "./m3Intervals/midpointArrival";
import { conjugateDivisors } from "./m3Intervals/conjugateDivisors";

export const m3IntervalsFamilies: readonly ReasoningFamily[] = [
  signedCircuit,
  balancedDistances,
  decimalCensus,
  midpointArrival,
  conjugateDivisors,
];
export { m3IntervalsAnchors } from "./concepts";
