/**
 * 지문 과제 — 표 읽기 · 쓰기. 표는 `prisma/migrations/20261224033000_english_reading_task/migration.sql` 의 것이다.
 *
 * 🔴 모든 SQL 매개변수에 형을 적는다(`$1::uuid` · `$2::jsonb` …) — Prisma 6 은 문자열을 text 로 보낸다
 *    (교훈 2026-11-25). 시험은 PGlite 에 Prisma 의 형을 흉내 내어 돈다(`englishReadingFixture.ts`).
 * 🔴 날짜 · 시각은 글자로 꺼낸다(`to_char`) — 드라이버마다 Date 로 바꾸는 방식이 달라서.
 * 표가 없으면(42P01 …) `ReadingUnavailableError`(503) — DB 먼저 · 코드 나중을 지키지 않은 배포가 500 이 되지 않게.
 */
import {
  englishReadingAttemptStateSchema,
  englishReadingGradeSchema,
  englishReadingRulesSchema,
  englishReadingSnapshotSchema,
  type EnglishReadingAttemptState,
  type EnglishReadingGrade,
  type EnglishReadingLeave,
  type EnglishReadingRules,
  type EnglishReadingSnapshot,
} from "@/contracts/englishReading.contract";

import type { ReadingAnalysisTask } from "./studentAnalysis";

export interface ReadingSql {
  query<T extends object>(
    sql: string,
    values?: readonly unknown[],
  ): Promise<T[]>;
}
export interface ReadingDatabase extends ReadingSql {
  transaction<T>(run: (tx: ReadingSql) => Promise<T>): Promise<T>;
}

export class ReadingError extends Error {
  /** `detail` 은 응답 본문에 `error` 옆으로 붙는다(예: 얼리지 못한 자리 `issues`) */
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly detail?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ReadingError";
  }
}
export class ReadingUnavailableError extends ReadingError {
  constructor() {
    super(
      503,
      "UNAVAILABLE",
      "지문 과제 저장소가 준비되지 않았습니다. DB 적용 후 다시 이용해 주세요.",
    );
  }
}
export const readingNotFound = () =>
  new ReadingError(404, "NOT_FOUND", "과제를 찾을 수 없습니다.");
export const readingConflict = () =>
  new ReadingError(
    409,
    "CONFLICT",
    "다른 화면에서 바뀌었습니다. 새로고침 후 다시 시도해 주세요.",
  );
export const readingInvalid = (
  message: string,
  detail?: Record<string, unknown>,
) => new ReadingError(400, "VALIDATION_ERROR", message, detail);

export const readingCancelled = () =>
  new ReadingError(409, "CANCELLED", "취소한 과제입니다.");
export const readingRevoked = () =>
  new ReadingError(409, "REVOKED", "과제 대상에서 뺀 학생입니다.");

/** 표 · 칸이 없을 때만 503 — 다른 실패를 «DB 적용 안내»로 바꾸지 않는다 */
export function readingDatabaseError(error: unknown): never {
  const e = error as { code?: string; meta?: { code?: string } };
  if (
    ["42P01", "42703", "P2021", "P2022"].includes(e?.code ?? "") ||
    ["42P01", "42703"].includes(e?.meta?.code ?? "")
  )
    throw new ReadingUnavailableError();
  throw error;
}

export const TS = (col: string) =>
  `to_char(${col} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;
export const DAY = (col: string) => `to_char(${col}, 'YYYY-MM-DD')`;

/** `ownedRowsWhere` 와 같은 조건 — 서비스 관리자는 전부 · 지점 관리자는 그 지점 · 그 밖은 내 것(내 지점 또는 지점 없음) */
export interface ReadingViewer {
  id: string;
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  branchId?: string | null;
}
/** 과제 표의 별칭은 `t` — `first` 는 이 조건이 쓰는 첫 매개변수 번호다 */
export function taskScope(viewer: ReadingViewer, first: number) {
  if (viewer.isSuperAdmin === true) return { sql: "TRUE", values: [] };
  if (viewer.isAdmin === true && viewer.branchId)
    return { sql: `t.branch_id = $${first}::uuid`, values: [viewer.branchId] };
  return {
    sql: `t.owner_id = $${first}::uuid AND (t.branch_id IS NULL OR t.branch_id = $${first + 1}::uuid)`,
    values: [viewer.id, viewer.branchId ?? null],
  };
}

// ── 과제 ────────────────────────────────────────────────────────────────

export interface TaskRow {
  id: string;
  owner_id: string;
  branch_id: string | null;
  request_digest: string;
  revision: number;
  title: string;
  snapshot: EnglishReadingSnapshot;
  rules: EnglishReadingRules;
  start_date: string;
  end_date: string | null;
  released_at: string | null;
  created_at: string;
  cancelled_at: string | null;
}
const TASK_COLUMNS = `t.id::text AS id, t.owner_id::text AS owner_id, t.branch_id::text AS branch_id,
  t.request_digest::text AS request_digest, t.revision, t.title, t.snapshot, t.rules,
  ${DAY("t.start_date")} AS start_date, ${DAY("t.end_date")} AS end_date,
  ${TS("t.released_at")} AS released_at, ${TS("t.created_at")} AS created_at, ${TS("t.cancelled_at")} AS cancelled_at`;

/**
 * 저장된 JSON 을 지금 계약으로 다시 읽는다. 🔴 못 읽는 얼린 묶음 · 규칙(뒤 판이 쓴 꼴)은 과제째 없는 것으로 본다 —
 * 모르는 꼴을 짐작으로 채점하지 않는다.
 */
function readTask(row: TaskRow | undefined): TaskRow | null {
  if (!row) return null;
  const snapshot = englishReadingSnapshotSchema.safeParse(row.snapshot);
  const rules = englishReadingRulesSchema.safeParse(row.rules);
  if (!snapshot.success || !rules.success) return null;
  return { ...row, snapshot: snapshot.data, rules: rules.data };
}

/** 과제 한 줄을 넣는다 — 받는 학생은 `insertTargets`. 같은 교사 · 같은 멱등 열쇠가 이미 있으면 아무것도 넣지 않고 false. */
export async function insertTask(
  tx: ReadingSql,
  row: {
    id: string;
    ownerId: string;
    branchId: string | null;
    requestId: string;
    requestDigest: string;
    title: string;
    snapshot: EnglishReadingSnapshot;
    rules: EnglishReadingRules;
    startDate: string;
    endDate: string | null;
    now: string;
  },
): Promise<boolean> {
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO english_reading_task
       (id, owner_id, branch_id, request_id, request_digest, title, snapshot, rules, start_date, end_date, created_at)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::text, $6::varchar, $7::jsonb, $8::jsonb, $9::date, $10::date,
       $11::timestamptz)
     ON CONFLICT (owner_id, request_id) DO NOTHING
     RETURNING id::text AS id`,
    [
      row.id,
      row.ownerId,
      row.branchId,
      row.requestId,
      row.requestDigest,
      row.title,
      JSON.stringify(row.snapshot),
      JSON.stringify(row.rules),
      row.startDate,
      row.endDate,
      row.now,
    ],
  );
  return inserted.length > 0;
}

/**
 * 과제의 받는 학생(학생 → 고른 반, 따로 고른 학생은 null)을 한 번에(`unnest`) 넣는다.
 * 🔴 배열은 글자 배열로 보낸다 — Prisma 6 은 null 만 든 배열을 int4 배열로 보낸다. 반 없음 = 빈 글자.
 */
export async function insertTargets(
  tx: ReadingSql,
  taskId: string,
  targets: ReadonlyMap<string, string | null>,
): Promise<void> {
  await tx.query(
    `INSERT INTO english_reading_target (task_id, student_id, class_id)
     SELECT $1::uuid, x.student_id::uuid, NULLIF(x.class_id, '')::uuid
     FROM unnest($2::text[], $3::text[]) AS x(student_id, class_id)
     RETURNING student_id::text AS student_id`,
    [
      taskId,
      [...targets.keys()],
      [...targets.values()].map((classId) => classId ?? ""),
    ],
  );
}

/**
 * 받는 반 · 학생의 줄을 잡고 지금 지점을 과제의 지점과 견준다 — 하나라도 다르거나 줄이 사라졌으면 false. `studentIds` 는 비지 않는다.
 *
 * 🔴 차례는 반 → 학생, 저마다 id 차례 — 명단 이동(`eywa_transfer_owned_roster`)과 같다. 이동은 반마다 그 반의 학생을 잡으므로, 따로
 *    고른 학생도 그 학생의 반부터 잡는다(아니면 학생 차례가 어긋나 서로 물고 기다린다).
 * 🔴 세기는 KEY SHARE — 이동의 FOR UPDATE 와는 서로 기다리고, 관계 반영(`managedRelations.ts`)의 보통 UPDATE 와는 부딪히지 않는다.
 *    반영은 원천의 차례로 여러 줄을 고쳐서, SHARE 로 잡으면 물릴 수 있다. 지점은 이동 함수만 바꾼다(`eywa_class_branch_guard`).
 */
export async function lockTargetBranch(
  tx: ReadingSql,
  of: {
    branchId: string | null;
    classIds: readonly string[];
    studentIds: readonly string[];
  },
): Promise<boolean> {
  type Row = { id: string; branch_id: string | null };
  const same = (rows: Row[], ids: readonly string[]) => {
    const branches = new Map(rows.map((row) => [row.id, row.branch_id]));
    return ids.every((id) => branches.get(id.toLowerCase()) === of.branchId);
  };
  const classes = await tx.query<Row>(
    `SELECT x.id::text AS id, x.branch_id::text AS branch_id FROM class x
     WHERE x.id = ANY($1::text[]::uuid[])
       OR x.id IN (SELECT s.class_id FROM student s WHERE s.id = ANY($2::text[]::uuid[]))
     ORDER BY x.id FOR KEY SHARE`,
    [of.classIds, of.studentIds],
  );
  if (!same(classes, of.classIds)) return false;
  const students = await tx.query<Row>(
    `SELECT x.id::text AS id, x.branch_id::text AS branch_id FROM student x
     WHERE x.id = ANY($1::text[]::uuid[]) ORDER BY x.id FOR KEY SHARE`,
    [of.studentIds],
  );
  return same(students, of.studentIds);
}

export async function findTaskByRequest(
  tx: ReadingSql,
  ownerId: string,
  requestId: string,
): Promise<TaskRow | null> {
  const rows = await tx.query<TaskRow>(
    `SELECT ${TASK_COLUMNS} FROM english_reading_task t
     WHERE t.owner_id = $1::uuid AND t.request_id = $2::uuid`,
    [ownerId, requestId],
  );
  return readTask(rows[0]);
}

/** 교사가 볼 수 있는 과제 — 범위 밖이면 없는 것 */
export async function findTask(
  tx: ReadingSql,
  viewer: ReadingViewer,
  taskId: string,
  options: { lock?: boolean } = {},
): Promise<TaskRow | null> {
  const scope = taskScope(viewer, 2);
  const rows = await tx.query<TaskRow>(
    `SELECT ${TASK_COLUMNS} FROM english_reading_task t
     WHERE t.id = $1::uuid AND ${scope.sql}${options.lock ? " FOR UPDATE" : ""}`,
    [taskId, ...scope.values],
  );
  return readTask(rows[0]);
}

export interface TaskSummaryRow {
  id: string;
  title: string;
  start_date: string;
  end_date: string | null;
  created_at: string;
  cancelled_at: string | null;
  released_at: string | null;
  total: number;
  targets: number;
  submitted: number;
  pending: number;
}

/**
 * 교사의 과제 목록 — 얼린 묶음은 읽지 않는다(문항 수만 센다). 받는 학생 · 제출한 학생은 대상에서 빼지 않은 학생만,
 * 판정 대기는 학생마다 가장 최근 제출 차수의 것을 더한다. 🔴 count · sum 은 int 로 바꿔 꺼낸다.
 */
export function listTasks(
  tx: ReadingSql,
  viewer: ReadingViewer,
): Promise<TaskSummaryRow[]> {
  const scope = taskScope(viewer, 1);
  return tx.query<TaskSummaryRow>(
    `SELECT t.id::text AS id, t.title, ${DAY("t.start_date")} AS start_date, ${DAY("t.end_date")} AS end_date,
       ${TS("t.created_at")} AS created_at, ${TS("t.cancelled_at")} AS cancelled_at, ${TS("t.released_at")} AS released_at,
       (SELECT COALESCE(sum(jsonb_array_length(s->'questions')), 0)::int
          FROM jsonb_array_elements(t.snapshot->'sets') AS s) AS total,
       (SELECT count(*)::int FROM english_reading_target g
          WHERE g.task_id = t.id AND g.revoked_at IS NULL) AS targets,
       (SELECT count(*)::int FROM english_reading_target g
          WHERE g.task_id = t.id AND g.revoked_at IS NULL AND EXISTS (
            SELECT 1 FROM english_reading_attempt a
            WHERE a.task_id = g.task_id AND a.student_id = g.student_id AND a.submitted_at IS NOT NULL)) AS submitted,
       (SELECT COALESCE(sum(last.pending), 0)::int FROM english_reading_target g
          CROSS JOIN LATERAL (
            SELECT a.pending FROM english_reading_attempt a
            WHERE a.task_id = g.task_id AND a.student_id = g.student_id AND a.submitted_at IS NOT NULL
            ORDER BY a.ordinal DESC LIMIT 1) AS last
          WHERE g.task_id = t.id AND g.revoked_at IS NULL) AS pending
     FROM english_reading_task t
     WHERE ${scope.sql}
     ORDER BY t.created_at DESC
     LIMIT 200`,
    scope.values,
  );
}

export async function updateTask(
  tx: ReadingSql,
  taskId: string,
  patch: { releasedAt?: string; cancelledAt?: string },
): Promise<void> {
  await tx.query(
    `UPDATE english_reading_task
     SET released_at = COALESCE(released_at, $2::timestamptz),
         cancelled_at = COALESCE(cancelled_at, $3::timestamptz),
         revision = revision + 1
     WHERE id = $1::uuid
     RETURNING id::text AS id`,
    [taskId, patch.releasedAt ?? null, patch.cancelledAt ?? null],
  );
}

// ── 대상 ────────────────────────────────────────────────────────────────

export interface TargetRow {
  student_id: string;
  class_id: string | null;
  extra_attempts: number;
  revoked_at: string | null;
}
export function taskTargets(
  tx: ReadingSql,
  taskId: string,
): Promise<TargetRow[]> {
  return tx.query<TargetRow>(
    `SELECT g.student_id::text AS student_id, g.class_id::text AS class_id, g.extra_attempts,
       ${TS("g.revoked_at")} AS revoked_at
     FROM english_reading_target g WHERE g.task_id = $1::uuid ORDER BY g.student_id`,
    [taskId],
  );
}

/** 대상 한 줄을 고친다 — 없으면 false. `extra` 는 더할 횟수 — 상한은 부르는 쪽이 본다(넘기면 표의 CHECK 에 걸린다) */
export async function updateTarget(
  tx: ReadingSql,
  taskId: string,
  studentId: string,
  patch: { extra?: number; revokedAt?: string },
): Promise<boolean> {
  const rows = await tx.query<{ student_id: string }>(
    `UPDATE english_reading_target
     SET extra_attempts = extra_attempts + $3::int,
         revoked_at = COALESCE(revoked_at, $4::timestamptz)
     WHERE task_id = $1::uuid AND student_id = $2::uuid
     RETURNING student_id::text AS student_id`,
    [taskId, studentId, patch.extra ?? 0, patch.revokedAt ?? null],
  );
  return rows.length > 0;
}

// ── 학생이 받은 과제 ────────────────────────────────────────────────────

export interface StudentTaskRow extends TaskRow {
  extra_attempts: number;
}

/**
 * 이 학생이 받은 과제 하나 — 취소 · 대상에서 뺌 · 시작 날 전이면 없는 것.
 *
 * `lock`(학생의 쓰기)은 줄 둘을 차례로 잠근다.
 *  1. 과제 줄을 `FOR SHARE` 로 — 취소 · 판정 · 정답 열기(과제 줄을 `FOR UPDATE` 로 잡는다)가 끝나기를 기다린다. 학생끼리는 서로 막지 않는다.
 *     🔴 **따로 된 문장**이어야 한다. 기다린 뒤의 다음 문장이 새 값을 읽으므로, 아래에서 취소 여부를 다시 보게 된다. 대상 줄만 잠그면
 *     취소가 끼어들어 취소한 과제에 제출이 적힌다.
 *  2. 대상 줄을 `FOR UPDATE` 로 — 같은 학생의 두 요청을 줄 세운다.
 * 교사의 쓰기도 과제 → 대상 차례로 잠그므로 서로 물고 기다리지 않는다.
 */
export async function findStudentTask(
  tx: ReadingSql,
  studentId: string,
  taskId: string,
  today: string,
  options: { lock?: boolean } = {},
): Promise<StudentTaskRow | null> {
  if (options.lock)
    await tx.query(
      `SELECT t.id::text AS id FROM english_reading_task t WHERE t.id = $1::uuid FOR SHARE`,
      [taskId],
    );
  const rows = await tx.query<StudentTaskRow>(
    `SELECT ${TASK_COLUMNS}, g.extra_attempts
     FROM english_reading_target g JOIN english_reading_task t ON t.id = g.task_id
     WHERE g.task_id = $1::uuid AND g.student_id = $2::uuid AND g.revoked_at IS NULL
       AND t.cancelled_at IS NULL AND t.start_date <= $3::date${options.lock ? " FOR UPDATE OF g" : ""}`,
    [taskId, studentId, today],
  );
  const task = readTask(rows[0]);
  return task ? { ...task, extra_attempts: rows[0]!.extra_attempts } : null;
}

export interface StudentTaskSummaryRow {
  id: string;
  title: string;
  start_date: string;
  end_date: string | null;
  total: number;
  attempts: number;
  open: boolean;
  last_score: number | null;
  best_score: number | null;
  submitted_on: string | null;
}

/** 받은 과제 목록 — 문항은 읽지 않는다(문항 수만 센다). 🔴 count · sum 은 int 로 바꿔 꺼낸다(운영은 int8 을 BigInt 로 준다) */
export function studentTaskSummaries(
  tx: ReadingSql,
  studentId: string,
  today: string,
): Promise<StudentTaskSummaryRow[]> {
  return tx.query<StudentTaskSummaryRow>(
    `SELECT t.id::text AS id, t.title, ${DAY("t.start_date")} AS start_date, ${DAY("t.end_date")} AS end_date,
       (SELECT COALESCE(sum(jsonb_array_length(s->'questions')), 0)::int
          FROM jsonb_array_elements(t.snapshot->'sets') AS s) AS total,
       (SELECT count(*)::int FROM english_reading_attempt a
          WHERE a.task_id = t.id AND a.student_id = g.student_id) AS attempts,
       EXISTS (SELECT 1 FROM english_reading_attempt a
          WHERE a.task_id = t.id AND a.student_id = g.student_id AND a.submitted_at IS NULL) AS open,
       (SELECT a.score FROM english_reading_attempt a
          WHERE a.task_id = t.id AND a.student_id = g.student_id AND a.submitted_at IS NOT NULL
          ORDER BY a.ordinal DESC LIMIT 1) AS last_score,
       (SELECT max(a.score)::int FROM english_reading_attempt a
          WHERE a.task_id = t.id AND a.student_id = g.student_id AND a.submitted_at IS NOT NULL) AS best_score,
       (SELECT ${DAY("a.submitted_at AT TIME ZONE 'Asia/Seoul'")} FROM english_reading_attempt a
          WHERE a.task_id = t.id AND a.student_id = g.student_id AND a.submitted_at IS NOT NULL
          ORDER BY a.ordinal DESC LIMIT 1) AS submitted_on
     FROM english_reading_target g JOIN english_reading_task t ON t.id = g.task_id
     WHERE g.student_id = $1::uuid AND g.revoked_at IS NULL AND t.cancelled_at IS NULL
       AND t.start_date <= $2::date
     ORDER BY t.end_date NULLS LAST, t.created_at DESC`,
    [studentId, today],
  );
}

/**
 * 한 학생이 제출한 과제 전부 — «내 학습»의 셈(`studentAnalysis.ts`)이 쓰는 칸만. 지문 · 발문은 읽지 않는다(기록이 쌓일수록 무겁다).
 * 취소한 과제 · 대상에서 뺀 과제는 없다 — 과제 목록과 같다.
 */
export async function studentAnalysisTasks(
  tx: ReadingSql,
  studentId: string,
): Promise<ReadingAnalysisTask[]> {
  const rows = await tx.query<
    Omit<ReadingAnalysisTask, "attempts"> & {
      attempts: { questionIds: string[]; grade: unknown }[];
    }
  >(
    `SELECT t.rules->>'release' AS release, ${DAY("t.end_date")} AS end_date, ${TS("t.released_at")} AS released_at,
       (SELECT jsonb_agg(jsonb_build_object('id', q.v->>'id', 'type', q.v->>'type', 'kind', q.v->'key'->>'kind') ORDER BY s.n, q.n)
          FROM jsonb_array_elements(t.snapshot->'sets') WITH ORDINALITY AS s(v, n),
               jsonb_array_elements(s.v->'questions') WITH ORDINALITY AS q(v, n)) AS questions,
       (SELECT jsonb_agg(jsonb_build_object('questionIds', a.state->'questionIds', 'grade', a.grade) ORDER BY a.ordinal)
          FROM english_reading_attempt a
          WHERE a.task_id = t.id AND a.student_id = g.student_id AND a.submitted_at IS NOT NULL) AS attempts
     FROM english_reading_target g JOIN english_reading_task t ON t.id = g.task_id
     WHERE g.student_id = $1::uuid AND g.revoked_at IS NULL AND t.cancelled_at IS NULL
       AND EXISTS (SELECT 1 FROM english_reading_attempt a
         WHERE a.task_id = t.id AND a.student_id = g.student_id AND a.submitted_at IS NOT NULL)
     ORDER BY t.id`,
    [studentId],
  );
  return rows.map((row) => ({
    ...row,
    attempts: row.attempts.map(({ questionIds, grade }) => ({
      questionIds,
      grade: englishReadingGradeSchema.parse(grade),
    })),
  }));
}

// ── 차수 ────────────────────────────────────────────────────────────────

export interface AttemptRow {
  id: string;
  student_id: string;
  ordinal: number;
  revision: number;
  state: EnglishReadingAttemptState;
  grade: EnglishReadingGrade | null;
  started_at: string;
  submitted_at: string | null;
}
const ATTEMPT_COLUMNS = `a.id::text AS id, a.student_id::text AS student_id, a.ordinal, a.revision, a.state, a.grade,
  ${TS("a.started_at")} AS started_at, ${TS("a.submitted_at")} AS submitted_at`;

function readAttempt(row: AttemptRow): AttemptRow {
  return {
    ...row,
    state: englishReadingAttemptStateSchema.parse(row.state),
    grade:
      row.grade === null ? null : englishReadingGradeSchema.parse(row.grade),
  };
}

/** 한 과제의 차수 — 학생을 주면 그 학생 것만. 차수 차례대로 */
export async function taskAttempts(
  tx: ReadingSql,
  taskId: string,
  studentId?: string,
): Promise<AttemptRow[]> {
  const rows = await tx.query<AttemptRow>(
    `SELECT ${ATTEMPT_COLUMNS} FROM english_reading_attempt a
     WHERE a.task_id = $1::uuid AND ($2::uuid IS NULL OR a.student_id = $2::uuid)
     ORDER BY a.student_id, a.ordinal`,
    [taskId, studentId ?? null],
  );
  return rows.map(readAttempt);
}

export interface BranchResultRow {
  task_id: string;
  title: string;
  student_id: string;
  class_id: string | null;
  attempt_id: string;
  ordinal: number;
  revision: number;
  score: number;
  correct: number;
  pending: number;
  total: number;
  submitted_at: string;
}

/**
 * 한 지점이 낸 과제의 결과 — 학생 · 과제마다 **가장 최근 제출 차수** 한 줄, 그 제출 시각이 [from, before) 인 것(에이와 통로가 읽는다).
 * 취소한 과제 · 대상에서 뺀 학생은 없다. 🔴 최근 차수를 고른 **뒤에** 기간으로 거른다 — 먼저 거르면 다시 푼 학생의 앞 차수가
 * 그 앞 날에 되살아나 한 과제의 점수가 둘이 된다.
 */
export function branchLatestResults(
  tx: ReadingSql,
  input: { branchId: string; from: string; before: string },
): Promise<BranchResultRow[]> {
  return tx.query<BranchResultRow>(
    `SELECT t.id::text AS task_id, t.title, g.student_id::text AS student_id, g.class_id::text AS class_id,
       last.id::text AS attempt_id, last.ordinal, last.revision, last.score, last.correct, last.pending, last.total,
       ${TS("last.submitted_at")} AS submitted_at
     FROM english_reading_task t
     JOIN english_reading_target g ON g.task_id = t.id AND g.revoked_at IS NULL
     CROSS JOIN LATERAL (
       SELECT a.* FROM english_reading_attempt a
       WHERE a.task_id = g.task_id AND a.student_id = g.student_id AND a.submitted_at IS NOT NULL
       ORDER BY a.ordinal DESC LIMIT 1) AS last
     WHERE t.branch_id = $1::uuid AND t.cancelled_at IS NULL
       AND last.submitted_at >= $2::timestamptz AND last.submitted_at < $3::timestamptz`,
    [input.branchId, input.from, input.before],
  );
}

/**
 * 한 학생이 `since` 부터 제출한 차수가 있는 과제와 그 과제의 차수 **전부**(푸는 중인 것까지, 차례대로) — «주간 오답»이 읽는다.
 * 취소한 과제 · 대상에서 뺀 과제는 없다. `viewer` 를 주면 그 교사의 과제만이다.
 */
export async function studentTasksSince(
  tx: ReadingSql,
  studentId: string,
  since: string,
  viewer?: ReadingViewer,
): Promise<{ task: StudentTaskRow; attempts: AttemptRow[] }[]> {
  const scope = viewer ? taskScope(viewer, 3) : { sql: "TRUE", values: [] };
  const rows = await tx.query<StudentTaskRow>(
    `SELECT ${TASK_COLUMNS}, g.extra_attempts
     FROM english_reading_target g JOIN english_reading_task t ON t.id = g.task_id
     WHERE g.student_id = $1::uuid AND g.revoked_at IS NULL AND t.cancelled_at IS NULL
       AND EXISTS (SELECT 1 FROM english_reading_attempt a
         WHERE a.task_id = g.task_id AND a.student_id = g.student_id AND a.submitted_at >= $2::timestamptz)
       AND ${scope.sql}
     ORDER BY t.id`,
    [studentId, since, ...scope.values],
  );
  const attempts = await tx.query<AttemptRow & { task_id: string }>(
    `SELECT ${ATTEMPT_COLUMNS}, a.task_id::text AS task_id FROM english_reading_attempt a
     WHERE a.student_id = $1::uuid AND a.task_id = ANY($2::text[]::uuid[])
     ORDER BY a.ordinal`,
    [studentId, rows.map((row) => row.id)],
  );
  return rows.flatMap((row) => {
    const task = readTask(row);
    if (!task) return [];
    return [
      {
        task: { ...task, extra_attempts: row.extra_attempts },
        attempts: attempts
          .filter((attempt) => attempt.task_id === row.id)
          .map(readAttempt),
      },
    ];
  });
}

/** 새 차수 — 같은 차수 번호나 푸는 중인 차수가 이미 있으면 넣지 않고 false(두 탭의 동시 «시작») */
export async function insertAttempt(
  tx: ReadingSql,
  row: {
    id: string;
    taskId: string;
    studentId: string;
    ordinal: number;
    state: EnglishReadingAttemptState;
    now: string;
  },
): Promise<boolean> {
  const rows = await tx.query<{ id: string }>(
    `INSERT INTO english_reading_attempt (id, task_id, student_id, ordinal, state, started_at)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::int, $5::jsonb, $6::timestamptz)
     ON CONFLICT DO NOTHING
     RETURNING id::text AS id`,
    [
      row.id,
      row.taskId,
      row.studentId,
      row.ordinal,
      JSON.stringify(row.state),
      row.now,
    ],
  );
  return rows.length > 0;
}

/**
 * 푸는 도중에 나간 기록만 적는다 — 판 번호를 올리지 않는다(올리면 풀던 화면의 다음 저장이 409 가 된다). 학생의 대상 줄을 잠근
 * 트랜잭션 안에서만 부른다(`findStudentTask` 의 `lock`) — 답을 저장하는 요청과 줄을 선다.
 */
export async function updateAttemptLeaves(
  tx: ReadingSql,
  row: { id: string; leaves: readonly EnglishReadingLeave[] },
): Promise<void> {
  await tx.query(
    `UPDATE english_reading_attempt SET state = jsonb_set(state, '{leaves}', $2::jsonb)
     WHERE id = $1::uuid AND submitted_at IS NULL`,
    [row.id, JSON.stringify(row.leaves)],
  );
}

/**
 * 차수를 고친다 — 판 번호가 맞을 때만(다른 탭이 먼저 바꿨으면 false). `grade` 를 주면 제출이다(이미 제출한 차수면 제출 시각은 그대로).
 */
export async function updateAttempt(
  tx: ReadingSql,
  row: {
    id: string;
    revision: number;
    state: EnglishReadingAttemptState;
    grade?: EnglishReadingGrade;
    now: string;
  },
): Promise<boolean> {
  const { grade } = row;
  const rows = await tx.query<{ id: string }>(
    grade
      ? `UPDATE english_reading_attempt
         SET state = $3::jsonb, grade = $4::jsonb, score = $5::int, correct = $6::int, pending = $7::int,
             total = $8::int, submitted_at = COALESCE(submitted_at, $9::timestamptz), revision = revision + 1
         WHERE id = $1::uuid AND revision = $2::int
         RETURNING id::text AS id`
      : `UPDATE english_reading_attempt
         SET state = $3::jsonb, revision = revision + 1
         WHERE id = $1::uuid AND revision = $2::int
         RETURNING id::text AS id`,
    grade
      ? [
          row.id,
          row.revision,
          JSON.stringify(row.state),
          JSON.stringify(grade),
          grade.score,
          grade.correct,
          grade.pending,
          grade.total,
          row.now,
        ]
      : [row.id, row.revision, JSON.stringify(row.state)],
  );
  return rows.length > 0;
}
