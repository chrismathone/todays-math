import type { ReasoningFamily } from "./types";
import { bookmarks } from "./g5Bridge/bookmarks";
import { bouquets } from "./g5Bridge/bouquets";
import { chestnuts } from "./g5Bridge/chestnuts";
import { cranes } from "./g5Bridge/cranes";
import { fractionGap } from "./g5Bridge/fractionGap";
import { panels } from "./g5Bridge/panels";
import { reducedPairs } from "./g5Bridge/reducedPairs";
import { triangle } from "./g5Bridge/triangle";
import { tripleProducts } from "./g5Bridge/tripleProducts";
import { twoNumbers } from "./g5Bridge/twoNumbers";
import { twoReductions } from "./g5Bridge/twoReductions";
import { water } from "./g5Bridge/water";

export const g5BridgeFamilies: readonly ReasoningFamily[] = [
  chestnuts,
  bouquets,
  panels,
  twoNumbers,
  tripleProducts,
  twoReductions,
  reducedPairs,
  fractionGap,
  water,
  triangle,
  bookmarks,
  cranes,
];

export const g5BridgeAnchors: Readonly<Record<string, readonly string[]>> = {
  [chestnuts.id]: ["e5-1-2-1-c1", "e5-1-2-1-c2"],
  [bouquets.id]: ["e5-1-2-5-c2", "e5-1-2-5-c3"],
  [panels.id]: ["e5-1-2-5-c2"],
  [twoNumbers.id]: ["e5-1-2-5-c1", "e5-1-2-5-c3"],
  [tripleProducts.id]: ["e5-1-2-5-c1", "e5-1-2-5-c3"],
  [twoReductions.id]: ["e5-1-4-2-c1", "e5-1-4-2-c3"],
  [reducedPairs.id]: ["e5-1-4-2-c1", "e5-1-4-2-c2"],
  [fractionGap.id]: ["e5-1-5-3-c1", "e5-1-5-3-c2"],
  [water.id]: ["e5-1-5-3-c1"],
  [triangle.id]: ["e5-1-6-4-c2", "e5-1-6-4-c4"],
  [bookmarks.id]: ["e5-2-6-2-c3", "e5-2-6-2-c1"],
  [cranes.id]: ["e5-2-6-2-c2", "e5-2-6-2-c1"],
};
