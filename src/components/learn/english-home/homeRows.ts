/**
 * 학생 «오늘 영어» 홈의 셈 — 듣기 몫 · 배정한 듣기 · 지문 과제를 «할 과제» 한 줄과 달력 한 칸으로 바꾼다. 화면은 이 함수들만 부른다.
 */
import type { ListeningStudentListItem } from "@/contracts/englishListeningStudentHttp.contract";
import type { EnglishReadingStudentTask } from "@/contracts/englishReadingStudent.contract";
import type { PracticeCalendarState } from "@/contracts/listeningPracticeHttp.contract";

import {
  addDays,
  dayLabel as weekdayLabel,
  type CalendarDayView,
  type CalendarItem,
} from "../english-listening/home/calendarView";
import {
  LATE_DAYS,
  portionTitle,
} from "../english-listening/home/ListeningHome";
import {
  homeworkPortions,
  isExamPortion,
  portionLeft,
  portionLine,
  type HomeworkPortion,
} from "../english-listening/practice/homework";
import type { PracticeToday } from "../english-listening/practice/types";
import { taskAction, taskStatus } from "../english-reading/labels";

export interface EnglishHomeHrefs {
  portion: (homeworkId: string, date: string) => string;
  assignment: (id: string) => string;
  task: (taskId: string) => string;
  weekly: string;
}

export interface HomeRow {
  key: string;
  kind: "listening" | "reading";
  title: string;
  meta: string;
  /** 하는 날 · 마감 날 — 급한 차례의 열쇠. 없으면 null(맨 뒤) */
  due: string | null;
  /** 날이 없는 줄이 «n일 남음» 자리에 적는 말 */
  undated?: string;
  href: string;
  action: string;
}

/** 학원의 날(서울) — YYYY-MM-DD */
export const schoolDay = (at: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(at);

const portionFinished = (portion: HomeworkPortion) =>
  isExamPortion(portion)
    ? !!portion.exam?.finished
    : portionLeft(portion).length === 0;

/** 급한 차례 — 밀린 것 → 오늘 → 가까운 마감 → 마감 없는 것. 같은 날이면 적은 차례 그대로 */
export const byUrgency = (rows: readonly HomeRow[]): HomeRow[] =>
  [...rows].sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));

/**
 * 줄 앞의 말과 색 — 듣기든 지문이든 날짜로만 정한다. 앞날은 마감이다: «7일 뒤»라고 적으면 7일 뒤에 할 것으로 읽힌다
 * (원장님 2026-12-24 «마감인데 … 31일날 풀것같이 되어있네»).
 */
export function dueWord(
  row: Pick<HomeRow, "due" | "undated">,
  today: string,
): { text: string; tone: "late" | "today" | "ahead" } {
  if (row.due === null)
    return { text: row.undated ?? "마감 없음", tone: "ahead" };
  const left = Math.round(
    (Date.parse(row.due) - Date.parse(today)) / 86_400_000,
  );
  if (left < 0) return { text: `${-left}일 지남`, tone: "late" };
  if (left === 0) return { text: "오늘", tone: "today" };
  return { text: left === 1 ? "내일까지" : `${left}일 남음`, tone: "ahead" };
}

/** 할 듣기 — 밀린 몫 · 오늘 몫 · 선생님이 배정한 듣기 */
export function listeningRows(
  today: PracticeToday | null,
  assignments: readonly ListeningStudentListItem[],
  hrefs: Pick<EnglishHomeHrefs, "portion" | "assignment">,
): HomeRow[] {
  const portions = homeworkPortions(today).filter((p) => !portionFinished(p));
  const row = (p: HomeworkPortion): HomeRow => ({
    key: p.key,
    kind: "listening",
    title: portionTitle(p),
    meta: [
      p.late
        ? `${weekdayLabel(p.date)} 몫 · ${weekdayLabel(addDays(p.date, LATE_DAYS))}까지`
        : null,
      isExamPortion(p) ? portionLine(p) : `${portionLeft(p).length}문항 남음`,
    ]
      .filter(Boolean)
      .join(" · "),
    due: p.date,
    href: hrefs.portion(p.homework.homeworkId, p.date),
    action: p.items.some((i) => i.status !== "todo") ? "이어 하기" : "시작",
  });
  return [
    ...portions.map(row),
    ...assignments
      .filter((a) => a.status === "ready" || a.status === "in_progress")
      .map((a): HomeRow => {
        const doing = a.status === "in_progress";
        const due = schoolDay(new Date(a.closesAt));
        return {
          key: a.id,
          kind: "listening",
          title: a.title,
          meta: `${a.mode === "practice" ? "듣기 연습" : "짧은 평가"} · ${weekdayLabel(due)}까지`,
          due,
          href: hrefs.assignment(a.id),
          action: doing ? "이어 하기" : "열기",
        };
      }),
  ];
}

/** 할 지문 과제 — 낸 것과 받는 기간이 지난 것은 뺀다 */
export function readingRows(
  tasks: readonly EnglishReadingStudentTask[],
  hrefs: Pick<EnglishHomeHrefs, "task">,
): HomeRow[] {
  return tasks
    .filter((task) => !task.closed && task.status !== "submitted")
    .map((task) => ({
      key: task.taskId,
      kind: "reading",
      title: task.title,
      // 마감이 없다는 말은 줄 앞의 말(dueWord)이 한다
      meta: `${task.dueDate ? `${weekdayLabel(task.dueDate)}까지 · ` : ""}문항 ${task.total}개`,
      due: task.dueDate,
      href: hrefs.task(task.taskId),
      action: taskAction(task),
    }));
}

/** 오늘 칸에 선 지문의 끝말 — 언제까지인가 */
function untilWord(due: string | null, today: string): string {
  if (due === null) return "마감 없음";
  if (due === today) return "오늘까지";
  const day = `${Number(due.slice(8))}일까지`;
  return due.slice(0, 7) === today.slice(0, 7)
    ? day
    : `${Number(due.slice(5, 7))}월 ${day}`;
}

/**
 * 지문 과제 → 달력. 달력의 칸은 «그날 할 것»으로 읽히므로 마감 날에 두지 않는다(원장님 2026-12-24 «오늘부터 할 일로 보이게»):
 *  - 할 것 · 푸는 중인 것은 오늘 칸 — 낼 때까지 날마다 오늘로 따라온다
 *  - 낸 것은 낸 날
 *  - 안 낸 채 마감이 지난 것은 마감 날(듣기의 «안 함»과 같다)
 */
export function readingDays(
  tasks: readonly EnglishReadingStudentTask[],
  month: string,
  today: string,
  hrefs: Pick<EnglishHomeHrefs, "task">,
): CalendarDayView[] {
  return tasks.flatMap((task) => {
    const due = task.dueDate;
    const submitted = task.status === "submitted";
    const overdue = !submitted && due !== null && due < today;
    const date = submitted ? (task.submittedOn ?? due) : overdue ? due : today;
    if (!date?.startsWith(month)) return [];
    const state: PracticeCalendarState = submitted
      ? "done"
      : task.status === "open"
        ? "partial"
        : overdue
          ? "missed"
          : "open";
    const word = state === "open" ? untilWord(due, today) : undefined;
    // 안 푼 채 받는 기간이 지난 것만 열 수 없다 — 풀다 만 것은 저장된 답으로 제출할 수 있다
    const openable = !(task.closed && task.status === "new");
    return [
      {
        date,
        homeworks: [
          {
            key: task.taskId,
            kind: "reading",
            state,
            chip:
              submitted && task.score !== null
                ? `지문 ${task.score}점`
                : `지문 ${task.total}문항`,
            label: task.title,
            title: task.title,
            line: submitted
              ? taskStatus(task).text
              : `${due && !word ? `${weekdayLabel(due)}까지 · ` : ""}문항 ${task.total}개`,
            link: openable
              ? { href: hrefs.task(task.taskId), action: taskAction(task) }
              : null,
            word,
            rolls: !submitted && !overdue && due !== today,
          },
        ],
      },
    ];
  });
}

const finished = (item: CalendarItem) =>
  item.state === "done" || item.state === "late";

/** 같은 날은 한 칸으로 — 날짜 차례. 한 날 안에서는 남은 것이 먼저다(칸이 모자라 «외 n개»로 접히는 쪽은 끝낸 것) */
export function mergeDays(
  ...lists: readonly (readonly CalendarDayView[])[]
): CalendarDayView[] {
  const byDate = new Map<string, CalendarDayView>();
  for (const { date, homeworks } of lists.flat())
    byDate.set(date, {
      date,
      homeworks: [...(byDate.get(date)?.homeworks ?? []), ...homeworks],
    });
  return [...byDate.values()]
    .map(({ date, homeworks }) => ({
      date,
      homeworks: homeworks.sort(
        (a, b) => Number(finished(a)) - Number(finished(b)),
      ),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
