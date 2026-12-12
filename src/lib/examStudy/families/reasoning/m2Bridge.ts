import { samePair } from "./m2Bridge/samePair";
import { intactRow } from "./m2Bridge/intactRow";
import { studioFees } from "./m2Bridge/studioFees";
import { freight } from "./m2Bridge/freight";
import type { ReasoningFamily } from "./types";
import { panelSpan } from "./m2Bridge/panelSpan";
import { heatCycle } from "./m2Bridge/heatCycle";
import { fractionWindow } from "./m2Bridge/fractionWindow";
import { lastDigit } from "./m2Bridge/lastDigit";

export const m2BridgeFamilies: readonly ReasoningFamily[] = [
  freight,
  studioFees,
  samePair,
  intactRow,
  panelSpan,
  heatCycle,
  fractionWindow,
  lastDigit,
];

export const m2BridgeAnchors: Readonly<Record<string, readonly string[]>> = {
  [freight.id]: ["m2-04-07-c3"],
  [studioFees.id]: ["m2-04-07-c3"],
  [samePair.id]: ["m2-03-04-c4", "m2-03-04-c1"],
  [intactRow.id]: ["m2-03-04-c2", "m2-03-04-c5"],
  [panelSpan.id]: ["m2-04-06-c2", "m2-04-06-c6"],
  [heatCycle.id]: ["m2-04-06-c2", "m2-04-06-c6"],
  [fractionWindow.id]: ["m2-01-03-c2", "m2-01-03-c3"],
  [lastDigit.id]: ["m2-01-03-c2", "m2-01-03-c4"],
};
