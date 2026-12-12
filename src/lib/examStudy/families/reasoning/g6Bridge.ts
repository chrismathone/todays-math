import type { ReasoningFamily } from "./types";
import { rosters } from "./g6Bridge/rosters";
import { race } from "./g6Bridge/race";
import { resize } from "./g6Bridge/resize";
import { planters } from "./g6Bridge/planters";
import { pottery } from "./g6Bridge/pottery";
import { mosaic } from "./g6Bridge/mosaic";
import { alignedStrips } from "./g6Bridge/alignedStrips";
import { rotatingDiscs } from "./g6Bridge/rotatingDiscs";
import { coupons } from "./g6Bridge/coupons";
import { prisms } from "./g6Bridge/prisms";
import { inkedNets } from "./g6Bridge/inkedNets";
import { sand } from "./g6Bridge/sand";

export const g6BridgeFamilies: readonly ReasoningFamily[] = [
  rosters,
  race,
  resize,
  planters,
  pottery,
  mosaic,
  alignedStrips,
  rotatingDiscs,
  coupons,
  prisms,
  inkedNets,
  sand,
];

export { g6BridgeAnchors } from "./concepts";
