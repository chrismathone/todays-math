/**
 * 공통수학1 원작(객관식 · 단답형 · 서술형)의 별도 등록부.
 *
 * 운영 등록부, 공개 학년, 출제 자격 목록 어디에서도 부르지 않는다. 검수와 로컬 채택 시험만 쓴다.
 */
import { p01 } from "./common1/p01";
import { p02 } from "./common1/p02";
import { p03 } from "./common1/p03";
import { p04 } from "./common1/p04";
import { p05 } from "./common1/p05";
import { p06 } from "./common1/p06";
import { p07 } from "./common1/p07";
import { p08 } from "./common1/p08";
import { p09 } from "./common1/p09";
import { p10 } from "./common1/p10";
import { p11 } from "./common1/p11";
import { p12 } from "./common1/p12";
import { p13 } from "./common1/p13";
import { equationLessons } from "./common1/equations";
import { rootLessons } from "./common1/roots";
import { quadraticLessons } from "./common1/quadratics";
import { cubicLessons } from "./common1/cubics";
import { countingLessons } from "./common1/counting";
import { matrixLessons } from "./common1/matrices";
import { systemLessons } from "./common1/systems";
import { conditionLessons } from "./common1/conditions";
import { inequalityLessons } from "./common1/inequalities";
import { createHighItemFamily, type HighItemFamily } from "./family";
import type { HighLessonSpecs } from "./spec";

export const HIGH_LESSON_SPECS: readonly HighLessonSpecs[] = [
  p01,
  p02,
  p03,
  p04,
  p05,
  p06,
  p07,
  p08,
  p09,
  p10,
  p11,
  p12,
  p13,
  ...equationLessons,
  ...rootLessons,
  ...quadraticLessons,
  ...cubicLessons,
  ...countingLessons,
  ...matrixLessons,
  ...systemLessons,
  ...conditionLessons,
  ...inequalityLessons,
];

let built: readonly HighItemFamily[] | undefined;
export function highItemFamilies(): readonly HighItemFamily[] {
  return (built ??= HIGH_LESSON_SPECS.flatMap(({ lesson, specs }) =>
    specs.map((s) => createHighItemFamily(lesson, s)),
  ));
}
