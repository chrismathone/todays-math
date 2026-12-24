/**
 * 한 판으로 만드는 과목(공통수학2 부터)의 등록부. 공통수학1 의 공개한 판(`highItemFamilies`) · 확장 판
 * (`highExpansionFamilies`)과 따로 있고, 그 둘의 목록 · 조건 · 판 번호를 바꾸지 않는다.
 *
 * 공통수학1 과 다른 점:
 * - 유형마다 `args`를 손으로 적지 않는다. 모든 유형이 `more`로 과목의 문항 수(`perType`, 공통수학2 는 열)를 고른다.
 * - 차시마다 따로 고른다. 겹침의 열쇠(`Taken`) · 정답 번호 · «같은 수» 열쇠는 그 차시 안에서만 센다 — 다른 차시에
 *   유형을 더해도 이 차시의 문항은 글자까지 그대로다(여러 작업자가 차시를 나누어 맡는다).
 * - «같은 수» 열쇠는 처음부터 쓴다(`More.same`이 있는 유형). 차시 안에서는 등록한 차례대로 고른다.
 */
import { highCourse } from "../reasoning/high/courses";
import { COURSE_LESSONS } from "./courseLessons";
import { createHighItemFamily, type HighItemFamily } from "./family";
import { passes } from "./index";
import { pickMore, Taken } from "./more";
import type { HighLessonSpecs } from "./spec";

const built = new Map<string, readonly HighItemFamily[]>();

/** 과목의 차시 목록(등록한 유형이 없는 차시도). */
export function courseLessonSpecs(course: string): readonly HighLessonSpecs[] {
  const list = COURSE_LESSONS[course];
  if (!list) throw Error(`한 판으로 만드는 과목이 아닙니다. ${course}`);
  return list;
}

/** 한 차시의 유형. 유형이 없으면 빈 목록이다. 차시마다 한 번만 만든다. */
export function highLessonFamilies(course: string, lesson: string): readonly HighItemFamily[] {
  const cached = built.get(lesson);
  if (cached) return cached;
  const own = courseLessonSpecs(course).find((l) => l.lesson === lesson);
  if (!own) throw Error(`${course}에 없는 차시입니다. ${lesson}`);
  const out = buildLessonFamilies(course, own);
  built.set(lesson, out);
  return out;
}

/** 차시 하나를 등록부처럼 만든다(시험이 등록하지 않은 유형으로도 부른다). */
export function buildLessonFamilies(
  course: string,
  { lesson, specs }: HighLessonSpecs,
): HighItemFamily[] {
  const info = highCourse(course);
  const taken = new Taken();
  const places = new Map<string, number>();
  const lessonSame = new Set<string>();
  const keys = new Set<string>();
  const out: HighItemFamily[] = [];
  for (const s of specs) {
    if (keys.has(s.key)) throw Error(`${lesson} 유형 키가 겹칩니다. ${s.key}`);
    keys.add(s.key);
    if (s.args.length || !s.more)
      throw Error(`${s.key} ${course}의 유형은 more로만 조건을 고릅니다.`);
    // 유형 하나의 문항 수는 상한이다. 모자라면 고른 데까지 내고(`upTo`), 하나도 못 고르면 멈춘다(빈 유형).
    if (!(s.more.count >= 1 && s.more.count <= info.perType!))
      throw Error(`${s.key} ${course}의 유형 하나는 1 ~ ${info.perType}문항입니다(지금 ${s.more.count}).`);
    const args = pickMore(s, [], taken, (a) => passes(lesson, s, a), places, undefined, lessonSame, true);
    out.push(createHighItemFamily(lesson, { ...s, args }));
  }
  return out;
}

/** 과목 전체(차시 표의 차례). `only`를 주면 그 차시들만. */
export function highCourseFamilies(
  course: string,
  only?: ReadonlySet<string>,
): readonly HighItemFamily[] {
  return courseLessonSpecs(course)
    .filter((l) => !only || only.has(l.lesson))
    .flatMap((l) => highLessonFamilies(course, l.lesson));
}
