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

export { g5BridgeAnchors } from "./concepts";
