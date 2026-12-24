/**
 * 공통수학2 HC20103 «선분의 내분점» — 10공수2-01-01.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { axisCrossing } from "./axis-crossing";
import { divideInPlane } from "./divide-in-plane";
import { divideOnLine } from "./divide-on-line";
import { endpointFromDivision } from "./endpoint-from-division";
import { lettersFromDivision } from "./letters-from-division";
import { ratioOfPoint } from "./ratio-of-point";

export const lesson: HighLessonSpecs = {
  lesson: "HC20103",
  specs: [
    divideOnLine,
    endpointFromDivision,
    divideInPlane,
    ratioOfPoint,
    axisCrossing,
    lettersFromDivision,
  ],
};
