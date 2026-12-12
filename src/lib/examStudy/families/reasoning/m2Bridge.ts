import type { ReasoningFamily } from "./types";
import { panelSpan } from "./m2Bridge/panelSpan";
import { heatCycle } from "./m2Bridge/heatCycle";
import { fractionWindow } from "./m2Bridge/fractionWindow";
import { lastDigit } from "./m2Bridge/lastDigit";

export const m2BridgeFamilies: readonly ReasoningFamily[] = [
  panelSpan,
  heatCycle,
  fractionWindow,
  lastDigit,
];

export const m2BridgeAnchors: Readonly<Record<string, readonly string[]>> = {
  [panelSpan.id]: ["m2-04-06-c2", "m2-04-06-c6"],
  [heatCycle.id]: ["m2-04-06-c2", "m2-04-06-c6"],
  [fractionWindow.id]: ["m2-01-03-c2", "m2-01-03-c3"],
  [lastDigit.id]: ["m2-01-03-c2", "m2-01-03-c4"],
};
