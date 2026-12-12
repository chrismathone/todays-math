import type { ReasoningFamily } from "./types";
import { primeSums } from "./m1Reach/primeSums";
import { primeRing } from "./m1Reach/primeRing";
import { divisorRows } from "./m1Reach/divisorRows";
import { squareLeaders } from "./m1Reach/squareLeaders";
import { hiddenGreatest } from "./m1Reach/hiddenGreatest";
import { commonChoices } from "./m1Reach/commonChoices";
import { sameMultiples } from "./m1Reach/sameMultiples";
import { matchingTests } from "./m1Reach/matchingTests";
import { rankNeighbours } from "./m1Reach/rankNeighbours";
import { markedDistances } from "./m1Reach/markedDistances";
import { coefficientPairs } from "./m1Reach/coefficientPairs";
import { exchangedEquation } from "./m1Reach/exchangedEquation";

export const m1ReachFamilies: readonly ReasoningFamily[] = [
  primeSums,
  primeRing,
  divisorRows,
  squareLeaders,
  hiddenGreatest,
  commonChoices,
  sameMultiples,
  matchingTests,
  rankNeighbours,
  markedDistances,
  coefficientPairs,
  exchangedEquation,
];

export const m1ReachAnchors: Readonly<Record<string, readonly string[]>> = {
  [primeSums.id]: ["m1-01-01-c1", "m1-01-01-c3"],
  [primeRing.id]: ["m1-01-01-c1", "m1-01-01-c3"],
  [divisorRows.id]: ["m1-01-02-c5", "m1-01-02-c6"],
  [squareLeaders.id]: ["m1-01-02-c6", "m1-01-02-c7"],
  [hiddenGreatest.id]: ["m1-01-03-c3"],
  [commonChoices.id]: ["m1-01-03-c3"],
  [sameMultiples.id]: ["m1-01-04-c3", "m1-01-04-c5"],
  [matchingTests.id]: ["m1-01-04-c3", "m1-01-04-c5"],
  [rankNeighbours.id]: ["m1-02-02-c4", "m1-02-02-c5"],
  [markedDistances.id]: ["m1-02-02-c4", "m1-02-02-c5"],
  [coefficientPairs.id]: ["m1-03-04-c4"],
  [exchangedEquation.id]: ["m1-03-04-c4", "m1-03-04-c7"],
};
