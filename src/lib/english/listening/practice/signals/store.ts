/**
 * 듣기평가 연습 신호 — 표 읽기 · 쓰기(D-166 · listen-signals). 표는 미적용 초안 `prisma/drafts/listening-practice-signal-table.sql`.
 *
 * 🔴 연습 저장소(`../store.ts`)와 같은 규칙 — 모든 매개변수에 형을 적고(Prisma 6 은 문자열을 text 로 보낸다 · 교훈 2026-11-25),
 *    시각은 글자로 꺼내고, 표가 없으면 503(`practiceDatabaseError` 는 운영 연결 · 시험 바탕이 감싼다).
 * 판 · 실전 표는 연습 표 초안의 것을 **읽기만** 한다(받을 판의 머리). 기간 안의 판 · 실전 줄(계산의 입력 칸)은 `heads.ts` —
 * 규칙 판 지문에 든다.
 * 판마다의 계산 결과 표(`english_listening_practice_signal_result`)는 캐시다 — 원 기록(꾸러미)이 정본이고, 판 · 규칙 판마다 한
 * 줄이다(2차 검토 2S2). 제 규칙 판의 줄이 없거나 판 상태의 판 번호 · 꾸러미 수 · 바이트 합이 하나라도 다르면 다시 계산한다(검토 F6).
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

/** 판 · 실전 하나의 꾸러미 수 · 바이트 합 — 받기의 두 상한(검토 F7). 판 색인이 `bytes` 를 품어 색인만 읽는다 */
export async function countSignals(
  tx: PracticeSql,
  target: Pick<SignalTargetHead, "kind" | "id">,
): Promise<{ packets: number; bytes: number }> {
  const column = target.kind === "run" ? "run_id" : "exam_id";
  const rows = await tx.query<{ n: number; bytes: number }>(
    `SELECT count(*)::int AS n, COALESCE(sum(s.bytes), 0)::int AS bytes FROM english_listening_practice_signal s
     WHERE s.${column} = $1::uuid`,
    [target.id],
  );
  return {
    packets: Number(rows[0]?.n ?? 0),
    bytes: Number(rows[0]?.bytes ?? 0),
  };
}

/**
 * 이 판에 같은 꾸러미 id 가 이미 들었나 — 닫힘 · 상한 앞에 본다(검토 S3 — 상한에 닿은 판의 재시도 · beacon 도 duplicate).
 * 같은 학생의 다른 판에 든 id 는 여기서 «아니다» — 그 요청은 닫힘 · 상한을 그대로 지나고, 넣기의 유일 열쇠가 막는다.
 */
export async function signalStored(
  tx: PracticeSql,
  target: Pick<SignalTargetHead, "kind" | "id" | "student_id">,
  packetId: string,
): Promise<boolean> {
  const column = target.kind === "run" ? "run_id" : "exam_id";
  const rows = await tx.query<{ one: number }>(
    `SELECT 1 AS one FROM english_listening_practice_signal s
     WHERE s.student_id = $1::uuid AND s.packet_id = $2::uuid AND s.${column} = $3::uuid`,
    [target.student_id, packetId, target.id],
  );
  return rows.length > 0;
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

/** 꾸러미 읽기의 판 묶음(펴는 바이트는 부르는 쪽이 이미 끊는다) */
const CHUNK = 200;

/**
 * 판 · 실전 여럿의 꾸러미 수 · 바이트 합 — 저장된 결과가 아직 맞는가 · 다시 계산하면 몇 바이트를 펴나. 🔴 판 수와 무관하게 질의
 * 하나(배열 매개변수 하나 — 3차 검토 3S1).
 */
export async function signalTotalsOf(
  tx: PracticeSql,
  kind: "run" | "exam",
  ids: readonly string[],
): Promise<Map<string, { packets: number; bytes: number }>> {
  const column = kind === "run" ? "run_id" : "exam_id";
  const out = new Map<string, { packets: number; bytes: number }>();
  if (!ids.length) return out;
  const rows = await tx.query<{ id: string; n: number; bytes: number }>(
    `SELECT s.${column}::text AS id, count(*)::int AS n, COALESCE(sum(s.bytes), 0)::int AS bytes
     FROM english_listening_practice_signal s
     WHERE s.${column} = ANY($1::text[]::uuid[])
     GROUP BY s.${column}`,
    [[...ids]],
  );
  for (const r of rows)
    out.set(r.id, { packets: Number(r.n), bytes: Number(r.bytes) });
  return out;
}

/**
 * 저장된 판마다의 계산 결과 — 규칙 판 · 규칙 지문이 같은 것만(다른 것은 없는 것과 같다 — 3차 검토 3F1). 판 수와 무관하게 질의
 * 하나(3S1).
 */
export interface StoredSignalResult {
  revision: number;
  packets: number;
  bytes: number;
  result: unknown;
}
export async function signalResultsOf(
  tx: PracticeSql,
  ids: readonly string[],
  rules: SignalRules,
): Promise<Map<string, StoredSignalResult>> {
  const out = new Map<string, StoredSignalResult>();
  if (!ids.length) return out;
  const rows = await tx.query<StoredSignalResult & { id: string }>(
    `SELECT r.target_id::text AS id, r.revision::int AS revision, r.packets::int AS packets, r.bytes::int AS bytes, r.result
     FROM english_listening_practice_signal_result r
     WHERE r.target_id = ANY($1::text[]::uuid[]) AND r.rules_version = $2::int AND r.rules_digest = $3::text`,
    [[...ids], rules.version, rules.digest],
  );
  for (const r of rows)
    out.set(r.id, {
      revision: Number(r.revision),
      packets: Number(r.packets),
      bytes: Number(r.bytes),
      result: r.result,
    });
  return out;
}

/** 결과 캐시의 열쇠 — 규칙 판 번호(이름표) · 규칙 지문(`rulesDigest.ts`) */
export interface SignalRules {
  version: number;
  digest: string;
}

/**
 * 판마다의 계산 결과를 넣거나 갈아 끼운다(열쇠는 판 · 규칙 판 · 규칙 지문). 🔴 같은 판의 다른 (번호, 지문) 줄은 같은 문장에서
 * 지운다(4차 검토 4S2 — 지문은 주석 고침에도 바뀌어 옛 줄이 판마다 쌓인다). 결과 표는 원 기록(꾸러미)에서 다시 계산할 수 있는
 * 캐시라 지워도 된다 — 🔴 원 기록(꾸러미 · 판 · 실전 표)은 지우지 않는다(원장님 2026-12-11). 값: 규칙이 다른 두 코드(배포 ·
 * 미리보기)가 같은 DB 를 번갈아 읽으면 서로의 줄을 지워 읽을 때마다 다시 계산한다(값은 맞다 · 펴는 상한 안에서 나눠 잇는다).
 */
export async function saveSignalResults(
  tx: PracticeSql,
  kind: "run" | "exam",
  rows: readonly {
    targetId: string;
    studentId: string;
    setId: string;
    revision: number;
    packets: number;
    bytes: number;
    result: object;
  }[],
  rules: SignalRules,
  computedAt: string,
): Promise<void> {
  if (!rows.length) return;
  const column = kind === "run" ? "run_id" : "exam_id";
  await tx.query(
    `WITH x AS (
       SELECT * FROM jsonb_to_recordset($1::jsonb)
         AS x(target_id uuid, student_id uuid, set_id uuid, revision int, packets int, bytes int, result jsonb)
     ), stale AS (
       DELETE FROM english_listening_practice_signal_result r
       USING x
       WHERE r.target_id = x.target_id AND (r.rules_version <> $2::int OR r.rules_digest <> $3::text)
     )
     INSERT INTO english_listening_practice_signal_result
       (target_id, ${column}, student_id, set_id, rules_version, rules_digest, revision, packets, bytes, result, computed_at)
     SELECT x.target_id, x.target_id, x.student_id, x.set_id, $2::int, $3::text, x.revision, x.packets, x.bytes, x.result, $4::timestamptz
     FROM x
     ON CONFLICT (target_id, rules_version, rules_digest) DO UPDATE SET
       revision = EXCLUDED.revision, packets = EXCLUDED.packets,
       bytes = EXCLUDED.bytes, result = EXCLUDED.result, computed_at = EXCLUDED.computed_at`,
    [
      JSON.stringify(
        rows.map((r) => ({
          target_id: r.targetId,
          student_id: r.studentId,
          set_id: r.setId,
          revision: r.revision,
          packets: r.packets,
          bytes: r.bytes,
          result: r.result,
        })),
      ),
      rules.version,
      rules.digest,
      computedAt,
    ],
  );
}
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
