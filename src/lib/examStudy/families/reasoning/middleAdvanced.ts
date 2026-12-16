// Keep growing written-response batches separate from the legacy catalogs.
import { coefficientProducts } from "./m2Phase2Written/coefficientProducts";
import { naturalSolutionCounts } from "./m2Phase2Written/naturalSolutionCounts";
import { horizontalTriangleArea } from "./m2Phase2Written/horizontalTriangleArea";
import { segmentCrossings } from "./m2Phase2Written/segmentCrossings";
import { balancedGraphTravel } from "./m2Phase2Written/balancedGraphTravel";
import { referenceSlopeSigns } from "./m2Phase2Written/referenceSlopeSigns";
import { axisAreaBalance } from "./m2Phase2Written/axisAreaBalance";
import { exteriorAngleChain } from "./m2Phase2Written/exteriorAngleChain";

export { m1WrittenPhase2Families } from "./m1WrittenPhase2";
export { m1WrittenPhase2NextFamilies } from "./m1WrittenPhase2Next";

export const m2Phase2WrittenFamilies = [
  coefficientProducts,
  naturalSolutionCounts,
  horizontalTriangleArea,
  segmentCrossings,
  balancedGraphTravel,
  referenceSlopeSigns,
  axisAreaBalance,
  exteriorAngleChain,
];
