// 이 파일은 scripts/qa/high-items/scaffold-course.ts 가 차시 표에서 만든다. 손으로 고치지 않는다.
/** 한 판으로 만드는 과목(공통수학2 부터)의 유형 목록. 과목 → 차시 목록. */
import type { HighLessonSpecs } from "./spec";
import { lessons as common2 } from "./common2";

type Lessons = Readonly<Record<string, readonly HighLessonSpecs[]>>;
export const COURSE_LESSONS: Lessons = {
  공통수학2: common2,
};
