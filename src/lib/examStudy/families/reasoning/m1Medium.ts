import type { ReasoningFamily } from "./types";
import { scaleMarks } from "./m1Medium/scaleMarks";
import { jointPins } from "./m1Medium/jointPins";
import { ribbonLengths } from "./m1Medium/ribbonLengths";
import { movingThirds } from "./m1Medium/movingThirds";
import { sharedBase } from "./m1Medium/sharedBase";
import { congruenceOrder } from "./m1Medium/congruenceOrder";
import { paintedDiagonals } from "./m1Medium/paintedDiagonals";
import { crossingCut } from "./m1Medium/crossingCut";
import { equalCuts } from "./m1Medium/equalCuts";
import { recordClaims } from "./m1Medium/recordClaims";
import { shiftedTables } from "./m1Medium/shiftedTables";

export const m1MediumFamilies: readonly ReasoningFamily[] = [
  scaleMarks,
  jointPins,
  ribbonLengths,
  movingThirds,
  sharedBase,
  congruenceOrder,
  paintedDiagonals,
  crossingCut,
  equalCuts,
  recordClaims,
  shiftedTables,
];

export const m1MediumAnchors: Readonly<Record<string, readonly string[]>> = {
  [scaleMarks.id]: ["m1-01-05-c2"],
  [jointPins.id]: ["m1-01-05-c3"],
  [ribbonLengths.id]: ["m1-01-05-c6", "m1-01-05-c3"],
  [movingThirds.id]: ["m1-05-01-c12"],
  [sharedBase.id]: ["m1-05-06-c6", "m1-05-06-c7"],
  [congruenceOrder.id]: ["m1-05-07-c3", "m1-05-07-c7"],
  [paintedDiagonals.id]: ["m1-06-01-c4", "m1-06-01-c8"],
  [crossingCut.id]: ["m1-06-01-c4", "m1-06-01-c8"],
  [equalCuts.id]: ["m1-07-04-c2", "m1-07-04-c3"],
  [recordClaims.id]: ["m1-08-03-c6", "m1-08-03-c7"],
  [shiftedTables.id]: ["m1-08-03-c6", "m1-08-03-c3"],
};
