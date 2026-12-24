/**
 * 학생 달력의 셈(원장님 2026-12-23) — 날마다의 표지는 검사표와 같은 `homeworkDays` 하나에서 온다. 자료의 이름은 부르는 쪽이 붙인다.
 */
import type {
  PracticeCalendarEntry,
  PracticeHomeworkExamDay,
} from "@/contracts/listeningPracticeHttp.contract";
import type { PracticeHomeworkMode } from "@/contracts/listeningPracticeSteps.contract";
import {
  addDays,
  HOMEWORK_LATE_DAYS,
  planForDate,
  type PlannedItem,
} from "./homework";
import { homeworkDays, type FirstTryOf } from "./report";

type DaysInput = Parameters<typeof homeworkDays>[0];

export interface CalendarHomework {
  homeworkId: string;
  mode: PracticeHomeworkMode;
  settings: DaysInput["settings"];
  sequence: readonly PlannedItem[];
  /** 거둔 날 — 거둔 과제는 한 것이 있는 날만 보인다 */
  cancelledDate: string | null;
  records: DaysInput["records"];
  /** «실전처럼» 낸 과제의 판 — 열어만 둔 것도 */
  exams: readonly PracticeHomeworkExamDay[];
}

type Bare = Pick<
  PracticeCalendarEntry,
  | "homeworkId"
  | "mode"
  | "planned"
  | "done"
  | "firstTryCorrect"
  | "score"
  | "state"
  | "canDo"
> & { /** 그날 자료 — 푸는 차례 */ setIds: string[] };
export interface CalendarDay {
  date: string;
  homeworks: Bare[];
}

const setsOf = (plan: readonly PlannedItem[]) => [
  ...new Set(plan.map((p) => p.setId)),
];
const byDate = (days: Map<string, Bare[]>): CalendarDay[] =>
  [...days]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, homeworks]) => ({ date, homeworks }));

export function calendarEntries(input: {
  studentId: string;
  from: string;
  to: string;
  today: string;
  homeworks: readonly CalendarHomework[];
  firstTry?: FirstTryOf;
}): CalendarDay[] {
  const { today } = input;
  const days = new Map<string, Bare[]>();
  for (const hw of input.homeworks) {
    for (const fact of homeworkDays({ ...input, ...hw })) {
      const { date, mark } = fact;
      const done = fact.done.length;
      if (hw.cancelledDate && !done) continue;
      const exam = hw.exams.find((e) => e.date === date);
      const state =
        mark === null
          ? "upcoming"
          : mark === "done"
            ? fact.late
              ? "late"
              : "done"
            : exam && !exam.finished
              ? "partial"
              : mark;
      const entry: Bare = {
        homeworkId: hw.homeworkId,
        mode: hw.mode,
        planned: fact.planned,
        done,
        firstTryCorrect: done
          ? fact.done.filter((d) => d.firstTry?.correct).length
          : null,
        score: exam?.finished ? exam.score : null,
        state,
        canDo:
          !hw.cancelledDate &&
          mark !== "done" &&
          date <= today &&
          date >= addDays(today, -HOMEWORK_LATE_DAYS),
        setIds: setsOf(planForDate(hw.settings, hw.sequence, date)),
      };
      days.set(date, [...(days.get(date) ?? []), entry]);
    }
  }
  return byDate(days);
}

/** 내일부터 `within` 날 안에서 가까운 과제 날 셋 */
export function upcomingDays(
  homeworks: readonly {
    id: string;
    mode: PracticeHomeworkMode;
    settings: DaysInput["settings"];
    sequence: readonly PlannedItem[];
  }[],
  today: string,
  within: number,
): CalendarDay[] {
  const days = new Map<string, Bare[]>();
  for (let k = 1; k <= within && days.size < 3; k++) {
    const date = addDays(today, k);
    const entries = homeworks.flatMap((hw): Bare[] => {
      const plan = planForDate(hw.settings, hw.sequence, date);
      return plan.length
        ? [
            {
              homeworkId: hw.id,
              mode: hw.mode,
              planned: plan.length,
              done: 0,
              firstTryCorrect: null,
              score: null,
              state: "upcoming",
              canDo: false,
              setIds: setsOf(plan),
            },
          ]
        : [];
    });
    if (entries.length) days.set(date, entries);
  }
  return byDate(days);
}
