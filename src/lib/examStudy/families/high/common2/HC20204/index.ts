/**
 * 공통수학2 HC20204 «합집합과 교집합» — 10공수2-02-03.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 * 설계: 총괄의 «공통수학2 집합과 명제 — HC20201 ~ HC20204 유형 설계» 6절(차례 B1 … T6).
 * 여집합 · 차집합(«A 에만 속하는» 칸 포함) · 연산 법칙 · n(A∪B) 공식 · 가우스 기호는 쓰지 않는다(뒤 차시).
 */
import type { HighLessonSpecs } from "../../spec";
import { countXSize } from "./count-x-size";
import { disjointAbs } from "./disjoint-abs";
import { disjointByCommonRoot } from "./disjoint-by-common-root";
import { disjointInterval } from "./disjoint-interval";
import { disjointRootLocation } from "./disjoint-root-location";
import { disjointPick } from "./disjoint-pick";
import { intersectionCountX } from "./intersection-count-x";
import { intersectionEqualsA } from "./intersection-equals-a";
import { inequalitySetsOps } from "./inequality-sets-ops";
import { intersectionGivenLetter } from "./intersection-given-letter";
import { intersectionSum } from "./intersection-sum";
import { intersectionTwoCases } from "./intersection-two-cases";
import { nonemptyInteger } from "./nonempty-integer";
import { opsTwoQuadratics } from "./ops-two-quadratics";
import { pairsUnionIntersection } from "./pairs-union-intersection";
import { quadraticSetsIntersection } from "./quadratic-sets-intersection";
import { quadraticSetsUnion } from "./quadratic-sets-union";
import { recoverFromOps } from "./recover-from-ops";
import { recoverOpsCases } from "./recover-ops-cases";
import { threeSetRoster } from "./three-set-roster";
import { threeSetsLetters } from "./three-sets-letters";
import { twoIntegersInIntersection } from "./two-integers-in-intersection";
import { unionSizeByLetter } from "./union-size-by-letter";
import { unionCountX } from "./union-count-x";
import { unionEqualsBInterval } from "./union-equals-b-interval";
import { unionGivenLetters } from "./union-given-letters";
import { unionIntersectionExplain } from "./union-intersection-explain";
import { vennShadeThree } from "./venn-shade-three";
import { unionIntersectionRoster } from "./union-intersection-roster";
import { vennUnionSum } from "./venn-union-sum";

export const lesson: HighLessonSpecs = {
  lesson: "HC20204",
  specs: [
    unionIntersectionRoster,
    disjointPick,
    intersectionSum,
    vennUnionSum,
    unionIntersectionExplain,
    unionGivenLetters,
    intersectionEqualsA,
    vennShadeThree,
    intersectionGivenLetter,
    inequalitySetsOps,
    unionCountX,
    disjointInterval,
    quadraticSetsIntersection,
    intersectionTwoCases,
    threeSetRoster,
    intersectionCountX,
    disjointAbs,
    unionEqualsBInterval,
    recoverFromOps,
    quadraticSetsUnion,
    threeSetsLetters,
    countXSize,
    nonemptyInteger,
    disjointByCommonRoot,
    recoverOpsCases,
    disjointRootLocation,
    pairsUnionIntersection,
    twoIntegersInIntersection,
    unionSizeByLetter,
    opsTwoQuadratics,
  ],
};
