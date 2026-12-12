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

export const m2ContextAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-m2-context-distance-log": ["m2-04-07-c1"],
  "reasoning-m2-context-water-orders": ["m2-04-07-c2"],
  "reasoning-m2-context-three-areas": ["m2-04-07-c5"],
  "reasoning-m2-context-fixed-point": ["m2-04-07-c5"],
  "reasoning-m2-context-rounded-distance": ["m2-04-07-c1"],
  "reasoning-m2-context-overflow": ["m2-04-07-c2"],
  "reasoning-m2-context-sweep": ["m2-04-07-c5"],
  "reasoning-m2-context-race": ["m2-04-07-c1"],
};
