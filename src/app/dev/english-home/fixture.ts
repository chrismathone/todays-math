/**
 * `/dev/english-home` 의 지어낸 자료 — 듣기 홈 시연과 같은 듣기 과제에 지문 과제를 더한다. 운영 자료가 아니다.
 *
 * - `normal` 보통 날: 오늘 듣기 하나 · 마감이 남은 지문 하나(2026-12-24 운영에서 센 양 — 학생마다 듣기 과제 하나, 지문은 어쩌다 하나)
 * - `many` 하루 여러 개: 듣기 과제 둘(월수금 · 수금)에 지문 마감이 겹쳐 오늘 넷 · 내일 셋 · 30일 다섯(원장님 2026-12-24 «하루에 여러개 과제가 있으면?»)
 * - `busy` 밀린 날: 밀린 듣기 둘 · 오늘 · 배정한 듣기 · 지문 넷(하나는 마감이 지남) · 주간 오답
 * - `clear` 다 마친 날
 */
import type { EnglishHomeSources } from "@/components/learn/english-home/useEnglishHome";
import type {
  ReadingSource,
  ReadingWeeklySource,
} from "@/components/learn/english-reading/source";
import type { PracticeToday } from "@/components/learn/english-listening/practice/types";
import type { EnglishReadingStudentTask } from "@/contracts/englishReadingStudent.contract";
import type { PracticeStudentCalendar } from "@/contracts/listeningPracticeHttp.contract";

import {
  fixtureAssignments,
  fixtureCalendar,
  fixtureToday,
} from "../listening-home/fixture";

export const HOME_TODAY = "2026-12-23";
export type HomeDevScene = "normal" | "many" | "busy" | "clear";

const task = (
  n: number,
  title: string,
  dueDate: string | null,
  over: Partial<EnglishReadingStudentTask> = {},
): EnglishReadingStudentTask => ({
  taskId: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  title,
  startDate: "2026-12-01",
  dueDate,
  total: 8,
  status: "new",
  attempts: 0,
  score: null,
  best: null,
  closed: false,
  ...over,
});
const submitted = (score: number) =>
  ({ status: "submitted", attempts: 1, score, best: score }) as const;

const PAST = [
  task(1, "1주차 지문 — 북극의 여름", "2026-12-05", submitted(88)),
  task(2, "2주차 지문 — 종이의 여행", "2026-12-12", submitted(75)),
];
const TASKS: Record<HomeDevScene, EnglishReadingStudentTask[]> = {
  normal: [...PAST, task(3, "3주차 지문 — 개구리 · 도서관", "2026-12-26")],
  many: [
    ...PAST,
    task(7, "어휘 확인 — 2주차", "2026-12-11", submitted(90)),
    task(8, "어법 모음 — 시제", "2026-12-18", submitted(80)),
    task(9, "2주차 요약문 쓰기", "2026-12-18", { total: 4 }),
    task(10, "3주차 지문 — 개구리 · 도서관", "2026-12-23", {
      status: "open",
      attempts: 1,
    }),
    task(11, "어법 모음 — 관계대명사", "2026-12-23", { total: 10 }),
    task(12, "어휘 확인 — 3주차", "2026-12-24", { total: 12 }),
    task(13, "3주차 요약문 쓰기", "2026-12-24", { total: 4 }),
    task(14, "4주차 지문 — 별을 세는 사람들", "2026-12-30", { total: 6 }),
    task(15, "어법 모음 — 가정법", "2026-12-30", { total: 10 }),
    task(16, "어휘 확인 — 4주차", "2026-12-30", { total: 12 }),
  ],
  busy: [
    ...PAST,
    task(5, "어법 모음 — 관계대명사", "2026-12-20", { total: 10 }),
    task(3, "3주차 지문 — 개구리 · 도서관", "2026-12-24", {
      status: "open",
      attempts: 1,
    }),
    task(4, "4주차 지문 — 별을 세는 사람들", "2026-12-31", { total: 6 }),
    task(6, "겨울방학 읽기 — 사라지는 시냇물", null, { total: 12 }),
  ],
  clear: PAST,
};

/** 둘째 듣기 과제(수 · 금 5문항) — 날에 과제 한 줄을, 오늘 몫에 다섯 문항을 더한다 */
const SECOND = "hw-second";
function withSecond(
  calendar: PracticeStudentCalendar,
): PracticeStudentCalendar {
  return {
    ...calendar,
    days: calendar.days.map((day) => {
      const first = day.homeworks.find((h) => h.homeworkId === "hw-steps");
      const weekday = new Date(day.date).getUTCDay();
      if (!first || weekday === 1 || day.date < "2026-12-09") return day;
      const past = day.date < HOME_TODAY;
      const today = day.date === HOME_TODAY;
      return {
        ...day,
        homeworks: [
          ...day.homeworks,
          {
            ...first,
            homeworkId: SECOND,
            year: 2026,
            round: 1,
            kind: "high" as const,
            planned: 5,
            done: past ? 5 : 0,
            firstTryCorrect: past ? 4 : null,
            state: past ? "done" : today ? "open" : "upcoming",
            canDo: today,
          },
        ],
      };
    }),
  };
}
function withSecondToday(today: PracticeToday): PracticeToday {
  const first = today.homeworks[0]!;
  return {
    ...today,
    homeworks: [
      first,
      {
        ...first,
        homeworkId: SECOND,
        late: [],
        items: first.items.slice(0, 5).map((item, i) => ({
          ...item,
          setId: `${SECOND}-set`,
          itemId: `${SECOND}-${i}`,
          year: 2026,
          kind: "high" as const,
          runId: null,
          status: "todo" as const,
        })),
      },
    ],
  };
}

export function homeDevSources(scene: HomeDevScene): EnglishHomeSources {
  const listening = scene === "busy" || scene === "clear" ? scene : "quiet";
  return {
    listening: {
      today: async () => {
        const today = fixtureToday(HOME_TODAY, listening);
        return scene === "many" ? withSecondToday(today) : today;
      },
      calendar: async (month) => {
        const calendar = fixtureCalendar(month, HOME_TODAY, listening);
        return scene === "many" ? withSecond(calendar) : calendar;
      },
      assignments: async () => fixtureAssignments(listening),
    },
    reading: { tasks: async () => TASKS[scene] } as unknown as ReadingSource,
    weekly: {
      weekly: async () => ({
        weeks: [
          scene === "busy"
            ? { count: 5, solvedLater: 0 }
            : { count: 0, solvedLater: 0 },
        ],
      }),
    } as unknown as ReadingWeeklySource,
    hrefs: {
      portion: () => "/dev/listening-home",
      assignment: () => "/dev/listening-home",
      task: () => "/dev/english-reading",
      weekly: "/dev/english-reading",
    },
    now: () => new Date(`${HOME_TODAY}T03:00:00.000Z`),
  };
}
