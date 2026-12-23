/** 공통수학1 «3. 경우의 수»(HC10301~HC10304) 저작 목록 */
import type { HighLessonSpecs } from "../../spec";
import { k01a } from "./k01a";
import { k01b } from "./k01b";
import { k01c } from "./k01c";
import { k02a } from "./k02a";
import { k02b } from "./k02b";
import { k02c } from "./k02c";
import { k03a } from "./k03a";
import { k03b } from "./k03b";
import { k03c } from "./k03c";
import { k04a } from "./k04a";
import { k04b } from "./k04b";
import { k04c } from "./k04c";

export const countingLessons: readonly HighLessonSpecs[] = [
  { lesson: "HC10301", specs: [...k01a, ...k01b, ...k01c] },
  { lesson: "HC10302", specs: [...k02a, ...k02b, ...k02c] },
  { lesson: "HC10303", specs: [...k03a, ...k03b, ...k03c] },
  { lesson: "HC10304", specs: [...k04a, ...k04b, ...k04c] },
];
