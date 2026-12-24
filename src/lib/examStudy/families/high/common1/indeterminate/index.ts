/** 공통수학1 «2. 방정식과 부등식»의 부정방정식 차시(HC10222) 저작 목록 */
import type { HighLessonSpecs } from "../../spec";
import { basics22 } from "./d22a";
import { applied22 } from "./d22b";
import { deeper22 } from "./d22c";
import { harder22 } from "./d22d";
import { hardest22 } from "./d22e";

export const indeterminateLessons: readonly HighLessonSpecs[] = [
  {
    lesson: "HC10222",
    specs: [...basics22, ...applied22, ...deeper22, ...harder22, ...hardest22],
  },
];
