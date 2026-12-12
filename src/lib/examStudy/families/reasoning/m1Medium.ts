import type { ReasoningFamily } from "./types";
import { jointPins } from "./m1Medium/jointPins";
import { ribbonLengths } from "./m1Medium/ribbonLengths";
import { recordClaims } from "./m1Medium/recordClaims";
import { shiftedTables } from "./m1Medium/shiftedTables";

export const m1MediumFamilies: readonly ReasoningFamily[] = [
  jointPins,
  ribbonLengths,
  recordClaims,
  shiftedTables,
];

export const m1MediumAnchors: Readonly<Record<string, readonly string[]>> = {
  [jointPins.id]: ["m1-01-05-c3"],
  [ribbonLengths.id]: ["m1-01-05-c6", "m1-01-05-c3"],
  [recordClaims.id]: ["m1-08-03-c6", "m1-08-03-c7"],
  [shiftedTables.id]: ["m1-08-03-c6", "m1-08-03-c3"],
};
