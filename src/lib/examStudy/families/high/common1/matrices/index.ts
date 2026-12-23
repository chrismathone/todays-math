/** 공통수학1 «4. 행렬»(HC10401~HC10404) 저작 목록 */
import type { HighLessonSpecs } from "../../spec";
import { m01a } from "./m01a";
import { m01b } from "./m01b";
import { m01c } from "./m01c";
import { m02a } from "./m02a";
import { m02b } from "./m02b";
import { m02c } from "./m02c";

export const matrixLessons: readonly HighLessonSpecs[] = [
  { lesson: "HC10401", specs: [...m01a, ...m01b, ...m01c] },
  { lesson: "HC10402", specs: [...m02a, ...m02b, ...m02c] },
];
