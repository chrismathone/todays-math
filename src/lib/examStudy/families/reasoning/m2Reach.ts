import type { ReasoningFamily } from "./types";
import { alloys } from "./m2Reach/alloys";
import { bottles } from "./m2Reach/bottles";
import { differentPrices } from "./m2Reach/differentPrices";
import { equalMagnitudes } from "./m2Reach/equalMagnitudes";
import { equationCards } from "./m2Reach/equationCards";
import { exceptionalValues } from "./m2Reach/exceptionalValues";
import { exchange } from "./m2Reach/exchange";
import { imageRange } from "./m2Reach/imageRange";
import { order } from "./m2Reach/order";
import { reciprocals } from "./m2Reach/reciprocals";
import { recordedMean } from "./m2Reach/recordedMean";
import { universal } from "./m2Reach/universal";

export const m2ReachFamilies: readonly ReasoningFamily[] = [
  imageRange,
  universal,
  recordedMean,
  differentPrices,
  exchange,
  order,
  equalMagnitudes,
  reciprocals,
  equationCards,
  exceptionalValues,
  alloys,
  bottles,
];

export { m2ReachAnchors } from "./concepts";
