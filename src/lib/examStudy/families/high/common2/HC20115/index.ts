/**
 * 공통수학2 HC20115 «원과 직선의 위치 관계» — 10공수2-01-05.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { rangeCount } from "./rangeCount";
import { rangeSlope } from "./rangeSlope";
import { tangentValue } from "./tangentValue";
import { chordCut } from "./chordCut";
import { chordGiven } from "./chordGiven";
import { pointFar } from "./pointFar";
import { meetCircle } from "./meetCircle";
import { rangeWritten } from "./rangeWritten";
import { pointCount } from "./pointCount";
import { areaWritten } from "./areaWritten";
import { areaMax } from "./areaMax";
import { whichLine } from "./whichLine";

export const lesson: HighLessonSpecs = {
  lesson: "HC20115",
  specs: [
    whichLine,
    rangeCount,
    rangeSlope,
    tangentValue,
    chordCut,
    chordGiven,
    pointFar,
    meetCircle,
    rangeWritten,
    pointCount,
    areaWritten,
    areaMax,
  ],
};
