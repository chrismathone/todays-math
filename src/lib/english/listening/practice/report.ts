/**
 * 듣기평가 연습 — 교사 검사표 · 학생 회차 리포트(D-166). 순수 함수다(기록은 부르는 쪽이 읽어 넘긴다).
 *
 * 서일 IMS «숙제 검사 · Report»(분석 보고서 §4.2)를 기능으로 따랐다.
 *  - 월 달력: 숙제 날마다 ○(done) · △(partial) · X(missed). 오늘 아직 안 한 날은 open, 앞날은 비운다.
 *  - 학생마다: 수행률(○ 날 / 지난 숙제 날) · 합격률(받아쓰기 합격 / 받아쓰기 한 문항) · 평균(받아쓰기 점수) ·
 *    한 번에 맞힌 수. 지난 숙제 안 한 학생.
 *  - «지난 숙제 날»은 오늘 전의 숙제 날이다. 오늘은 시작했을 때만 센다(아직 안 한 오늘이 수행률을 깎지 않는다).
 * 🔴 그날 계획에 없는 문항의 기록은 세지 않는다(계획이 바뀐 뒤의 옛 기록이 섞이지 않게).
 */
import type { ItemRecord } from "./flow";
import {
  homeworkDates,
  monthRange,
  planForDate,
  type HomeworkPlanSettings,
  type PlannedItem,
} from "./homework";

export type DayMark = "done" | "partial" | "missed" | "open";

export function dayMark(
  planned: number,
  done: number,
  date: string,
  today: string,
): DayMark | null {
  if (date > today || planned === 0) return null;
  if (done >= planned) return "done";
  if (done > 0) return "partial";
  return date === today ? "open" : "missed";
}

/** 숙제 한 날 · 한 문항의 기록(그 문항의 가장 나은 기록 — 끝난 것이 있으면 끝난 것) */
export interface HomeworkItemRecord {
  studentId: string;
  date: string;
  itemId: string;
  record: ItemRecord;
}

const percent = (part: number, whole: number) =>
  whole ? Math.round((100 * part) / whole) : null;

export interface CheckSheetRow {
  studentId: string;
  marks: Record<string, DayMark | null>;
  dueDays: number;
  doneDays: number;
  partialDays: number;
  missedDays: number;
  performanceRate: number | null;
  itemsPlanned: number;
  itemsDone: number;
  firstTryCorrect: number;
  dictated: number;
  passed: number;
  passRate: number | null;
  averageScore: number | null;
}

export interface CheckSheet {
  month: string;
  dates: string[];
  rows: CheckSheetRow[];
  /** 오늘 전 마지막 숙제 날에 하나도 안 한 학생 */
  lastDue: { date: string; missedStudentIds: string[] } | null;
  totals: {
    students: number;
    performanceRate: number | null;
    passRate: number | null;
    averageScore: number | null;
  };
}

export function checkSheet(input: {
  settings: Pick<
    HomeworkPlanSettings,
    "start" | "weekdays" | "startDate" | "endDate" | "itemsPerDay"
  >;
  sequence: readonly PlannedItem[];
  studentIds: readonly string[];
  records: readonly HomeworkItemRecord[];
  month: string;
  today: string;
}): CheckSheet {
  const { from, to } = monthRange(input.month);
  const dates = homeworkDates(input.settings, input.sequence, from, to);
  const plans = new Map(
    dates.map((date) => [
      date,
      new Set(
        planForDate(input.settings, input.sequence, date).map((p) => p.itemId),
      ),
    ]),
  );
  const byStudentDate = new Map<string, Map<string, ItemRecord>>();
  for (const r of input.records) {
    if (!plans.get(r.date)?.has(r.itemId)) continue;
    const key = `${r.studentId}|${r.date}`;
    const day = byStudentDate.get(key) ?? new Map<string, ItemRecord>();
    const prior = day.get(r.itemId);
    if (!prior || (!prior.done && r.record.done)) day.set(r.itemId, r.record);
    byStudentDate.set(key, day);
  }
  const rows = input.studentIds.map((studentId): CheckSheetRow => {
    const row: CheckSheetRow = {
      studentId,
      marks: {},
      dueDays: 0,
      doneDays: 0,
      partialDays: 0,
      missedDays: 0,
      performanceRate: null,
      itemsPlanned: 0,
      itemsDone: 0,
      firstTryCorrect: 0,
      dictated: 0,
      passed: 0,
      passRate: null,
      averageScore: null,
    };
    let scoreSum = 0;
    for (const date of dates) {
      const planned = plans.get(date)!.size;
      const day = byStudentDate.get(`${studentId}|${date}`);
      const records = [...(day?.values() ?? [])].filter((r) => r.done);
      const mark = dayMark(planned, records.length, date, input.today);
      row.marks[date] = mark;
      if (mark === null || mark === "open") continue;
      row.dueDays++;
      if (mark === "done") row.doneDays++;
      else if (mark === "partial") row.partialDays++;
      else row.missedDays++;
      row.itemsPlanned += planned;
      row.itemsDone += records.length;
      for (const r of records) {
        if (r.firstTryCorrect) row.firstTryCorrect++;
        if (r.dictationScore !== null) {
          row.dictated++;
          scoreSum += r.dictationScore;
          if (r.dictationPassed) row.passed++;
        }
      }
    }
    row.performanceRate = percent(row.doneDays, row.dueDays);
    row.passRate = percent(row.passed, row.dictated);
    row.averageScore = row.dictated
      ? Math.round(scoreSum / row.dictated)
      : null;
    return row;
  });
  const past = dates.filter((d) => d < input.today);
  const lastDate = past.at(-1) ?? null;
  const mean = (values: (number | null)[]) => {
    const real = values.filter((v): v is number => v !== null);
    return real.length
      ? Math.round(real.reduce((a, b) => a + b, 0) / real.length)
      : null;
  };
  return {
    month: input.month,
    dates,
    rows,
    lastDue: lastDate
      ? {
          date: lastDate,
          missedStudentIds: rows
            .filter((r) => r.marks[lastDate] === "missed")
            .map((r) => r.studentId),
        }
      : null,
    totals: {
      students: rows.length,
      performanceRate: mean(rows.map((r) => r.performanceRate)),
      passRate: mean(rows.map((r) => r.passRate)),
      averageScore: mean(rows.map((r) => r.averageScore)),
    },
  };
}

export interface RoundRun {
  itemId: string;
  record: ItemRecord;
  /** 시작 시각 — 같은 문항의 여러 판 중 마지막을 고르는 데 쓴다 */
  startedAt: string;
}

export interface RoundReport {
  items: {
    itemId: string;
    number: number;
    type: string;
    runs: number;
    record: ItemRecord | null;
  }[];
  done: number;
  firstTryCorrect: number;
  averageScore: number | null;
  byType: Record<
    string,
    { total: number; done: number; firstTryCorrect: number }
  >;
}

/** 학생 한 명 · 회차 하나 — 문항마다 마지막으로 끝낸 판(끝낸 판이 없으면 마지막 판) */
export function roundReport(
  set: { items: readonly { itemId: string; number: number; type: string }[] },
  runs: readonly RoundRun[],
): RoundReport {
  const items = [...set.items]
    .sort((a, b) => a.number - b.number)
    .map((item) => {
      const mine = runs
        .filter((r) => r.itemId === item.itemId)
        .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
      const chosen =
        mine.filter((r) => r.record.done).at(-1) ?? mine.at(-1) ?? null;
      return {
        itemId: item.itemId,
        number: item.number,
        type: item.type,
        runs: mine.length,
        record: chosen?.record ?? null,
      };
    });
  const byType: RoundReport["byType"] = {};
  let scoreSum = 0;
  let scored = 0;
  for (const item of items) {
    const t = (byType[item.type] ??= { total: 0, done: 0, firstTryCorrect: 0 });
    t.total++;
    if (item.record?.done) t.done++;
    if (item.record?.firstTryCorrect) t.firstTryCorrect++;
    if (item.record?.dictationScore != null) {
      scoreSum += item.record.dictationScore;
      scored++;
    }
  }
  return {
    items,
    done: items.filter((i) => i.record?.done).length,
    firstTryCorrect: items.filter((i) => i.record?.firstTryCorrect).length,
    averageScore: scored ? Math.round(scoreSum / scored) : null,
    byType,
  };
}
