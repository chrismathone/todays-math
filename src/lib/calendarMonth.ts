/** 달력 셈과 날짜 글자 — 날짜는 전부 `YYYY-MM-DD`, 달은 `YYYY-MM`. 듣기 검사표와 오락실 검사표가 같이 쓴다. */

/** ISO 요일(1 = 월 … 7 = 일) */
export function isoWeekday(date: string): number {
  return ((new Date(Date.parse(`${date}T00:00:00Z`)).getUTCDay() + 6) % 7) + 1;
}

/** 그 달의 첫날 ~ 끝날 */
export function monthRange(month: string): { from: string; to: string } {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return {
    from: `${month}-01`,
    to: `${month}-${String(last).padStart(2, "0")}`,
  };
}

/** 지난달(YYYY-MM) — 1월이면 전해 12월 */
export function previousMonth(month: string): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}
export function nextMonth(month: string): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}
export const monthOf = (date: string) => date.slice(0, 7);
export const monthNumber = (month: string) => Number(month.slice(5));

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"] as const;
/** ISO 요일(1 = 월) → 글자 */
export const weekdayChar = (iso: number) => WEEKDAYS[iso - 1] ?? "";
export const weekdayOf = (date: string) => weekdayChar(isoWeekday(date));
/** 11-24 */
export const md = (date: string) => date.slice(5);
/** 11-24(화) */
export const mdw = (date: string) => `${md(date)}(${weekdayOf(date)})`;

export const percentText = (v: number | null) => (v === null ? "—" : `${v}%`);
