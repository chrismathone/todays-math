/** 공통수학1 «2. 방정식과 부등식»의 이차부등식의 해의 조건과 근의 위치 차시(HC10228 · HC10229 · HC10231 · HC10232) 저작 목록 */
import type { HighLessonSpecs } from "../../spec";
import { c28a } from "./c28a";
import { c28b } from "./c28b";
import { c28c } from "./c28c";
import { c28d } from "./c28d";
import { c28e } from "./c28e";
import { c29a } from "./c29a";
import { c29b } from "./c29b";
import { c29c } from "./c29c";
import { c29d } from "./c29d";
import { c29e } from "./c29e";
import { c31a } from "./c31a";
import { c31b } from "./c31b";
import { c31c } from "./c31c";
import { c31d } from "./c31d";
import { c31e } from "./c31e";
import { c32a } from "./c32a";
import { c32b } from "./c32b";
import { c32c } from "./c32c";
import { c32d } from "./c32d";
import { c32e } from "./c32e";
import { c32f } from "./c32f";

export const conditionLessons: readonly HighLessonSpecs[] = [
  { lesson: "HC10228", specs: [...c28a, ...c28b, ...c28c, ...c28d, ...c28e] },
  { lesson: "HC10229", specs: [...c29a, ...c29b, ...c29c, ...c29d, ...c29e] },
  { lesson: "HC10231", specs: [...c31a, ...c31b, ...c31c, ...c31d, ...c31e] },
];
/**
 * HC10232 — 0939538c3 의 차시 파일(2026-12-25 첫 공개). 공개한 판의 차례를 그대로 두려고 `conditionLessons` 에 넣지 않고
 * `HIGH_LESSON_SPECS` 맨 뒤에 둔다.
 */
export const c32: HighLessonSpecs = {
  lesson: "HC10232",
  specs: [...c32a, ...c32b, ...c32c, ...c32d, ...c32e, ...c32f],
};
