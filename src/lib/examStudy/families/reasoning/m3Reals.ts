import type { ReasoningFamily } from "./types";
import { roundedSigns } from "./m3Reals/roundedSigns";
import { integerSlots } from "./m3Reals/integerSlots";
import { signBalance } from "./m3Reals/signBalance";
import { rationalProduct } from "./m3Reals/rationalProduct";
import { squareDifference } from "./m3Reals/squareDifference";
import { tableGuarantee } from "./m3Reals/tableGuarantee";
import { productPairs } from "./m3Reals/productPairs";
import { negativeFactors } from "./m3Reals/negativeFactors";
import { distanceGroups } from "./m3Reals/distanceGroups";
import { domainExtremum } from "./m3Reals/domainExtremum";

export const m3RealsFamilies: readonly ReasoningFamily[] = [
  roundedSigns,
  integerSlots,
  signBalance,
  rationalProduct,
  squareDifference,
  tableGuarantee,
  productPairs,
  negativeFactors,
  distanceGroups,
  domainExtremum,
];

export { m3RealsAnchors } from "./concepts";
