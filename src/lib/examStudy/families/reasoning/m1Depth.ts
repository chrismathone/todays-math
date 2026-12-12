import type { ReasoningFamily } from "./types";
import { coprimeGap } from "./m1Depth/coprimeGap";
import { crossedDivisors } from "./m1Depth/crossedDivisors";
import { neighbourSigns } from "./m1Depth/neighbourSigns";
import { omittedProducts } from "./m1Depth/omittedProducts";

export const m1DepthFamilies: readonly ReasoningFamily[] = [
  coprimeGap,
  crossedDivisors,
  neighbourSigns,
  omittedProducts,
];

export const m1DepthAnchors: Readonly<Record<string, readonly string[]>> = {
  [coprimeGap.id]: ["m1-01-05-c5", "m1-01-05-c6"],
  [crossedDivisors.id]: ["m1-01-05-c6"],
  [neighbourSigns.id]: ["m1-02-04-c1", "m1-02-04-c4"],
  [omittedProducts.id]: ["m1-02-04-c4"],
};
