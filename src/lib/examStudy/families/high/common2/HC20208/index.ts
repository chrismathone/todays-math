/**
 * 공통수학2 HC20208 «유한집합의 원소의 개수» — 10공수2-02-03.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { tripleRange } from "./triple-range";
import { exclusiveRange } from "./exclusive-range";
import { restrictedOverlap } from "./restricted-overlap";
import { crossBoundary } from "./cross-boundary";
import { exactMembership } from "./exact-membership";
import { movingCells } from "./moving-cells";
import { surveyRatio } from "./survey-ratio";
import { oppositeCell } from "./opposite-cell";
import { recoverOverlap } from "./recover-overlap";

export const lesson: HighLessonSpecs = {
  lesson: "HC20208",
  specs: [
    recoverOverlap,
    oppositeCell,
    surveyRatio,
    movingCells,
    exactMembership,
    crossBoundary,
    restrictedOverlap,
    exclusiveRange,
    tripleRange,
  ],
};
