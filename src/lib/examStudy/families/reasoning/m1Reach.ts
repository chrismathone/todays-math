import type { ReasoningFamily } from "./types";
import { primeSums } from "./m1Reach/primeSums";
import { primeRing } from "./m1Reach/primeRing";
import { divisorRows } from "./m1Reach/divisorRows";
import { squareLeaders } from "./m1Reach/squareLeaders";

export const m1ReachFamilies: readonly ReasoningFamily[] = [
  primeSums,
  primeRing,
  divisorRows,
  squareLeaders,
];

export const m1ReachAnchors: Readonly<Record<string, readonly string[]>> = {
  [primeSums.id]: ["m1-01-01-c1", "m1-01-01-c3"],
  [primeRing.id]: ["m1-01-01-c1", "m1-01-01-c3"],
  [divisorRows.id]: ["m1-01-02-c5", "m1-01-02-c6"],
  [squareLeaders.id]: ["m1-01-02-c6", "m1-01-02-c7"],
};
