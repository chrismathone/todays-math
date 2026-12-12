import type { ReasoningFamily } from "./types";
import { distanceLog } from "./m2Context/distanceLog";
import { waterOrders } from "./m2Context/waterOrders";
import { threeAreas } from "./m2Context/threeAreas";
import { fixedPoint } from "./m2Context/fixedPoint";
import { roundedDistance } from "./m2Context/roundedDistance";
import { overflow } from "./m2Context/overflow";
import { sweep } from "./m2Context/sweep";
import { race } from "./m2Context/race";

export const m2ContextFamilies: readonly ReasoningFamily[] = [
  distanceLog,
  waterOrders,
  threeAreas,
  fixedPoint,
  roundedDistance,
  overflow,
  sweep,
  race,
];

export { m2ContextAnchors } from "./concepts";
