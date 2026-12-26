/**
 * 영어의 «오늘 수업» — 그날 할 과제(지문 · 듣기평가 연습)를 받은 반 아래에 세우고, 학생마다 어디까지 했는지 붙인다.
 *
 * 영어 반의 시간표는 따로 없다: 그날 과제가 있는 반이 줄에 서고, 그 반이 시간표를 받았으면 수업 시간도 같이 보인다.
 * 반 없이 학생에게 따로 낸 과제는 «따로 낸 학생» 한 줄로 모은다.
 *
 * 범위 판정은 각 과제의 저장소 것을 그대로 쓴다(지문 `taskScope` · 듣기 `homeworkScope`). 한쪽을 못 읽어도 다른 쪽은
 * 보인다 — 못 읽은 쪽은 `failed` 로 알려 화면이 «과제 없음»으로 말하지 않게 한다.
 */
import "server-only";

import type { PracticeHomeworkMode } from "@/contracts/listeningPracticeSteps.contract";
import type {
  HomeClass,
  HomeEnglish,
  HomeWork,
  HomeWorkItem,
} from "@/contracts/home.contract";
import { db } from "@/lib/db";
import {
  byLessonTime,
  byName,
  HOME_CLASS_SELECT,
  homeClassHead,
} from "@/lib/home/classes";
import { weekOf } from "@/lib/home/day";
import { kstDateOf } from "@/lib/kstDate";
import type { ScopeViewer } from "@/lib/ownerScope";

import { settleExam, type ExamState } from "./listening/practice/exam";
import { planForDate, type PlannedItem } from "./listening/practice/homework";
import { practiceDatabase } from "./listening/practice/runtime.server";
import {
  homeworkScope,
  type HomeworkRow,
  type PracticeSql,
} from "./listening/practice/store";
import { readingDatabase } from "./reading/runtime.server";
import { taskScope, type ReadingSql } from "./reading/store";

/** 과제 × 받은 학생 한 줄 */
interface TargetRow {
  task_id: string;
  student_id: string;
  class_id: string | null;
  name: string;
}
export interface HomeTask {
  taskId: string;
  kind: "reading" | "listening";
  title: string;
  endDate: string | null;
  /** 이 주에서 이 과제를 하는 날 */
  days: string[];
  /** 보는 날의 과제가 아니면 비어 있다 */
  targets: {
    studentId: string;
    classId: string | null;
    name: string;
    state: HomeWorkItem["state"];
  }[];
}
const targetOf = (row: TargetRow, state: HomeWorkItem["state"]) => ({
  studentId: row.student_id,
  classId: row.class_id,
  name: row.name,
  state,
});

/**
 * 지문 과제 — 시작일부터 마감까지 날마다 «할 과제»다. 마감이 없으면 모두 낼 때까지 선다.
 * 판정 대기는 학생마다 가장 최근에 낸 차수의 것이다(`listTasks` 와 같은 셈) — 기간이 지났어도 교사의 일이라 함께 읽는다.
 */
export async function readingHomeTasks(
  sql: ReadingSql,
  viewer: ScopeViewer,
  day: string,
): Promise<{ tasks: HomeTask[]; pending: HomeEnglish["pending"] }> {
  const week = weekOf(day);
  const scope = taskScope(viewer, 3);
  const rows = await sql.query<
    TargetRow & {
      title: string;
      start_date: string;
      end_date: string | null;
      /** 낸 적이 없으면 null */
      pending: number | null;
      started: boolean;
    }
  >(
    `SELECT t.id::text AS task_id, t.title, to_char(t.start_date, 'YYYY-MM-DD') AS start_date, to_char(t.end_date, 'YYYY-MM-DD') AS end_date,
       g.student_id::text AS student_id, g.class_id::text AS class_id, s.name, last.pending,
       EXISTS (SELECT 1 FROM english_reading_attempt a WHERE a.task_id = t.id AND a.student_id = g.student_id) AS started
     FROM english_reading_task t
     JOIN english_reading_target g ON g.task_id = t.id AND g.revoked_at IS NULL
     JOIN student s ON s.id = g.student_id
     LEFT JOIN LATERAL (
       SELECT a.pending FROM english_reading_attempt a
       WHERE a.task_id = t.id AND a.student_id = g.student_id AND a.submitted_at IS NOT NULL
       ORDER BY a.ordinal DESC LIMIT 1) AS last ON TRUE
     WHERE t.cancelled_at IS NULL AND ${scope.sql}
       AND ((t.start_date <= $2::date AND (t.end_date IS NULL OR t.end_date >= $1::date)) OR last.pending > 0)
     ORDER BY t.end_date NULLS LAST, t.start_date, t.title, t.id`,
    [week[0]!, week[6]!, ...scope.values],
  );
  const pending = new Map<string, HomeEnglish["pending"][number]>();
  const tasks: HomeTask[] = [];
  for (const mine of groupBy(rows, (row) => row.task_id).values()) {
    const { task_id: taskId, title, start_date, end_date } = mine[0]!;
    const count = mine.reduce((sum, row) => sum + (row.pending ?? 0), 0);
    if (count) pending.set(taskId, { taskId, title, count });
    const open = end_date !== null || mine.some((row) => row.pending === null);
    const days = week.filter(
      (date) =>
        open && start_date <= date && (end_date === null || date <= end_date),
    );
    if (days.length)
      tasks.push({
        taskId,
        kind: "reading",
        title,
        endDate: end_date,
        days,
        targets: days.includes(day)
          ? mine.map((row) =>
              targetOf(
                row,
                row.pending === null
                  ? row.started
                    ? "partial"
                    : "open"
                  : row.pending
                    ? "pending"
                    : "done",
              ),
            )
          : [],
      });
  }
  return { tasks, pending: [...pending.values()] };
}

/**
 * 듣기 과제 — 그날 계획한 문항이 있는 날만 «할 과제»다. 하루 몫의 셈은 검사표와 같다(`planForDate`): 한 문항씩 낸 과제는
 * 계획한 문항을 다 끝내야, «실전처럼» 낸 과제는 그날의 판이 끝나야 끝난 것이다.
 */
export async function listeningHomeTasks(
  sql: PracticeSql,
  viewer: ScopeViewer,
  day: string,
  now: Date,
): Promise<HomeTask[]> {
  const week = weekOf(day);
  const scope = homeworkScope(viewer, 3);
  const homeworks = await sql.query<{
    id: string;
    settings: HomeworkRow["settings"];
    mode: PracticeHomeworkMode | null;
    items: number;
    end_date: string;
  }>(
    `SELECT h.id::text AS id, h.settings, h.mode, jsonb_array_length(h.sequence) AS items, to_char(h.end_date, 'YYYY-MM-DD') AS end_date
     FROM english_listening_practice_homework h
     WHERE h.cancelled_at IS NULL AND h.end_date >= $1::date AND h.start_date <= $2::date AND ${scope.sql}
     ORDER BY h.end_date, h.id`,
    [week[0]!, week[6]!, ...scope.values],
  );
  // 그날 몇 문항인가는 차례의 길이만으로 정해진다 — 차례(수백 문항)를 읽지 않고 빈 자리로 센다
  const planned = homeworks.map((homework) => ({
    ...homework,
    count: (date: string) =>
      planForDate(
        homework.settings,
        new Array<PlannedItem>(homework.items),
        date,
      ).length,
  }));
  const dayIds = planned.filter((item) => item.count(day)).map(({ id }) => id);
  const rows = dayIds.length
    ? await sql.query<
        TargetRow & {
          started: number;
          done: number;
          exam_id: string | null;
          exam_finished: boolean;
          exam_state: ExamState | null;
        }
      >(
        `SELECT g.homework_id::text AS task_id, g.student_id::text AS student_id, g.class_id::text AS class_id, s.name,
           runs.started, runs.done,
           e.id::text AS exam_id, e.finished_at IS NOT NULL AS exam_finished,
           CASE WHEN e.finished_at IS NULL THEN e.state END AS exam_state
         FROM english_listening_practice_homework_target g
         JOIN student s ON s.id = g.student_id
         CROSS JOIN LATERAL (
           SELECT count(*)::int AS started, (count(*) FILTER (WHERE r.phase = 'done'))::int AS done
           FROM english_listening_practice_run r
           WHERE r.homework_id = g.homework_id AND r.student_id = g.student_id AND r.homework_date = $2::date) AS runs
         LEFT JOIN english_listening_practice_homework_exam e
           ON e.homework_id = g.homework_id AND e.student_id = g.student_id AND e.homework_date = $2::date
         WHERE g.homework_id = ANY($1::text[]::uuid[]) AND g.revoked_at IS NULL`,
        [dayIds, day],
      )
    : [];
  const targets = groupBy(rows, (row) => row.task_id);
  return planned.flatMap(({ id, mode, end_date, count }) => {
    const days = week.filter((date) => count(date));
    const today = count(day);
    return days.length
      ? [
          {
            taskId: id,
            kind: "listening" as const,
            // 듣기 과제에는 이름이 없다 — 그날의 몫으로 부른다
            title:
              mode === "exam" ? `실전처럼 ${today}문항` : `하루 ${today}문항`,
            endDate: end_date,
            days,
            targets: (targets.get(id) ?? []).map((row) => {
              const finished =
                mode === "exam"
                  ? row.exam_finished ||
                    // 시각이 끝냈지만 아직 안 적힌 판도 끝난 판이다 — 화면과 같은 함수로 메모리에서만 닫는다
                    (row.exam_state !== null &&
                      settleExam(row.exam_state, now.toISOString())
                        .finishedAt !== null)
                  : row.done >= today;
              const started = mode === "exam" ? row.exam_id : row.started;
              return targetOf(
                row,
                finished ? "done" : started ? "partial" : "open",
              );
            }),
          },
        ]
      : [];
  });
}

const groupBy = <T>(rows: readonly T[], key: (row: T) => string) => {
  const groups = new Map<string, T[]>();
  for (const row of rows)
    groups.set(key(row), [...(groups.get(key(row)) ?? []), row]);
  return groups;
};

/** 과제 × 학생을 반 × 과제 × 학생으로 다시 묶는다 — 여러 반에 낸 과제는 반마다 제 학생만 싣는다. */
async function classesOf(
  tasks: HomeTask[],
  viewer: ScopeViewer,
  day: string,
): Promise<HomeClass[]> {
  const ids = [
    ...new Set(
      tasks.flatMap((task) => task.targets.flatMap((one) => one.classId ?? [])),
    ),
  ];
  // 과제의 범위가 이미 이 반들을 정했다 — 여기서는 이름과 시간만 읽는다
  const rows = ids.length
    ? await db.class.findMany({
        where: { id: { in: ids } },
        select: HOME_CLASS_SELECT,
      })
    : [];
  const heads = [
    ...rows.map((row) => homeClassHead(viewer, row, day)),
    { classId: null, name: "따로 낸 학생", grade: null, times: [] },
  ];
  return heads
    .flatMap((head): HomeClass[] => {
      const students = new Map<string, string>();
      const works = tasks.flatMap((task): HomeWork[] => {
        const mine = task.targets.filter((one) => one.classId === head.classId);
        for (const one of mine) students.set(one.studentId, one.name);
        return mine.length
          ? [
              {
                kind: task.kind,
                taskId: task.taskId,
                title: task.title,
                endDate: task.endDate,
                items: mine.map((one) => ({
                  studentId: one.studentId,
                  state: one.state,
                  testId: null,
                })),
              },
            ]
          : [];
      });
      return works.length
        ? [
            {
              ...head,
              unit: null,
              students: [...students]
                .map(([id, name]) => ({ id, name }))
                .sort(byName),
              works,
            },
          ]
        : [];
    })
    .sort(byLessonTime);
}

export async function loadEnglishHome(
  viewer: ScopeViewer,
  open: { reading: boolean; listening: boolean },
  options: { day?: string; now?: Date } = {},
): Promise<HomeEnglish> {
  const now = options.now ?? new Date();
  const today = kstDateOf(now);
  const day = options.day ?? today;
  const failed: HomeEnglish["failed"] = [];
  const read = async <T>(
    kind: HomeEnglish["failed"][number],
    load: () => Promise<T>,
  ): Promise<T | null> => {
    if (!open[kind]) return null;
    try {
      return await load();
    } catch (error) {
      console.error(`[english-home] ${kind} 과제를 읽지 못했습니다.`, error);
      failed.push(kind);
      return null;
    }
  };
  const [reading, listening] = await Promise.all([
    read("reading", () => readingHomeTasks(readingDatabase, viewer, day)),
    read("listening", () =>
      listeningHomeTasks(practiceDatabase, viewer, day, now),
    ),
  ]);
  const tasks = [...(reading?.tasks ?? []), ...(listening ?? [])];
  return {
    today,
    day,
    week: weekOf(day).map((date) => {
      const mine = tasks.filter((task) => task.days.includes(date));
      return {
        day: date,
        count: mine.length,
        flags: mine.filter((task) => task.endDate === date).length,
      };
    }),
    classes: await classesOf(tasks, viewer, day),
    pending: reading?.pending ?? [],
    failed,
  };
}
