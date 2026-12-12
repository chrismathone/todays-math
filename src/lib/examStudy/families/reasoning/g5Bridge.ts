import type { ReasoningFamily } from "./types";
import { bouquets } from "./g5Bridge/bouquets";
import { panels } from "./g5Bridge/panels";
import { twoNumbers } from "./g5Bridge/twoNumbers";
import { tripleProducts } from "./g5Bridge/tripleProducts";

import { chestnuts } from "./g5Bridge/chestnuts";
import { triangle } from "./g5Bridge/triangle";
import { bookmarks } from "./g5Bridge/bookmarks";
import { cranes } from "./g5Bridge/cranes";

export const g5BridgeFamilies: readonly ReasoningFamily[] = [
  chestnuts,
  triangle,
  bookmarks,
  cranes,
  bouquets,
  panels,
  twoNumbers,
  tripleProducts,
];

export const g5BridgeAnchors: Readonly<Record<string, readonly string[]>> = {
  [chestnuts.id]: ["e5-1-2-1-c1", "e5-1-2-1-c2"],
  [triangle.id]: ["e5-1-6-4-c2", "e5-1-6-4-c4"],
  [bookmarks.id]: ["e5-2-6-2-c3", "e5-2-6-2-c1"],
  [cranes.id]: ["e5-2-6-2-c2", "e5-2-6-2-c1"],
  [bouquets.id]: ["e5-1-2-5-c2", "e5-1-2-5-c3"],
  [panels.id]: ["e5-1-2-5-c2"],
  [twoNumbers.id]: ["e5-1-2-5-c1", "e5-1-2-5-c3"],
  [tripleProducts.id]: ["e5-1-2-5-c1", "e5-1-2-5-c3"],
};
