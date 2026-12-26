/**
 * 공통수학2 HC20303 «여러 가지 함수(2)» — 10공수2-03-01.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 *
 * 다루는 것: 조건이 붙은 함수의 개수(대소 · 합 · 치역 · 일대일), 항등함수 · 상수함수가 되게 하는 정의역과 계수,
 * 여러 종류의 함수를 함께 주는 조건. 쓰지 않는 것: 뜻과 판별 · 개수 공식만의 문항(HC20302), 합성함수(HC20304),
 * 역함수(HC20306), 가우스 기호, 중복조합.
 */
import type { HighLessonSpecs } from "../../spec";
import { orderPart } from "./orderPart";
import { orderFixed } from "./orderFixed";
import { oneToOneOrder } from "./oneToOneOrder";
import { sumPair } from "./sumPair";
import { threeKinds } from "./threeKinds";
import { constDomain } from "./constDomain";
import { identityPiece } from "./identityPiece";
import { constPiece } from "./constPiece";
import { unknownElement } from "./unknownElement";
import { selfDomain } from "./selfDomain";
import { rangeSize } from "./rangeSize";
import { ontoPair } from "./ontoPair";
import { sumChain } from "./sumChain";
import { chainRange } from "./chainRange";
import { bijIneq } from "./bijIneq";
import { pairSwap } from "./pairSwap";
import { threeTogether } from "./threeTogether";

export const lesson: HighLessonSpecs = {
  lesson: "HC20303",
  specs: [
    orderPart,
    orderFixed,
    oneToOneOrder,
    sumPair,
    threeKinds,
    constDomain,
    identityPiece,
    constPiece,
    unknownElement,
    selfDomain,
    rangeSize,
    ontoPair,
    sumChain,
    chainRange,
    bijIneq,
    pairSwap,
    threeTogether,
  ],
};
