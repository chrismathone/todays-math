import type { ReasoningFamily } from "./types";
import { valves } from "./m2Graphs/valves";
import { express } from "./m2Graphs/express";
import { movingRatio } from "./m2Graphs/movingRatio";
import { exchange } from "./m2Graphs/exchange";

export const m2GraphsFamilies: readonly ReasoningFamily[] = [
  valves,
  express,
  movingRatio,
  exchange,
];
export { m2GraphsAnchors } from "./concepts";
