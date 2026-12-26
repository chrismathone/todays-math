/**
 * 공통수학2 HC20305 «합성함수(2)» — 10공수2-03-02.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 *
 * 다루는 것: 치환으로 f(x) 구하기, 합성에서 안쪽 · 바깥쪽 함수 구하기, 거듭 합성, f(f(x))를 포함한 방정식의 실근,
 * 구간별 함수의 합성과 그래프, 합성함수의 치역과 최대 · 최소. 쓰지 않는 것: 합성의 뜻 · 함숫값 · f∘g=g∘f 의 조건 ·
 * 결합법칙만의 문항(HC20304), 역함수(HC20306 · 20307), 유리함수 · 무리함수, 가우스 기호.
 * 설계: docs/planning/tracks/reports/high-common2-hc20305-design-20261225.md
 */
import type { HighLessonSpecs } from "../../spec";
import { substInner } from "./substInner";
import { outerLinear } from "./outerLinear";
import { outerTwo } from "./outerTwo";
import { iterShift } from "./iterShift";
import { iterLinear } from "./iterLinear";
import { iterTable } from "./iterTable";
import { fofRoots } from "./fofRoots";
import { pieceCompose } from "./pieceCompose";
import { innerLinearRange } from "./innerLinearRange";
import { innerQuadRange } from "./innerQuadRange";
import { outerSquare } from "./outerSquare";
import { mirrorEquation } from "./mirrorEquation";
import { iterPiece } from "./iterPiece";
import { iterCoef } from "./iterCoef";
import { iterFixed } from "./iterFixed";
import { fofSelf } from "./fofSelf";
import { fofIdentity } from "./fofIdentity";
import { fofGraph } from "./fofGraph";
import { fofCount } from "./fofCount";
import { pieceSelf } from "./pieceSelf";
import { pieceArea } from "./pieceArea";
import { selfMin } from "./selfMin";
import { composeMinK } from "./composeMinK";

export const lesson: HighLessonSpecs = {
  lesson: "HC20305",
  specs: [
    substInner,
    outerLinear,
    outerTwo,
    iterShift,
    iterLinear,
    iterTable,
    fofRoots,
    pieceCompose,
    innerLinearRange,
    innerQuadRange,
    outerSquare,
    mirrorEquation,
    iterPiece,
    iterCoef,
    iterFixed,
    fofSelf,
    fofIdentity,
    fofGraph,
    fofCount,
    pieceSelf,
    pieceArea,
    selfMin,
    composeMinK,
  ],
};
