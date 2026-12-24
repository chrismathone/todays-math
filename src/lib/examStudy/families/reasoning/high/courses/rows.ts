/**
 * 한 판으로 만드는 과목(공통수학2 부터)의 차시 표 모음. 과목을 더할 때 이 표에 한 줄, `courses.ts`에 한 줄,
 * `curriculum.ts`의 `HighCourse`에 이름 하나를 더하고 `scripts/qa/high-items/scaffold-course.ts <과목>`을 돌린다.
 * 이 파일은 차시 표 파일만 부른다(가장 아래 층).
 */
import { COMMON2_CHAPTERS, type CourseRow } from "./common2";

export type CourseChapters = readonly (readonly [string, readonly CourseRow[]])[];
export const COURSE_ROWS: Readonly<Record<string, CourseChapters>> = {
  공통수학2: COMMON2_CHAPTERS,
};
