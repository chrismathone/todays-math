/**
 * 그날 그 반의 수업 시간 — 순수 함수. DB 도 시계도 안 본다.
 */
import { parseEywaSchedules, weekdayKeyOf } from "@/lib/tests/lessonDay";

export type LessonTime = { start: string; end: string };

/** 이 안의 쉬는 시간은 한 수업으로 잇는다 — 16:20~17:15 · 17:15~18:10 이 두 줄로 서지 않게 */
const BREAK_MINUTES = 15;

const minutes = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/**
 * 이어진 교시는 한 칸으로 합친다. 교시를 못 받은 반은 null(모른다), 그날 수업이 없으면 빈 배열.
 * 요일 · 유효 기간의 판정은 자동 출제(`classHasLessonOn`)와 같다 — `homeLessonTimes.test.ts` 가 견준다.
 */
export function lessonTimesOn(raw: unknown, day: string): LessonTime[] | null {
  const schedules = parseEywaSchedules(raw);
  if (!schedules) return null;
  const weekday = weekdayKeyOf(day);
  const periods = schedules
    .filter(
      (item) =>
        item.dayOfWeek === weekday &&
        item.validFrom <= day &&
        (item.validTo === null || day <= item.validTo),
    )
    .map((item) => ({ start: item.startTime, end: item.endTime }))
    .sort(
      (a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end),
    );
  const merged: LessonTime[] = [];
  for (const period of periods) {
    const last = merged.at(-1);
    if (last && minutes(period.start) - minutes(last.end) <= BREAK_MINUTES) {
      if (period.end > last.end) last.end = period.end;
    } else merged.push({ ...period });
  }
  return merged;
}
