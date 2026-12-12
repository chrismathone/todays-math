import type { ReasoningFamily } from "./types";
import { rosters } from "./g6Bridge/rosters";
import { race } from "./g6Bridge/race";
import { resize } from "./g6Bridge/resize";
import { planters } from "./g6Bridge/planters";

export const g6BridgeFamilies: readonly ReasoningFamily[] = [
  rosters,
  race,
  resize,
  planters,
];

export const g6BridgeAnchors: Readonly<Record<string, readonly string[]>> = {
  [rosters.id]: ["e6-1-4-3-c4", "e6-1-4-3-c5"],
  [race.id]: ["e6-1-4-3-c4", "e6-1-4-3-c5"],
  [resize.id]: ["e6-1-6-2-c4"],
  [planters.id]: ["e6-1-6-2-c4"],
};
