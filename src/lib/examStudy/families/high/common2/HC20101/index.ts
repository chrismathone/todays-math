/**
 * 공통수학2 HC20101 «두 점 사이의 거리(1)» — 10공수2-01-01 · 10공수2-01-03.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 🔴 성취기준의 직접 범위가 아니라 연 범위 안에서만 낸다(문항의 메타데이터에 남는다):
 *   공통수학2 성취기준 문장에 «두 점 사이의 거리»가 없다(기본수학2 [10기수2-01-01]에 있다). 내분점(01-01) · 점과 직선 사이의 거리(01-03)의 바탕으로 연다(총괄 2026-12-24): 두 점 사이의 거리와 그 활용. 중학교의 피타고라스 정리에서 이끌어 낸다. 직선의 방정식과 원의 방정식은 쓰지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { axisEquidistant } from "./axis-equidistant";
import { axisPairDistance } from "./axis-pair-distance";
import { coordFromDistance } from "./coord-from-distance";
import { coordPick } from "./coord-pick";
import { distanceBoundCount } from "./distance-bound-count";
import { distancePlane } from "./distance-plane";
import { equidistantThree } from "./equidistant-three";
import { equidistantThreeWritten } from "./equidistant-three-written";
import { isoscelesSum } from "./isosceles-sum";
import { equidistantRadius } from "./equidistant-radius";
import { equilateralArea } from "./equilateral-area";
import { equilateralVertex } from "./equilateral-vertex";
import { noPointCount } from "./no-point-count";
import { obtuseCount } from "./obtuse-count";
import { ratioAxisSum } from "./ratio-axis-sum";
import { rightIsoscelesVertex } from "./right-isosceles-vertex";
import { rightSumWritten } from "./right-sum-written";
import { triangleShapeWritten } from "./triangle-shape-written";
import { twoPointGapWritten } from "./two-point-gap-written";
import { uniquePointConstant } from "./unique-point-constant";
import { rightSum } from "./right-sum";
import { triangleShape } from "./triangle-shape";
import { twoDistances } from "./two-distances";
import { trianglePerimeter } from "./triangle-perimeter";

export const lesson: HighLessonSpecs = {
  lesson: "HC20101",
  specs: [
    distancePlane,
    coordFromDistance,
    axisEquidistant,
    trianglePerimeter,
    coordPick,
    axisPairDistance,
    triangleShape,
    equidistantThree,
    isoscelesSum,
    rightSum,
    equidistantThreeWritten,
    twoDistances,
    distanceBoundCount,
    ratioAxisSum,
    obtuseCount,
    triangleShapeWritten,
    equilateralVertex,
    equidistantRadius,
    equilateralArea,
    rightIsoscelesVertex,
    rightSumWritten,
    uniquePointConstant,
    noPointCount,
    twoPointGapWritten,
  ],
};
