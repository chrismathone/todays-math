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

export { m1MediumAnchors } from "./concepts";
