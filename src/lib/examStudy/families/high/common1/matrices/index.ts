/** 공통수학1 «4. 행렬»(HC10401~HC10404) 저작 목록 */
import type { HighLessonSpecs } from "../../spec";
import { m01a } from "./m01a";
import { m01b } from "./m01b";
import { m01c } from "./m01c";
import { m02a } from "./m02a";
import { m02b } from "./m02b";
import { m02c } from "./m02c";
import { m03a } from "./m03a";
import { m03b } from "./m03b";
import { m03c } from "./m03c";
import { m04a } from "./m04a";
import { m04b } from "./m04b";
import { m04c } from "./m04c";

export const matrixLessons: readonly HighLessonSpecs[] = [
  { lesson: "HC10401", specs: [...m01a, ...m01b, ...m01c] },
  { lesson: "HC10402", specs: [...m02a, ...m02b, ...m02c] },
  { lesson: "HC10403", specs: [...m03a, ...m03b, ...m03c] },
  { lesson: "HC10404", specs: [...m04a, ...m04b, ...m04c] },
];
