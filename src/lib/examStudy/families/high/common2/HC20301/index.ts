/**
 * 공통수학2 HC20301 «함수» — 10공수2-03-01.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md · 설계: docs/planning/tracks/reports/high-common2-design-20301-20304.md
 *
 * 쓰지 않는 것: 함수의 종류(일대일함수 · 일대일대응 · 항등 · 상수 — HC20302), 합성함수(HC20304), 치환으로 f(x)를
 * 구하는 것(HC20305), 역함수(HC20306), 가우스 기호.
 */
import type { HighLessonSpecs, HighSpec } from "../../spec";
import { FIXED } from "./fixed";
import { innerValue } from "./innerValue";
import { pieceValue } from "./pieceValue";
import { rangeSum } from "./rangeSum";
import { sameChoice } from "./sameChoice";
import { sameCoef } from "./sameCoef";
import { intoChoice } from "./intoChoice";
import { codomainConst } from "./codomainConst";
import { domainChoice } from "./domainChoice";
import { lineRange } from "./lineRange";
import { quadRange } from "./quadRange";
import { subsetCount } from "./subsetCount";
import { sameElement } from "./sameElement";
import { addArrow } from "./addArrow";
import { mapStatements } from "./mapStatements";
import { addEquation } from "./addEquation";
import { halfRecursion } from "./halfRecursion";
import { periodPiece } from "./periodPiece";
import { condCount } from "./condCount";
import { absRange } from "./absRange";
import { minCoef } from "./minCoef";
import { rangeUnion } from "./rangeUnion";
import { recurCount } from "./recurCount";
import { rangeLength } from "./rangeLength";
import { graphPick } from "./graphPick";
import { dotPick } from "./dotPick";
import { pieceRead } from "./pieceRead";
import { funcEquation } from "./funcEquation";
import { condSum } from "./condSum";

/**
 * 고정표(`fixed.ts`)가 있는 유형은 후보 대신 그 표에서 고른다 — 검토를 지난 문항은 유형의 후보 · 열쇠를 고쳐도 그대로다.
 * 유형 파일의 `more.each`는 후보 전체로 남겨 둔다(바꿀 문항을 찾을 때 쓴다).
 */
function freeze<S extends HighSpec>(s: S): S {
  const table = FIXED[s.key];
  if (!table || !s.more) return s;
  return { ...s, more: { ...s.more, each: () => table } };
}

export const lesson: HighLessonSpecs = {
  lesson: "HC20301",
  specs: [
    rangeSum,
    pieceValue,
    innerValue,
    sameChoice,
    sameCoef,
    intoChoice,
    codomainConst,
    domainChoice,
    lineRange,
    quadRange,
    subsetCount,
    sameElement,
    addArrow,
    mapStatements,
    addEquation,
    halfRecursion,
    periodPiece,
    condCount,
    // 아래는 셋째 검토 뒤에 더한 심화(고정표 없음 — 검토를 지나면 고정표에 넣는다). 맨 뒤에 두어 위의 고르기를 바꾸지 않는다.
    absRange,
    minCoef,
    rangeUnion,
    recurCount,
    rangeLength,
    // 보기마다 그림인 유형(바탕 94387473e 의 보기 그림 칸) — 맨 뒤.
    graphPick,
    dotPick,
    pieceRead,
    funcEquation,
    condSum,
  ].map(freeze),
};
