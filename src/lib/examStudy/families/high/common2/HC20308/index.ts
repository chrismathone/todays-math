/**
 * 공통수학2 HC20308 «유리식(1)» — 10공수2-03-04.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";

import { validDivision } from "./validDivision";
import { cancelCoeff } from "./cancelCoeff";
import { absentLinear } from "./absentLinear";
import { integerQuotient } from "./integerQuotient";
import { absoluteCancel } from "./absoluteCancel";
import { noParameter } from "./noParameter";
export const lesson: HighLessonSpecs = {
  lesson: "HC20308",
  specs: [
    validDivision,
    cancelCoeff,
    absentLinear,
    integerQuotient,
    absoluteCancel,
    noParameter,
  ],
};
