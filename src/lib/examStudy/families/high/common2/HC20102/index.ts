/**
 * 공통수학2 HC20102 «두 점 사이의 거리(2)» — 10공수2-01-01 · 10공수2-01-03.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 🔴 성취기준의 직접 범위가 아니라 연 범위 안에서만 낸다(문항의 메타데이터에 남는다):
 *   공통수학2 성취기준 문장에 «두 점 사이의 거리»가 없다(기본수학2 [10기수2-01-01]에 있다). 내분점(01-01) · 점과 직선 사이의 거리(01-03)의 바탕으로 연다(총괄 2026-12-24): 두 점 사이의 거리와 그 활용. 중학교의 피타고라스 정리에서 이끌어 낸다. 직선의 방정식과 원의 방정식은 쓰지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { absPointMin } from "./abs-point-min";
import { axisFourPoints } from "./axis-four-points";
import { axisThreePoints } from "./axis-three-points";
import { axisSumMin } from "./axis-sum-min";
import { minGivenConstant } from "./min-given-constant";
import { pathSquaresMin } from "./path-squares-min";
import { movingSumMin } from "./moving-sum-min";
import { rangeIntegerCount } from "./range-integer-count";
import { rangeMaxMin } from "./range-max-min";
import { rangePathMin } from "./range-path-min";
import { rangeMinConstant } from "./range-min-constant";
import { weightedSumMin } from "./weighted-sum-min";

export const lesson: HighLessonSpecs = {
  lesson: "HC20102",
  specs: [
    axisSumMin,
    movingSumMin,
    weightedSumMin,
    minGivenConstant,
    rangeMaxMin,
    rangeIntegerCount,
    rangeMinConstant,
    pathSquaresMin,
    rangePathMin,
    absPointMin,
    axisFourPoints,
    axisThreePoints,
  ],
};
