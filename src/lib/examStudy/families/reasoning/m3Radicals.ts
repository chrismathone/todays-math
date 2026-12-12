import type { ReasoningFamily } from "./types";
import { sumBoundary } from "./m3Radicals/sumBoundary";
import { offcuts } from "./m3Radicals/offcuts";
import { joinedSquare } from "./m3Radicals/joinedSquare";
import { rationalQuotient } from "./m3Radicals/rationalQuotient";
import { equalSums } from "./m3Radicals/equalSums";
import { diagonalTiles } from "./m3Radicals/diagonalTiles";
import { neighbourSquares } from "./m3Radicals/neighbourSquares";
import { rootCounterexamples } from "./m3Radicals/rootCounterexamples";

export const m3RadicalsFamilies: readonly ReasoningFamily[] = [
  sumBoundary,
  offcuts,
  joinedSquare,
  rationalQuotient,
  equalSums,
  diagonalTiles,
  neighbourSquares,
  rootCounterexamples,
];

export { m3RadicalsAnchors } from "./concepts";
