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

export { g6DepthAnchors } from "./concepts";
