/**
 * HC20105 직선의 방정식 — 설계 `docs/planning/tracks/reports/high-common2-hc20105-design-20261225.md`.
 *
 * 모든 유형은 `guarded` 로 감싼다: 인쇄되는 글(발문 · 답 · 풀이 · 오답 설명)에 뒤 차시의 말(평행 · 수직 · 정점 · 점과 직선
 * 사이의 거리 · 원 · 외분)이 들면 그 조건을 고르지 않는다.
 * 유형은 맨 뒤에만 더한다 — 차시 안에서 등록한 차례대로 고르므로, 앞에 끼우면 뒤 유형의 문항이 바뀐다.
 */
import type { HighLessonSpecs } from "../../spec";
import { axesArea } from "./axes-area";
import { axisLine } from "./axis-line";
import { collinearOne } from "./collinear-one";
import { collinearSum } from "./collinear-sum";
import { divisionSlope } from "./division-slope";
import { interceptCenter } from "./intercept-center";
import { interceptForm } from "./intercept-form";
import { interceptSum } from "./intercept-sum";
import { guarded } from "./kit";
import { letterAxisLine } from "./letter-axis-line";
import { pointSlope } from "./point-slope";
import { signQuadrant } from "./sign-quadrant";
import { signSwap } from "./sign-swap";
import { centerBisect } from "./center-bisect";
import { twoRect } from "./two-rect";
import { twoPoints } from "./two-points";
import { twoPointsGeneral } from "./two-points-general";
import { vertexBisect } from "./vertex-bisect";

export const lesson: HighLessonSpecs = {
  lesson: "HC20105",
  specs: [
    pointSlope,
    twoPoints,
    axisLine,
    twoPointsGeneral,
    collinearOne,
    interceptForm,
    signQuadrant,
    axesArea,
    vertexBisect,
    letterAxisLine,
    collinearSum,
    divisionSlope,
    interceptCenter,
    interceptSum,
    signSwap,
    centerBisect,
    twoRect,
  ].map(guarded),
};
