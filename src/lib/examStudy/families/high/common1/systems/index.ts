/** 공통수학1 «2. 방정식과 부등식»의 연립이차방정식 차시(HC10219~HC10221) 저작 목록 */
import type { HighLessonSpecs } from "../../spec";
import { applied, basics } from "./s19a";
import { deepLow } from "./s19b";
import { deepMid } from "./s19c";
import { deepHigh } from "./s19d";
import { applied20, basics20 } from "./s20a";
import { deep20 } from "./s20b";
import { top20 } from "./s20c";
import { applied21, basics21 } from "./s21a";
import { deep21 } from "./s21b";
import { top21 } from "./s21c";

export const systemLessons: readonly HighLessonSpecs[] = [
  { lesson: "HC10219", specs: [...basics, ...applied, ...deepLow, ...deepMid, ...deepHigh] },
  { lesson: "HC10220", specs: [...basics20, ...applied20, ...deep20, ...top20] },
  { lesson: "HC10221", specs: [...basics21, ...applied21, ...deep21, ...top21] },
];
