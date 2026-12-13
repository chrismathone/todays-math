import type { ReasoningFamily } from "./types";
import { secondLook } from "./g6Spatial/secondLook";
import { threeSides } from "./g6Spatial/threeSides";
import { emptyPlace } from "./g6Spatial/emptyPlace";
import { uncovered } from "./g6Spatial/uncovered";
import { misprint } from "./g6Spatial/misprint";
import { steady } from "./g6Spatial/steady";
import { gap } from "./g6Spatial/gap";
import { inverted } from "./g6Spatial/inverted";
import { branches } from "./g6Spatial/branches";
import { wall } from "./g6Spatial/wall";
import { crease } from "./g6Spatial/crease";
import { cover } from "./g6Spatial/cover";

export const g6SpatialFamilies: readonly ReasoningFamily[] = [
  secondLook,
  threeSides,
  emptyPlace,
  uncovered,
  misprint,
  steady,
  gap,
  inverted,
  branches,
  wall,
  crease,
  cover,
];

export const g6SpatialAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-g6-spatial-second-look": ["e6-2-3-1-c1", "e6-2-3-1-c3"],
  "reasoning-g6-spatial-three-sides": ["e6-2-3-1-c2", "e6-2-3-1-c3"],
  "reasoning-g6-spatial-empty-place": ["e6-2-3-2-c2", "e6-2-3-2-c3"],
  "reasoning-g6-spatial-uncovered": ["e6-2-3-2-c2", "e6-2-3-2-c3"],
  "reasoning-g6-spatial-misprint": ["e6-2-3-3-c1", "e6-2-3-3-c3"],
  "reasoning-g6-spatial-steady": ["e6-2-3-3-c2", "e6-2-3-3-c3"],
  "reasoning-g6-spatial-gap": ["e6-2-3-5-c2", "e6-2-3-5-c3"],
  "reasoning-g6-spatial-inverted": ["e6-2-3-5-c1", "e6-2-3-5-c3"],
  "reasoning-g6-spatial-branches": ["e6-2-3-6-c2", "e6-2-3-6-c3"],
  "reasoning-g6-spatial-wall": ["e6-2-3-6-c2"],
  "reasoning-g6-spatial-crease": ["e6-2-6-2-c2"],
  "reasoning-g6-spatial-cover": ["e6-2-6-2-c2", "e6-2-6-2-c3"],
};
