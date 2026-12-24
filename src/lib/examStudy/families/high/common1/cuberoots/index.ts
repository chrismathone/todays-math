/** 공통수학1 «2. 방정식과 부등식»의 삼차방정식의 근의 조건 · 근과 계수의 관계 차시(HC10216, HC10217) 저작 목록 */
import type { HighLessonSpecs } from "../../spec";
import { basics16 } from "./c16a";
import { applied16 } from "./c16b";
import { lower16 } from "./c16c";
import { middle16 } from "./c16d";
import { top16 } from "./c16e";
import { basics17 } from "./c17a";
import { applied17 } from "./c17b";
import { lower17 } from "./c17c";
import { middle17 } from "./c17d";
import { top17 } from "./c17e";

export const c16: HighLessonSpecs = {
  lesson: "HC10216",
  specs: [...basics16, ...applied16, ...lower16, ...middle16, ...top16],
};
export const c17: HighLessonSpecs = {
  lesson: "HC10217",
  specs: [...basics17, ...applied17, ...lower17, ...middle17, ...top17],
};
export const cubeRootLessons: readonly HighLessonSpecs[] = [c16, c17];
