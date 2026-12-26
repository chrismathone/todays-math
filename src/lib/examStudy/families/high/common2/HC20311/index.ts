/**
 * 공통수학2 HC20311 «유리함수(2)» — 10공수2-03-04.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";

import { intervalEdges } from "./intervalEdges";
import { intervalRecover } from "./intervalRecover";
import { slantedLine } from "./slantedLine";
import { sharedPoints, sharedDenominator } from "./sharedPoints";
import { inverseInputs } from "./inverseInputs";
import { compositionHoles } from "./compositionHoles";
import { wholeInterval } from "./wholeInterval";
import { branchRoots } from "./branchRoots";
export const lesson: HighLessonSpecs = {
  lesson: "HC20311",
  specs: [
    intervalEdges,
    intervalRecover,
    slantedLine,
    sharedPoints,
    inverseInputs,
    compositionHoles,
    wholeInterval,
    branchRoots,
    sharedDenominator,
  ],
};
