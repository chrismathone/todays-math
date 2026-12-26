/**
 * 공통수학2 HC20314 «무리함수(2)» — 10공수2-03-05.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";

import { inverseWindow } from "./inverseWindow";
import { splitInverse } from "./splitInverse";
import { inputOrder } from "./inputOrder";
import { preimageChain } from "./preimageChain";
import { rotatingLine } from "./rotatingLine";
import { decreasingMirror } from "./decreasingMirror";
import { segmentCrossing } from "./segmentCrossing";
import { inverseCurveMeeting } from "./inverseCurveMeeting";
export const lesson: HighLessonSpecs = {
  lesson: "HC20314",
  specs: [
    inverseWindow,
    splitInverse,
    inputOrder,
    preimageChain,
    rotatingLine,
    decreasingMirror,
    segmentCrossing,
    inverseCurveMeeting,
  ],
};
