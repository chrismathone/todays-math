import type { ReasoningFamily } from "./types";
import { stars } from "./g3Bridge/stars";
import { panels } from "./g3Bridge/panels";
import { rods } from "./g3Bridge/rods";
import { board } from "./g3Bridge/board";

export const g3BridgeFamilies: readonly ReasoningFamily[] = [
  stars,
  panels,
  rods,
  board,
];

export const g3BridgeAnchors: Readonly<Record<string, readonly string[]>> = {
  [stars.id]: ["e3-1-6-4-c2", "e3-1-6-4-c1"],
  [panels.id]: ["e3-1-6-4-c2", "e3-1-6-4-c1"],
  [rods.id]: ["e3-1-2-5-c1"],
  [board.id]: ["e3-1-2-5-c1"],
};
