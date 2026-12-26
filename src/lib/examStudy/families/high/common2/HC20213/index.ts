/**
 * 공통수학2 HC20213 «충분조건과 필요조건» — 10공수2-02-06.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { universe } from "./universe";
import { between } from "./between";
import { equalRoots } from "./equal-roots";
import { strictValue } from "./strict-value";
import { oneSide } from "./one-side";

export const lesson: HighLessonSpecs = {
  lesson: "HC20213",
  specs: [oneSide, strictValue, equalRoots, between, universe],
};
