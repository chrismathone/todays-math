/**
 * 공통수학2 HC20205 «여집합과 차집합» — 10공수2-02-03.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { complementRoster } from "./complement-roster";
import { clippedComplementSize } from "./clipped-complement-size";
import { complementByPairing } from "./complement-by-pairing";
import { complementCapEmptyInterval } from "./complement-cap-empty-interval";
import { complementIntervalSubset } from "./complement-interval-subset";
import { complementLettersCases } from "./complement-letters-cases";
import { complementPairRuleCount } from "./complement-pair-rule-count";
import { complementUnionCases } from "./complement-union-cases";
import { complementDifferenceExplain } from "./complement-difference-explain";
import { complementGivenLetter } from "./complement-given-letter";
import { complementIntervalCount } from "./complement-interval-count";
import { complementSum } from "./complement-sum";
import { differenceEmptyLetters } from "./difference-empty-letters";
import { differenceGivenLetter } from "./difference-given-letter";
import { differenceLettersCases } from "./difference-letters-cases";
import { differenceEqualsAInterval } from "./difference-equals-a-interval";
import { differenceFixedSize } from "./difference-fixed-size";
import { differenceTwoConditions } from "./difference-two-conditions";
import { differenceRoster } from "./difference-roster";
import { fixedExcludedCountExplain } from "./fixed-excluded-count-explain";
import { insideDifferenceCount } from "./inside-difference-count";
import { recoverFromRegions } from "./recover-from-regions";
import { sameSetExpression } from "./same-set-expression";
import { vennRegionSum } from "./venn-region-sum";
import { equivalentConditions } from "./equivalent-conditions";
import { outsideBSize } from "./outside-b-size";
import { pairsDifferenceCount } from "./pairs-difference-count";
import { threeSetConditions } from "./three-set-conditions";
import { vennShadeThree } from "./venn-shade-three";
import { vennShadeTwo } from "./venn-shade-two";

export const lesson: HighLessonSpecs = {
  lesson: "HC20205",
  specs: [complementRoster, differenceRoster, complementSum, vennRegionSum, complementDifferenceExplain, sameSetExpression, vennShadeTwo, complementIntervalCount, differenceGivenLetter, complementGivenLetter, differenceEmptyLetters, differenceEqualsAInterval, fixedExcludedCountExplain, insideDifferenceCount, recoverFromRegions, complementCapEmptyInterval, differenceLettersCases, complementByPairing, vennShadeThree, differenceFixedSize, complementLettersCases, clippedComplementSize, outsideBSize, equivalentConditions, complementIntervalSubset, differenceTwoConditions, complementPairRuleCount, pairsDifferenceCount, complementUnionCases, threeSetConditions],
};
