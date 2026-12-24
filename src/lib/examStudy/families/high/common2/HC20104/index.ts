/**
 * 공통수학2 HC20104 «삼각형의 무게중심» — 10공수2-01-01.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 * 차시 안에서만 쓰는 연장은 `kit.ts`.
 */
import type { HighLessonSpecs } from "../../spec";
import { centroidOf } from "./centroid";
import { centroidArea } from "./centroid-area";
import { centroidDistance } from "./centroid-distance";
import { centroidOnAxis } from "./centroid-on-axis";
import { lettersInCentroid } from "./letters-in-centroid";
import { medianLength } from "./median-length";
import { medianPoint } from "./median-point";
import { midpointVertices } from "./midpoint-vertices";
import { midpointsCentroid } from "./midpoints-centroid";
import { midpointsDistance } from "./midpoints-distance";
import { originCentroid } from "./origin-centroid";
import { originDistance } from "./origin-distance";
import { parallelogramCentroid } from "./parallelogram-centroid";
import { quadrantCount } from "./quadrant-count";
import { sumSquaresMin } from "./sum-squares-min";
import { equidistantCentroid } from "./equidistant-centroid";
import { medianTheorem } from "./median-theorem";
import { sumSquaresEssay } from "./sum-squares-essay";
import { divisionTriangle } from "./division-triangle";
import { axisMin } from "./axis-min";
import { centroidSquares } from "./centroid-squares";
import { angleBisector } from "./angle-bisector";
import { parallelogramArea } from "./parallelogram-area";
import { minConstant } from "./min-constant";
import { axisRange } from "./axis-range";
import { twoCentroids } from "./two-centroids";
import { areaMax } from "./area-max";
import { quadrantDistance } from "./quadrant-distance";
import { vertexFromCentroid } from "./vertex-from-centroid";

export const lesson: HighLessonSpecs = {
  lesson: "HC20104",
  specs: [
    centroidOf,
    vertexFromCentroid,
    originCentroid,
    centroidOnAxis,
    medianPoint,
    centroidDistance,
    midpointVertices,
    midpointsCentroid,
    parallelogramCentroid,
    medianLength,
    lettersInCentroid,
    originDistance,
    midpointsDistance,
    centroidArea,
    quadrantCount,
    sumSquaresMin,
    equidistantCentroid,
    medianTheorem,
    sumSquaresEssay,
    divisionTriangle,
    axisMin,
    centroidSquares,
    angleBisector,
    parallelogramArea,
    minConstant,
    axisRange,
    twoCentroids,
    areaMax,
    quadrantDistance,
  ],
};
