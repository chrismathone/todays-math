/**
 * 공통수학2 HC20313 «무리함수(1)» — 10공수2-03-05.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";

import { selectInput } from "./selectInput";
import { imageIntegers } from "./imageIntegers";
import { axisShift } from "./axisShift";
import { undoMove } from "./undoMove";
import { readTwoPoints } from "./readTwoPoints";
import { threeQuadrants } from "./threeQuadrants";
import { cutRange } from "./cutRange";
import { latticeWindow } from "./latticeWindow";
export const lesson: HighLessonSpecs = {
  lesson: "HC20313",
  specs: [
    selectInput,
    imageIntegers,
    axisShift,
    undoMove,
    readTwoPoints,
    threeQuadrants,
    cutRange,
    latticeWindow,
  ],
};
