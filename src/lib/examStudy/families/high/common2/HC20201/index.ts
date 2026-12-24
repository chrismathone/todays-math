/**
 * 공통수학2 HC20201 «집합의 뜻과 표현» — 10공수2-02-01.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 * 설계: docs/planning/tracks/reports/high-common2-design-20201-20204.md 3절(차례 B1 … T5).
 */
import type { HighLessonSpecs, HighSpec } from "../../spec";
import { closureForcedElements } from "./closure-forced-elements";
import { distinctLetterElements } from "./distinct-letter-elements";
import { fixed } from "./fixed";
import { twoMembershipLetter } from "./two-membership-letter";
import { absValuesSet } from "./abs-values-set";
import { collectionIsASet } from "./collection-is-a-set";
import { conditionToRosterExplain } from "./condition-to-roster-explain";
import { integerQuotientSet } from "./integer-quotient-set";
import { integerSolutionsRoster } from "./integer-solutions-roster";
import { membershipTrue } from "./membership-true";
import { operationSetExplain } from "./operation-set-explain";
import { operationSetPick } from "./operation-set-pick";
import { powersOfIRoster } from "./powers-of-i-roster";
import { rootIsAnElement } from "./root-is-an-element";
import { absInequalityRoster } from "./abs-inequality-roster";
import { closurePairsMinimal } from "./closure-pairs-minimal";
import { closureTwoRules } from "./closure-two-rules";
import { closureCyclesProof } from "./closure-cycles-proof";
import { closureCyclesLetter } from "./closure-cycles-letter";
import { elementSumTwoQuadratics } from "./element-sum-two-quadratics";
import { intervalRosterParameter } from "./interval-roster-parameter";
import { periodicComplexRoster } from "./periodic-complex-roster";
import { productSetRecover } from "./product-set-recover";
import { productSetWithLetter } from "./product-set-with-letter";
import { rootSumWithDouble } from "./root-sum-with-double";
import { rosterSumFromCondition } from "./roster-sum-from-condition";
import { rosterToCondition } from "./roster-to-condition";
import { vennReadTwo } from "./venn-read-two";
import { sumsetRecover } from "./sumset-recover";
import { vennLettersSums } from "./venn-letters-sums";
import { vennReadThree, vennReadThreeC } from "./venn-read-three";
import { vennSumBoth } from "./venn-sum-both";

export const lesson: HighLessonSpecs = {
  lesson: "HC20201",
  // 기본 · 응용 열셋은 재검토를 지난 조건의 고정표로 묶는다(`fixed.ts`) — 다시 뽑히지 않는다.
  specs: [
    ...[
      collectionIsASet,
      membershipTrue,
      rosterSumFromCondition,
      rootIsAnElement,
      conditionToRosterExplain,
      rosterToCondition,
    ].map((s) => fixed(s as HighSpec)),
    // A1 벤: 고정한 두 문항을 앞에 두고 열까지 채운다(4c2a0a9cd 뒤)
    fixed(vennReadTwo as HighSpec),
    ...[
      operationSetPick,
      integerSolutionsRoster,
      powersOfIRoster,
      absValuesSet,
      operationSetExplain,
      integerQuotientSet,
    ].map((s) => fixed(s as HighSpec)),
    // 응용 벤(두 집합을 모두 읽는다)
    fixed(vennSumBoth as HighSpec),
    // 심화 — 심화 확인(2026-12-24)을 지난 셋은 고정표. 새 유형은 그 뒤에 둔다(앞 유형의 고른 조건에 닿지 않게).
    ...[closureForcedElements, twoMembershipLetter, distinctLetterElements].map(
      (s) => fixed(s as HighSpec),
    ),
    // 마감 재검토(2026-12-24)를 지난 나머지도 고정표 — 이 차시는 마감이다.
    ...[rootSumWithDouble, vennReadThree].map((s) => fixed(s as HighSpec)),
    vennReadThreeC,
    ...[
      productSetWithLetter,
      closurePairsMinimal,
      sumsetRecover,
      closureTwoRules,
      absInequalityRoster,
      periodicComplexRoster,
      vennLettersSums,
      elementSumTwoQuadratics,
      productSetRecover,
      closureCyclesProof,
      closureCyclesLetter,
      intervalRosterParameter,
    ].map((s) => fixed(s as HighSpec)),
  ],
};
