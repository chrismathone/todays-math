import type { ReasoningFamily } from "./types";
import { twoParallels } from "./m2Plane/twoParallels";
import { axisPoint } from "./m2Plane/axisPoint";

import { rayDistances } from "./m2Plane/rayDistances";
import { turningFeet } from "./m2Plane/turningFeet";

import { centerHeights } from "./m2Plane/centerHeights";
import { centerDirections } from "./m2Plane/centerDirections";

import { sharedContact } from "./m2Plane/sharedContact";
import { cutCorner } from "./m2Plane/cutCorner";

import { centralCut } from "./m2Plane/centralCut";
import { oppositeBisectors } from "./m2Plane/oppositeBisectors";

import { threeCompletions } from "./m2Plane/threeCompletions";
import { newVertices } from "./m2Plane/newVertices";

import { diagonalDistances } from "./m2Plane/diagonalDistances";
import { rotatedRectangle } from "./m2Plane/rotatedRectangle";

import { splitTrapezoid } from "./m2Plane/splitTrapezoid";
import { shiftedDiagonal } from "./m2Plane/shiftedDiagonal";

import { lineAreas } from "./m2Plane/lineAreas";
import { markedCuts } from "./m2Plane/markedCuts";

export const m2PlaneFamilies: readonly ReasoningFamily[] = [
  twoParallels,
  axisPoint,
  rayDistances,
  turningFeet,
  centerHeights,
  centerDirections,
  sharedContact,
  cutCorner,
  centralCut,
  oppositeBisectors,
  threeCompletions,
  newVertices,
  diagonalDistances,
  rotatedRectangle,
  splitTrapezoid,
  shiftedDiagonal,
  lineAreas,
  markedCuts,
];

export const m2PlaneAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-m2-plane-two-parallels": ["m2-05-01-c7", "m2-05-01-c9"],
  "reasoning-m2-plane-axis-point": ["m2-05-01-c7", "m2-05-01-c8"],
  "reasoning-m2-plane-ray-distances": ["m2-05-02-c4", "m2-05-02-c7"],
  "reasoning-m2-plane-turning-feet": ["m2-05-02-c4"],
  "reasoning-m2-plane-center-heights": ["m2-05-03-c4", "m2-05-03-c5"],
  "reasoning-m2-plane-center-directions": ["m2-05-03-c5", "m2-05-03-c9"],
  "reasoning-m2-plane-shared-contact": ["m2-05-04-c12"],
  "reasoning-m2-plane-cut-corner": ["m2-05-04-c7", "m2-05-04-c12"],
  "reasoning-m2-plane-central-cut": ["m2-05-05-c5", "m2-05-05-c7"],
  "reasoning-m2-plane-opposite-bisectors": ["m2-05-05-c5"],
  "reasoning-m2-plane-three-completions": ["m2-05-06-c5"],
  "reasoning-m2-plane-new-vertices": ["m2-05-06-c5", "m2-05-06-c8"],
  "reasoning-m2-plane-diagonal-distances": ["m2-05-07-c4", "m2-05-07-c5"],
  "reasoning-m2-plane-rotated-rectangle": ["m2-05-07-c4", "m2-05-07-c5"],
  "reasoning-m2-plane-split-trapezoid": ["m2-05-08-c3"],
  "reasoning-m2-plane-shifted-diagonal": ["m2-05-08-c3", "m2-05-08-c4"],
  "reasoning-m2-plane-line-areas": ["m2-05-09-c4"],
  "reasoning-m2-plane-marked-cuts": ["m2-05-09-c4", "m2-05-09-c7"],
};
