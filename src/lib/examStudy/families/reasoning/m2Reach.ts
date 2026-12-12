import type { ReasoningFamily } from "./types";
import { differentPrices } from "./m2Reach/differentPrices";
import { imageRange } from "./m2Reach/imageRange";
import { recordedMean } from "./m2Reach/recordedMean";
import { universal } from "./m2Reach/universal";

export const m2ReachFamilies: readonly ReasoningFamily[] = [
  imageRange,
  universal,
  recordedMean,
  differentPrices,
];

export const m2ReachAnchors: Readonly<Record<string, readonly string[]>> = {
  [imageRange.id]: ["m2-02-01-c9", "m2-02-01-c10"],
  [universal.id]: ["m2-02-01-c9", "m2-02-01-c10"],
  [recordedMean.id]: ["m2-02-04-c2", "m2-02-04-c3"],
  [differentPrices.id]: ["m2-02-04-c3", "m2-02-04-c5"],
};
