import type { ReasoningFamily } from "./types";
import { coprimeGap } from "./m1Depth/coprimeGap";
import { crossedDivisors } from "./m1Depth/crossedDivisors";
import { neighbourSigns } from "./m1Depth/neighbourSigns";
import { omittedProducts } from "./m1Depth/omittedProducts";
import { constantBlocks } from "./m1Depth/constantBlocks";
import { sumChain } from "./m1Depth/sumChain";
import { machineOrder } from "./m1Depth/machineOrder";
import { missingColumns } from "./m1Depth/missingColumns";

export const m1DepthFamilies: readonly ReasoningFamily[] = [
  coprimeGap,
  crossedDivisors,
  neighbourSigns,
  omittedProducts,
  constantBlocks,
  sumChain,
  missingColumns,
  machineOrder,
];

export const m1DepthAnchors: Readonly<Record<string, readonly string[]>> = {
  [coprimeGap.id]: ["m1-01-05-c5", "m1-01-05-c6"],
  [crossedDivisors.id]: ["m1-01-05-c6"],
  [neighbourSigns.id]: ["m1-02-04-c1", "m1-02-04-c4"],
  [omittedProducts.id]: ["m1-02-04-c4"],
  [constantBlocks.id]: ["m1-03-03-c2", "m1-03-03-c6"],
  [sumChain.id]: ["m1-03-03-c6", "m1-03-03-c5"],
  [missingColumns.id]: ["m1-04-05-c7", "m1-04-05-c3"],
  [machineOrder.id]: ["m1-04-05-c7", "m1-04-05-c3"],
};
