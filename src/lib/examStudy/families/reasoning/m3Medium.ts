import type { ReasoningFamily } from "./types";
import { rootClaim } from "./m3Medium/rootClaim";
import { singleInput } from "./m3Medium/singleInput";
import { integerWindow } from "./m3Medium/integerWindow";
import { compass } from "./m3Medium/compass";
import { decimalParts } from "./m3Medium/decimalParts";
import { markedDigits } from "./m3Medium/markedDigits";
import { nearestGap } from "./m3Medium/nearestGap";
import { fixedArea } from "./m3Medium/fixedArea";

export const m3MediumFamilies: readonly ReasoningFamily[] = [
  rootClaim,
  singleInput,
  integerWindow,
  compass,
  decimalParts,
  markedDigits,
  nearestGap,
  fixedArea,
];

export const m3MediumAnchors: Readonly<Record<string, readonly string[]>> = {
  [rootClaim.id]: ["m3-01-01-c1", "m3-01-01-c8"],
  [singleInput.id]: ["m3-01-01-c5", "m3-01-01-c10"],
  [integerWindow.id]: ["m3-01-01-c9"],
  [compass.id]: ["m3-01-02-c10", "m3-01-02-c8"],
  [decimalParts.id]: ["m3-01-02-c8", "m3-01-02-c2"],
  [markedDigits.id]: ["m3-01-02-c2", "m3-01-02-c6"],
  [nearestGap.id]: ["m3-01-03-c3", "m3-01-03-c5"],
  [fixedArea.id]: ["m3-01-03-c1", "m3-01-03-c6"],
};
