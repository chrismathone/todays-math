/** 공통수학1 «2. 방정식과 부등식»의 삼차방정식 · 사차방정식과 허근 ω 차시(HC10214, HC10215, HC10218) 저작 목록 */
import type { HighLessonSpecs } from "../../spec";
import { basics as c14a } from "./c14a";
import { lower as c14b } from "./c14b";
import { middle as c14c } from "./c14c";
import { upper as c14d } from "./c14d";

export const c14: HighLessonSpecs = {
  lesson: "HC10214",
  specs: [...c14a, ...c14b, ...c14c, ...c14d],
};
export const cubicLessons: readonly HighLessonSpecs[] = [c14];
