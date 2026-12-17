import { equalBisectorShares, exteriorBisectorPerimeters } from "./bisectors";
import { complementaryWidths, parallelAtEitherSide } from "./parallel";
import { alternatingFeet, splitPerimeters } from "./similarity";
import type { ReasoningFamily } from "../types";

export const m2WrittenPhase2ThirteenthSimilarityFamilies: readonly ReasoningFamily[] =
  [
    splitPerimeters,
    alternatingFeet,
    parallelAtEitherSide,
    complementaryWidths,
    equalBisectorShares,
    exteriorBisectorPerimeters,
  ];
