import type { ExamStudyCourse } from "@/contracts/examStudy.contract";

// The link carries curriculum names only. It never carries a test id, a bank
// item, a teacher/student name, an answer, a difficulty or a save instruction.
const grades = [
  "초3",
  "초4",
  "초5",
  "초6",
  "중1",
  "중2",
  "중3",
] as const satisfies readonly ExamStudyCourse[];
type Grade = (typeof grades)[number];
export type ReasoningScope = { course: Grade; lessons: string[] };
export const EXAM_PRACTICE_VIEW = "exam-practice";
type Lesson = { chapter: string; section: string };
export const lessonKey = (c: Lesson) => c.chapter + "::" + c.section;

const isLesson = (v: string) => {
  const parts = v.split("::");
  return (
    parts.length === 2 &&
    parts.every(
      (s) => s.trim().length > 0 && s.length <= 160 && !/[\x00-\x1f]/.test(s),
    )
  );
};

export function readReasoningScope(
  params: Record<string, string | string[] | undefined>,
): ReasoningScope | undefined {
  const course = grades.find((g) => g === params.grade);
  if (!course || !params.lesson) return;
  const entries = Array.isArray(params.lesson)
    ? params.lesson
    : [params.lesson];
  if (
    entries.length > 30 ||
    !entries.length ||
    entries.some((s) => !isLesson(s))
  )
    return;
  return { course, lessons: [...new Set(entries)] };
}

export function reasoningScopeHref(
  scopes: readonly { group: string; detail?: string; label: string }[],
): string | undefined {
  const grade = scopes[0]?.group;
  if (!grade || scopes.some((s) => s.group !== grade || !s.detail)) return;
  const range = readReasoningScope({
    grade,
    lesson: scopes.map((s) =>
      lessonKey({ chapter: s.detail!, section: s.label }),
    ),
  });
  if (!range) return;
  const path = examPracticeHref(range);
  // Never truncate a selection and silently present the remaining lessons.
  return path.length <= 6000 ? path : undefined;
}

export function examPracticeHref(scope?: ReasoningScope): string {
  if (!scope) return `/#${EXAM_PRACTICE_VIEW}`;
  const params = new URLSearchParams({ grade: scope.course });
  for (const lesson of scope.lessons) params.append("lesson", lesson);
  return `/?${params}#${EXAM_PRACTICE_VIEW}`;
}
