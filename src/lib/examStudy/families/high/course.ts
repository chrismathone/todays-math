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
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { stableStringify } from "../../identity";
import { formatFractions } from "./fractions";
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
export function highLessonFamilies(
  course: string,
  lesson: string,
): readonly HighItemFamily[] {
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
      throw Error(
        `${s.key} ${course}의 유형 하나는 1 ~ ${info.perType}문항입니다(지금 ${s.more.count}).`,
      );
    const args = pickMore(
      s,
      [],
      taken,
      (a) => passes(lesson, s, a),
      places,
      undefined,
      lessonSame,
      true,
    );
    out.push(
      withPrintedFractions(createHighItemFamily(lesson, { ...s, args })),
    );
  }
  return out;
}

/** 인쇄하는 칸만 바꾼다. 조건값과 그림 사양에는 저작할 때 쓴 수식이 있을 수 있다. */
function printedText({ content, answer, solution, rubric }: ExamStudyDraft) {
  return {
    content: formatFractions(content),
    answer: formatFractions(answer),
    solution: formatFractions(solution),
    ...(rubric && {
      rubric: JSON.parse(
        JSON.stringify(rubric, (_, value) =>
          typeof value === "string" ? formatFractions(value) : value,
        ),
      ) as typeof rubric,
    }),
  };
}

/** 공통수학2부터 고르기를 마친 유형에만 적용한다. 공개 판과 확장 판은 이 등록부를 거치지 않는다. */
function withPrintedFractions(family: HighItemFamily): HighItemFamily {
  const domain = family.paramDomain;
  if (domain.kind !== "finite")
    throw Error(`${family.id}의 조건을 나열할 수 없습니다.`);
  // 두 생성기 모두 조건을 나열한 순서대로 generate(0, i)를 낸다. 서술형은 저작 순서와 다를 수 있다.
  const variants = new Map(
    domain.enumerate().map((p, i) => [stableStringify(p), i]),
  );
  const notes = new Map(family.high.notes);
  for (const [key, note] of notes) {
    if (note.distractors.length) {
      notes.set(key, {
        ...note,
        distractors: note.distractors.map(formatFractions),
      });
    }
  }
  return {
    ...family,
    high: { ...family.high, notes },
    generate(seed, variant) {
      const raw = family.generate(seed, variant);
      return { ...raw, ...printedText(raw) };
    },
    verify(item) {
      // 원문과 인쇄본을 일대일로 대조한 뒤에만 검산기가 읽는 표기를 복원한다.
      // 괄호 명령을 일괄 삭제하면 원래 있던 명령까지 사라지고 변조도 숨길 수 있다.
      const variant = variants.get(stableStringify(item.parameters));
      if (variant === undefined) return family.verify(item);
      const raw = family.generate(0, variant);
      const printed = printedText(raw);
      if (
        item.content !== printed.content ||
        item.answer !== printed.answer ||
        item.solution !== printed.solution ||
        (printed.rubric
          ? stableStringify(item.rubric ?? null) !==
            stableStringify(printed.rubric)
          : item.rubric !== undefined)
      ) {
        return {
          valid: false,
          checks: [],
          errors: ["등록한 문항의 인쇄본과 다릅니다."],
        };
      }
      return family.verify({
        ...item,
        content: raw.content,
        answer: raw.answer,
        solution: raw.solution,
        rubric: raw.rubric,
      });
    },
  };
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
