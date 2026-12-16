import {
  modalScoreTransfer,
  varianceAfterScoreCap,
} from "./m3Spread/representativeCorrections";
import {
  minimaxGroupVariance,
  roundedVarianceFrequencies,
} from "./m3Spread/varianceConstraints";
import * as decemberEighthChords from "./stock/m3DecemberEighthChords";
import * as decemberEighthTangents from "./stock/m3DecemberEighthTangents";
import * as decemberEleventhHighAngles from "./stock/m3DecemberEleventhHighAngles";
import * as decemberEleventhMediumAngles from "./stock/m3DecemberEleventhMediumAngles";
import * as decemberNinthChords from "./stock/m3DecemberNinthChords";
import * as decemberNinthTangents from "./stock/m3DecemberNinthTangents";
import * as decemberTenthChords from "./stock/m3DecemberTenthChords";
import * as decemberTenthTangents from "./stock/m3DecemberTenthTangents";
import * as decemberTwelfthHighCyclic from "./stock/m3DecemberTwelfthHighCyclic";
import * as decemberTwelfthMediumCyclic from "./stock/m3DecemberTwelfthMediumCyclic";
import * as decemberSeventhChords from "./stock/m3DecemberSeventhChords";
import * as decemberSeventhTangents from "./stock/m3DecemberSeventhTangents";
import * as decemberAlgebra from "./stock/m3DecemberAlgebra";
import * as decemberGeometry from "./stock/m3DecemberGeometry";
import * as decemberSecondCircles from "./stock/m3DecemberSecondCircles";
import * as decemberSecondGraphs from "./stock/m3DecemberSecondGraphs";
import * as decemberSecondTrig from "./stock/m3DecemberSecondTrig";
import * as decemberSixthCircles from "./stock/m3DecemberSixthCircles";
import * as decemberSixthTrig from "./stock/m3DecemberSixthTrig";
import * as decemberThirdCircles from "./stock/m3DecemberThirdCircles";
import * as decemberThirdExtrema from "./stock/m3DecemberThirdExtrema";
import * as decemberThirdTrig from "./stock/m3DecemberThirdTrig";
import * as decemberFifthCircles from "./stock/m3DecemberFifthCircles";
import * as decemberFifthGraphs from "./stock/m3DecemberFifthGraphs";
import * as decemberFifthTrig from "./stock/m3DecemberFifthTrig";
import * as decemberFourthCircles from "./stock/m3DecemberFourthCircles";
import * as decemberFourthTrig from "./stock/m3DecemberFourthTrig";

export { m3CyclicFamilies } from "./m3Cyclic";
export { m3IntervalsFamilies } from "./m3Intervals";
export { m3RealsFamilies } from "./m3Reals";
export { m3RadicalsFamilies } from "./m3Radicals";
export { m3RootsFamilies } from "./m3Roots";
export { m3ReachFamilies } from "./m3Reach";
export { m3RangeFamilies } from "./m3Range";
export { m3ScatterFamilies } from "./m3Scatter";
export { m3LayersFamilies } from "./m3Layers";
export { m3MediumFamilies } from "./m3Medium";
export { m3DepthFamilies } from "./m3Depth";
export { challengeFamilies } from "./challenge";
export { circleFamilies } from "./circle";
export { parabolaFamily } from "./parabola";
export { secantsFamily } from "./secants";
export { spreadFamily } from "./spread";
export { m3Foundations } from "./foundations/m3";
export { m3Lessons } from "./lessons/m3";
export { m3StandardLessons } from "./lessons/m3Standard";
export { m3LowerTangents } from "./m3LowerTangents";
export { m3LowerTrigValues } from "./m3LowerTrigValues";
export { m3LowerTrigMeaning } from "./m3LowerTrigMeaning";
export { m3BasicTrigMeaning } from "./m3BasicTrigMeaning";
export { m3BasicInscribedAngle } from "./m3BasicInscribedAngle";
export { m3BasicCircleTangent } from "./m3BasicCircleTangent";
export { m3BasicScatterplot } from "./m3BasicScatterplot";
export { m3BasicCenterSpread } from "./m3BasicCenterSpread";
export { m3BasicBoxplot } from "./m3BasicBoxplot";
export { m3BasicQuadraticGeneral } from "./m3BasicQuadraticGeneral";
export { m3BasicQuadraticApplications } from "./m3BasicQuadraticApplications";
export { m3LowerLessons } from "./lessons/m3Lower";
export { m3LowerSquareRoots } from "./m3LowerSquareRoots";
export { m3LowerRadicalCalculation } from "./m3LowerRadicalCalculation";
export { m3BasicQuadraticSolving } from "./m3BasicQuadraticSolving";
export { m3BasicQuadraticExtrema } from "./m3BasicQuadraticExtrema";
export { m3BasicCircleChords } from "./m3BasicCircleChords";
export { m3LowerQuadraticFormula } from "./m3LowerQuadraticFormula";
export { m3LowerFactorizationApplications } from "./m3LowerFactorizationApplications";
export { m3AccessLessons } from "./lessons/m3Access";
export { m3StockFamilies } from "./stock/m3";
export { m3FollowupStockFamilies } from "./stock/m3Followup";

export const m3DecemberStockFamilies = [
  decemberAlgebra.border,
  decemberAlgebra.reciprocal,
  decemberAlgebra.equalCards,
  decemberAlgebra.stretch,
  decemberAlgebra.meeting,
  decemberAlgebra.twoSums,
  decemberAlgebra.signs,
  decemberAlgebra.openWindow,
  decemberAlgebra.deviation,
  decemberGeometry.splitTriangle,
  decemberGeometry.smallAcute,
  decemberGeometry.roundedRamp,
  decemberGeometry.angleComparison,
  decemberGeometry.shadows,
  decemberGeometry.clearSight,
  decemberGeometry.equalChords,
  decemberGeometry.evenlySpaced,
  decemberGeometry.twoRadii,
  decemberGeometry.finiteCorner,
  decemberGeometry.arcJoint,
  decemberGeometry.acutePolygons,
];

export const m3DecemberSecondStockFamilies = [
  ...Object.values(decemberSecondGraphs),
  ...Object.values(decemberSecondTrig),
  ...Object.values(decemberSecondCircles),
];

export const m3DecemberThirdStockFamilies = [
  ...Object.values(decemberThirdExtrema),
  ...Object.values(decemberThirdTrig),
  ...Object.values(decemberThirdCircles),
];

export const m3DecemberFourthStockFamilies = [
  ...Object.values(decemberFourthTrig),
  ...Object.values(decemberFourthCircles),
];

export const m3DecemberFifthStockFamilies = [
  ...Object.values(decemberFifthTrig),
  ...Object.values(decemberFifthCircles),
  ...Object.values(decemberFifthGraphs),
];

export const m3DecemberSixthStockFamilies = [
  ...Object.values(decemberSixthTrig),
  ...Object.values(decemberSixthCircles),
];

export const m3DecemberSeventhStockFamilies = [
  ...Object.values(decemberSeventhChords),
  ...Object.values(decemberSeventhTangents),
];

export const m3DecemberEighthStockFamilies = [
  ...Object.values(decemberEighthChords),
  ...Object.values(decemberEighthTangents),
];

export const m3DecemberNinthStockFamilies = [
  ...Object.values(decemberNinthChords),
  ...Object.values(decemberNinthTangents),
];

export const m3DecemberTenthStockFamilies = [
  ...Object.values(decemberTenthChords),
  ...Object.values(decemberTenthTangents),
];

export const m3DecemberEleventhStockFamilies = [
  ...Object.values(decemberEleventhMediumAngles),
  ...Object.values(decemberEleventhHighAngles),
];

export const m3DecemberTwelfthStockFamilies = [
  ...Object.values(decemberTwelfthMediumCyclic),
  ...Object.values(decemberTwelfthHighCyclic),
];

export const m3SpreadFamilies = [
  modalScoreTransfer,
  varianceAfterScoreCap,
  roundedVarianceFrequencies,
  minimaxGroupVariance,
];
