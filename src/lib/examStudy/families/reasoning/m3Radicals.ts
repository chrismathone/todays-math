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

export const m3RadicalsAnchors: Readonly<Record<string, readonly string[]>> = {
  [sumBoundary.id]: ["m3-01-03-c7", "m3-01-03-c1"],
  [offcuts.id]: ["m3-01-03-c2"],
  [joinedSquare.id]: ["m3-01-03-c6", "m3-01-03-c1"],
  [rationalQuotient.id]: ["m3-01-03-c2", "m3-01-03-c5"],
  [equalSums.id]: ["m3-01-03-c7", "m3-01-03-c1"],
  [diagonalTiles.id]: ["m3-01-03-c2"],
  [neighbourSquares.id]: ["m3-01-03-c1", "m3-01-03-c6"],
  [rootCounterexamples.id]: ["m3-01-03-c7", "m3-01-03-c2"],
};
