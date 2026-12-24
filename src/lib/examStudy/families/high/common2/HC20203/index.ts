/**
 * 공통수학2 HC20203 «집합 사이의 포함관계» — 10공수2-02-02.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 * 설계: HC20201 ~ 20204 유형 설계(2026-12-24) 5절. 묶음 S 는 더해지는 판단으로 S1(고정 원소) · S2(조합) · S3(경우
 * 나누기)로 나누어 센다. 합집합 · 교집합(HC20204)과 여집합 · 차집합은 쓰지 않는다.
 * 공개한 뒤에는 새 유형을 끝에만 더한다.
 */
import type { HighLessonSpecs } from "../../spec";
import { absIntervalSubset } from "./abs-interval-subset";
import { atLeastOneExplain } from "./at-least-one-explain";
import { closureSubsetsCount } from "./closure-subsets-count";
import { containsOneOrTwo } from "./contains-one-or-two";
import { countSubsets } from "./count-subsets";
import { elementOrSubset } from "./element-or-subset";
import { elementSubsetCount } from "./element-subset-count";
import { equalSolutionSets } from "./equal-solution-sets";
import { equalSetsCases } from "./equal-sets-cases";
import { equalSetsLetters } from "./equal-sets-letters";
import { includeExcludeExplain } from "./include-exclude-explain";
import { inclusionChain } from "./inclusion-chain";
import { intervalSubset } from "./interval-subset";
import { intervalSubsetCases } from "./interval-subset-cases";
import { minMaxSubsets } from "./min-max-subsets";
import { nestedPairsCount } from "./nested-pairs-count";
import { properSubsetLetters } from "./proper-subset-letters";
import { rootsInIntervalSubset } from "./roots-in-interval-subset";
import { rootsSubsetOfPair } from "./roots-subset-of-pair";
import { sandwichCount } from "./sandwich-count";
import { sandwichWithSize } from "./sandwich-with-size";
import { subsetLetter } from "./subset-letter";
import { subsetsEvenSum } from "./subsets-even-sum";
import { subsetsOfSize } from "./subsets-of-size";
import { subsetsSumMod } from "./subsets-sum-mod";
import { sumOfSubsetSums } from "./sum-of-subset-sums";
import { twoSidedInterval } from "./two-sided-interval";
import { vennNested } from "./venn-nested";

export const lesson: HighLessonSpecs = {
  lesson: "HC20203",
  specs: [
    // 기본 · 응용
    elementOrSubset,
    countSubsets,
    includeExcludeExplain,
    sandwichCount,
    intervalSubset,
    subsetsOfSize,
    atLeastOneExplain,
    equalSetsLetters,
    subsetLetter,
    vennNested,
    inclusionChain,
    properSubsetLetters,
    // 심화
    intervalSubsetCases,
    sumOfSubsetSums,
    containsOneOrTwo,
    rootsSubsetOfPair,
    minMaxSubsets,
    sandwichWithSize,
    equalSetsCases,
    elementSubsetCount,
    closureSubsetsCount,
    nestedPairsCount,
    subsetsEvenSum,
    subsetsSumMod,
    rootsInIntervalSubset,
    absIntervalSubset,
    twoSidedInterval,
    equalSolutionSets,
  ],
};
