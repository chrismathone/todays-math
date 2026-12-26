// 이 파일은 scripts/qa/high-items/scaffold-course.ts 가 차시 표에서 만든다. 손으로 고치지 않는다.
/** 한 판으로 만드는 과목의 핵심 개념(`curriculum.ts`가 읽는다). 유형 코드를 부르지 않는다. */
import { terms as common2 } from "./common2/terms";

type Lesson = Readonly<Record<string, readonly string[]>>;
type Terms = Readonly<Record<string, Lesson>>;
export const COURSE_TERMS: Terms = {
  공통수학2: common2,
};
