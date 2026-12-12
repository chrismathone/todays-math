import type { ReasoningFamily } from "./types";
import { roundedFamily } from "./g5Depth/rounded";
import { swapFamily } from "./g5Depth/swaps";
import { fractionFamily } from "./g5Depth/fractions";
import { interiorFamily } from "./g5Depth/interior";
import { tileFamily } from "./g5Depth/tiles";
import { missingFamily } from "./g5Depth/missing";
import { partnerFamily } from "./g5Depth/partners";
import { scrapsFamily } from "./g5Depth/scraps";
import { flipFamily } from "./g5Depth/flip";

export const g5DepthFamilies: readonly ReasoningFamily[] = [
  missingFamily,
  partnerFamily,
  scrapsFamily,
  flipFamily,
  interiorFamily,
  tileFamily,
  fractionFamily,
  swapFamily,
  roundedFamily,
];
export const g5DepthAnchors: Readonly<Record<string, readonly string[]>> = {
  [missingFamily.id]: ["e5-1-2-5-c3", "e5-1-2-5-c2"],
  [partnerFamily.id]: ["e5-1-2-5-c2", "e5-1-2-5-c1"],
  [scrapsFamily.id]: ["e5-1-2-1-c1", "e5-1-2-1-c2"],
  [flipFamily.id]: ["e5-1-2-2-c2", "e5-1-2-2-c3"],
  [interiorFamily.id]: ["e5-1-6-4-c2", "e5-1-6-4-c4"],
  [tileFamily.id]: ["e5-1-2-3-c1", "e5-1-2-3-c3"],
  [fractionFamily.id]: ["e5-1-4-4-c2", "e5-1-4-4-c1"],
  [swapFamily.id]: ["e5-2-6-2-c1", "e5-2-6-2-c3"],
  [roundedFamily.id]: ["e5-2-1-6-c1", "e5-2-1-6-c3"],
};
