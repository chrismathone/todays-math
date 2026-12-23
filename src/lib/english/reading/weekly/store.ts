/**
 * 지문 과제 — «주간 오답»에서 다시 푼 답의 저장(보강 계획 단계 6). 표는 `prisma/migrations/20261224033200_english_reading_weekly/migration.sql` 의
 * `english_reading_review_answer` 이고, 더하기만 한다 — 고치거나 지우는 함수가 없다.
 *
 * 🔴 이 표를 읽는 것은 «주간 오답» 서비스(`weekly/service.ts`)뿐이다. 과제 풀이 · 과제 목록 · 교사의 판정 · 에이와 결과가 읽기 시작하면
 *    이 표를 적용하기 전의 DB 에서 그 화면들까지 503 이 되고, 다시 푼 답이 과제의 수에 섞인다.
 */
import type {
  ENGLISH_READING_JUDGES,
  EnglishReadingVerdict,
} from "@/contracts/englishReading.contract";
import { kstMidnight } from "@/lib/kstDate";

import {
  DAY,
  studentTasksSince,
  TS,
  type ReadingSql,
  type ReadingViewer,
} from "../store";
import type { WeeklyReadingRecord } from "./weeklyWrong";

export interface ReviewAnswerRow {
  task_id: string;
  question_id: string;
  /** 어느 주 묶음에서 풀었나(월요일) */
  week_from: string;
  answer: string;
  verdict: EnglishReadingVerdict;
  by: (typeof ENGLISH_READING_JUDGES)[number];
  answered_at: string;
}
const COLUMNS = `r.task_id::text AS task_id, r.question_id, ${DAY("r.week_from")} AS week_from, r.answer,
  r.verdict, r.by, ${TS("r.answered_at")} AS answered_at`;

/**
 * 한 학생의 묶음을 짓는 데 드는 기록 전부 — `from`(월요일) 0시부터 제출한 차수가 있는 과제와 다시 푼 답.
 * `viewer` 를 주면 그 교사의 과제만이고, 다시 푼 답도 그 과제의 것만 붙는다.
 */
export async function weeklyRecords(
  tx: ReadingSql,
  of: { studentId: string; from: string; viewer?: ReadingViewer },
): Promise<WeeklyReadingRecord[]> {
  const since = kstMidnight(of.from);
  const tasks = await studentTasksSince(tx, of.studentId, since, of.viewer);
  // 과제가 없어도 읽는다 — 표를 적용하지 않은 배포를 오답이 생긴 학생이 아니라 첫 학생에게서 안다
  const reviews = await tx.query<ReviewAnswerRow>(
    `SELECT ${COLUMNS} FROM english_reading_review_answer r
     WHERE r.student_id = $1::uuid AND r.answered_at >= $2::timestamptz`,
    [of.studentId, since],
  );
  return tasks.map(({ task, attempts }) => ({
    task,
    revoked_at: null,
    attempts,
    reviews: reviews.filter((review) => review.task_id === task.id),
  }));
}

/**
 * 다시 푼 답을 적기 전에 줄 세운다 — 트랜잭션의 첫 문장들이다.
 *  1. 학생마다 하나 — 같은 열쇠로 거의 같이 온 두 요청 가운데 뒤의 것이 앞의 채점을 읽게.
 *  2. 요청이 가리키는 제 과제의 줄 — 취소 · 판정 · 대상에서 빼기(과제 줄을 `FOR UPDATE`)가 끝나기를 기다린다. 🔴 읽는 것은 **다음 문장**이어야
 *     기다린 뒤의 새 값을 본다(`findStudentTask` 와 같다). `taskIds` 는 요청에서 온 글자라 uuid 로 바꾸지 않고 견준다.
 */
export async function lockWeeklyAnswers(
  tx: ReadingSql,
  studentId: string,
  taskIds: readonly string[],
): Promise<void> {
  await tx.query(
    `SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtextextended($1::text, 0))`,
    [`english-reading-weekly:${studentId}`],
  );
  await tx.query(
    `SELECT t.id::text AS id FROM english_reading_task t
     WHERE t.id IN (SELECT g.task_id FROM english_reading_target g
       WHERE g.student_id = $1::uuid AND g.revoked_at IS NULL AND g.task_id::text = ANY($2::text[]))
     ORDER BY t.id FOR SHARE`,
    [studentId, taskIds],
  );
}

/** 이 학생이 이 열쇠로 이미 낸 답 — 없으면 빈 목록 */
export function reviewAnswersOf(
  tx: ReadingSql,
  studentId: string,
  requestId: string,
): Promise<ReviewAnswerRow[]> {
  return tx.query<ReviewAnswerRow>(
    `SELECT ${COLUMNS} FROM english_reading_review_answer r
     WHERE r.student_id = $1::uuid AND r.request_id = $2::uuid`,
    [studentId, requestId],
  );
}

/** 한 요청의 답을 한 문장으로 쌓는다 — 같은 학생 · 열쇠 · 과제 · 문항이 이미 있으면 표가 거절한다(`lockWeeklyAnswers` 뒤에 부른다) */
export async function insertReviewAnswers(
  tx: ReadingSql,
  of: { studentId: string; requestId: string },
  rows: readonly ReviewAnswerRow[],
): Promise<void> {
  await tx.query(
    `INSERT INTO english_reading_review_answer
       (student_id, request_id, task_id, question_id, week_from, answer, verdict, by, answered_at)
     SELECT $1::uuid, $2::uuid, x.task_id::uuid, x.question_id, x.week_from::date, x.answer, x.verdict, x.judge,
       x.answered_at::timestamptz
     FROM unnest($3::text[], $4::text[], $5::text[], $6::text[], $7::text[], $8::text[], $9::text[])
       AS x(task_id, question_id, week_from, answer, verdict, judge, answered_at)
     RETURNING question_id`,
    [
      of.studentId,
      of.requestId,
      rows.map((row) => row.task_id),
      rows.map((row) => row.question_id),
      rows.map((row) => row.week_from),
      rows.map((row) => row.answer),
      rows.map((row) => row.verdict),
      rows.map((row) => row.by),
      rows.map((row) => row.answered_at),
    ],
  );
}
