/**
 * 공통수학2 HC20212 «명제의 역과 대우» — 10공수2-02-05.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { directionProof } from "./direction-proof";
import { contraConstant } from "./contra-constant";
import { reverseShift } from "./reverse-shift";
import { contraParts } from "./contra-parts";
import { reverseWitness } from "./reverse-witness";

export const lesson: HighLessonSpecs = {
  lesson: "HC20212",
  specs: [
    reverseWitness,
    contraParts,
    reverseShift,
    contraConstant,
    directionProof,
  ],
};
