import type { ReasoningFamily } from "./types";
import { areaDifference } from "./m2Bridge/areaDifference";
import { closedPaths } from "./m2Bridge/closedPaths";
import { clubRecords } from "./m2Bridge/clubRecords";
import { cutRod } from "./m2Bridge/cutRod";
import { fractionWindow } from "./m2Bridge/fractionWindow";
import { freight } from "./m2Bridge/freight";
import { heatCycle } from "./m2Bridge/heatCycle";
import { hiddenFaces } from "./m2Bridge/hiddenFaces";
import { intactRow } from "./m2Bridge/intactRow";
import { lastDigit } from "./m2Bridge/lastDigit";
import { panelSpan } from "./m2Bridge/panelSpan";
import { samePair } from "./m2Bridge/samePair";
import { shuttle } from "./m2Bridge/shuttle";
import { studioFees } from "./m2Bridge/studioFees";

export const m2BridgeFamilies: readonly ReasoningFamily[] = [
  fractionWindow,
  lastDigit,
  samePair,
  intactRow,
  panelSpan,
  heatCycle,
  studioFees,
  freight,
  shuttle,
  areaDifference,
  clubRecords,
  closedPaths,
  cutRod,
  hiddenFaces,
];

export const m2BridgeAnchors: Readonly<Record<string, readonly string[]>> = {
  [fractionWindow.id]: ["m2-01-03-c2", "m2-01-03-c3"],
  [lastDigit.id]: ["m2-01-03-c2", "m2-01-03-c4"],
  [samePair.id]: ["m2-03-04-c4", "m2-03-04-c1"],
  [intactRow.id]: ["m2-03-04-c2", "m2-03-04-c5"],
  [panelSpan.id]: ["m2-04-06-c2", "m2-04-06-c6"],
  [heatCycle.id]: ["m2-04-06-c2", "m2-04-06-c6"],
  [studioFees.id]: ["m2-04-07-c3"],
  [freight.id]: ["m2-04-07-c3"],
  [shuttle.id]: ["m2-04-07-c1"],
  [areaDifference.id]: ["m2-04-07-c5"],
  [clubRecords.id]: ["m2-09-01-c5", "m2-09-01-c7"],
  [closedPaths.id]: ["m2-09-01-c5", "m2-09-01-c7"],
  [cutRod.id]: ["m2-09-03-c2"],
  [hiddenFaces.id]: ["m2-09-03-c2"],
};
