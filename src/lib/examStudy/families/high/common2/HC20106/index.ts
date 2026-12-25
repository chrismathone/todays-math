/**
 * 공통수학2 HC20106 «두 직선의 교점을 지나는 직선의 방정식» — 10공수2-01-02.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md · 설계: docs/planning/tracks/reports/high-common2-hc20106-design-20261225.md
 */
import type { HighLessonSpecs } from "../../spec";
import { axesQuadArea } from "./axes-quad-area";
import { concurrentLetter } from "./concurrent-letter";
import { concurrentProof } from "./concurrent-proof";
import { firstQuadrantMeet } from "./first-quadrant-meet";
import { fixedPoint } from "./fixed-point";
import { fixedPointBisect } from "./fixed-point-bisect";
import { fixedPointLetter } from "./fixed-point-letter";
import { fixedPointProof } from "./fixed-point-proof";
import { meetPointIntercept } from "./meet-point-intercept";
import { kSlopeProof } from "./k-slope-proof";
import { kSegmentRange } from "./k-segment-range";
import { kLineStatements } from "./k-line-statements";
import { meetAxisArea } from "./meet-axis-area";
import { meetPointLine } from "./meet-point-line";
import { meetSlopeIntercept } from "./meet-slope-intercept";
import { segmentInterceptRange } from "./segment-intercept-range";
import { segmentSlopeRange } from "./segment-slope-range";
import { segmentSlopeSplit } from "./segment-slope-split";
import { threeLineCentroid } from "./three-line-centroid";
import { unreachableSlope } from "./unreachable-slope";
import { unrepresentable } from "./unrepresentable";

export const lesson: HighLessonSpecs = {
  lesson: "HC20106",
  specs: [
    meetPointIntercept,
    meetSlopeIntercept,
    meetPointLine,
    fixedPoint,
    fixedPointProof,
    concurrentLetter,
    unrepresentable,
    unreachableSlope,
    fixedPointLetter,
    segmentSlopeRange,
    fixedPointBisect,
    concurrentProof,
    meetAxisArea,
    threeLineCentroid,
    axesQuadArea,
    segmentSlopeSplit,
    firstQuadrantMeet,
    segmentInterceptRange,
    kLineStatements,
    kSegmentRange,
    kSlopeProof,
  ],
};
