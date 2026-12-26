/**
 * 공통수학2 HC20107 «두 직선의 위치관계» — 10공수2-01-02.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 설계: docs/planning/tracks/reports/high-common2-hc20107-design-20261225.md
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { parallelPick } from "./parallel-pick";
import { parallelThrough } from "./parallel-through";
import { perpendicularCoef } from "./perpendicular-coef";
import { perpendicularThrough } from "./perpendicular-through";
import { relationPick } from "./relation-pick";
import { systemCount } from "./system-count";
import { bisectorIntercept } from "./bisector-intercept";

export const lesson: HighLessonSpecs = {
  lesson: "HC20107",
  specs: [parallelThrough, perpendicularThrough, perpendicularCoef, parallelPick, relationPick, systemCount, bisectorIntercept],
};
