/**
 * 공통수학2 HC20108 «점과 직선 사이의 거리» — 10공수2-01-03.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md · 설계: docs/planning/tracks/reports/high-common2-hc20108-design-20261225.md
 */
import type { HighLessonSpecs } from "../../spec";
import { distanceConstant } from "./distance-constant";
import { distancePoint } from "./distance-point";
import { distanceProof } from "./distance-proof";
import { lineThenDistance } from "./line-then-distance";
import { parallelGap } from "./parallel-gap";
import { parallelGapConstant } from "./parallel-gap-constant";
import { pointLineDistance } from "./point-line-distance";
import { triangleArea } from "./triangle-area";

export const lesson: HighLessonSpecs = {
  lesson: "HC20108",
  specs: [
    pointLineDistance,
    lineThenDistance,
    distanceConstant,
    distancePoint,
    parallelGap,
    parallelGapConstant,
    triangleArea,
    distanceProof,
  ],
};
