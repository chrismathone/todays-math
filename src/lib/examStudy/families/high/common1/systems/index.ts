/** 공통수학1 «2. 방정식과 부등식»의 연립이차방정식 차시(HC10219~HC10221) 저작 목록 */
import type { HighLessonSpecs } from "../../spec";
import { applied, basics } from "./s19a";
import { deepLow } from "./s19b";
import { deepMid } from "./s19c";
import { deepHigh } from "./s19d";

export const systemLessons: readonly HighLessonSpecs[] = [
  { lesson: "HC10219", specs: [...basics, ...applied, ...deepLow, ...deepMid, ...deepHigh] },
];
