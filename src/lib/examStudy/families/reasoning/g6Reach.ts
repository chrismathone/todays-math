import type { ReasoningFamily } from "./types";
import { visitors } from "./g6Reach/visitors";
import { buttons } from "./g6Reach/buttons";
import { edges } from "./g6Reach/edges";
import { rods } from "./g6Reach/rods";

export const g6ReachFamilies: readonly ReasoningFamily[] = [
  visitors,
  buttons,
  edges,
  rods,
];

export const g6ReachAnchors: Readonly<Record<string, readonly string[]>> = {
  [visitors.id]: ["e6-1-4-1-c1", "e6-1-4-1-c2"],
  [buttons.id]: ["e6-1-4-1-c1", "e6-1-4-1-c3"],
  [edges.id]: ["e6-1-4-2-c1", "e6-1-4-2-c3"],
  [rods.id]: ["e6-1-4-2-c1", "e6-1-4-2-c3"],
};
