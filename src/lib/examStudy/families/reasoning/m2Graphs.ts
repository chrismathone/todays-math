import type { ReasoningFamily } from "./types";
import { valves } from "./m2Graphs/valves";
import { express } from "./m2Graphs/express";
import { markerDistances } from "./m2Graphs/markerDistances";
import { exchange } from "./m2Graphs/exchange";

export const m2GraphsFamilies: readonly ReasoningFamily[] = [
  valves,
  express,
  markerDistances,
  exchange,
];
export { m2GraphsAnchors } from "./concepts";
