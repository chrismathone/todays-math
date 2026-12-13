import type { ReasoningFamily } from "./types";
import { rootClaim } from "./m3Medium/rootClaim";
import { singleInput } from "./m3Medium/singleInput";
import { returnRange } from "./m3Medium/returnRange";
import { integerWindow } from "./m3Medium/integerWindow";
import { compass } from "./m3Medium/compass";
import { decimalParts } from "./m3Medium/decimalParts";
import { markedDigits } from "./m3Medium/markedDigits";
import { nearestGap } from "./m3Medium/nearestGap";
import { fixedArea } from "./m3Medium/fixedArea";
import { optimalSum } from "./m3Medium/optimalSum";

export const m3MediumFamilies: readonly ReasoningFamily[] = [
  rootClaim,
  singleInput,
  returnRange,
  integerWindow,
  compass,
  decimalParts,
  markedDigits,
  nearestGap,
  fixedArea,
  optimalSum,
];

export { m3MediumAnchors } from "./concepts";
