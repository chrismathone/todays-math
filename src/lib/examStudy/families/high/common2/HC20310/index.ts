/**
 * 공통수학2 HC20310 «유리함수(1)» — 10공수2-03-04.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";

import { normalForm } from "./normalForm";
import { missingInput } from "./missingInput";
import { givenRange } from "./givenRange";
import { locateBranch } from "./locateBranch";
import { onePoint } from "./onePoint";
import { twoPoints } from "./twoPoints";
import { compareValues } from "./compareValues";
import { quadrants } from "./quadrants";
import { symmetricPair } from "./symmetricPair";
import { lattice } from "./lattice";
import { asymptoteBox } from "./asymptoteBox";
import { sameBranch } from "./sameBranch";
import { coefficientView } from "./coefficient-view";
import { heightExceptions } from "./height-exceptions";

export const lesson: HighLessonSpecs = {
  lesson: "HC20310",
  specs: [
    normalForm,
    missingInput,
    givenRange,
    locateBranch,
    onePoint,
    twoPoints,
    compareValues,
    quadrants,
    symmetricPair,
    lattice,
    asymptoteBox,
    sameBranch,
    coefficientView,
    heightExceptions,
  ],
};
