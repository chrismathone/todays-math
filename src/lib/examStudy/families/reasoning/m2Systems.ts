import type { ReasoningFamily } from "./types";
import { commonValues } from "./m2Systems/commonValues";
import { singleMatches } from "./m2Systems/singleMatches";
import { missingRow } from "./m2Systems/missingRow";
import { sharedMultiple } from "./m2Systems/sharedMultiple";
import { reversedCards } from "./m2Systems/reversedCards";
import { ageExchange } from "./m2Systems/ageExchange";
import { ticketDiscounts } from "./m2Systems/ticketDiscounts";
import { frameChanges } from "./m2Systems/frameChanges";
import { workShifts } from "./m2Systems/workShifts";
import { trackPause } from "./m2Systems/trackPause";

export const m2SystemsFamilies: readonly ReasoningFamily[] = [
  commonValues,
  singleMatches,
  missingRow,
  sharedMultiple,
  reversedCards,
  ageExchange,
  ticketDiscounts,
  frameChanges,
  workShifts,
  trackPause,
];

export { m2SystemsAnchors } from "./concepts";
