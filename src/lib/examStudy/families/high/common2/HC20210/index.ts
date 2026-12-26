/**
 * 공통수학2 HC20210 «명제 p→q» — 10공수2-02-04.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { witnessProof } from "./witness-proof";
import { movingPremise } from "./moving-premise";
import { brokenIntegers } from "./broken-integers";
import { rootException } from "./root-exception";
import { factorWitness } from "./factor-witness";

export const lesson: HighLessonSpecs = {
  lesson: "HC20210",
  specs: [
    factorWitness,
    rootException,
    brokenIntegers,
    movingPremise,
    witnessProof,
  ],
};
