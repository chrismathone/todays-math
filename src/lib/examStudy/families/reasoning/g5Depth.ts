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
export { g5DepthAnchors } from "./concepts";
