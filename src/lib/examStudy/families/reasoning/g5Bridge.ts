import type { ReasoningFamily } from "./types";
import { bouquets } from "./g5Bridge/bouquets";
import { panels } from "./g5Bridge/panels";
import { twoNumbers } from "./g5Bridge/twoNumbers";
import { tripleProducts } from "./g5Bridge/tripleProducts";

export const g5BridgeFamilies: readonly ReasoningFamily[] = [
  bouquets,
  panels,
  twoNumbers,
  tripleProducts,
];

export const g5BridgeAnchors: Readonly<Record<string, readonly string[]>> = {
  [bouquets.id]: ["e5-1-2-5-c2", "e5-1-2-5-c3"],
  [panels.id]: ["e5-1-2-5-c2"],
  [twoNumbers.id]: ["e5-1-2-5-c1", "e5-1-2-5-c3"],
  [tripleProducts.id]: ["e5-1-2-5-c1", "e5-1-2-5-c3"],
};
