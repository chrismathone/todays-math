/**
 * 듣기평가 연습 — 숙제의 날짜와 «그날 할 문항»(D-166). 결정적 순수 함수다.
 *
 * 서일 Power Listening 숙제 설정(분석 보고서 §4.1)을 기능으로 따랐다.
 *  - 시작: 회차를 고르면 **거기서부터 위로 차례로**(학년 → 해 → 회차), 유형을 고르면 **그 유형만 되풀이**.
 *  - 난이도: 실제(original) · 하 · 중 · 상 — 그 난이도의 세트만 쓴다.
 *  - 요일 · 하루 문항 수(1~20) · 기간(시작일 ~ 끝일, 학원 날짜).
 *  - 받아쓰기 범위(없음 · 전부 · 틀린 것만) · 형(기본 · 심화 · 학생이 고름) · 합격선(50~100) · 미달이면 다시.
 * 그날 할 문항 = 시작일부터 그 전날까지의 숙제 날 수 × 하루 문항 수 자리에서 하루 문항 수만큼.
 * 🔴 밀린 날을 다음 날로 넘기지 않는다(서일처럼 날마다 새 몫). 회차 모드는 사다리 끝에서 멈추고, 유형 모드는 처음으로 돈다.
 */
import type { DictationForm } from "./dictation";
import type { DictationScope } from "./flow";
import {
  LISTENING_PRACTICE_GRADES,
  type ListeningPracticeGrade,
  type ListeningPracticeSetKind,
} from "@/contracts/listeningPractice.contract";

export type HomeworkStart =
  | { mode: "round"; grade: ListeningPracticeGrade; year: number; round: 1 | 2 }
  | { mode: "type"; type: string; grades: ListeningPracticeGrade[] };

export interface HomeworkPlanSettings {
  start: HomeworkStart;
  kind: ListeningPracticeSetKind;
  /** ISO 요일: 1 = 월 … 7 = 일 */
  weekdays: number[];
  itemsPerDay: number;
  startDate: string;
  endDate: string;
  dictationScope: DictationScope;
  dictationForm: DictationForm | null;
  passMark: number;
  retryBelowPass: boolean;
}

/** 숙제 차례를 짜는 데 필요한 세트 요약(문항 글 · 정답은 필요 없다) */
export interface CatalogSetSummary {
  setId: string;
  grade: ListeningPracticeGrade;
  year: number;
  round: 1 | 2;
  kind: ListeningPracticeSetKind;
  items: { itemId: string; number: number; type: string }[];
}

export interface PlannedItem {
  setId: string;
  itemId: string;
}

const DAY_MS = 86_400_000;
const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY_MS;
const dateOf = (day: number) =>
  new Date(day * DAY_MS).toISOString().slice(0, 10);
/** ISO 요일(1 = 월) */
export function isoWeekday(date: string): number {
  return ((new Date(Date.parse(`${date}T00:00:00Z`)).getUTCDay() + 6) % 7) + 1;
}

const ladderKey = (s: Pick<CatalogSetSummary, "grade" | "year" | "round">) =>
  LISTENING_PRACTICE_GRADES.indexOf(s.grade) * 10_000 + s.year * 10 + s.round;

/** 숙제의 문항 차례 — 같은 입력이면 언제나 같은 차례 */
export function homeworkSequence(
  settings: Pick<HomeworkPlanSettings, "start" | "kind">,
  sets: readonly CatalogSetSummary[],
): PlannedItem[] {
  const ladder = sets
    .filter((s) => s.kind === settings.kind)
    .sort(
      (a, b) => ladderKey(a) - ladderKey(b) || a.setId.localeCompare(b.setId),
    );
  const start = settings.start;
  const chosen =
    start.mode === "round"
      ? ladder.filter((s) => ladderKey(s) >= ladderKey(start))
      : ladder.filter((s) => start.grades.includes(s.grade));
  const out: PlannedItem[] = [];
  for (const set of chosen)
    for (const item of [...set.items].sort((a, b) => a.number - b.number))
      if (start.mode === "round" || item.type === start.type)
        out.push({ setId: set.setId, itemId: item.itemId });
  return out;
}

/** 그날이 숙제 날이면 몇 번째 숙제 날인가(0부터). 기간 밖 · 요일 밖이면 null. */
export function homeworkDayIndex(
  settings: Pick<HomeworkPlanSettings, "weekdays" | "startDate" | "endDate">,
  date: string,
): number | null {
  if (date < settings.startDate || date > settings.endDate) return null;
  if (!settings.weekdays.includes(isoWeekday(date))) return null;
  let count = 0;
  for (let d = dayNumber(settings.startDate); d < dayNumber(date); d++)
    if (settings.weekdays.includes(isoWeekday(dateOf(d)))) count++;
  return count;
}

/** 그날 할 문항 — 숙제 날이 아니거나 차례가 끝났으면 빈 목록 */
export function planForDate(
  settings: Pick<
    HomeworkPlanSettings,
    "start" | "weekdays" | "startDate" | "endDate" | "itemsPerDay"
  >,
  sequence: readonly PlannedItem[],
  date: string,
): PlannedItem[] {
  const day = homeworkDayIndex(settings, date);
  if (day === null || !sequence.length) return [];
  const from = day * settings.itemsPerDay;
  if (settings.start.mode === "round")
    return sequence.slice(from, from + settings.itemsPerDay);
  const count = Math.min(settings.itemsPerDay, sequence.length);
  return Array.from(
    { length: count },
    (_, k) => sequence[(from + k) % sequence.length]!,
  );
}

/** 기간 안 숙제 날짜(문항이 남은 날만) — 달력 · 검사표가 쓴다 */
export function homeworkDates(
  settings: Pick<
    HomeworkPlanSettings,
    "start" | "weekdays" | "startDate" | "endDate" | "itemsPerDay"
  >,
  sequence: readonly PlannedItem[],
  from: string,
  to: string,
): string[] {
  const out: string[] = [];
  const first = Math.max(dayNumber(from), dayNumber(settings.startDate));
  const last = Math.min(dayNumber(to), dayNumber(settings.endDate));
  for (let d = first; d <= last; d++) {
    const date = dateOf(d);
    if (planForDate(settings, sequence, date).length) out.push(date);
  }
  return out;
}

/** 그 달(YYYY-MM)의 첫날 · 끝날 */
export function monthRange(month: string): { from: string; to: string } {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return {
    from: `${month}-01`,
    to: `${month}-${String(last).padStart(2, "0")}`,
  };
}
