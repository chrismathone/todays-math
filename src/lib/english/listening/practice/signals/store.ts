/**
 * 듣기평가 연습 신호 — 표 읽기 · 쓰기(D-166 · listen-signals). 표는 미적용 초안 `prisma/drafts/listening-practice-signal-table.sql`.
 *
 * 🔴 연습 저장소(`../store.ts`)와 같은 규칙 — 모든 매개변수에 형을 적고(Prisma 6 은 문자열을 text 로 보낸다 · 교훈 2026-11-25),
 *    시각은 글자로 꺼내고, 표가 없으면 503(`practiceDatabaseError` 는 운영 연결 · 시험 바탕이 감싼다).
 * 판 · 실전 표는 연습 표 초안의 것을 **읽기만** 한다(머리 칸 · 기간 안의 판).
 */
import type { PracticeSignalPacket } from "@/contracts/listeningPracticeSignals.contract";
import type { ExamState } from "../exam";
import type { PracticeSql } from "../store";

const TS = (col: string) =>
  `to_char(${col} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

/** 꾸러미를 붙일 판의 머리 — 문항 판 또는 실전 */
export interface SignalTargetHead {
  kind: "run" | "exam";
  id: string;
  student_id: string;
  owner_id: string;
  branch_id: string | null;
  set_id: string;
  item_id: string | null;
  set_version: number;
  revision: number;
  finished_at: string | null;
  /** 실전만 — 시각으로 끝났는지 메모리에서 닫아 본다 */
  state: ExamState | null;
}

export async function findSignalTarget(
  tx: PracticeSql,
  kind: "run" | "exam",
  id: string,
): Promise<SignalTargetHead | null> {
  const rows =
    kind === "run"
      ? await tx.query<SignalTargetHead>(
          `SELECT 'run' AS kind, r.id::text AS id, r.student_id::text AS student_id, r.owner_id::text AS owner_id,
             r.branch_id::text AS branch_id, r.set_id::text AS set_id, r.item_id::text AS item_id,
             r.set_version::int AS set_version, r.revision::int AS revision, ${TS("r.finished_at")} AS finished_at,
             NULL::jsonb AS state
           FROM english_listening_practice_run r WHERE r.id = $1::uuid`,
          [id],
        )
      : await tx.query<SignalTargetHead>(
          `SELECT 'exam' AS kind, e.id::text AS id, e.student_id::text AS student_id, e.owner_id::text AS owner_id,
             e.branch_id::text AS branch_id, e.set_id::text AS set_id, NULL::text AS item_id,
             e.set_version::int AS set_version, e.revision::int AS revision, ${TS("e.finished_at")} AS finished_at,
             e.state AS state
           FROM english_listening_practice_exam e WHERE e.id = $1::uuid`,
          [id],
        );
  return rows[0] ?? null;
}

export async function countSignals(
  tx: PracticeSql,
  target: Pick<SignalTargetHead, "kind" | "id">,
): Promise<number> {
  const column = target.kind === "run" ? "run_id" : "exam_id";
  const rows = await tx.query<{ n: number }>(
    `SELECT count(*)::int AS n FROM english_listening_practice_signal WHERE ${column} = $1::uuid`,
    [target.id],
  );
  return Number(rows[0]?.n ?? 0);
}

/** 꾸러미 한 개를 넣는다 — 같은 학생 · 같은 꾸러미 id 가 이미 있으면 넣지 않고 false */
export async function insertSignal(
  tx: PracticeSql,
  row: {
    id: string;
    target: SignalTargetHead;
    packet: PracticeSignalPacket;
    bytes: number;
    receivedAt: string;
  },
): Promise<boolean> {
  const { target, packet } = row;
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO english_listening_practice_signal
       (id, student_id, owner_id, branch_id, run_id, exam_id, set_id, item_id, set_version, run_revision,
        packet_id, session_id, seq, step, round, packet, bytes, sent_at, received_at)
     VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::uuid, $9::int, $10::int,
        $11::uuid, $12::uuid, $13::int, $14::varchar, $15::int, $16::jsonb, $17::int, $18::timestamptz, $19::timestamptz)
     ON CONFLICT (student_id, packet_id) DO NOTHING
     RETURNING id::text AS id`,
    [
      row.id,
      target.student_id,
      target.owner_id,
      target.branch_id,
      target.kind === "run" ? target.id : null,
      target.kind === "exam" ? target.id : null,
      target.set_id,
      target.item_id,
      target.set_version,
      target.revision,
      packet.packetId,
      packet.session,
      packet.seq,
      packet.step,
      packet.round,
      JSON.stringify(packet),
      row.bytes,
      new Date(packet.sentAt).toISOString(),
      row.receivedAt,
    ],
  );
  return inserted.length === 1;
}

export interface StoredSignalRow {
  run_id: string | null;
  exam_id: string | null;
  packet: PracticeSignalPacket;
  received_at: string;
}

const CHUNK = 200;
/** 판 · 실전 여럿의 꾸러미(받은 차례) — 묶음마다 한 번씩 읽는다 */
export async function signalRowsOf(
  tx: PracticeSql,
  kind: "run" | "exam",
  ids: readonly string[],
): Promise<StoredSignalRow[]> {
  const column = kind === "run" ? "run_id" : "exam_id";
  const out: StoredSignalRow[] = [];
  for (let i = 0; i < ids.length; i += CHUNK) {
    const rows = await tx.query<StoredSignalRow>(
      `SELECT s.run_id::text AS run_id, s.exam_id::text AS exam_id, s.packet, ${TS("s.received_at")} AS received_at
       FROM english_listening_practice_signal s
       WHERE s.${column} = ANY($1::text[]::uuid[])
       ORDER BY s.received_at, s.seq, s.id`,
      [ids.slice(i, i + CHUNK)],
    );
    out.push(...rows);
  }
  return out;
}

/** 기간 안에 연 문항 판 — 신호 계산에 쓰는 칸만 */
export interface SignalRunRow {
  id: string;
  student_id: string;
  set_id: string;
  item_id: string;
  set_version: number;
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
       r.set_version::int AS set_version, r.state->'dictation'->>'form' AS dictation_form,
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
       e.set_version::int AS set_version, e.state, ${TS("e.started_at")} AS started_at, ${TS("e.finished_at")} AS finished_at
     FROM english_listening_practice_exam e
     WHERE ${where.join(" AND ")}
     ORDER BY e.started_at, e.id`,
    values,
  );
}
