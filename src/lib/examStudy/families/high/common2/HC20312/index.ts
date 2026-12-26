/**
 * 공통수학2 HC20312 «무리식» — 10공수2-03-05.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";

import { radicalInputs } from "./radicalInputs";
import { squareSigns } from "./squareSigns";
import { nestedDomain } from "./nestedDomain";
import { radicalCancel } from "./radicalCancel";
import { conjugateTerms } from "./conjugateTerms";
import { squareBounds } from "./squareBounds";
import { radicalPair } from "./radicalPair";
import { radicalIdentity } from "./radicalIdentity";
export const lesson: HighLessonSpecs = {
  lesson: "HC20312",
  specs: [
    radicalInputs,
    squareSigns,
    nestedDomain,
    radicalCancel,
    conjugateTerms,
    squareBounds,
    radicalPair,
    radicalIdentity,
  ],
};
