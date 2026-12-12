import type { ReasoningFamily } from "./types";
import { lanterns } from "./g5Divisibility/lanterns";
import { lastQuotients } from "./g5Divisibility/lastQuotients";
import { pairedCards } from "./g5Divisibility/pairedCards";
import { histories } from "./g5Divisibility/histories";

import { booklets } from "./g5Divisibility/booklets";
import { largerPair } from "./g5Divisibility/largerPair";
import { matRows } from "./g5Divisibility/matRows";
import { unfinishedMultiple } from "./g5Divisibility/unfinishedMultiple";

export const g5DivisibilityFamilies: readonly ReasoningFamily[] = [
  lanterns,
  lastQuotients,
  pairedCards,
  histories,
  booklets,
  largerPair,
  matRows,
  unfinishedMultiple,
];
export { g5DivisibilityAnchors } from "./concepts";
