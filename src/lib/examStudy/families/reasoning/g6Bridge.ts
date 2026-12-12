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

export const g6BridgeAnchors: Readonly<Record<string, readonly string[]>> = {
  [rosters.id]: ["e6-1-4-3-c4", "e6-1-4-3-c5"],
  [race.id]: ["e6-1-4-3-c4", "e6-1-4-3-c5"],
  [resize.id]: ["e6-1-6-2-c4"],
  [planters.id]: ["e6-1-6-2-c4"],
  [pottery.id]: ["e6-2-1-2-c2", "e6-2-1-2-c3"],
  [mosaic.id]: ["e6-2-5-4-c2"],
  [alignedStrips.id]: ["e6-1-5-2-c1", "e6-1-5-2-c2"],
  [rotatingDiscs.id]: ["e6-1-5-4-c1", "e6-1-5-4-c2"],
  [coupons.id]: ["e6-1-4-6-c1", "e6-1-4-6-c2"],
  [prisms.id]: ["e6-1-2-2-c5", "e6-1-2-2-c1"],
  [inkedNets.id]: ["e6-1-2-3-c2", "e6-1-2-3-c3"],
  [sand.id]: ["e6-2-2-5-c2", "e6-2-2-5-c3"],
};
