/**
 * 듣기평가 연습 — 숙제의 날짜와 «그날 할 문항»(D-166). 결정적 순수 함수다.
 *
 * 서일 Power Listening 숙제 설정(분석 보고서 §4.1)을 기능으로 따랐다.
 *  - 시작: 회차를 고르면 그 학년의 **그 회차부터 차례로**(해 → 회차), 유형을 고르면 **그 유형만 되풀이**.
 *  - 네 회차를 다 돌면(원장님 2026-12-11 — 교사 Wire A): 기본은 **같은 학년 변형으로 한 단계 올림**
 *    (실제 → 하 → 중 → 상, 그 단계의 세트가 없으면 건너뛰고 상 다음에 멈춘다) · 설정으로 «다음 학년(같은 난이도)» ·
 *    «멈춤». 🔴 차례는 만든 때 얼린다 — 그때 없던 변형 세트는 나중에 들어와도 그 숙제에 안 든다.
 *  - 난이도: 실제(original) · 하 · 중 · 상.
 *  - 요일 · 하루 문항 수(1~20) · 기간(시작일 ~ 끝일, 학원 날짜). 쉬는 날 달력은 두지 않는다(요일과 기간으로만).
 *  - 받아쓰기 범위(없음 · 전부 · 틀린 것만) · 형(기본 · 심화 — 교사가 정한다) · 합격선(50~100, 기본 70) · 미달이면 다시.
 *  - 늦은 숙제: 그날 몫을 기한(그날) 뒤 7일까지 받는다 — 검사표에 «늦음»으로 따로 찍힌다(`report.ts`).
 * 그날 할 문항 = 시작일부터 그 전날까지의 숙제 날 수 × 하루 문항 수 자리에서 하루 문항 수만큼.
 * 🔴 밀린 날을 다음 날로 넘기지 않는다(서일처럼 날마다 새 몫). 회차 모드는 차례 끝에서 멈추고, 유형 모드는 처음으로 돈다.
 */
import type { DictationForm } from "./dictation";
import type { DictationScope } from "./flow";
import {
  LISTENING_PRACTICE_GRADES,
  LISTENING_PRACTICE_SET_KINDS,
  type ListeningPracticeGrade,
  type ListeningPracticeSetKind,
} from "@/contracts/listeningPractice.contract";

/** 네 회차를 다 돌면 — 같은 학년 한 단계 위(기본) · 다음 학년 · 멈춤 */
export const HOMEWORK_AFTER_ROUNDS = [
  "nextLevel",
  "nextGrade",
  "stop",
] as const;
export type HomeworkAfterRounds = (typeof HOMEWORK_AFTER_ROUNDS)[number];
/** 늦은 숙제를 받는 날 수 — 기한(그날) 뒤 이만큼 */
export const HOMEWORK_LATE_DAYS = 7;

export type HomeworkStart =
  | { mode: "round"; grade: ListeningPracticeGrade; year: number; round: 1 | 2 }
  | {
      mode: "type";
      type: string;
      types?: string[];
      grades: ListeningPracticeGrade[];
    };
/** 유형 과제가 고른 유형 전부 — 하나면 `type` 만, 둘 이상이면 `types`(원장님 2026-12-23) */
export const homeworkStartTypes = (
  start: Pick<Extract<HomeworkStart, { mode: "type" }>, "type" | "types">,
): readonly string[] => start.types ?? [start.type];

export interface HomeworkPlanSettings {
  start: HomeworkStart;
  kind: ListeningPracticeSetKind;
  /** ISO 요일: 1 = 월 … 7 = 일 */
  weekdays: number[];
  itemsPerDay: number;
  startDate: string;
  endDate: string;
  dictationScope: DictationScope;
  dictationForm: DictationForm;
  passMark: number;
  retryBelowPass: boolean;
  /** 없으면 기본(`nextLevel`) — 회차 모드에서만 뜻이 있다 */
  afterRounds?: HomeworkAfterRounds;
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
/** 학원 날짜(YYYY-MM-DD)에 날 수를 더한다 */
export const addDays = (date: string, days: number) =>
  dateOf(dayNumber(date) + days);
/** `to` − `from` 날 수 */
export const daysBetween = (from: string, to: string) =>
  dayNumber(to) - dayNumber(from);
/** ISO 요일(1 = 월) */
export function isoWeekday(date: string): number {
  return ((new Date(Date.parse(`${date}T00:00:00Z`)).getUTCDay() + 6) % 7) + 1;
}

const ladderKey = (s: Pick<CatalogSetSummary, "grade" | "year" | "round">) =>
  LISTENING_PRACTICE_GRADES.indexOf(s.grade) * 10_000 + s.year * 10 + s.round;

/** 숙제의 문항 차례 — 같은 입력이면 언제나 같은 차례 */
export function homeworkSequence(
  settings: Pick<HomeworkPlanSettings, "start" | "kind" | "afterRounds">,
  sets: readonly CatalogSetSummary[],
): PlannedItem[] {
  const ladderOf = (kind: ListeningPracticeSetKind) =>
    sets
      .filter((s) => s.kind === kind)
      .sort(
        (a, b) => ladderKey(a) - ladderKey(b) || a.setId.localeCompare(b.setId),
      );
  const start = settings.start;
  let chosen: CatalogSetSummary[];
  if (start.mode === "type")
    chosen = ladderOf(settings.kind).filter((s) =>
      start.grades.includes(s.grade),
    );
  else {
    const after = settings.afterRounds ?? "nextLevel";
    const from = ladderOf(settings.kind).filter(
      (s) =>
        ladderKey(s) >= ladderKey(start) &&
        (after === "nextGrade" || s.grade === start.grade),
    );
    const above =
      after === "nextLevel"
        ? LISTENING_PRACTICE_SET_KINDS.slice(
            LISTENING_PRACTICE_SET_KINDS.indexOf(settings.kind) + 1,
          ).flatMap((kind) =>
            ladderOf(kind).filter((s) => s.grade === start.grade),
          )
        : [];
    chosen = [...from, ...above];
  }
  const types = start.mode === "type" ? homeworkStartTypes(start) : null;
  const out: PlannedItem[] = [];
  for (const set of chosen)
    for (const item of [...set.items].sort((a, b) => a.number - b.number))
      if (!types || types.includes(item.type))
        out.push({ setId: set.setId, itemId: item.itemId });
  return out;
}

/**
 * 직접 고른 문항으로 낸 과제의 범위 칸 — 문항을 고르는 데 쓰지 않지만 설정 계약이 비워 둘 수 없다. **회차가 있는 첫 문항의 회차**를
 * 적는다(담은 것이 모두 만든 자료면 회차가 없다 — `null` · 화면이 보낸 회차를 그대로 둔다):
 *  - 이 기능을 모르는 옛 판은 문항을 얼린 차례(`sequence`)에서 읽으므로 푸는 문항은 같고, 이 칸은 선생님 화면의 «무엇을» 글에만 쓴다
 *    («2025 1회부터 변형 상»). 실제로 처음 푸는 회차라 가장 덜 틀린 말이다.
 *  - `mode: "round"` 여야 한다 — `type` 이면 `planForDate` 가 차례를 처음으로 되돌려 되풀이한다.
 *  - `afterRounds: "stop"` — 다 내면 끝난다(더 올라갈 단계가 없다).
 */
export function settingsForPicked<
  T extends Pick<HomeworkPlanSettings, "start" | "kind" | "afterRounds">,
>(
  settings: T,
  first: Pick<CatalogSetSummary, "grade" | "year" | "round" | "kind"> | null,
): T {
  const { start } = settings;
  return {
    ...settings,
    start: first
      ? {
          mode: "round",
          grade: first.grade,
          year: first.year,
          round: first.round,
        }
      : start.mode === "round"
        ? start
        : { mode: "round", grade: start.grades[0]!, year: 2026, round: 1 },
    kind: first?.kind ?? settings.kind,
    afterRounds: "stop",
  };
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

/** 지난달(YYYY-MM) — 1월이면 전해 12월 */
export function previousMonth(month: string): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}
