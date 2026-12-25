/**
 * 공통수학2 HC20109 «증명» — 10공수2-01-01 · 10공수2-01-02 · 10공수2-01-03.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 🔴 성취기준의 직접 범위가 아니라 연 범위 안에서만 낸다(문항의 메타데이터에 남는다):
 *   좌표를 이용한 도형의 성질 증명은 성취기준에 따로 없다. 연 범위(총괄 2026-12-24): 앞 여덟 차시의 도구로 도형의 성질을 좌표를 잡아 증명하는 것(중선정리, 평행사변형과 마름모의 대각선, 수심의 존재 따위). 새 공식을 끌어들이지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { proofBlank } from "./proofBlank";
import { pgDiagonal } from "./pgDiagonal";
import { rectPoint } from "./rectPoint";
import { midQuad } from "./midQuad";
import { medianWritten } from "./medianWritten";
import { innerPointLength } from "./innerPointLength";
import { squarePoint } from "./squarePoint";
import { altitudeMeet } from "./altitudeMeet";
import { perpQuad } from "./perpQuad";
import { pgWritten } from "./pgWritten";
import { altitudeWritten } from "./altitudeWritten";
import { coordGeneral } from "./coordGeneral";
import { midBlank } from "./midBlank";

export const lesson: HighLessonSpecs = {
  lesson: "HC20109",
  specs: [
    proofBlank,
    pgDiagonal,
    rectPoint,
    midQuad,
    medianWritten,
    innerPointLength,
    squarePoint,
    altitudeMeet,
    perpQuad,
    pgWritten,
    altitudeWritten,
    coordGeneral,
    midBlank,
  ],
};
