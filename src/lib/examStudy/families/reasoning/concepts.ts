import { g5DepthAnchors } from "./g5Depth";
import { m2DepthAnchors } from "./m2Depth";
import { m3DepthAnchors } from "./m3Depth";
import { g3DepthAnchors } from "./g3Depth";
import { m1DepthAnchors } from "./m1Depth";
import { g4DepthAnchors } from "./g4Depth";
import { g5MediumAnchors } from "./g5Medium";
import { g6DepthAnchors } from "./g6Depth";
import { m3MediumAnchors } from "./m3Medium";
import { g3MediumAnchors } from "./g3Medium";
import { m2MediumAnchors } from "./m2Medium";
import { g6MediumAnchors } from "./g6Medium";
import { g4MediumAnchors } from "./g4Medium";
import { m1MediumAnchors } from "./m1Medium";
import { m3RootsAnchors } from "./m3Roots";
import { m3RadicalsAnchors } from "./m3Radicals";
import { m3RealsAnchors } from "./m3Reals";
import { m3IntervalsAnchors } from "./m3Intervals";
import { g6BridgeAnchors } from "./g6Bridge";
import { m2BridgeAnchors } from "./m2Bridge";
import { g3BridgeAnchors } from "./g3Bridge";
/** These are actually required by the solution. A second concept never
 * increases the number of distinct strategies available to a worksheet. */
const core: Readonly<Record<string, readonly string[]>> = {
  "reasoning-m1-digit-insertion": ["m1-03-08-c2", "m1-03-08-c5"],
  "reasoning-m1-missing-angles": ["m1-06-02-c1", "m1-06-02-c3"],
  "reasoning-m2-festival-booths": ["m2-02-05-c1", "m2-02-05-c3"],
  "reasoning-m2-stopped-game": ["m2-09-04-c1"],
  "reasoning-g5-book-means": ["e5-2-6-2-c1", "e5-2-6-2-c2"],
  "reasoning-g5-half-turn": ["e5-2-3-4-c2", "e5-2-3-4-c3"],
  "reasoning-g6-survey-graphs": ["e6-1-5-5-c1", "e6-1-5-5-c3"],
  "reasoning-g6-painted-towers": ["e6-2-3-4-c2", "e6-2-3-4-c3"],
  "reasoning-m3-cyclic-angle-gaps": ["m3-06-04-c1", "m3-06-04-c4"],
  "reasoning-m3-tower-sightlines": ["m3-05-03-c1", "m3-05-03-c6"],
  "reasoning-m3-bead-pairs": ["m3-03-03-c1", "m3-03-03-c2"],
  "reasoning-g3-spare-beads": ["e3-2-2-3-c1", "e3-2-2-3-c3"],
  "reasoning-g3-crossed-remainders": ["e3-2-2-3-c3", "e3-2-2-3-c1"],
  "reasoning-g3-overlapping-recordings": ["e3-1-5-6-c3", "e3-1-5-6-c1"],
  "reasoning-g3-balance-exchange": ["e3-2-5-6-c1"],
  "reasoning-g4-partial-products": ["e4-1-3-2-c1"],
  "reasoning-g4-product-endings": ["e4-1-3-2-c1"],
  "reasoning-g4-split-triangles": ["e4-2-2-2-c2", "e4-2-2-2-c3"],
  "reasoning-g4-shape-neighbours": ["e4-1-6-2-c1"],
  "reasoning-g5-track-records": ["e5-1-2-5-c1", "e5-1-2-5-c3"],
  "reasoning-g5-flash-intervals": ["e5-1-2-5-c2", "e5-1-2-5-c3"],
  "reasoning-g6-paper-transfer": ["e6-2-4-5-c1", "e6-2-4-5-c3"],
  "reasoning-g6-bead-shares": ["e6-2-4-5-c1", "e6-2-4-5-c2"],
  "reasoning-m1-bag-sets": ["m1-01-05-c4", "m1-01-05-c2"],
  "reasoning-m1-flash-intervals": ["m1-01-05-c3", "m1-01-05-c2"],
  "reasoning-m2-robot-gaps": ["m2-04-07-c1"],
  "reasoning-m2-tank-levels": ["m2-04-07-c2"],
  "reasoning-m3-circle-perpendicular-feet": ["m3-06-04-c4"],
  "reasoning-m3-circle-parallel-chord": ["m3-06-04-c2"],
  "reasoning-m3-secant-areas": ["m3-06-04-c2", "m3-06-04-c3"],
  "reasoning-m3-parabola": ["m3-04-02-c3", "m3-04-02-c4"],
  "reasoning-m3-spread": ["m3-07-01-c6", "m3-07-01-c7"],
};

export const reasoningConceptIds: Readonly<Record<string, readonly string[]>> =
  {
    ...core,
    ...g3BridgeAnchors,
    ...m2BridgeAnchors,
    ...g6BridgeAnchors,
    ...m3IntervalsAnchors,
    ...m3RealsAnchors,
    ...m3RadicalsAnchors,
    ...m3RootsAnchors,
    ...m1MediumAnchors,
    ...g4MediumAnchors,
    ...g6MediumAnchors,
    ...m2MediumAnchors,
    ...g3MediumAnchors,
    ...m3MediumAnchors,
    ...g6DepthAnchors,
    ...g5MediumAnchors,
    ...g4DepthAnchors,
    ...m1DepthAnchors,
    ...g3DepthAnchors,
    ...m3DepthAnchors,
    ...m2DepthAnchors,
    ...g5DepthAnchors,
  };

export function conceptsOfStrategy(familyId: string): readonly string[] {
  return reasoningConceptIds[familyId] ?? [];
}
