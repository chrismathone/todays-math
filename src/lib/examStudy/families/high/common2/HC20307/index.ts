/**
 * 공통수학2 HC20307 «역함수(2)» — 10공수2-03-03.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";

import { movedPoint } from "./movedPoint";
import { intercept } from "./intercept";
import { mutualPoints } from "./mutualPoints";
import { linePair } from "./linePair";
import { pairCount } from "./pairCount";
import { triangleRead } from "./triangleRead";
import { shiftOrder } from "./shiftOrder";
export const lesson: HighLessonSpecs = {
  lesson: "HC20307",
  specs: [
    movedPoint,
    intercept,
    mutualPoints,
    linePair,
    pairCount,
    triangleRead,
    shiftOrder,
  ],
};
