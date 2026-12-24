/**
 * 공통수학2 HC20302 «여러 가지 함수(1)» — 10공수2-03-01.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md · 설계: docs/planning/tracks/reports/high-common2-design-20301-20304.md §2
 *
 * 쓰지 않는 것: 조건(대소 · 합)이 붙은 함수의 개수 · 항등함수 · 상수함수가 «되게 하는» 정의역(HC20303), 합성함수(HC20304),
 * 역함수(HC20306 — 일대일대응을 «역함수가 존재한다»로 말하지 않는다), 유리함수 · 무리함수, 가우스 기호.
 * 그래프 유형은 쓴 x 좌표끼리 · y 좌표끼리 2 이상 떨어지게 둔다(HC20301 재검토 6).
 */
import type { HighLessonSpecs } from "../../spec";
import { lineUp } from "./lineUp";
import { lineBoth } from "./lineBoth";
import { kindChoice } from "./kindChoice";
import { finiteBox } from "./finiteBox";
import { intoNotOnto } from "./intoNotOnto";
import { affineSets } from "./affineSets";
import { identityConst } from "./identityConst";
import { countKinds } from "./countKinds";
import { pieceSign } from "./pieceSign";
import { absSlope } from "./absSlope";
import { twoAbs } from "./twoAbs";
import { pairCount } from "./pairCount";
import { quadSelf } from "./quadSelf";
import { quadCoef } from "./quadCoef";
import { pieceQuad } from "./pieceQuad";
import { quadInterval } from "./quadInterval";

export const lesson: HighLessonSpecs = {
  lesson: "HC20302",
  specs: [
    // 묶음 «일차함수의 일대일대응(구간)»
    lineUp,
    lineBoth,
    // 묶음 «판별(식 · 그래프 · 유한)»
    kindChoice,
    finiteBox,
    // 묶음 «뜻으로 값 정하기»
    identityConst,
    countKinds,
    // 묶음 «조각마다 단조 + 이음매»
    pieceSign,
    absSlope,
    twoAbs,
    pairCount,
    // 묶음 «이차함수의 일대일대응»
    quadSelf,
    quadCoef,
    pieceQuad,
    quadInterval,
    // 묶음 «판별(식 · 그래프 · 유한)»의 뒤에 더한 유형. 정답 번호는 차시 전체에서 이 차례로 세어 고르므로, 새 유형을
    // 맨 뒤에 두어 앞서 검토를 마친 문항이 글자까지 그대로 남게 한다.
    intoNotOnto,
    affineSets,
  ],
};
