/**
 * 「오늘이 이 학생의 수업일인가」 — 에이와가 동기화로 실어 준 반의 교시(`Class.eywaSchedules`, 에이와 s2_0268)와
 * 학생의 등원 요일(`StudentEnrollment.attendanceDays`)로 가른다.
 *
 * 2026-12-24 원장님 «수업이 연속 수업 아닌데» · «에이와 쪽에 보면 수업마다 요일이 있을 거니까» — 자동 출제는
 * 보고서 다음 날이 아니라 **그 학생이 다음에 수업에 오는 날 아침**에 선다(22 §7.6).
 *
 * · 교시를 아직 못 받은 반(NULL · 형식이 어긋남)은 `null` — «모른다». 부르는 쪽이 옛 규칙(그날 보고서)으로 돈다.
 * · 등원 요일이 비어 있으면 그 반의 모든 수업 요일에 온다(에이와 `enrollments.attendance_days` 의 뜻 그대로).
 * · 교시의 `validFrom ~ validTo` 밖이면 그 교시는 없는 것이다(학기가 바뀌어 요일이 바뀐 반).
 */
import { classScheduleSchema, DAYS_OF_WEEK } from "@/lib/eywa/sync-contract";

const WEEKDAY_BY_UTC_DAY = [
  "sun",
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
] as const satisfies readonly (typeof DAYS_OF_WEEK)[number][];

/** YYYY-MM-DD(KST 날짜) → 에이와 요일 열쇠(mon~sun). */
export function weekdayKeyOf(day: string): (typeof DAYS_OF_WEEK)[number] {
  return WEEKDAY_BY_UTC_DAY[new Date(`${day}T00:00:00.000Z`).getUTCDay()]!;
}

/** 받아 둔 교시를 읽는다 — 없거나 형식이 어긋나면 null(모른다). */
export function parseEywaSchedules(raw: unknown) {
  if (raw === null || raw === undefined) return null;
  const parsed = classScheduleSchema.array().safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/** 그날 그 반에 수업이 있나 — 교시를 모르면 null. */
export function classHasLessonOn(raw: unknown, day: string): boolean | null {
  const schedules = parseEywaSchedules(raw);
  if (!schedules) return null;
  const weekday = weekdayKeyOf(day);
  return schedules.some(
    (s) =>
      s.dayOfWeek === weekday &&
      s.validFrom <= day &&
      (s.validTo === null || day <= s.validTo),
  );
}

/** 그날 그 학생이 그 반 수업에 오나 — 교시를 모르면 null. */
export function studentHasLessonOn(args: {
  schedules: unknown;
  attendanceDays: readonly string[];
  day: string;
}): boolean | null {
  const lesson = classHasLessonOn(args.schedules, args.day);
  if (lesson !== true) return lesson;
  return (
    args.attendanceDays.length === 0 ||
    args.attendanceDays.includes(weekdayKeyOf(args.day))
  );
}
