/**
 * 공통수학2 HC20207 «배수의 집합의 연산, 대칭차집합» — 10공수2-02-03.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 🔴 성취기준의 직접 범위가 아니라 연 범위 안에서만 낸다(문항의 메타데이터에 남는다):
 *   대칭차집합은 성취기준에 이름이 없다. 연 범위(총괄 2026-12-24): 배수와 약수의 집합의 연산, 대칭차집합. 대칭차집합은 발문에서 기호의 뜻을 정의하고 쓴다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { capSubsetCount } from "./cap-subset-count";
import { divisorCapGcd } from "./divisor-cap-gcd";
import { divisorMultipleMix } from "./divisor-multiple-mix";
import { finiteThreeMultiples } from "./finite-three-multiples";
import { gcdLcmMixed } from "./gcd-lcm-mixed";
import { gcdLcmPairs } from "./gcd-lcm-pairs";
import { gcdPartnerCount } from "./gcd-partner-count";
import { lcmPartnerCount } from "./lcm-partner-count";
import { multipleCapLcm } from "./multiple-cap-lcm";
import { multipleOpsExplain } from "./multiple-ops-explain";
import { multipleSymdiffFinite } from "./multiple-symdiff-finite";
import { newOperationExplain } from "./new-operation-explain";
import { newOperationProperties } from "./new-operation-properties";
import { newOperationThree } from "./new-operation-three";
import { symdiffRoster } from "./symdiff-roster";
import { sandwichMultiple } from "./sandwich-multiple";
import { symdiffLetter } from "./symdiff-letter";
import { symdiffIntervalExplain } from "./symdiff-interval-explain";
import { symdiffLettersCases } from "./symdiff-letters-cases";
import { symdiffPairCount } from "./symdiff-pair-count";
import { symdiffShadeExpression } from "./symdiff-shade-expression";
import { symdiffSizeCount } from "./symdiff-size-count";
import { symdiffSubsetCount } from "./symdiff-subset-count";
import { symdiffTwoConditions } from "./symdiff-two-conditions";
import { symdiffUnionInterval } from "./symdiff-union-interval";
import { symdiffVennSum } from "./symdiff-venn-sum";
import { threeSymdiff } from "./three-symdiff";
import { threeSymdiffLetters } from "./three-symdiff-letters";
import { unionInMultiple } from "./union-in-multiple";

export const lesson: HighLessonSpecs = {
  lesson: "HC20207",
  specs: [
    multipleCapLcm,
    divisorCapGcd,
    symdiffRoster,
    symdiffVennSum,
    multipleOpsExplain,
    symdiffShadeExpression,
    capSubsetCount,
    unionInMultiple,
    divisorMultipleMix,
    symdiffLetter,
    symdiffUnionInterval,
    finiteThreeMultiples,
    newOperationExplain,
    lcmPartnerCount,
    gcdPartnerCount,
    sandwichMultiple,
    symdiffLettersCases,
    symdiffSubsetCount,
    threeSymdiff,
    symdiffTwoConditions,
    multipleSymdiffFinite,
    newOperationProperties,
    symdiffSizeCount,
    gcdLcmMixed,
    symdiffIntervalExplain,
    gcdLcmPairs,
    threeSymdiffLetters,
    newOperationThree,
    symdiffPairCount,
  ],
};
