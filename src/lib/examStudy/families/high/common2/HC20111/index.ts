/**
 * 공통수학2 HC20111 «좌표축에 접하는 원의 방정식» — 10공수2-01-04.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { axisTangent } from "./axisTangent";
import { bothAxes } from "./bothAxes";
import { generalTangent } from "./generalTangent";
import { kBothAxes } from "./kBothAxes";
import { pointBoth } from "./pointBoth";
import { pointCenters } from "./pointCenters";
import { axisTwoPoints } from "./axisTwoPoints";
import { lineBothAxes } from "./lineBothAxes";
import { pointWritten } from "./pointWritten";
import { axisCut } from "./axisCut";
import { axisDistance } from "./axisDistance";
import { lineAxisWritten } from "./lineAxisWritten";
import { lineBothWritten } from "./lineBothWritten";

export const lesson: HighLessonSpecs = {
  lesson: "HC20111",
  specs: [
    axisTangent,
    bothAxes,
    generalTangent,
    kBothAxes,
    pointBoth,
    pointCenters,
    axisTwoPoints,
    lineBothAxes,
    pointWritten,
    axisCut,
    axisDistance,
    lineAxisWritten,
    lineBothWritten,
  ],
};
