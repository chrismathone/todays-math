/**
 * 공통수학2 HC20202 «원소의 개수에 따른 집합의 분류» — 10공수2-02-01.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 * 설계: docs/planning/tracks/reports/high-common2-design-20201-20204.md 4절(차례 B1 … T6).
 */
import type { HighLessonSpecs, HighSpec } from "../../spec";
import { absQuadraticCount } from "./abs-quadratic-count";
import { absEquationCounts, absEquationCountsLow } from "./abs-equation-counts";
import { absSumClassify } from "./abs-sum-classify";
import { equalCountsTwoQuadratics } from "./equal-counts-two-quadratics";
import { latticeDiamondCount } from "./lattice-diamond-count";
import { powerRemainderSet } from "./power-remainder-set";
import { finiteByLeadingCoefficient } from "./finite-by-leading-coefficient";
import { countOfTwoQuadratics } from "./count-of-two-quadratics";
import { indeterminatePairsCount } from "./indeterminate-pairs-count";
import { inequalitySetCount } from "./inequality-set-count";
import { letterDedupTwo } from "./letter-dedup-two";
import { orderedPairsRecover } from "./ordered-pairs-recover";
import { systemIntegerCount } from "./system-integer-count";
import { twoIndexEvenPowers, twoIndexPowers } from "./two-index-powers";
import { boundedButInfinite } from "./bounded-but-infinite";
import { sumsetCountLetter } from "./sumset-count-letter";
import { countArithmeticRange } from "./count-arithmetic-range";
import { countLetterDedup } from "./count-letter-dedup";
import { countToRange } from "./count-to-range";
import { divisorCountEquals } from "./divisor-count-equals";
import { emptyLinearParam } from "./empty-linear-param";
import { countOrderedPairs } from "./count-ordered-pairs";
import { countTwoRemainders } from "./count-two-remainders";
import { sumOfCountsByDiscriminant } from "./sum-of-counts-by-discriminant";
import { countDifferenceExplain } from "./count-difference-explain";
import { countOperationSet } from "./count-operation-set";
import { finiteByCoefficient } from "./finite-by-coefficient";
import { vennCount } from "./venn-count";
import { countFromCondition } from "./count-from-condition";
import { countTraps } from "./count-traps";
import { finiteInfiniteEmpty } from "./finite-infinite-empty";

export const lesson: HighLessonSpecs = {
  lesson: "HC20202",
  specs: [
    finiteInfiniteEmpty,
    countTraps,
    countFromCondition,
    countArithmeticRange,
    countDifferenceExplain,
    finiteByCoefficient,
    vennCount,
    countOperationSet,
    boundedButInfinite,
    countTwoRemainders,
    countOrderedPairs,
    sumOfCountsByDiscriminant,
    countLetterDedup,
    emptyLinearParam,
    absQuadraticCount,
    sumsetCountLetter,
    countToRange,
    divisorCountEquals,
    twoIndexPowers,
    twoIndexEvenPowers,
    absSumClassify,
    indeterminatePairsCount,
    finiteByLeadingCoefficient,
    inequalitySetCount,
    systemIntegerCount,
    countOfTwoQuadratics,
    absEquationCounts,
    absEquationCountsLow,
    orderedPairsRecover,
    letterDedupTwo,
    equalCountsTwoQuadratics,
    latticeDiamondCount,
    powerRemainderSet,
  ] as HighSpec[],
};
