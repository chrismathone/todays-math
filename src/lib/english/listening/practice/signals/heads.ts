/**
 * 듣기평가 연습 신호 — 기간 · 회차 안의 판 · 실전 줄 읽기(계산의 입력 칸). 🔴 이 칸이 저장되는 판마다의 결과를 정하므로 계산 파일과
 * 같이 규칙 판 지문에 든다(`listeningPracticeSignalsRulesVersion.test.ts`) — 칸을 바꾸면 규칙 판을 올릴지 지문만 고칠지 고른다.
 * 연습 저장소와 같은 규칙 — 모든 매개변수에 형을 적고, 시각은 글자로 꺼낸다(`store.ts` 머리말).
 */
import type { ExamState } from "../exam";
import type { PracticeSql } from "../store";

const TS = (col: string) =>
  `to_char(${col} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

/** 기간 안에 연 문항 판 — 신호 계산에 쓰는 칸만(🔴 답 · 정답은 판 상태에서 — 검토 F1 · F2) */
export interface SignalRunRow {
  id: string;
  student_id: string;
  set_id: string;
  item_id: string;
  set_version: number;
  revision: number;
  /** `state.answers` — 고른 답을 고른 차례대로 */
  answers: number[] | null;
  /** `state.item.answer` — 판을 연 때의 정답 */
  answer_key: number | null;
  /** 실전에서 틀린 문항을 이은 판 */
  carried: boolean;
  dictation_form: "basic" | "advanced" | null;
  homework_id: string | null;
  started_at: string;
  finished_at: string | null;
}
export async function signalRunsOf(
  tx: PracticeSql,
  studentIds: readonly string[],
  range: { from: string; to: string } | null,
  setId?: string,
): Promise<SignalRunRow[]> {
  if (!studentIds.length) return [];
  const values: unknown[] = [[...studentIds]];
  const where = ["r.student_id = ANY($1::text[]::uuid[])"];
  if (range) {
    values.push(range.from, range.to);
    where.push(
      `r.started_at >= $${values.length - 1}::timestamptz AND r.started_at < $${values.length}::timestamptz`,
    );
  }
  if (setId) {
    values.push(setId);
    where.push(`r.set_id = $${values.length}::uuid`);
  }
  return tx.query<SignalRunRow>(
    `SELECT r.id::text AS id, r.student_id::text AS student_id, r.set_id::text AS set_id, r.item_id::text AS item_id,
       r.set_version::int AS set_version, r.revision::int AS revision, r.state->'answers' AS answers,
       (r.state->'item'->>'answer')::int AS answer_key, (r.state->>'fromExam') IS NOT NULL AS carried,
       r.state->'dictation'->>'form' AS dictation_form,
       r.homework_id::text AS homework_id, ${TS("r.started_at")} AS started_at, ${TS("r.finished_at")} AS finished_at
     FROM english_listening_practice_run r
     WHERE ${where.join(" AND ")}
     ORDER BY r.started_at, r.id`,
    values,
  );
}

export interface SignalExamRow {
  id: string;
  student_id: string;
  set_id: string;
  set_version: number;
  revision: number;
  state: ExamState;
  started_at: string;
  finished_at: string | null;
}
export async function signalExamsOf(
  tx: PracticeSql,
  studentIds: readonly string[],
  range: { from: string; to: string } | null,
  setId?: string,
): Promise<SignalExamRow[]> {
  if (!studentIds.length) return [];
  const values: unknown[] = [[...studentIds]];
  const where = ["e.student_id = ANY($1::text[]::uuid[])"];
  if (range) {
    values.push(range.from, range.to);
    where.push(
      `e.started_at >= $${values.length - 1}::timestamptz AND e.started_at < $${values.length}::timestamptz`,
    );
  }
  if (setId) {
    values.push(setId);
    where.push(`e.set_id = $${values.length}::uuid`);
  }
  return tx.query<SignalExamRow>(
    `SELECT e.id::text AS id, e.student_id::text AS student_id, e.set_id::text AS set_id,
       e.set_version::int AS set_version, e.revision::int AS revision, e.state, ${TS("e.started_at")} AS started_at,
       ${TS("e.finished_at")} AS finished_at
     FROM english_listening_practice_exam e
     WHERE ${where.join(" AND ")}
     ORDER BY e.started_at, e.id`,
    values,
  );
}
