/**
 * 영어 홈의 «진행 중인 과제» — 지문 과제와 듣기평가 연습의 과제를 한 꼴로 모은다.
 *
 * 범위 판정은 각 과제의 저장소 것을 그대로 쓴다(지문 `listTasks` · 듣기 `homeworkScope`). 한쪽을 못 읽어도 다른 쪽은
 * 보인다 — 못 읽은 쪽은 `failed` 로 알려 화면이 «과제 없음»으로 말하지 않게 한다.
 */
import "server-only";

import type { HomeEnglish, HomeEnglishTask } from "@/contracts/home.contract";
import { addDays } from "@/lib/home/day";
import { kstDateOf } from "@/lib/kstDate";
import type { ScopeViewer } from "@/lib/ownerScope";

import { practiceDatabase } from "./listening/practice/runtime.server";
import { homeworkScope, type PracticeSql } from "./listening/practice/store";
import { readingDatabase } from "./reading/runtime.server";
import { listTasks, type ReadingSql } from "./reading/store";

/** 곧 시작할 과제까지 보인다 */
const AHEAD_DAYS = 7;
const LIMIT = 12;

/** 마감이 가까운 것부터 · 마감이 없는 것은 뒤로 */
const byDeadline = (a: HomeEnglishTask, b: HomeEnglishTask) =>
  (a.endDate ?? "9999").localeCompare(b.endDate ?? "9999") ||
  a.startDate.localeCompare(b.startDate) ||
  a.title.localeCompare(b.title, "ko");

export async function readingHomeTasks(
  sql: ReadingSql,
  viewer: ScopeViewer,
  today: string,
): Promise<HomeEnglishTask[]> {
  const rows = await listTasks(sql, viewer);
  return rows
    .filter(
      (row) =>
        !row.cancelled_at &&
        row.start_date <= addDays(today, AHEAD_DAYS) &&
        // 마감이 지났어도 판정을 기다리는 답이 있으면 아직 교사의 일이다
        (!row.end_date || row.end_date >= today || row.pending > 0),
    )
    .map((row) => ({
      id: row.id,
      title: row.title,
      startDate: row.start_date,
      endDate: row.end_date,
      targets: row.targets,
      done: row.submitted,
      pending: row.pending,
      dueToday: true,
    }))
    .sort(byDeadline)
    .slice(0, LIMIT);
}

export async function listeningHomeTasks(
  sql: PracticeSql,
  viewer: ScopeViewer,
  today: string,
): Promise<HomeEnglishTask[]> {
  const scope = homeworkScope(viewer, 3);
  const rows = await sql.query<{
    id: string;
    start_date: string;
    end_date: string;
    weekdays: number[] | null;
    targets: number;
    done: number;
    classes: string[] | null;
    student: string | null;
  }>(
    `SELECT h.id::text AS id, to_char(h.start_date, 'YYYY-MM-DD') AS start_date, to_char(h.end_date, 'YYYY-MM-DD') AS end_date,
       h.settings->'weekdays' AS weekdays, t.targets, t.classes, t.student,
       (SELECT count(DISTINCT r.student_id)::int FROM english_listening_practice_run r
          JOIN english_listening_practice_homework_target g ON g.homework_id = r.homework_id AND g.student_id = r.student_id
          WHERE r.homework_id = h.id AND r.homework_date = $1::date AND r.finished_at IS NOT NULL AND g.revoked_at IS NULL) AS done
     FROM english_listening_practice_homework h
     CROSS JOIN LATERAL (
       SELECT count(*)::int AS targets, array_agg(DISTINCT c.name) FILTER (WHERE c.name IS NOT NULL) AS classes,
         min(s.name) FILTER (WHERE c.name IS NULL) AS student
       FROM english_listening_practice_homework_target g
       JOIN student s ON s.id = g.student_id
       LEFT JOIN class c ON c.id = g.class_id
       WHERE g.homework_id = h.id AND g.revoked_at IS NULL) t
     WHERE h.cancelled_at IS NULL AND h.end_date >= $1::date AND h.start_date <= $2::date AND ${scope.sql}
     ORDER BY h.end_date, h.id
     LIMIT ${LIMIT}`,
    [today, addDays(today, AHEAD_DAYS), ...scope.values],
  );
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay() || 7;
  return rows
    .map((row) => ({
      id: row.id,
      title: listeningTitle(row.classes ?? [], row.student, row.targets),
      startDate: row.start_date,
      endDate: row.end_date,
      targets: row.targets,
      done: row.done,
      pending: 0,
      dueToday:
        row.start_date <= today && (row.weekdays?.includes(weekday) ?? true),
    }))
    .sort(byDeadline);
}

/** 듣기 과제에는 제목이 없다 — 받는 반(없으면 학생)의 이름으로 부른다. */
function listeningTitle(
  classes: string[],
  student: string | null,
  targets: number,
): string {
  if (classes.length)
    return classes.length > 1
      ? `${classes[0]} 외 ${classes.length - 1}개 반`
      : classes[0]!;
  if (!student) return "받는 학생 없음";
  return targets > 1 ? `${student} 외 ${targets - 1}명` : student;
}

export async function loadEnglishHome(
  viewer: ScopeViewer,
  open: { reading: boolean; listening: boolean },
  now = new Date(),
): Promise<HomeEnglish> {
  const today = kstDateOf(now);
  const failed: HomeEnglish["failed"] = [];
  const read = async (
    kind: HomeEnglish["failed"][number],
    load: () => Promise<HomeEnglishTask[]>,
  ) => {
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
    read("reading", () => readingHomeTasks(readingDatabase, viewer, today)),
    read("listening", () =>
      listeningHomeTasks(practiceDatabase, viewer, today),
    ),
  ]);
  return { today, reading, listening, failed };
}
