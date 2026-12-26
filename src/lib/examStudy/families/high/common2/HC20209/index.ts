/**
 * 공통수학2 HC20209 «명제와 조건» — 10공수2-02-04.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { negateComponent } from "./negate-component";
import { orderedNegation } from "./ordered-negation";
import { restoreCut } from "./restore-cut";
import { oneTrue } from "./one-true";
import { negatedLink } from "./negated-link";
import { closedStatement } from "./closed-statement";

export const lesson: HighLessonSpecs = {
  lesson: "HC20209",
  specs: [
    closedStatement,
    negatedLink,
    oneTrue,
    restoreCut,
    orderedNegation,
    negateComponent,
  ],
};
