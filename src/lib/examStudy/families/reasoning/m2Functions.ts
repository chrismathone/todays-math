import type { ReasoningFamily } from "./types";
import { repeatedInputs } from "./m2Functions/repeatedInputs";
import { linearTest } from "./m2Functions/linearTest";
import { lostIntercept } from "./m2Functions/lostIntercept";
import { alternatingIntercepts } from "./m2Functions/alternatingIntercepts";
import { coordinateCards } from "./m2Functions/coordinateCards";
import { slopeRanges } from "./m2Functions/slopeRanges";

export const m2FunctionsFamilies: readonly ReasoningFamily[] = [
  repeatedInputs,
  linearTest,
  lostIntercept,
  alternatingIntercepts,
  coordinateCards,
  slopeRanges,
];

export { m2FunctionsAnchors } from "./concepts";
