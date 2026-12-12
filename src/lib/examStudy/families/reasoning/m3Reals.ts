import type { ReasoningFamily } from "./types";
import { roundedSigns } from "./m3Reals/roundedSigns";
import { integerSlots } from "./m3Reals/integerSlots";
import { signBalance } from "./m3Reals/signBalance";
import { rationalProduct } from "./m3Reals/rationalProduct";

export const m3RealsFamilies: readonly ReasoningFamily[] = [
  roundedSigns,
  integerSlots,
  signBalance,
  rationalProduct,
];

export const m3RealsAnchors: Readonly<Record<string, readonly string[]>> = {
  [roundedSigns.id]: ["m3-01-02-c9", "m3-01-02-c8"],
  [integerSlots.id]: ["m3-01-02-c7", "m3-01-02-c5"],
  [signBalance.id]: ["m3-01-02-c4", "m3-01-02-c5"],
  [rationalProduct.id]: ["m3-01-02-c3", "m3-01-02-c7"],
};
