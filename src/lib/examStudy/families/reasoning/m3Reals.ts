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

export const m3RealsAnchors: Readonly<Record<string, readonly string[]>> = {
  [roundedSigns.id]: ["m3-01-02-c9", "m3-01-02-c8"],
  [integerSlots.id]: ["m3-01-02-c7", "m3-01-02-c5"],
  [signBalance.id]: ["m3-01-02-c4", "m3-01-02-c5"],
  [rationalProduct.id]: ["m3-01-02-c3", "m3-01-02-c7"],
  [squareDifference.id]: ["m3-01-02-c4", "m3-01-02-c7"],
  [tableGuarantee.id]: ["m3-01-02-c9", "m3-01-02-c8"],
  [productPairs.id]: ["m3-01-02-c3", "m3-01-02-c5"],
  [negativeFactors.id]: ["m3-01-02-c5", "m3-01-02-c2"],
  [distanceGroups.id]: ["m3-01-02-c7", "m3-01-02-c3"],
  [domainExtremum.id]: ["m3-01-02-c4", "m3-01-02-c3"],
};
