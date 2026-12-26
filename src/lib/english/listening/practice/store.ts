/**
 * 듣기평가 연습 — 표 읽기 · 쓰기(D-166). 표는 미적용 초안 `prisma/drafts/listening-practice-tables.sql` 의 것이다.
 *
 * 🔴 모든 SQL 매개변수에 형을 적는다(`$1::uuid` · `$2::jsonb` …) — Prisma 6 은 문자열을 text 로 보낸다
 *    (교훈 2026-11-25 «같은 SQL 을 시험했지만 드라이버가 보내는 형이 달랐다»). 시험은 PGlite 에 Prisma 의 형을 흉내 내어 돈다.
 * 🔴 날짜 · 시각은 글자로 꺼낸다(`to_char`) — 드라이버마다 Date 로 바꾸는 방식이 달라서.
 * 표가 없으면(42P01 · P2021 …) `PracticeUnavailableError`(503) — DB 먼저 · 코드 나중을 지키지 않은 배포가 500 이 되지 않게.
 */
import type { DictationResult } from "./dictation";
import type { ExamGrade, ExamState } from "./exam";
import { itemRecord, type ItemFlowState, type ItemRecord } from "./flow";
import type { PlannedItem } from "./homework";
import {
  englishPickedItemsSchema,
  type EnglishItemRef,
} from "@/contracts/englishItem.contract";
import {
  listeningPracticeHomeworkSettingsSchema,
  practiceTemplateSettingsSchema,
  type ListeningPracticeHomeworkSettings,
  type PracticeTemplateSettings,
} from "@/contracts/listeningPracticeHttp.contract";
import {
  practiceFlowStepsSchema,
  type PracticeFlowSteps,
  type PracticeHomeworkMode,
} from "@/contracts/listeningPracticeSteps.contract";

export interface PracticeSql {
  query<T extends object>(
    sql: string,
    values?: readonly unknown[],
  ): Promise<T[]>;
}
export interface PracticeDatabase extends PracticeSql {
  transaction<T>(run: (tx: PracticeSql) => Promise<T>): Promise<T>;
}

export class PracticeError extends Error {
  /** `detail` 은 응답 본문에 `error` 옆으로 붙는다(예: 409 `MOVED_ON` 의 새 실전 상태 `exam`) */
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly detail?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "PracticeError";
  }
}
export class PracticeUnavailableError extends PracticeError {
  constructor() {
    super(
      503,
      "UNAVAILABLE",
      "듣기평가 연습 저장소가 준비되지 않았습니다. DB 적용 후 다시 이용해 주세요.",
    );
  }
}
export const practiceNotFound = () =>
  new PracticeError(404, "NOT_FOUND", "듣기평가 연습을 찾을 수 없습니다.");
export const practiceConflict = () =>
  new PracticeError(
    409,
    "CONFLICT",
    "다른 요청에서 바뀌었습니다. 새로고침 후 다시 시도해 주세요.",
  );
/** 같은 멱등 열쇠 · 다른 내용(교사 화면 2차 검토 2S1) — 처음 요청이 이미 들어갔다. 화면은 숙제 목록을 다시 읽는다 */
export const practiceIdempotencyConflict = () =>
  new PracticeError(
    409,
    "IDEMPOTENCY_CONFLICT",
    "같은 요청으로 다른 내용의 과제가 이미 만들어졌습니다. 과제 목록을 다시 확인해 주세요.",
  );
export const practiceInvalid = (message: string) =>
  new PracticeError(400, "VALIDATION_ERROR", message);

/** 표가 없을 때만 503 — 다른 실패를 «마이그레이션 안내»로 바꾸지 않는다 */
export function practiceDatabaseError(error: unknown): never {
  const e = error as { code?: string; meta?: { code?: string } };
  if (
    ["42P01", "42703", "P2021", "P2022"].includes(e?.code ?? "") ||
    ["42P01", "42703"].includes(e?.meta?.code ?? "")
  )
    throw new PracticeUnavailableError();
  throw error;
}

const TS = (col: string) =>
  `to_char(${col} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;
const DAY = (col: string) => `to_char(${col}, 'YYYY-MM-DD')`;

// ── 숙제 ────────────────────────────────────────────────────────────────

export interface HomeworkRow {
  id: string;
  owner_id: string;
  branch_id: string | null;
  revision: number;
  settings: ListeningPracticeHomeworkSettings;
  /** 낼 때 얼린 문제풀이 단계 — null 이면 단계 구성이 없는 과제(기본 흐름) */
  steps: PracticeFlowSteps | null;
  /** 직접 고른 문항(담은 때의 세트 판까지) — null 이면 범위로 고른 과제. 푸는 차례는 어느 쪽이든 `sequence` 다 */
  picked_items: EnglishItemRef[] | null;
  /** 푸는 방식 — 빈 칸(이 기능 전의 과제)은 한 문항씩 */
  mode: PracticeHomeworkMode;
  sequence: PlannedItem[];
  created_at: string;
  cancelled_at: string | null;
}
/** `steps` · `picked_items` · `mode` 칸과 과제 판의 표는 마이그레이션 `20261222150000_listening_practice_templates` 가 더한다(적용됨) */
const HOMEWORK_COLUMNS = `h.id::text AS id, h.owner_id::text AS owner_id, h.branch_id::text AS branch_id,
  h.revision, h.settings, h.steps, h.picked_items, h.mode, h.sequence, ${TS("h.created_at")} AS created_at, ${TS("h.cancelled_at")} AS cancelled_at`;
/**
 * 저장된 설정을 지금 계약으로 다시 읽는다(검토 S7) — 칸이 생기기 전에 만든 숙제도 새 기본값(받아쓰기 형 · 미달이면 다시 ·
 * 네 회차를 다 돌면)을 받는다. 계약에 안 맞는 옛 값은 그대로 둔다(읽기가 숙제를 못 쓰게 만들지 않게).
 */
function readHomework<T extends HomeworkRow>(row: T): T {
  const parsed = listeningPracticeHomeworkSettingsSchema.safeParse(
    row.settings,
  );
  // 모르는 꼴의 단계(뒤 판이 쓴 것)는 기본 흐름으로 — 과제를 못 읽게 만들지 않는다
  const steps = practiceFlowStepsSchema.safeParse(row.steps);
  const picked = englishPickedItemsSchema.safeParse(row.picked_items);
  return {
    ...row,
    ...(parsed.success ? { settings: parsed.data } : {}),
    steps: steps.success ? steps.data : null,
    picked_items: picked.success ? picked.data : null,
    mode: readMode(row.mode),
  };
}
const readMode = (mode: unknown): PracticeHomeworkMode =>
  mode === "exam" ? "exam" : "steps";

/** `ownedRowsWhere` 와 같은 조건 — 서비스 관리자는 전부 · 지점 관리자는 그 지점 · 그 밖은 내 것(내 지점 또는 지점 없음) */
export interface HomeworkScope {
  id: string;
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  branchId?: string | null;
}
export function homeworkScope(viewer: HomeworkScope, first: number) {
  if (viewer.isSuperAdmin === true) return { sql: "TRUE", values: [] };
  if (viewer.isAdmin === true && viewer.branchId)
    return { sql: `h.branch_id = $${first}::uuid`, values: [viewer.branchId] };
  return {
    sql: `h.owner_id = $${first}::uuid AND (h.branch_id IS NULL OR h.branch_id = $${first + 1}::uuid)`,
    values: [viewer.id, viewer.branchId ?? null],
  };
}

/**
 * 숙제 한 벌과 받는 학생을 넣는다. 같은 교사 · 같은 멱등 열쇠(`request_id`)가 이미 있으면 아무것도 넣지 않고 false
 * — 두 번 누름 · 재시도 · 동시 두 요청이 한 벌이 된다(서비스가 있는 것을 돌려준다).
 * 대상 행은 한 번에(`unnest`) — 반 30 · 학생 300 이어도 왕복 한 번. 🔴 배열은 글자 배열로 보낸다:
 * Prisma 6 은 null 만 든 배열을 int4 배열로 보내 `uuid[]` 로 못 바꾼다(반 없이 학생만 고른 숙제). 반 없음 = 빈 글자.
 */
export async function insertHomework(
  tx: PracticeSql,
  row: {
    id: string;
    ownerId: string;
    branchId: string | null;
    requestId: string;
    /** 요청 내용의 지문(`homeworkRequestDigest`) */
    requestDigest: string;
    settings: ListeningPracticeHomeworkSettings;
    steps: PracticeFlowSteps | null;
    pickedItems: EnglishItemRef[] | null;
    /** 안 주면 빈 칸 — 한 문항씩 */
    mode?: PracticeHomeworkMode;
    sequence: PlannedItem[];
    now: string;
    targets: { studentId: string; classId: string | null }[];
  },
): Promise<boolean> {
  const json = (value: object | null) => value && JSON.stringify(value);
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO english_listening_practice_homework
       (id, owner_id, branch_id, request_id, request_digest, settings, sequence, start_date, end_date, created_at,
        steps, picked_items, mode)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $10::text, $5::jsonb, $6::jsonb, $7::date, $8::date, $9::timestamptz,
        $11::jsonb, $12::jsonb, $13::varchar)
     ON CONFLICT (owner_id, request_id) DO NOTHING
     RETURNING id::text AS id`,
    [
      row.id,
      row.ownerId,
      row.branchId,
      row.requestId,
      JSON.stringify(row.settings),
      JSON.stringify(row.sequence),
      row.settings.startDate,
      row.settings.endDate,
      row.now,
      row.requestDigest,
      json(row.steps),
      json(row.pickedItems),
      row.mode ?? null,
    ],
  );
  if (!inserted.length) return false;
  await tx.query(
    `INSERT INTO english_listening_practice_homework_target (homework_id, student_id, class_id)
     SELECT $1::uuid, t.student_id::uuid, NULLIF(t.class_id, '')::uuid
     FROM unnest($2::text[], $3::text[]) AS t(student_id, class_id)
     RETURNING student_id::text AS student_id`,
    [
      row.id,
      row.targets.map((t) => t.studentId),
      row.targets.map((t) => t.classId ?? ""),
    ],
  );
  return true;
}

/** 멱등 열쇠로 찾은 숙제와 받는 학생 수 */
export async function findHomeworkByRequest(
  tx: PracticeSql,
  ownerId: string,
  requestId: string,
): Promise<
  (HomeworkRow & { students: number; request_digest: string }) | null
> {
  const rows = await tx.query<
    HomeworkRow & { students: number; request_digest: string }
  >(
    `SELECT ${HOMEWORK_COLUMNS}, h.request_digest::text AS request_digest,
       (SELECT count(*)::int FROM english_listening_practice_homework_target t
        WHERE t.homework_id = h.id AND t.revoked_at IS NULL) AS students
     FROM english_listening_practice_homework h
     WHERE h.owner_id = $1::uuid AND h.request_id = $2::uuid`,
    [ownerId, requestId],
  );
  return rows[0] ? readHomework(rows[0]) : null;
}

export async function listHomeworks(
  tx: PracticeSql,
  viewer: HomeworkScope,
): Promise<HomeworkRow[]> {
  const scope = homeworkScope(viewer, 1);
  const rows = await tx.query<HomeworkRow>(
    `SELECT ${HOMEWORK_COLUMNS} FROM english_listening_practice_homework h
     WHERE ${scope.sql} ORDER BY h.created_at DESC, h.id LIMIT 200`,
    scope.values,
  );
  return rows.map(readHomework);
}

export async function findHomework(
  tx: PracticeSql,
  id: string,
  lock = false,
): Promise<HomeworkRow | null> {
  const rows = await tx.query<HomeworkRow>(
    `SELECT ${HOMEWORK_COLUMNS} FROM english_listening_practice_homework h
     WHERE h.id = $1::uuid${lock ? " FOR UPDATE" : ""}`,
    [id],
  );
  return rows[0] ? readHomework(rows[0]) : null;
}

export async function cancelHomework(
  tx: PracticeSql,
  id: string,
  revision: number,
  now: string,
): Promise<boolean> {
  const rows = await tx.query<{ id: string }>(
    `UPDATE english_listening_practice_homework
     SET cancelled_at = $3::timestamptz, revision = revision + 1
     WHERE id = $1::uuid AND revision = $2::int AND cancelled_at IS NULL
     RETURNING id::text AS id`,
    [id, revision, now],
  );
  return rows.length === 1;
}

// ── 과제 틀 ─────────────────────────────────────────────────────────────

export interface TemplateRow {
  id: string;
  owner_id: string;
  branch_id: string | null;
  revision: number;
  name: string;
  settings: PracticeTemplateSettings;
  steps: PracticeFlowSteps;
  /** 푸는 방식 — 빈 칸은 한 문항씩 */
  mode: PracticeHomeworkMode;
  updated_at: string;
}
const TEMPLATE_COLUMNS = `h.id::text AS id, h.owner_id::text AS owner_id, h.branch_id::text AS branch_id,
  h.revision, h.name, h.settings, h.steps, h.mode, ${TS("h.updated_at")} AS updated_at`;
/** 지금 계약으로 못 읽는 틀(뒤 판이 쓴 것)은 null — 목록에서 뺀다 */
function readTemplate(row: TemplateRow | undefined): TemplateRow | null {
  if (!row) return null;
  const settings = practiceTemplateSettingsSchema.safeParse(row.settings);
  const steps = practiceFlowStepsSchema.safeParse(row.steps);
  if (!settings.success || !steps.success) return null;
  return {
    ...row,
    settings: settings.data,
    steps: steps.data,
    mode: readMode(row.mode),
  };
}

/** 같은 교사 · 같은 멱등 열쇠면 처음 것을 돌려준다(지운 것이면 null) */
export async function insertTemplate(
  tx: PracticeSql,
  row: {
    id: string;
    ownerId: string;
    branchId: string | null;
    requestId: string;
    name: string;
    settings: PracticeTemplateSettings;
    steps: PracticeFlowSteps;
    mode: PracticeHomeworkMode;
    now: string;
  },
): Promise<TemplateRow | null> {
  await tx.query(
    `INSERT INTO english_listening_practice_template
       (id, owner_id, branch_id, request_id, name, settings, steps, created_at, updated_at, mode)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::text, $6::jsonb, $7::jsonb, $8::timestamptz, $8::timestamptz, $9::varchar)
     ON CONFLICT (owner_id, request_id) DO NOTHING
     RETURNING id::text AS id`,
    [
      row.id,
      row.ownerId,
      row.branchId,
      row.requestId,
      row.name,
      JSON.stringify(row.settings),
      JSON.stringify(row.steps),
      row.now,
      row.mode,
    ],
  );
  const rows = await tx.query<TemplateRow>(
    `SELECT ${TEMPLATE_COLUMNS} FROM english_listening_practice_template h
     WHERE h.owner_id = $1::uuid AND h.request_id = $2::uuid AND h.deleted_at IS NULL`,
    [row.ownerId, row.requestId],
  );
  return readTemplate(rows[0]);
}

/** 볼 수 있는 틀 — 과제 목록과 같은 소유 조건(`homeworkScope`) · 마지막에 고친 것부터 */
export async function listTemplates(
  tx: PracticeSql,
  viewer: HomeworkScope,
): Promise<TemplateRow[]> {
  const scope = homeworkScope(viewer, 1);
  const rows = await tx.query<TemplateRow>(
    `SELECT ${TEMPLATE_COLUMNS} FROM english_listening_practice_template h
     WHERE ${scope.sql} AND h.deleted_at IS NULL
     ORDER BY h.updated_at DESC, h.id LIMIT 200`,
    scope.values,
  );
  return rows.flatMap((row) => readTemplate(row) ?? []);
}

/** 한 틀의 주인 — 소유 범위를 가르는 데만(고치기 · 지우기의 잠금) */
export async function lockTemplate(
  tx: PracticeSql,
  id: string,
): Promise<Pick<TemplateRow, "owner_id" | "branch_id"> | null> {
  const rows = await tx.query<Pick<TemplateRow, "owner_id" | "branch_id">>(
    `SELECT h.owner_id::text AS owner_id, h.branch_id::text AS branch_id
     FROM english_listening_practice_template h
     WHERE h.id = $1::uuid AND h.deleted_at IS NULL FOR UPDATE`,
    [id],
  );
  return rows[0] ?? null;
}

/** 판 번호가 다르면 null(다른 사람이 먼저 고쳤다) */
export async function updateTemplate(
  tx: PracticeSql,
  id: string,
  revision: number,
  /** `mode` 가 null 이면 적혀 있던 방식 그대로(이 칸을 모르는 화면이 고쳐도 방식이 풀리지 않게) */
  body: Pick<TemplateRow, "name" | "settings" | "steps"> & {
    mode: PracticeHomeworkMode | null;
  },
  now: string,
): Promise<TemplateRow | null> {
  const rows = await tx.query<TemplateRow>(
    `UPDATE english_listening_practice_template AS h
     SET name = $3::text, settings = $4::jsonb, steps = $5::jsonb, mode = COALESCE($7::varchar, h.mode),
       revision = h.revision + 1, updated_at = $6::timestamptz
     WHERE h.id = $1::uuid AND h.revision = $2::int AND h.deleted_at IS NULL
     RETURNING ${TEMPLATE_COLUMNS}`,
    [
      id,
      revision,
      body.name,
      JSON.stringify(body.settings),
      JSON.stringify(body.steps),
      now,
      body.mode,
    ],
  );
  return readTemplate(rows[0]);
}

/** 지운 표지만 남긴다 — 낸 과제는 구성을 베껴 가져서 영향이 없다 */
export async function deleteTemplate(
  tx: PracticeSql,
  id: string,
  revision: number,
  now: string,
): Promise<boolean> {
  const rows = await tx.query<{ id: string }>(
    `UPDATE english_listening_practice_template AS h
     SET deleted_at = $3::timestamptz, revision = h.revision + 1
     WHERE h.id = $1::uuid AND h.revision = $2::int AND h.deleted_at IS NULL
     RETURNING h.id::text AS id`,
    [id, revision, now],
  );
  return rows.length === 1;
}

export interface TargetRow {
  student_id: string;
  class_id: string | null;
}
export async function homeworkTargets(
  tx: PracticeSql,
  homeworkId: string,
): Promise<TargetRow[]> {
  return tx.query<TargetRow>(
    `SELECT student_id::text AS student_id, class_id::text AS class_id
     FROM english_listening_practice_homework_target
     WHERE homework_id = $1::uuid AND revoked_at IS NULL ORDER BY student_id`,
    [homeworkId],
  );
}

/**
 * 학생에게 걸린 숙제 중 기간이 `from` ~ `to` 와 겹치는 것(하루면 from = to). 취소한 숙제는 빼는 것이 기본 —
 * 리포트만 넣어 읽는다(취소한 날 전의 숙제 날은 숙제였다).
 */
export async function studentHomeworks(
  tx: PracticeSql,
  studentId: string,
  from: string,
  to: string = from,
  includeCancelled = false,
): Promise<HomeworkRow[]> {
  const rows = await tx.query<HomeworkRow>(
    `SELECT ${HOMEWORK_COLUMNS} FROM english_listening_practice_homework h
     JOIN english_listening_practice_homework_target t ON t.homework_id = h.id
     WHERE t.student_id = $1::uuid AND t.revoked_at IS NULL
       AND ($4::boolean OR h.cancelled_at IS NULL)
       AND h.start_date <= $3::date AND h.end_date >= $2::date
     ORDER BY h.created_at, h.id`,
    [studentId, from, to, includeCancelled],
  );
  return rows.map(readHomework);
}

/** 학생 · 숙제 한 벌의 기간 안 판(오늘 목록 · 늦은 몫의 상태) */
export async function studentHomeworkRuns(
  tx: PracticeSql,
  homeworkId: string,
  studentId: string,
  from: string,
  to: string,
): Promise<
  {
    id: string;
    item_id: string;
    homework_date: string;
    phase: string;
    set_version: number;
  }[]
> {
  return tx.query(
    `SELECT r.id::text AS id, r.item_id::text AS item_id, ${DAY("r.homework_date")} AS homework_date, r.phase,
       r.set_version
     FROM english_listening_practice_run r
     WHERE r.homework_id = $1::uuid AND r.student_id = $2::uuid
       AND r.homework_date BETWEEN $3::date AND $4::date`,
    [homeworkId, studentId, from, to],
  );
}

export async function isHomeworkTarget(
  tx: PracticeSql,
  homeworkId: string,
  studentId: string,
): Promise<boolean> {
  const rows = await tx.query<{ ok: number }>(
    `SELECT 1::int AS ok FROM english_listening_practice_homework_target
     WHERE homework_id = $1::uuid AND student_id = $2::uuid AND revoked_at IS NULL`,
    [homeworkId, studentId],
  );
  return rows.length === 1;
}

// ── 문항 한 판 ─────────────────────────────────────────────────────────

export interface RunRow {
  id: string;
  student_id: string;
  homework_id: string | null;
  homework_date: string | null;
  set_id: string;
  /** 판을 연 때 세트의 판 — 문항 화면 · 받아쓰기 채점이 이 판을 읽는다 */
  set_version: number;
  item_id: string;
  revision: number;
  state: ItemFlowState;
  dictation_result: DictationResult | null;
  started_at: string;
  finished_at: string | null;
}
const RUN_COLUMNS = `r.id::text AS id, r.student_id::text AS student_id, r.homework_id::text AS homework_id,
  ${DAY("r.homework_date")} AS homework_date, r.set_id::text AS set_id, r.set_version::int AS set_version,
  r.item_id::text AS item_id, r.revision, r.state, r.dictation_result, ${TS("r.started_at")} AS started_at, ${TS("r.finished_at")} AS finished_at`;

/** 상태에서 기록 칸을 뽑는다 — 표 칸은 언제나 상태와 같다 */
function recordValues(state: ItemFlowState) {
  const r = itemRecord(state);
  return [
    state.phase,
    r.firstTryCorrect,
    r.wrongCount,
    r.sentencePlays,
    r.translationUsed,
    r.dictationForm,
    r.dictationScore,
    r.dictationPassed,
    r.dictationFirstScore,
    r.dictationFirstPassed,
    r.dictationAttempts,
    r.elapsedMs,
    state.finishedAt,
  ];
}

export async function insertRun(
  tx: PracticeSql,
  row: {
    id: string;
    studentId: string;
    ownerId: string;
    branchId: string | null;
    homeworkId: string | null;
    homeworkDate: string | null;
    setId: string;
    setVersion: number;
    itemId: string;
    state: ItemFlowState;
  },
): Promise<RunRow | null> {
  const rows = await tx.query<RunRow>(
    `INSERT INTO english_listening_practice_run AS r
       (id, student_id, owner_id, branch_id, homework_id, homework_date, set_id, item_id, state,
        phase, first_try_correct, wrong_count, sentence_plays, translation_used, dictation_form,
        dictation_score, dictation_passed, dictation_first_score, dictation_first_passed,
        dictation_attempts, elapsed_ms, finished_at, started_at, set_version)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::date, $7::uuid, $8::uuid, $9::jsonb,
        $10::varchar, $11::boolean, $12::int, $13::int, $14::boolean, $15::varchar,
        $16::int, $17::boolean, $18::int, $19::boolean,
        $20::int, $21::bigint, $22::timestamptz, $23::timestamptz, $24::int)
     ON CONFLICT DO NOTHING
     RETURNING ${RUN_COLUMNS}`,
    [
      row.id,
      row.studentId,
      row.ownerId,
      row.branchId,
      row.homeworkId,
      row.homeworkDate,
      row.setId,
      row.itemId,
      JSON.stringify(row.state),
      ...recordValues(row.state),
      row.state.startedAt,
      row.setVersion,
    ],
  );
  return rows[0] ?? null;
}

export async function findRun(
  tx: PracticeSql,
  id: string,
): Promise<RunRow | null> {
  const rows = await tx.query<RunRow>(
    `SELECT ${RUN_COLUMNS} FROM english_listening_practice_run r WHERE r.id = $1::uuid`,
    [id],
  );
  return rows[0] ?? null;
}

/** 숙제 그날 그 문항의 판(있으면 하나) · 혼자 연습의 열린 판 */
export async function findRunByKey(
  tx: PracticeSql,
  key: {
    studentId: string;
    itemId: string;
    homeworkId: string | null;
    homeworkDate: string | null;
  },
): Promise<RunRow | null> {
  const rows = key.homeworkId
    ? await tx.query<RunRow>(
        `SELECT ${RUN_COLUMNS} FROM english_listening_practice_run r
         WHERE r.homework_id = $1::uuid AND r.homework_date = $2::date
           AND r.student_id = $3::uuid AND r.item_id = $4::uuid`,
        [key.homeworkId, key.homeworkDate, key.studentId, key.itemId],
      )
    : await tx.query<RunRow>(
        `SELECT ${RUN_COLUMNS} FROM english_listening_practice_run r
         WHERE r.homework_id IS NULL AND r.finished_at IS NULL
           AND r.student_id = $1::uuid AND r.item_id = $2::uuid`,
        [key.studentId, key.itemId],
      );
  return rows[0] ?? null;
}

/**
 * 판 하나를 고쳐 쓴다 — 판 번호가 다르면 null(다른 요청이 먼저 바꿨다).
 * 🔴 `r.revision = $2::int` 는 운영 경주의 마지막 그물이다. 서비스가 먼저 판 번호를 견주지만, 두 요청이 같은 판 번호를
 *    함께 읽고 들어오면 그 견줌은 둘 다 지난다 — 여기서 하나만 산다. PGlite 시험은 거래를 차례로 돌려 이 경주를
 *    못 만든다(지워도 시험이 초록이다 — 검토 변이 M28). 지우지 않는다.
 */
export async function updateRun(
  tx: PracticeSql,
  id: string,
  revision: number,
  state: ItemFlowState,
  dictationResult: DictationResult | null,
): Promise<RunRow | null> {
  const rows = await tx.query<RunRow>(
    `UPDATE english_listening_practice_run AS r SET
       revision = r.revision + 1, state = $3::jsonb, dictation_result = $4::jsonb,
       phase = $5::varchar, first_try_correct = $6::boolean, wrong_count = $7::int,
       sentence_plays = $8::int, translation_used = $9::boolean, dictation_form = $10::varchar,
       dictation_score = $11::int, dictation_passed = $12::boolean,
       dictation_first_score = $13::int, dictation_first_passed = $14::boolean, dictation_attempts = $15::int,
       elapsed_ms = $16::bigint, finished_at = $17::timestamptz
     WHERE r.id = $1::uuid AND r.revision = $2::int
     RETURNING ${RUN_COLUMNS}`,
    [
      id,
      revision,
      JSON.stringify(state),
      dictationResult ? JSON.stringify(dictationResult) : null,
      ...recordValues(state),
    ],
  );
  return rows[0] ?? null;
}

export interface RunRecordRow {
  id: string;
  student_id: string;
  homework_id: string | null;
  /** 실전에서 틀린 문항을 이은 판이면 그 실전 — 첫 답을 새로 만들지 않는다 */
  from_exam: string | null;
  homework_date: string | null;
  set_id: string;
  set_version: number;
  item_id: string;
  started_at: string;
  finished_at: string | null;
  /** 처음 답을 고른 때 · 그 답(검토 2차 B5 · S9) — 아직 안 골랐으면 null */
  first_answered_at: string | null;
  first_choice: number | null;
  /** 이 판에서 고른 보기(차례대로 — 상태의 `answers`) · 교사 그날 기록이 쓴다 */
  choices: number[];
  record: ItemRecord;
}
interface RawRecordRow {
  id: string;
  student_id: string;
  homework_id: string | null;
  from_exam: string | null;
  homework_date: string | null;
  set_id: string;
  set_version: number;
  item_id: string;
  started_at: string;
  finished_at: string | null;
  phase: string;
  first_try_correct: boolean | null;
  wrong_count: number;
  sentence_plays: number;
  translation_used: boolean;
  dictation_form: "basic" | "advanced" | null;
  dictation_score: number | null;
  dictation_passed: boolean | null;
  dictation_first_score: number | null;
  dictation_first_passed: boolean | null;
  dictation_attempts: number;
  /** 운영(Prisma 6)은 bigint 칸을 BigInt 로 준다 */
  elapsed_ms: number | bigint | string | null;
  heard_counts: unknown;
  first_answered_at: string | null;
  first_choice: number | null;
  choices: unknown;
}
/** 문장마다 다시 들은 횟수는 칸을 따로 두지 않고 상태에서 읽는다(리포트의 «가장 많이 다시 들은 문장»만 쓴다) */
/** 처음 답을 고른 때(상태 칸 — 옛 상태는 판을 연 때) · 처음 고른 답 */
const FIRST_ANSWER_COLUMNS = `CASE WHEN r.state->>'firstAnsweredAt' IS NULL THEN NULL
    ELSE to_char((r.state->>'firstAnsweredAt')::timestamptz AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') END AS first_answered_at,
  (r.state->'answers'->>0)::int AS first_choice, r.state->'answers' AS choices`;
const RECORD_COLUMNS = `r.id::text AS id, r.student_id::text AS student_id, r.homework_id::text AS homework_id,
  r.state->>'fromExam' AS from_exam, ${DAY("r.homework_date")} AS homework_date,
  r.set_id::text AS set_id, r.set_version::int AS set_version, r.item_id::text AS item_id, ${TS("r.started_at")} AS started_at,
  ${TS("r.finished_at")} AS finished_at, r.phase,
  r.first_try_correct, r.wrong_count, r.sentence_plays, r.translation_used, r.dictation_form,
  r.dictation_score, r.dictation_passed, r.dictation_first_score, r.dictation_first_passed,
  r.dictation_attempts, r.elapsed_ms, r.state->'heardCounts' AS heard_counts,
  ${FIRST_ANSWER_COLUMNS}`;
const numberOrNull = (v: number | null) => (v === null ? null : Number(v));
const toRecord = (r: RawRecordRow): RunRecordRow => ({
  id: r.id,
  student_id: r.student_id,
  homework_id: r.homework_id,
  from_exam: r.from_exam,
  homework_date: r.homework_date,
  set_id: r.set_id,
  set_version: Number(r.set_version),
  item_id: r.item_id,
  started_at: r.started_at,
  finished_at: r.finished_at,
  first_answered_at: r.first_answered_at,
  first_choice: numberOrNull(r.first_choice),
  choices: Array.isArray(r.choices) ? r.choices.map(Number) : [],
  record: {
    done: r.phase === "done",
    firstTryCorrect: r.first_try_correct,
    wrongCount: Number(r.wrong_count),
    sentencePlays: Number(r.sentence_plays),
    heardCounts: Array.isArray(r.heard_counts)
      ? r.heard_counts.map(Number)
      : [],
    translationUsed: r.translation_used,
    dictationForm: r.dictation_form,
    dictationScore: numberOrNull(r.dictation_score),
    dictationPassed: r.dictation_passed,
    dictationFirstScore: numberOrNull(r.dictation_first_score),
    dictationFirstPassed: r.dictation_first_passed,
    dictationAttempts: Number(r.dictation_attempts),
    elapsedMs: r.elapsed_ms === null ? null : Number(r.elapsed_ms),
  },
});

/** 숙제 한 벌의 기간 안 기록(검사표) */
export async function homeworkRunRecords(
  tx: PracticeSql,
  homeworkId: string,
  from: string,
  to: string,
  studentId: string | null = null,
): Promise<RunRecordRow[]> {
  const rows = await tx.query<RawRecordRow>(
    `SELECT ${RECORD_COLUMNS} FROM english_listening_practice_run r
     WHERE r.homework_id = $1::uuid AND r.homework_date BETWEEN $2::date AND $3::date
       AND ($4::uuid IS NULL OR r.student_id = $4::uuid)`,
    [homeworkId, from, to, studentId],
  );
  return rows.map(toRecord);
}

/** 학생 한 명의 모든 판(혼자 연습 + 숙제) — 학생 회차 기록 · 첫 답 */
export async function studentRunRecords(
  tx: PracticeSql,
  studentId: string,
): Promise<RunRecordRow[]> {
  const rows = await tx.query<RawRecordRow>(
    `SELECT ${RECORD_COLUMNS} FROM english_listening_practice_run r
     WHERE r.student_id = $1::uuid ORDER BY r.started_at, r.id`,
    [studentId],
  );
  return rows.map(toRecord);
}

/** 여러 학생의 판에서 첫 답을 가리는 데 드는 칸만(검사표 — 반 학생 전부를 한 번에) */
export interface AnswerRunRow {
  id: string;
  student_id: string;
  set_id: string;
  set_version: number;
  item_id: string;
  homework_id: string | null;
  from_exam: string | null;
  started_at: string;
  /** 처음 답을 고른 때 — 이 칸이 없는 옛 상태는 null(판을 연 때로 읽는다) */
  first_answered_at: string | null;
  first_choice: number | null;
  first_try_correct: boolean | null;
}
export async function studentsAnswerRuns(
  tx: PracticeSql,
  studentIds: readonly string[],
): Promise<AnswerRunRow[]> {
  if (!studentIds.length) return [];
  return tx
    .query<AnswerRunRow>(
      `SELECT r.id::text AS id, r.student_id::text AS student_id, r.set_id::text AS set_id,
       r.set_version::int AS set_version, r.item_id::text AS item_id,
       r.homework_id::text AS homework_id, r.state->>'fromExam' AS from_exam,
       ${TS("r.started_at")} AS started_at, ${FIRST_ANSWER_COLUMNS}, r.first_try_correct
     FROM english_listening_practice_run r
     WHERE r.student_id = ANY($1::text[]::uuid[]) AND r.first_try_correct IS NOT NULL`,
      [[...studentIds]],
    )
    .then((rows) =>
      rows.map((r) => ({
        ...r,
        set_version: Number(r.set_version),
        first_choice: r.first_choice === null ? null : Number(r.first_choice),
      })),
    );
}

/** 학생 한 명 · 회차 하나의 모든 판(혼자 연습 + 숙제) */
export async function studentSetRunRecords(
  tx: PracticeSql,
  studentId: string,
  setId: string,
): Promise<RunRecordRow[]> {
  const rows = await tx.query<RawRecordRow>(
    `SELECT ${RECORD_COLUMNS} FROM english_listening_practice_run r
     WHERE r.student_id = $1::uuid AND r.set_id = $2::uuid ORDER BY r.started_at, r.id`,
    [studentId, setId],
  );
  return rows.map(toRecord);
}

// ── 실전 한 판 ─────────────────────────────────────────────────────────

export interface ExamRow {
  id: string;
  student_id: string;
  set_id: string;
  /** 실전을 시작한 때 세트의 판 — 실전 화면 · 결과가 이 판의 문항을 읽는다 */
  set_version: number;
  revision: number;
  state: ExamState;
  grade: ExamGrade | null;
  started_at: string;
  finished_at: string | null;
}
const EXAM_COLUMNS = `e.id::text AS id, e.student_id::text AS student_id, e.set_id::text AS set_id,
  e.set_version::int AS set_version, e.revision, e.state, e.grade, ${TS("e.started_at")} AS started_at, ${TS("e.finished_at")} AS finished_at`;

export async function insertExam(
  tx: PracticeSql,
  row: {
    id: string;
    studentId: string;
    ownerId: string;
    branchId: string | null;
    setId: string;
    setVersion: number;
    state: ExamState;
  },
): Promise<ExamRow | null> {
  const rows = await tx.query<ExamRow>(
    `INSERT INTO english_listening_practice_exam AS e
       (id, student_id, owner_id, branch_id, set_id, state, started_at, set_version)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::jsonb, $7::timestamptz, $8::int)
     ON CONFLICT DO NOTHING
     RETURNING ${EXAM_COLUMNS}`,
    [
      row.id,
      row.studentId,
      row.ownerId,
      row.branchId,
      row.setId,
      JSON.stringify(row.state),
      row.state.startedAt,
      row.setVersion,
    ],
  );
  return rows[0] ?? null;
}

export async function findExam(
  tx: PracticeSql,
  id: string,
): Promise<ExamRow | null> {
  const rows = await tx.query<ExamRow>(
    `SELECT ${EXAM_COLUMNS} FROM english_listening_practice_exam e WHERE e.id = $1::uuid`,
    [id],
  );
  return rows[0] ?? null;
}

export async function openExam(
  tx: PracticeSql,
  studentId: string,
): Promise<ExamRow | null> {
  const rows = await tx.query<ExamRow>(
    `SELECT ${EXAM_COLUMNS} FROM english_listening_practice_exam e
     WHERE e.student_id = $1::uuid AND e.finished_at IS NULL`,
    [studentId],
  );
  return rows[0] ?? null;
}

/**
 * 혼자 하는 실전과 «실전처럼» 낸 과제의 판을 같이 고쳐 쓴다(두 표의 칸 이름이 같다).
 * 🔴 `e.revision = $2::int` 는 `updateRun` 과 같은 마지막 그물 — 지우지 않는다
 */
export async function updateExam<T extends AnyExamRow>(
  tx: PracticeSql,
  exam: T,
  state: ExamState,
  grade: ExamGrade | null,
): Promise<T | null> {
  const [table, columns] = isHomeworkExam(exam)
    ? ["english_listening_practice_homework_exam", HOMEWORK_EXAM_COLUMNS]
    : ["english_listening_practice_exam", EXAM_COLUMNS];
  const rows = await tx.query<T>(
    `UPDATE ${table} AS e SET
       revision = e.revision + 1, state = $3::jsonb, grade = $4::jsonb,
       score = $5::int, correct = $6::int, total = $7::int, finished_at = $8::timestamptz
     WHERE e.id = $1::uuid AND e.revision = $2::int
     RETURNING ${columns}`,
    [
      exam.id,
      exam.revision,
      JSON.stringify(state),
      grade ? JSON.stringify(grade) : null,
      grade?.score ?? null,
      grade?.correct ?? null,
      grade?.total ?? null,
      state.finishedAt,
    ],
  );
  return rows[0] ?? null;
}

export async function studentSetExams(
  tx: PracticeSql,
  studentId: string,
  setId: string,
): Promise<ExamRow[]> {
  return tx.query<ExamRow>(
    `SELECT ${EXAM_COLUMNS} FROM english_listening_practice_exam e
     WHERE e.student_id = $1::uuid AND e.set_id = $2::uuid ORDER BY e.started_at, e.id`,
    [studentId, setId],
  );
}

/** 여러 학생의 모든 실전(첫 답 · 학생 회차 기록) — 열린 판은 부르는 쪽이 메모리에서 시각으로 닫는다 */
export async function studentsExams(
  tx: PracticeSql,
  studentIds: readonly string[],
): Promise<ExamRow[]> {
  if (!studentIds.length) return [];
  return tx.query<ExamRow>(
    `SELECT ${EXAM_COLUMNS} FROM english_listening_practice_exam e
     WHERE e.student_id = ANY($1::text[]::uuid[]) ORDER BY e.started_at, e.id`,
    [[...studentIds]],
  );
}

/** 학생의 끝난 실전 중 끝난 때가 `from` 이상 `to` 미만인 것(리포트) */
export async function studentFinishedExams(
  tx: PracticeSql,
  studentId: string,
  from: string,
  to: string,
): Promise<ExamRow[]> {
  return tx.query<ExamRow>(
    `SELECT ${EXAM_COLUMNS} FROM english_listening_practice_exam e
     WHERE e.student_id = $1::uuid AND e.finished_at >= $2::timestamptz AND e.finished_at < $3::timestamptz
     ORDER BY e.finished_at, e.id`,
    [studentId, from, to],
  );
}

// ── «실전처럼» 낸 과제의 하루 판(원장님 2026-12-22) ─────────────────────────

/** 학생 · 과제 · 날마다 하나(유일 색인). 문항마다 든 세트와 판은 `state.items` 에 있다 */
export interface HomeworkExamRow {
  id: string;
  homework_id: string;
  homework_date: string;
  student_id: string;
  revision: number;
  state: ExamState;
  grade: ExamGrade | null;
  started_at: string;
  finished_at: string | null;
}
export type AnyExamRow = ExamRow | HomeworkExamRow;
export const isHomeworkExam = (exam: AnyExamRow): exam is HomeworkExamRow =>
  "homework_id" in exam;
/** 판의 문항이 든 세트와 그 판 — 혼자 하는 실전은 회차 하나, 과제의 판은 문항마다 */
export function examItemSet(exam: AnyExamRow, position: number) {
  if (!isHomeworkExam(exam))
    return { setId: exam.set_id, version: exam.set_version };
  const { setId, setVersion } = exam.state.items[position]!;
  return { setId: setId!, version: setVersion! };
}

const HOMEWORK_EXAM_COLUMNS = `e.id::text AS id, e.homework_id::text AS homework_id, ${DAY("e.homework_date")} AS homework_date,
  e.student_id::text AS student_id, e.revision, e.state, e.grade, ${TS("e.started_at")} AS started_at, ${TS("e.finished_at")} AS finished_at`;
/** 🔴 학생의 길은 이 조건을 지난다 — 거둔 과제 · 대상에서 빠진 학생의 판은 없는 판이다 */
const GIVEN_HOMEWORK = `JOIN english_listening_practice_homework h ON h.id = e.homework_id AND h.cancelled_at IS NULL
  JOIN english_listening_practice_homework_target t
    ON t.homework_id = e.homework_id AND t.student_id = e.student_id AND t.revoked_at IS NULL`;

/** 학생 자신의 판 — 혼자 하는 실전이거나, 거두지 않은 과제의 판. 남의 판 · 없는 판은 null */
export async function findStudentExam(
  tx: PracticeSql,
  studentId: string,
  id: string,
): Promise<AnyExamRow | null> {
  const solo = await findExam(tx, id);
  if (solo) return solo.student_id === studentId ? solo : null;
  const rows = await tx.query<HomeworkExamRow>(
    `SELECT ${HOMEWORK_EXAM_COLUMNS} FROM english_listening_practice_homework_exam e ${GIVEN_HOMEWORK}
     WHERE e.id = $1::uuid AND e.student_id = $2::uuid`,
    [id, studentId],
  );
  return rows[0] ?? null;
}

/** 아직 끝났다고 적히지 않은 판 전부 — 시각으로 끝났는지는 부르는 쪽이 본다(`settleExam`) */
export async function openExams(
  tx: PracticeSql,
  studentId: string,
): Promise<AnyExamRow[]> {
  const solo = await openExam(tx, studentId);
  const homework = await tx.query<HomeworkExamRow>(
    `SELECT ${HOMEWORK_EXAM_COLUMNS} FROM english_listening_practice_homework_exam e ${GIVEN_HOMEWORK}
     WHERE e.student_id = $1::uuid AND e.finished_at IS NULL ORDER BY e.started_at, e.id`,
    [studentId],
  );
  return [...(solo ? [solo] : []), ...homework];
}

/** 이 세트의 문항이 든 학생의 과제 판(거두지 않은 과제) — 음원 · 그림의 허락이 쓴다 */
export async function studentSetHomeworkExams(
  tx: PracticeSql,
  studentId: string,
  setId: string,
): Promise<HomeworkExamRow[]> {
  return tx.query<HomeworkExamRow>(
    `SELECT ${HOMEWORK_EXAM_COLUMNS} FROM english_listening_practice_homework_exam e ${GIVEN_HOMEWORK}
     WHERE e.student_id = $1::uuid
       AND e.state->'items' @> jsonb_build_array(jsonb_build_object('setId', $2::text))
     ORDER BY e.started_at DESC, e.id`,
    [studentId, setId],
  );
}

/** 하루 판을 연다 — 이미 있으면 null(부르는 쪽이 그 판을 읽는다) */
export async function insertHomeworkExam(
  tx: PracticeSql,
  row: {
    id: string;
    homeworkId: string;
    homeworkDate: string;
    studentId: string;
    ownerId: string;
    branchId: string | null;
    state: ExamState;
  },
): Promise<HomeworkExamRow | null> {
  const rows = await tx.query<HomeworkExamRow>(
    `INSERT INTO english_listening_practice_homework_exam AS e
       (id, homework_id, homework_date, student_id, owner_id, branch_id, state, started_at)
     VALUES ($1::uuid, $2::uuid, $3::date, $4::uuid, $5::uuid, $6::uuid, $7::jsonb, $8::timestamptz)
     ON CONFLICT (homework_id, homework_date, student_id) DO NOTHING
     RETURNING ${HOMEWORK_EXAM_COLUMNS}`,
    [
      row.id,
      row.homeworkId,
      row.homeworkDate,
      row.studentId,
      row.ownerId,
      row.branchId,
      JSON.stringify(row.state),
      row.state.startedAt,
    ],
  );
  return rows[0] ?? null;
}

/** 과제 한 벌의 기간 안 판 — 학생을 주면 그 학생의 것만 */
export async function homeworkExams(
  tx: PracticeSql,
  homeworkId: string,
  from: string,
  to: string,
  studentId: string | null = null,
): Promise<HomeworkExamRow[]> {
  return tx.query<HomeworkExamRow>(
    `SELECT ${HOMEWORK_EXAM_COLUMNS} FROM english_listening_practice_homework_exam e
     WHERE e.homework_id = $1::uuid AND e.homework_date BETWEEN $2::date AND $3::date
       AND ($4::uuid IS NULL OR e.student_id = $4::uuid)
     ORDER BY e.homework_date, e.student_id`,
    [homeworkId, from, to, studentId],
  );
}

/** 여러 학생이 과제로 친 판 전부(첫 답) — 그 뒤에 거둔 과제의 것도 든다(고른 답은 남는다) */
export async function studentsHomeworkExams(
  tx: PracticeSql,
  studentIds: readonly string[],
): Promise<HomeworkExamRow[]> {
  if (!studentIds.length) return [];
  return tx.query<HomeworkExamRow>(
    `SELECT ${HOMEWORK_EXAM_COLUMNS} FROM english_listening_practice_homework_exam e
     WHERE e.student_id = ANY($1::text[]::uuid[]) ORDER BY e.started_at, e.id`,
    [[...studentIds]],
  );
}

// ── 선생님 한마디(학생 리포트 A4 · 교사 화면 갈래 teacher-ui.md §6.2) ─────────────

export interface ReportNoteRow {
  note: string;
  revision: number;
  updated_at: string;
}
const NOTE_COLUMNS = `n.note, n.revision, ${TS("n.updated_at")} AS updated_at`;

/** 학생 · 기간의 한마디(없으면 null) */
export async function findReportNote(
  tx: PracticeSql,
  studentId: string,
  from: string,
  to: string,
): Promise<ReportNoteRow | null> {
  const rows = await tx.query<ReportNoteRow>(
    `SELECT ${NOTE_COLUMNS} FROM english_listening_practice_report_note n
     WHERE n.student_id = $1::uuid AND n.period_from = $2::date AND n.period_to = $3::date`,
    [studentId, from, to],
  );
  return rows[0] ? { ...rows[0], revision: Number(rows[0].revision) } : null;
}

/**
 * 한마디를 쓴다 — `revision` 0 은 새로(이미 있으면 null), 그 밖은 그 판 번호일 때만 고친다(어긋나면 null). 부르는 쪽이 null 을 409 로.
 */
export async function saveReportNote(
  tx: PracticeSql,
  input: {
    id: string;
    studentId: string;
    from: string;
    to: string;
    note: string;
    revision: number;
    userId: string;
    branchId: string | null;
    now: string;
  },
): Promise<ReportNoteRow | null> {
  const rows =
    input.revision === 0
      ? await tx.query<ReportNoteRow>(
          `INSERT INTO english_listening_practice_report_note AS n
             (id, student_id, period_from, period_to, note, revision, updated_by, branch_id, created_at, updated_at)
           VALUES ($1::uuid, $2::uuid, $3::date, $4::date, $5::text, 1, $6::uuid, $7::uuid, $8::timestamptz, $8::timestamptz)
           ON CONFLICT (student_id, period_from, period_to) DO NOTHING
           RETURNING ${NOTE_COLUMNS}`,
          [
            input.id,
            input.studentId,
            input.from,
            input.to,
            input.note,
            input.userId,
            input.branchId,
            input.now,
          ],
        )
      : await tx.query<ReportNoteRow>(
          `UPDATE english_listening_practice_report_note AS n
           SET note = $4::text, revision = n.revision + 1, updated_by = $6::uuid, branch_id = $7::uuid,
               updated_at = $8::timestamptz
           WHERE n.student_id = $1::uuid AND n.period_from = $2::date AND n.period_to = $3::date
             AND n.revision = $5::int
           RETURNING ${NOTE_COLUMNS}`,
          [
            input.studentId,
            input.from,
            input.to,
            input.note,
            input.revision,
            input.userId,
            input.branchId,
            input.now,
          ],
        );
  return rows[0] ? { ...rows[0], revision: Number(rows[0].revision) } : null;
}
