/** 공통수학1 «3. 경우의 수»(HC10301~HC10304) 저작 목록 */
import type { HighLessonSpecs } from "../../spec";
import { k01a } from "./k01a";
import { k01b } from "./k01b";
import { k01c } from "./k01c";

export const countingLessons: readonly HighLessonSpecs[] = [
  { lesson: "HC10301", specs: [...k01a, ...k01b, ...k01c] },
];
