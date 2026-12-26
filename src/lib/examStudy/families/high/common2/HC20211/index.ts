/**
 * 공통수학2 HC20211 «모든'이나 '어떤'을 포함한 명제» — 10공수2-02-04.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { truthCover } from "./truth-cover";
import { integerBound } from "./integer-bound";
import { windowMultiple } from "./window-multiple";
import { negateQuantity } from "./negate-quantity";
import { sharedProof } from "./shared-proof";

export const lesson: HighLessonSpecs = {
  lesson: "HC20211",
  specs: [
    sharedProof,
    negateQuantity,
    windowMultiple,
    integerBound,
    truthCover,
  ],
};
