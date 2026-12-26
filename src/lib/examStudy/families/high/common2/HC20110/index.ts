/**
 * 공통수학2 HC20110 «원의 방정식» — 10공수2-01-04.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 설계: docs/planning/tracks/reports/high-common2-hc20110-design-20261225.md
 */
import type { HighLessonSpecs } from "../../spec";
import { areaPoint } from "./areaPoint";
import { axisCenter } from "./axisCenter";
import { bisectLine } from "./bisectLine";
import { circleRange } from "./circleRange";
import { centerPoint } from "./centerPoint";
import { diameterEnds } from "./diameterEnds";
import { generalCenter } from "./generalCenter";
import { lineCenter } from "./lineCenter";
import { minDistanceWritten } from "./minDistanceWritten";
import { pointDistance } from "./pointDistance";
import { radiusExtreme } from "./radiusExtreme";
import { rangeMaxWritten } from "./rangeMaxWritten";
import { sumSquares } from "./sumSquares";
import { threePoints } from "./threePoints";
import { threeWritten } from "./threeWritten";
import { standardCenter } from "./standardCenter";

export const lesson: HighLessonSpecs = {
  lesson: "HC20110",
  specs: [
    generalCenter,
    standardCenter,
    centerPoint,
    diameterEnds,
    circleRange,
    radiusExtreme,
    threePoints,
    axisCenter,
    lineCenter,
    bisectLine,
    pointDistance,
    rangeMaxWritten,
    areaPoint,
    sumSquares,
    threeWritten,
    minDistanceWritten,
  ],
};
