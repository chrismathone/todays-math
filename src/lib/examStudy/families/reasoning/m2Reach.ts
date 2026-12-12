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

export const m2ReachAnchors: Readonly<Record<string, readonly string[]>> = {
  [imageRange.id]: ["m2-02-01-c9", "m2-02-01-c10"],
  [universal.id]: ["m2-02-01-c9", "m2-02-01-c10"],
  [recordedMean.id]: ["m2-02-04-c2", "m2-02-04-c3"],
  [differentPrices.id]: ["m2-02-04-c3", "m2-02-04-c5"],
  [exchange.id]: ["m2-02-07-c1", "m2-02-07-c5"],
  [order.id]: ["m2-02-07-c1", "m2-02-07-c4"],
  [equalMagnitudes.id]: ["m2-03-03-c5"],
  [reciprocals.id]: ["m2-03-03-c5", "m2-03-03-c4"],
  [equationCards.id]: ["m2-03-05-c2", "m2-03-05-c3"],
  [exceptionalValues.id]: ["m2-03-05-c2", "m2-03-05-c3"],
  [alloys.id]: ["m2-03-09-c3", "m2-03-09-c5"],
  [bottles.id]: ["m2-03-09-c2", "m2-03-09-c3"],
};
