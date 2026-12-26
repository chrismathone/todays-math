/**
 * 공통수학2 HC20119 «대칭이동» — 10공수2-01-07.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { circleFlip } from "./circleFlip";
import { lineAndFigure } from "./lineAndFigure";
import { lineFlip } from "./lineFlip";
import { parabolaFlip } from "./parabolaFlip";
import { pointFlip } from "./pointFlip";
import { pointOn } from "./pointOn";
import { seqMove } from "./seqMove";
import { twinCircles } from "./twinCircles";
import { flipWritten } from "./flipWritten";
import { shortPath } from "./shortPath";

export const lesson: HighLessonSpecs = {
  lesson: "HC20119",
  specs: [
    pointFlip,
    pointOn,
    lineFlip,
    circleFlip,
    parabolaFlip,
    seqMove,
    lineAndFigure,
    twinCircles,
    flipWritten,
    shortPath,
  ],
};
