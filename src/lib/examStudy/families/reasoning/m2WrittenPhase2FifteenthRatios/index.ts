import { centroidEqualAreas } from "./centroid";
import { equalPerimeterSpread, volumeBundleCandidates } from "./measures";
import { midpointPerimeterCandidates, midpointProjections } from "./midpoints";

export const m2WrittenPhase2FifteenthRatiosFamilies = [
  midpointProjections,
  midpointPerimeterCandidates,
  centroidEqualAreas,
  equalPerimeterSpread,
  volumeBundleCandidates,
] as const;
