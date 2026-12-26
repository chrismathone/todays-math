/**
 * 공통수학2 HC20306 «역함수(1)» — 10공수2-03-03.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";

import { twoLookups } from "./twoLookups";
import { missingOutputs } from "./missingOutputs";
import { inverseInterval } from "./inverseInterval";
import { quadraticSide } from "./quadraticSide";
import { tableOrder } from "./tableOrder";
import { cancelMiddle } from "./cancelMiddle";
import { joinImage } from "./joinImage";
import { countPair } from "./countPair";
export const lesson: HighLessonSpecs = {
  lesson: "HC20306",
  specs: [
    twoLookups,
    missingOutputs,
    inverseInterval,
    quadraticSide,
    tableOrder,
    cancelMiddle,
    joinImage,
    countPair,
  ],
};
