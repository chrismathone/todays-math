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

export { m2BridgeAnchors } from "./concepts";
