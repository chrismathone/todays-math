import type { ReasoningFamily } from "./types";
import { bookShelf } from "./g6Depth/bookShelf";
import { festival } from "./g6Depth/festival";
import { seedPackets } from "./g6Depth/seedPackets";
import { dailyAwards } from "./g6Depth/dailyAwards";
import { mobileLibrary } from "./g6Depth/mobileLibrary";
import { cutBlock } from "./g6Depth/cutBlock";
import { water } from "./g6Depth/water";
import { halfCircles } from "./g6Depth/halfCircles";
import { ribbon } from "./g6Depth/ribbon";
import { tileLine } from "./g6Depth/tileLine";

export const g6DepthFamilies: readonly ReasoningFamily[] = [
  festival,
  seedPackets,
  bookShelf,
  tileLine,
  water,
  cutBlock,
  halfCircles,
  ribbon,
  dailyAwards,
  mobileLibrary,
];

export const g6DepthAnchors: Readonly<Record<string, readonly string[]>> = {
  [festival.id]: ["e6-2-4-5-c2", "e6-2-4-5-c3"],
  [seedPackets.id]: ["e6-2-4-5-c1", "e6-2-4-5-c3"],
  [bookShelf.id]: ["e6-1-4-3-c4", "e6-1-4-3-c5"],
  [water.id]: ["e6-1-6-2-c4"],
  [cutBlock.id]: ["e6-1-6-2-c4"],
  [halfCircles.id]: ["e6-2-5-4-c2"],
  [ribbon.id]: ["e6-2-1-2-c2", "e6-2-1-2-c3"],
  [mobileLibrary.id]: ["e6-2-4-5-c2", "e6-2-4-5-c3"],
  [dailyAwards.id]: ["e6-2-4-5-c2", "e6-2-4-5-c3"],
  [tileLine.id]: ["e6-1-4-3-c4", "e6-1-4-3-c5"],
};
