import type { ReasoningFamily } from "./types";
import { sumBoundary } from "./m3Radicals/sumBoundary";
import { offcuts } from "./m3Radicals/offcuts";
import { joinedSquare } from "./m3Radicals/joinedSquare";
import { rationalQuotient } from "./m3Radicals/rationalQuotient";

export const m3RadicalsFamilies: readonly ReasoningFamily[] = [
  sumBoundary,
  offcuts,
  joinedSquare,
  rationalQuotient,
];

export const m3RadicalsAnchors: Readonly<Record<string, readonly string[]>> = {
  [sumBoundary.id]: ["m3-01-03-c7", "m3-01-03-c1"],
  [offcuts.id]: ["m3-01-03-c2"],
  [joinedSquare.id]: ["m3-01-03-c6", "m3-01-03-c1"],
  [rationalQuotient.id]: ["m3-01-03-c2", "m3-01-03-c5"],
};
