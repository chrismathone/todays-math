/** 공통수학1 «2. 방정식과 부등식»의 삼차방정식 · 사차방정식과 허근 ω 차시(HC10214, HC10215, HC10218) 저작 목록 */
import type { HighLessonSpecs } from "../../spec";
import { basics as c14a } from "./c14a";
import { lower as c14b } from "./c14b";
import { middle as c14c } from "./c14c";
import { upper as c14d } from "./c14d";
import { basics as c15a } from "./c15a";
import { lower as c15b } from "./c15b";
import { middle as c15c } from "./c15c";
import { upper as c15d } from "./c15d";

export const c14: HighLessonSpecs = {
  lesson: "HC10214",
  specs: [...c14a, ...c14b, ...c14c, ...c14d],
};
export const c15: HighLessonSpecs = {
  lesson: "HC10215",
  specs: [...c15a, ...c15b, ...c15c, ...c15d],
};
export const cubicLessons: readonly HighLessonSpecs[] = [c14, c15];
