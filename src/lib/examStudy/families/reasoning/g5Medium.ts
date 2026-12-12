import type { ReasoningFamily } from "./types";
import { tickets } from "./g5Medium/tickets";
import { ribbons } from "./g5Medium/ribbons";
import { average } from "./g5Medium/average";
import { cups } from "./g5Medium/cups";
export const g5MediumFamilies: readonly ReasoningFamily[] = [
  tickets,
  ribbons,
  average,
  cups,
];
export const g5MediumAnchors: Readonly<Record<string, readonly string[]>> = {
  [tickets.id]: ["e5-1-2-5-c1", "e5-1-2-5-c3"],
  [ribbons.id]: ["e5-1-2-3-c1", "e5-1-2-3-c3"],
  [average.id]: ["e5-2-6-2-c1", "e5-2-6-2-c2"],
  [cups.id]: ["e5-1-3-2-c1", "e5-1-3-2-c3"],
};
