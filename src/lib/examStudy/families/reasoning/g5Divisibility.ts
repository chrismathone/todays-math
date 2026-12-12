import type { ReasoningFamily } from "./types";
import { lanterns } from "./g5Divisibility/lanterns";
import { lastQuotients } from "./g5Divisibility/lastQuotients";
import { pairedCards } from "./g5Divisibility/pairedCards";
import { histories } from "./g5Divisibility/histories";

export const g5DivisibilityFamilies: readonly ReasoningFamily[] = [
  lanterns,
  lastQuotients,
  pairedCards,
  histories,
];
export { g5DivisibilityAnchors } from "./concepts";
