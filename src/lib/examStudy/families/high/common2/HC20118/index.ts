/**
 * 공통수학2 HC20118 «평행이동» — 10공수2-01-06.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { circleLine } from "./circleLine";
import { circleMove } from "./circleMove";
import { lineMove } from "./lineMove";
import { lineTangent } from "./lineTangent";
import { moveWritten } from "./moveWritten";
import { onFigure } from "./onFigure";
import { overlapMove } from "./overlapMove";
import { parabolaMove } from "./parabolaMove";
import { pointMove } from "./pointMove";
import { twoConditions } from "./twoConditions";

export const lesson: HighLessonSpecs = {
  lesson: "HC20118",
  specs: [
    pointMove,
    onFigure,
    lineMove,
    circleMove,
    parabolaMove,
    overlapMove,
    circleLine,
    lineTangent,
    moveWritten,
    twoConditions,
  ],
};
