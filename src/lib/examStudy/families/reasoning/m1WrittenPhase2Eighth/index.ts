import type { ReasoningFamily } from "../types";
import { exclusiveSignals } from "./exclusiveSignals";
import { leafDayOrder } from "./leafDayOrder";
import { leafKeyOverlap } from "./leafKeyOverlap";
import { oddPacketCounts } from "./oddPacketCounts";
import { sphereCylinderMatch } from "./sphereCylinderMatch";
import { sphereInventory } from "./sphereInventory";

export const m1WrittenPhase2EighthFamilies: readonly ReasoningFamily[] = [
  oddPacketCounts,
  exclusiveSignals,
  sphereInventory,
  sphereCylinderMatch,
  leafKeyOverlap,
  leafDayOrder,
];
