/**
 * 공통수학2 HC20304 «합성함수(1)» — 10공수2-03-02.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";

import { orderDiff } from "./orderDiff";
import { pieceCoefficient } from "./pieceCoefficient";
import { tableSum } from "./tableSum";
import { equalComposites } from "./equalComposites";
import { mixedValues } from "./mixedValues";
import { reassociate } from "./reassociate";
import { fitDomain } from "./fitDomain";
import { fillTable } from "./fillTable";
import { commutingCount } from "./commutingCount";
import { identityPair } from "./identityPair";
import { commonPoint } from "./commonPoint";
import { readGraph } from "./readGraph";
export const lesson: HighLessonSpecs = {
  lesson: "HC20304",
  specs: [
    orderDiff,
    pieceCoefficient,
    tableSum,
    equalComposites,
    mixedValues,
    reassociate,
    fitDomain,
    fillTable,
    commutingCount,
    identityPair,
    commonPoint,
    readGraph,
  ],
};
