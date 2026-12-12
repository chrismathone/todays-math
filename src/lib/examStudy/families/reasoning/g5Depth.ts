import type { ReasoningFamily } from "./types";
import { missingFamily } from "./g5Depth/missing";
import { partnerFamily } from "./g5Depth/partners";
import { scrapsFamily } from "./g5Depth/scraps";
import { flipFamily } from "./g5Depth/flip";

export const g5DepthFamilies: readonly ReasoningFamily[] = [
  missingFamily,
  partnerFamily,
  scrapsFamily,
  flipFamily,
];
export const g5DepthAnchors: Readonly<Record<string, readonly string[]>> = {
  [missingFamily.id]: ["e5-1-2-5-c3", "e5-1-2-5-c2"],
  [partnerFamily.id]: ["e5-1-2-5-c2", "e5-1-2-5-c1"],
  [scrapsFamily.id]: ["e5-1-2-1-c1", "e5-1-2-1-c2"],
  [flipFamily.id]: ["e5-1-2-2-c2", "e5-1-2-2-c3"],
};
