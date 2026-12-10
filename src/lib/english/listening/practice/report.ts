/**
 * 듣기평가 연습 — 교사 검사표 · 학생 리포트(A4) · 학생 회차 리포트(D-166). 순수 함수다(기록은 부르는 쪽이 읽어 넘긴다).
 *
 * 서일 IMS «숙제 검사 · Report»(분석 보고서 §4.2)를 기능으로 따랐고, 셈은 교사 Wire A(원장님 2026-12-11)의 것이다.
 *  - 달력: 숙제 날마다 ○(done) · △(partial) · X(missed) · 오늘 아직(open) · 앞날은 비움. 늦게 한 날은 따로 표시(late).
 *  - 수행률 = ○ 날 ÷ 숙제 날. 합격률 = 받아쓰기 **첫 번에** 합격한 날 ÷ 숙제 날(받아쓰기 없는 숙제는 없음 — 대신
 *    «한 번에 맞힘»). 한 번에 맞힘 = 처음 고른 답이 맞은 문항 ÷ 푼 문항. 받아쓰기 평균은 처음 점수로.
 *  - 🔴 «숙제 날»은 **오늘 전**의 숙제 날이다(오늘은 칸에만 찍고 셈에서 뺀다). 늦게 다 한 날도 ○ 로 세고 «늦음» 수를 따로 낸다.
 *  - 🔴 셈은 `homeworkDays` → `summarizeDays` 한 길이다. 검사표의 학생 줄과 학생 리포트(A4)의 숙제 칸이 같은 원천이다.
 * 🔴 그날 계획에 없는 문항의 기록은 세지 않는다(계획이 바뀐 뒤의 옛 기록이 섞이지 않게). 취소한 날부터는 숙제 날이 아니다.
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

/** 숙제 한 날 · 한 문항의 기록. `late` = 기한(그날) 뒤에 끝냈다 */
export interface HomeworkItemRecord {
  studentId: string;
  date: string;
  itemId: string;
  record: ItemRecord;
  late: boolean;
}

export type CheckPlanSettings = Pick<
  HomeworkPlanSettings,
  | "start"
  | "weekdays"
  | "startDate"
  | "endDate"
  | "itemsPerDay"
  | "dictationScope"
  | "passMark"
>;

/** 학생 한 명 · 숙제 한 날의 사실 — 검사표와 리포트가 모두 이것에서 센다 */
export interface DayFact {
  date: string;
  mark: DayMark | null;
  /** 늦게 끝낸 문항이 있다 */
  late: boolean;
  planned: number;
  /** 계획에 든 끝낸 문항 */
  done: { itemId: string; record: ItemRecord }[];
  /** 이 숙제에 받아쓰기가 있다 */
  dictation: boolean;
  passMark: number;
  /** 다 한 날의 받아쓰기 합격 — 첫 번에 · 다시 해서 · 아님(null) */
  pass: "first" | "retry" | null;
  /** 오늘 전의 숙제 날 — 셈에 든다 */
  counted: boolean;
}

interface DaysInput {
  settings: CheckPlanSettings;
  sequence: readonly PlannedItem[];
  records: readonly HomeworkItemRecord[];
  from: string;
  to: string;
  today: string;
  /** 취소한 날(학원 날짜) — 이날부터는 숙제 날이 아니다 */
  cancelledDate?: string | null;
}

function planned(input: Omit<DaysInput, "records" | "today">) {
  const dates = homeworkDates(
    input.settings,
    input.sequence,
    input.from,
    input.to,
  ).filter((d) => !input.cancelledDate || d < input.cancelledDate);
  const plans = new Map(
    dates.map((date) => [
      date,
      new Set(
        planForDate(input.settings, input.sequence, date).map((p) => p.itemId),
      ),
    ]),
  );
  return { dates, plans };
}

/** 학생 · 날 · 문항마다 하나 — 끝난 기록이 있으면 먼저 끝난 것 */
function pick(
  records: readonly HomeworkItemRecord[],
  plans: Map<string, Set<string>>,
) {
  const out = new Map<string, Map<string, HomeworkItemRecord>>();
  for (const r of records) {
    if (!plans.get(r.date)?.has(r.itemId)) continue;
    const key = `${r.studentId}|${r.date}`;
    const day = out.get(key) ?? new Map<string, HomeworkItemRecord>();
    const prior = day.get(r.itemId);
    if (!prior || (!prior.record.done && r.record.done)) day.set(r.itemId, r);
    out.set(key, day);
  }
  return out;
}

function dayFact(
  date: string,
  plan: Set<string>,
  day: Map<string, HomeworkItemRecord> | undefined,
  settings: CheckPlanSettings,
  today: string,
): DayFact {
  const done = [...(day?.values() ?? [])].filter((r) => r.record.done);
  const mark = dayMark(plan.size, done.length, date, today);
  const dictation = settings.dictationScope !== "none";
  let pass: DayFact["pass"] = null;
  if (mark === "done" && dictation) {
    const dictated = done.filter((r) => r.record.dictationAttempts > 0);
    if (dictated.every((r) => r.record.dictationPassed !== false))
      pass = dictated.every((r) => r.record.dictationFirstPassed === true)
        ? "first"
        : "retry";
  }
  return {
    date,
    mark,
    late: done.some((r) => r.late),
    planned: plan.size,
    done: done.map((r) => ({ itemId: r.itemId, record: r.record })),
    dictation,
    passMark: settings.passMark,
    pass,
    counted: mark !== null && date < today,
  };
}

/** 학생 한 명 · 숙제 한 벌의 기간 안 숙제 날 */
export function homeworkDays(
  input: DaysInput & { studentId: string },
): DayFact[] {
  const { dates, plans } = planned(input);
  const records = pick(
    input.records.filter((r) => r.studentId === input.studentId),
    plans,
  );
  return dates.map((date) =>
    dayFact(
      date,
      plans.get(date)!,
      records.get(`${input.studentId}|${date}`),
      input.settings,
      input.today,
    ),
  );
}

const percent = (part: number, whole: number) =>
  whole ? Math.round((100 * part) / whole) : null;
const average = (values: number[]) =>
  values.length
    ? Math.round(values.reduce((a, b) => a + b, 0) / values.length)
    : null;

export interface HomeworkSummary {
  /** 숙제 날(오늘 전) */
  dueDays: number;
  doneDays: number;
  partialDays: number;
  missedDays: number;
  /** 늦게 한 문항이 있는 날 */
  lateDays: number;
  performanceRate: number | null;
  itemsPlanned: number;
  itemsDone: number;
  firstTryCorrect: number;
  firstTryRate: number | null;
  /** 받아쓰기를 한 문항 */
  dictated: number;
  /** 받아쓰기가 있는 숙제의 숙제 날 — 합격률의 분모 */
  dictationDays: number;
  passFirstDays: number;
  passRetryDays: number;
  passRate: number | null;
  /** 처음 받아쓰기 점수의 평균 */
  averageScore: number | null;
}

export function summarizeDays(days: readonly DayFact[]): HomeworkSummary {
  const counted = days.filter((d) => d.counted);
  const items = counted.flatMap((d) => d.done.map((x) => x.record));
  const dictated = items.filter((r) => r.dictationAttempts > 0);
  const dueDays = counted.length;
  const doneDays = counted.filter((d) => d.mark === "done").length;
  const dictationDays = counted.filter((d) => d.dictation).length;
  const passFirstDays = counted.filter((d) => d.pass === "first").length;
  const firstTryCorrect = items.filter((r) => r.firstTryCorrect).length;
  return {
    dueDays,
    doneDays,
    partialDays: counted.filter((d) => d.mark === "partial").length,
    missedDays: counted.filter((d) => d.mark === "missed").length,
    lateDays: counted.filter((d) => d.late).length,
    performanceRate: percent(doneDays, dueDays),
    itemsPlanned: counted.reduce((n, d) => n + d.planned, 0),
    itemsDone: items.length,
    firstTryCorrect,
    firstTryRate: percent(firstTryCorrect, items.length),
    dictated: dictated.length,
    dictationDays,
    passFirstDays,
    passRetryDays: counted.filter((d) => d.pass === "retry").length,
    passRate: dictationDays ? percent(passFirstDays, dictationDays) : null,
    averageScore: average(
      dictated
        .map((r) => r.dictationFirstScore)
        .filter((v): v is number => v !== null),
    ),
  };
}

export type CheckSheetRow = {
  studentId: string;
  marks: Record<string, DayMark | null>;
  late: Record<string, boolean>;
} & HomeworkSummary;

export interface CheckSheet {
  month: string;
  from: string;
  to: string;
  dates: string[];
  rows: CheckSheetRow[];
  /** 오늘 전 마지막 숙제 날에 하나도 안 한 학생 */
  lastDue: { date: string; missedStudentIds: string[] } | null;
  totals: {
    students: number;
    performanceRate: number | null;
    passRate: number | null;
    firstTryRate: number | null;
    averageScore: number | null;
  };
}

export function checkSheet(input: {
  settings: CheckPlanSettings;
  sequence: readonly PlannedItem[];
  studentIds: readonly string[];
  records: readonly HomeworkItemRecord[];
  month: string;
  today: string;
  cancelledDate?: string | null;
}): CheckSheet {
  const { from, to } = monthRange(input.month);
  const { dates } = planned({ ...input, from, to });
  const rows = input.studentIds.map((studentId): CheckSheetRow => {
    const days = homeworkDays({ ...input, from, to, studentId });
    return {
      studentId,
      marks: Object.fromEntries(days.map((d) => [d.date, d.mark])),
      late: Object.fromEntries(days.map((d) => [d.date, d.late])),
      ...summarizeDays(days),
    };
  });
  const lastDate = dates.filter((d) => d < input.today).at(-1) ?? null;
  const mean = (values: (number | null)[]) =>
    average(values.filter((v): v is number => v !== null));
  return {
    month: input.month,
    from,
    to,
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
      firstTryRate: mean(rows.map((r) => r.firstTryRate)),
      averageScore: mean(rows.map((r) => r.averageScore)),
    },
  };
}

/** 리포트에 올릴 «가장 많이 다시 들은 문장» 수 */
export const REPORT_REPLAYED_SENTENCES = 5;

/**
 * 학생 리포트(A4 — 교사 Wire D 의 한 장)의 자료. 화면과 인쇄가 이 한 벌을 쓴다(인쇄 지면은 Hi-fi 뒤).
 * 숙제 칸 넷은 `summarizeDays` 그대로 — 검사표의 그 학생 줄과 같은 셈이다. 날마다 · 회차별 · 유형별 · 다시 들은 문장도
 * 같은 «오늘 전 숙제 날의 끝낸 문항»에서 센다.
 */
export function studentReport(input: {
  studentId: string;
  from: string;
  to: string;
  today: string;
  items: ReadonlyMap<string, { setId: string; number: number; type: string }>;
  homeworks: readonly {
    homeworkId: string;
    settings: CheckPlanSettings;
    sequence: readonly PlannedItem[];
    cancelledDate: string | null;
    records: readonly HomeworkItemRecord[];
  }[];
}) {
  const days = input.homeworks
    .flatMap((hw) =>
      homeworkDays({
        settings: hw.settings,
        sequence: hw.sequence,
        records: hw.records,
        cancelledDate: hw.cancelledDate,
        studentId: input.studentId,
        from: input.from,
        to: input.to,
        today: input.today,
      }).map((d) => ({ ...d, homeworkId: hw.homeworkId })),
    )
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.homeworkId.localeCompare(b.homeworkId),
    );
  const counted = days.filter((d) => d.counted);
  const done = counted.flatMap((d) =>
    d.done.map((x) => ({ ...x, date: d.date })),
  );
  const firstScores = (records: ItemRecord[]) =>
    average(
      records
        .map((r) => r.dictationFirstScore)
        .filter((v): v is number => v !== null),
    );

  const rounds = new Map<string, { setId: string; records: ItemRecord[] }>();
  const byType: Record<string, { done: number; firstTryCorrect: number }> = {};
  for (const x of done) {
    const item = input.items.get(x.itemId);
    const setId = item?.setId ?? "unknown";
    const round = rounds.get(setId) ?? { setId, records: [] };
    round.records.push(x.record);
    rounds.set(setId, round);
    const t = (byType[item?.type ?? "unknown"] ??= {
      done: 0,
      firstTryCorrect: 0,
    });
    t.done++;
    if (x.record.firstTryCorrect) t.firstTryCorrect++;
  }
  const replayed = done
    .flatMap((x) =>
      x.record.heardCounts.map((plays, sentence) => ({
        itemId: x.itemId,
        date: x.date,
        sentence,
        plays,
      })),
    )
    .filter((r) => r.plays > 0)
    .sort(
      (a, b) =>
        b.plays - a.plays ||
        a.date.localeCompare(b.date) ||
        a.itemId.localeCompare(b.itemId) ||
        a.sentence - b.sentence,
    )
    .slice(0, REPORT_REPLAYED_SENTENCES);

  return {
    homework: summarizeDays(days),
    days: counted.map((d) => ({
      date: d.date,
      homeworkId: d.homeworkId,
      mark: d.mark,
      late: d.late,
      planned: d.planned,
      done: d.done.length,
      firstTryCorrect: d.done.filter((x) => x.record.firstTryCorrect).length,
      dictationScore: firstScores(d.done.map((x) => x.record)),
      passMark: d.passMark,
      pass: d.pass,
    })),
    rounds: [...rounds.values()].map((r) => ({
      setId: r.setId,
      done: r.records.length,
      firstTryCorrect: r.records.filter((x) => x.firstTryCorrect).length,
      sentencePlays: r.records.reduce((n, x) => n + x.sentencePlays, 0),
      averageScore: firstScores(r.records),
    })),
    byType,
    replayed,
  };
}

export interface RoundRun {
  itemId: string;
  record: ItemRecord;
  /** 시작 시각 — 같은 문항의 여러 판 중 처음 · 마지막을 고르는 데 쓴다 */
  startedAt: string;
}

export interface RoundReport {
  items: {
    itemId: string;
    number: number;
    type: string;
    runs: number;
    /** 그 문항의 첫 판에서 처음 고른 답이 맞았나 — «한 번에 맞힘»(원장님 2026-12-11) */
    firstTry: boolean | null;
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

/**
 * 학생 한 명 · 회차 하나 — 문항마다 마지막으로 끝낸 판(끝낸 판이 없으면 마지막 판)의 기록.
 * «한 번에 맞힘»은 그 문항의 **첫 판**(답을 고른 판 가운데 가장 먼저 시작한 것)으로 센다 — 혼자 연습을 되풀이해
 * 나중 판에서 한 번에 맞혀도 «처음 고른 답»은 바뀌지 않는다.
 */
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
      const first = mine.find((r) => r.record.firstTryCorrect !== null);
      return {
        itemId: item.itemId,
        number: item.number,
        type: item.type,
        runs: mine.length,
        firstTry: first?.record.firstTryCorrect ?? null,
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
    if (item.firstTry) t.firstTryCorrect++;
    if (item.record?.dictationScore != null) {
      scoreSum += item.record.dictationScore;
      scored++;
    }
  }
  return {
    items,
    done: items.filter((i) => i.record?.done).length,
    firstTryCorrect: items.filter((i) => i.firstTry).length,
    averageScore: scored ? Math.round(scoreSum / scored) : null,
    byType,
  };
}
