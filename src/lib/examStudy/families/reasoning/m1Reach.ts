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

export { m1ReachAnchors } from "./concepts";
