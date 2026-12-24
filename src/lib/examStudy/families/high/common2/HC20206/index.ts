/**
 * 공통수학2 HC20206 «집합의 연산 법칙» — 10공수2-02-03.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 * 설계: docs/planning/tracks/reports/high-common2-hc20206-design-20261225.md — 집합의 원소를 다 주지 않고, 식을 정리해야
 * 모르는 집합이 지워지거나 주어진 것으로 바뀌는 꼴만 둔다. 공개한 뒤에는 새 유형을 끝에만 더한다.
 */
import type { HighLessonSpecs } from "../../spec";
import { deMorganCount } from "./de-morgan-count";
import { deMorganExplain } from "./de-morgan-explain";
import { countXAbsorb } from "./count-x-absorb";
import { countXSize } from "./count-x-size";
import { countXTwoConditions, countXTwoCount } from "./count-x-two-conditions";
import { deMorganIntervalParam } from "./de-morgan-interval-param";
import { hiddenRelationLetter } from "./hidden-relation-letter";
import { recoverByDeMorgan } from "./recover-by-de-morgan";
import { intervalInclusionByLaw } from "./interval-inclusion-by-law";
import { threeSetKnownSum } from "./three-set-known-sum";
import { letterByLawExplain } from "./letter-by-law-explain";
import { lawLetterCases } from "./law-letter-cases";
import { hiddenRelationPick } from "./hidden-relation-pick";
import { identityStatements } from "./identity-statements";
import { lawAtStep } from "./law-at-step";
import { pairsByLaw } from "./pairs-by-law";
import { pairsLawSize } from "./pairs-law-size";
import { sameSetPick } from "./same-set-pick";
import { simplifyGivenPartSum } from "./simplify-given-part-sum";
import { simplifyKnownSum } from "./simplify-known-sum";
import { simplifyTwoPick } from "./simplify-two-pick";

export const lesson: HighLessonSpecs = {
  lesson: "HC20206",
  specs: [
    simplifyTwoPick,
    deMorganCount,
    simplifyKnownSum,
    sameSetPick,
    countXAbsorb,
    deMorganIntervalParam,
    deMorganExplain,
    lawAtStep,
    hiddenRelationPick,
    countXTwoConditions,
    countXSize,
    identityStatements,
    pairsByLaw,
    pairsLawSize,
    hiddenRelationLetter,
    recoverByDeMorgan,
    intervalInclusionByLaw,
    threeSetKnownSum,
    letterByLawExplain,
    lawLetterCases,
    countXTwoCount,
    simplifyGivenPartSum,
  ],
};
