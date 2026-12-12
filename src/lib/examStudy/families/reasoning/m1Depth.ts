import type { ReasoningFamily } from "./types";
import { coprimeGap } from "./m1Depth/coprimeGap";
import { crossedDivisors } from "./m1Depth/crossedDivisors";
import { remainderGaps } from "./m1Depth/remainderGaps";
import { neighbourSigns } from "./m1Depth/neighbourSigns";
import { omittedProducts } from "./m1Depth/omittedProducts";
import { quotientLoop } from "./m1Depth/quotientLoop";
import { constantBlocks } from "./m1Depth/constantBlocks";
import { sumChain } from "./m1Depth/sumChain";
import { missingColumns } from "./m1Depth/missingColumns";
import { machineOrder } from "./m1Depth/machineOrder";

export const m1DepthFamilies: readonly ReasoningFamily[] = [
  coprimeGap,
  crossedDivisors,
  remainderGaps,
  neighbourSigns,
  omittedProducts,
  quotientLoop,
  constantBlocks,
  sumChain,
  missingColumns,
  machineOrder,
];

export { m1DepthAnchors } from "./concepts";
