/** HC10207 절댓값 기호를 포함한 방정식. 차시 이름의 가우스 기호는 다루지 않는다. */
import type { HighLessonSpecs } from "../../spec";
import { basics } from "./c07a";
import { advanced } from "./c07b";

export const c07: HighLessonSpecs = {
  lesson: "HC10207",
  specs: [...basics, ...advanced],
};
