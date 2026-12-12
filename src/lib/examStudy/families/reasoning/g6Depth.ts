import type { ReasoningFamily } from "./types";
import { bookShelf } from "./g6Depth/bookShelf";
import { festival } from "./g6Depth/festival";
import { seedPackets } from "./g6Depth/seedPackets";
import { tileLine } from "./g6Depth/tileLine";

export const g6DepthFamilies: readonly ReasoningFamily[] = [
  festival,
  seedPackets,
  bookShelf,
  tileLine,
];

export const g6DepthAnchors: Readonly<Record<string, readonly string[]>> = {
  [festival.id]: ["e6-2-4-5-c2", "e6-2-4-5-c3"],
  [seedPackets.id]: ["e6-2-4-5-c1", "e6-2-4-5-c3"],
  [bookShelf.id]: ["e6-1-4-3-c4", "e6-1-4-3-c5"],
  [tileLine.id]: ["e6-1-4-3-c4", "e6-1-4-3-c5"],
};
