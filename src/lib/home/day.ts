/** 홈의 날짜 셈 · 날짜 글자 — 학원 날짜(YYYY-MM-DD)만 받는다. 화면과 서버가 같이 쓴다. */
import { kstDateOf, kstDateTimeLabel } from "@/lib/kstDate";

const DAY_MS = 86_400_000;
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"] as const;
const at = (day: string) => new Date(`${day}T00:00:00Z`);

/** YYYY-MM-DD 에 날을 더한다. */
export const addDays = (day: string, days: number): string =>
  new Date(at(day).getTime() + days * DAY_MS).toISOString().slice(0, 10);

/** 두 날의 사이 — 뒤가 늦으면 양수 */
export const daysBetween = (from: string, to: string): number =>
  Math.round((at(to).getTime() - at(from).getTime()) / DAY_MS);

/** 그날이 든 주 — 월요일부터 일곱 날. */
export function weekOf(day: string): string[] {
  const monday = addDays(day, -((at(day).getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

/** «토» */
export const weekdayOf = (day: string) => WEEKDAYS[at(day).getUTCDay()]!;

/** «12월 26일» */
export const monthDay = (day: string) =>
  `${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일`;

/** «12월 26일 토요일» */
export const dayTitle = (day: string) =>
  `${monthDay(day)} ${weekdayOf(day)}요일`;

/** 마감까지 — «오늘 마감» · «내일 마감» · «3일 남음» · «2일 지남» */
export function dueLabel(today: string, due: string): string {
  const left = daysBetween(today, due);
  if (left === 0) return "오늘 마감";
  if (left === 1) return "내일 마감";
  return left > 0 ? `${left}일 남음` : `${-left}일 지남`;
}

/** 지금의 학원 날짜와 시각 — 분까지. 같은 분이면 같은 글자다. */
export function kstNow(now: Date): { day: string; time: string } {
  return { day: kstDateOf(now), time: kstDateTimeLabel(now).slice(11, 16) };
}
