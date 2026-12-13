import type { ReasoningFamily } from "./types";
import { pairedInputs } from "./m2Inequalities/pairedInputs";
import { truthRanges } from "./m2Inequalities/truthRanges";
import { lostCounts } from "./m2Inequalities/lostCounts";
import { matchingRays } from "./m2Inequalities/matchingRays";
import { radioStop } from "./m2Inequalities/radioStop";
import { frameLengths } from "./m2Inequalities/frameLengths";

export const m2InequalitiesFamilies: readonly ReasoningFamily[] = [
  pairedInputs,
  truthRanges,
  lostCounts,
  matchingRays,
  radioStop,
  frameLengths,
];

export { m2InequalitiesAnchors } from "./concepts";
