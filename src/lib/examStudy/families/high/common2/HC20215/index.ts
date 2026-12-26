/**
 * 공통수학2 HC20215 «절대부등식» — 10공수2-02-08.
 * 유형 하나는 이 폴더의 파일 하나(`<이름>.ts`)로 두고 아래 `specs`에 더한다. 이 폴더 밖은 고치지 않는다.
 * 안내: docs/planning/tracks/high-item-authoring.md
 */
import type { HighLessonSpecs } from "../../spec";
import { admissible } from "./admissible";
import { absoluteEqual } from "./absolute-equal";
import { jointBound } from "./joint-bound";
import { findFalse } from "./find-false";

export const lesson: HighLessonSpecs = {
  lesson: "HC20215",
  specs: [findFalse, jointBound, absoluteEqual, admissible],
};
