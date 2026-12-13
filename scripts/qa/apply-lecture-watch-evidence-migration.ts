import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { splitSqlStatements } from "./textbook-sql-statements";

const migration = "20261213210000_lecture_watch_evidence";
const expectedChecksum =
  "718efc7cfb6167e3fb703328e95d9b1d6acba7e092fe88694724efc97e8f63a4";

class GuardError extends Error {}
class DryRun extends Error {}

export type Tx = {
  query<T extends object>(
    sql: string,
    values?: readonly unknown[],
  ): Promise<T[]>;
  execute(sql: string, values?: readonly unknown[]): Promise<number>;
};

// 검토한 표의 카탈로그 기대값. 모든 칸의 기본값은 NULL(기본값 없음)이다.
const uuid = "uuid";
const int = "integer";
const time = "timestamp(3) without time zone";
const columns = {
  lecture_video_revision: [
    ["id", uuid, true],
    ["lecture_id", uuid, true],
    ["provider_video_id", "character varying(100)", true],
    ["duration_ms", int, true],
    ["published_at", time, true],
    ["withdrawn_at", time, false],
  ],
  lecture_watch_session: [
    ["id", uuid, true],
    ["student_id", uuid, true],
    ["lecture_id", uuid, true],
    ["revision_id", uuid, true],
    ["source", "character varying(20)", true],
    ["edition_id", uuid, false],
    ["qr_target_id", uuid, false],
    ["assignment_id", uuid, false],
    ["opened_at", time, true],
    ["first_playing_at", time, false],
    ["last_received_at", time, false],
  ],
  lecture_watch_event: [
    ["session_id", uuid, true],
    ["sequence", int, true],
    ["received_at", time, true],
    ["kind", "character varying(12)", true],
    ["position_ms", int, true],
    ["playback_rate", "numeric(4,2)", true],
    ["accepted", "boolean", true],
    ["media_start_ms", int, false],
    ["media_end_ms", int, false],
    ["play_started_at", time, false],
    ["skip_start_ms", int, false],
    ["skip_end_ms", int, false],
  ],
  lecture_watch_summary: [
    ["student_id", uuid, true],
    ["revision_id", uuid, true],
    ["covered_ms", int, true],
    ["play_ms", "bigint", true],
    ["unverified_ms", "bigint", true],
    ["completed_at", time, false],
    ["first_watched_at", time, false],
    ["last_watched_at", time, false],
  ],
} as const;

const expectedConstraints = [
  "lecture_video_revision:lecture_video_revision_pkey:p",
  "lecture_watch_session:lecture_watch_session_pkey:p",
  "lecture_watch_event:lecture_watch_event_pkey:p",
  "lecture_watch_summary:lecture_watch_summary_pkey:p",
  "lecture_video_revision:lecture_video_revision_lecture_id_fkey:f",
  "lecture_watch_session:lecture_watch_session_student_id_fkey:f",
  "lecture_watch_session:lecture_watch_session_lecture_id_revision_id_fkey:f",
  "lecture_watch_session:lecture_watch_session_edition_id_fkey:f",
  "lecture_watch_session:lecture_watch_session_qr_target_id_fkey:f",
  "lecture_watch_session:lecture_watch_session_assignment_id_fkey:f",
  "lecture_watch_event:lecture_watch_event_session_id_fkey:f",
  "lecture_watch_summary:lecture_watch_summary_student_id_fkey:f",
  "lecture_watch_summary:lecture_watch_summary_revision_id_fkey:f",
  "lecture_video_revision:lecture_video_revision_values_check:c",
  "lecture_watch_session:lecture_watch_session_source_check:c",
  "lecture_watch_session:lecture_watch_session_times_check:c",
  "lecture_watch_event:lecture_watch_event_values_check:c",
  "lecture_watch_event:lecture_watch_event_observation_check:c",
  "lecture_watch_summary:lecture_watch_summary_values_check:c",
];

const expectedIndexes = [
  "lecture_video_revision:lecture_video_revision_pkey:true",
  "lecture_watch_session:lecture_watch_session_pkey:true",
  "lecture_watch_event:lecture_watch_event_pkey:true",
  "lecture_watch_summary:lecture_watch_summary_pkey:true",
  "lecture_video_revision:lecture_video_revision_lecture_id_published_at_idx:false",
  "lecture_video_revision:lecture_video_revision_lecture_id_id_key:true",
  "lecture_watch_session:lecture_watch_session_student_id_revision_id_opened_at_idx:false",
  "lecture_watch_session:lecture_watch_session_lecture_id_revision_id_idx:false",
  "lecture_watch_session:lecture_watch_session_edition_id_idx:false",
  "lecture_watch_session:lecture_watch_session_qr_target_id_idx:false",
  "lecture_watch_session:lecture_watch_session_assignment_id_idx:false",
  "lecture_watch_event:lecture_watch_event_received_at_idx:false",
  "lecture_watch_summary:lecture_watch_summary_revision_id_completed_at_idx:false",
];

const tables = Object.keys(columns);
const qualified = tables.map((table) => `public."${table}"`).join(", ");
const targets = `c.relnamespace = 'public'::regnamespace AND c.relname::text = ANY($1::text[])`;

function options() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  if (
    new Set(args).size !== args.length ||
    args.some((arg) => !["--apply", "--revert", "--dry-run"].includes(arg)) ||
    (apply && args.includes("--dry-run"))
  )
    throw new GuardError(
      "옵션을 확인하세요. --apply와 --dry-run은 함께 쓸 수 없습니다.",
    );
  if (apply && process.env.ALLOW_SHARED_IMPORT !== "1")
    throw new GuardError(
      "저장하려면 ALLOW_SHARED_IMPORT=1과 --apply가 모두 필요합니다.",
    );
  return { apply, revert: args.includes("--revert") };
}

export function readMigration() {
  const sql = readFileSync(
    `prisma/migrations/${migration}/migration.sql`,
    "utf8",
  );
  const checksum = createHash("sha256").update(sql).digest("hex");
  if (checksum !== expectedChecksum)
    throw new GuardError("검토한 시청 증빙 SQL과 체크섬이 다릅니다.");
  const statements = splitSqlStatements(sql);
  if (statements.length !== 27)
    throw new GuardError("시청 증빙 SQL을 27문장으로 나누지 못했습니다.");
  return { checksum, statements };
}

export async function watchEvidenceReceipt(
  tx: Tx,
  checksum = expectedChecksum,
) {
  const history = await tx.query<{ id: string; valid: boolean }>(
    `SELECT id, (checksum = $1 AND finished_at IS NOT NULL
       AND rolled_back_at IS NULL AND applied_steps_count = 1) AS valid
     FROM public._prisma_migrations WHERE migration_name = $2`,
    [checksum, migration],
  );
  const found = await tx.query<{ regular: boolean }>(
    `SELECT relkind = 'r' AND relpersistence = 'p' AND NOT relispartition AS regular
     FROM pg_class c WHERE ${targets}`,
    [tables],
  );
  if (!found.length && !history.length) return null;
  if (
    found.length !== tables.length ||
    found.some((table) => !table.regular) ||
    history.length !== 1 ||
    !history[0]?.valid ||
    !history[0].id
  )
    throw new GuardError(
      "시청 증빙 표와 완료 이력이 맞지 않습니다. 표 개수·이력·체크섬을 확인하세요.",
    );
  return history[0].id;
}

async function existingCounts(tx: Tx) {
  const existing = await tx.query<{ name: string; filtered: boolean }>(
    `SELECT c.relname::text AS name, row_security_active(c.oid) AS filtered
       FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace
       AND c.relkind IN ('r', 'p')
       AND (c.relname IN ('concept_lecture', 'student') OR left(c.relname, 9) = 'textbook_')
       ORDER BY c.relname`,
  );
  if (
    !existing.some(({ name }) => name === "concept_lecture") ||
    !existing.some(({ name }) => name === "student") ||
    !existing.some(({ name }) => name === "textbook_edition") ||
    existing.some(({ filtered }) => filtered)
  )
    throw new GuardError(
      "기존 강의·학생·교재 표 전체 행을 확인할 수 없습니다.",
    );
  const counts = [];
  for (const { name } of existing)
    counts.push([
      name,
      (
        await tx.query<{ n: string }>(
          `SELECT count(*)::text AS n FROM public."${name.replaceAll('"', '""')}"`,
        )
      )[0]!.n,
    ]);
  return JSON.stringify(counts);
}

function assertNames(
  actual: { label: string }[],
  expected: string[],
  message: string,
) {
  if (
    JSON.stringify(actual.map(({ label }) => label).sort()) !==
    JSON.stringify([...expected].sort())
  )
    throw new GuardError(message);
}

async function verify(tx: Tx) {
  const found = await tx.query<{
    table_name: string;
    name: string;
    type: string;
    required: boolean;
    initial: string | null;
  }>(
    `SELECT c.relname::text AS table_name, a.attname::text AS name, format_type(a.atttypid, a.atttypmod) AS type,
        a.attnotnull AS required, pg_get_expr(d.adbin, d.adrelid) AS initial
      FROM pg_class c JOIN pg_attribute a ON a.attrelid = c.oid
      LEFT JOIN pg_attrdef d ON d.adrelid = c.oid AND d.adnum = a.attnum
      WHERE ${targets} AND a.attnum > 0 AND NOT a.attisdropped ORDER BY a.attnum`,
    [tables],
  );
  for (const [table, expected] of Object.entries(columns)) {
    const actual = found.filter((column) => column.table_name === table);
    if (
      actual.length !== expected.length ||
      expected.some(([name, type, required], i) => {
        const column = actual[i]!;
        return (
          column.name !== name ||
          column.type !== type ||
          column.required !== required ||
          column.initial !== null
        );
      })
    )
      throw new GuardError(
        `${table}의 칸 이름·형·필수 여부·기본값이 다릅니다.`,
      );
  }

  assertNames(
    await tx.query<{ label: string }>(
      `SELECT c.relname || ':' || k.conname || ':' || k.contype::text AS label
      FROM pg_class c JOIN pg_constraint k ON k.conrelid = c.oid
      WHERE ${targets} AND k.contype IN ('p', 'f', 'c', 'u', 'x') AND k.convalidated`,
      [tables],
    ),
    expectedConstraints,
    "시청 증빙 표의 제약 이름 또는 종류가 다릅니다.",
  );
  assertNames(
    await tx.query<{ label: string }>(
      `SELECT c.relname || ':' || idx.relname || ':' || i.indisunique::text AS label
      FROM pg_class c JOIN pg_index i ON i.indrelid = c.oid JOIN pg_class idx ON idx.oid = i.indexrelid
      WHERE ${targets} AND i.indisvalid AND i.indisready`,
      [tables],
    ),
    expectedIndexes,
    "시청 증빙 표의 색인 이름 또는 고유 여부가 다릅니다.",
  );

  const access = await tx.query<{
    rls: boolean;
    safe: boolean;
    server: boolean;
  }>(
    `SELECT c.relrowsecurity AS rls,
      NOT EXISTS (SELECT 1 FROM pg_policy WHERE polrelid = c.oid)
      AND NOT EXISTS (
        SELECT 1 FROM aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) WHERE grantee = 0
      ) AND NOT EXISTS (
        SELECT 1 FROM pg_attribute a, LATERAL aclexplode(a.attacl) g
        WHERE a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped AND g.grantee = 0
      ) AND NOT EXISTS (
        SELECT 1 FROM pg_roles r WHERE r.rolname IN ('anon', 'authenticated') AND (
          has_any_column_privilege(r.oid, c.oid, 'SELECT, INSERT, UPDATE, REFERENCES')
          OR EXISTS (SELECT 1 FROM aclexplode(acldefault('r', c.relowner)) p
            WHERE has_table_privilege(r.oid, c.oid, p.privilege_type))
        )
      ) AS safe,
      NOT row_security_active(c.oid)
      AND has_table_privilege(current_user, c.oid, 'SELECT')
      AND has_table_privilege(current_user, c.oid, 'INSERT')
      AND has_table_privilege(current_user, c.oid, 'UPDATE') AS server
      FROM pg_class c WHERE ${targets}`,
    [tables],
  );
  if (
    access.length !== tables.length ||
    access.some(({ rls, safe, server }) => !rls || !safe || !server)
  )
    throw new GuardError(
      "시청 증빙 표의 RLS·브라우저 권한·서버 역할을 확인하세요.",
    );
}

async function requireEmpty(tx: Tx) {
  for (const table of tables) {
    const [row] = await tx.query<{ occupied: boolean }>(
      `SELECT EXISTS (SELECT 1 FROM public."${table}") AS occupied`,
    );
    if (row?.occupied)
      throw new GuardError(`${table}에 행이 있어 처리할 수 없습니다.`);
  }
}

/** 호출자가 단일 트랜잭션을 열고 실패나 드라이런 시 전부 되돌린다. */
export async function migrate(tx: Tx, revert: boolean) {
  const { checksum, statements } = readMigration();
  await tx.execute("SET LOCAL lock_timeout = '10s'");
  await tx.execute("SET LOCAL search_path = public, pg_temp");
  await tx.query(
    "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))::text",
    [migration],
  );
  const before = await existingCounts(tx);
  const prior = await watchEvidenceReceipt(tx, checksum);
  let result = "이미 적용됨 · 변경 없음";
  if (revert && prior === null) {
    result = "되돌릴 표와 이력 없음";
  } else if (revert) {
    await tx.execute(`LOCK TABLE ${qualified} IN ACCESS EXCLUSIVE MODE`);
    await verify(tx);
    await requireEmpty(tx);
    await tx.execute(`DROP TABLE ${qualified}`);
    const removed = await tx.execute(
      `DELETE FROM public._prisma_migrations WHERE id = $1 AND migration_name = $2 AND checksum = $3
       AND finished_at IS NOT NULL AND rolled_back_at IS NULL AND applied_steps_count = 1`,
      [prior, migration, checksum],
    );
    if (removed !== 1 || (await watchEvidenceReceipt(tx, checksum)) !== null)
      throw new GuardError(
        "시청 증빙 표 네 개와 이력 한 줄을 되돌리지 못했습니다.",
      );
    result = "빈 시청 증빙 표 네 개와 이력을 되돌림";
  } else if (prior === null) {
    for (const statement of statements) await tx.execute(statement);
    const id = randomUUID();
    const added = await tx.execute(
      `INSERT INTO public._prisma_migrations
        (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
       VALUES ($1, $2, now(), $3, NULL, NULL, now(), 1)`,
      [id, checksum, migration],
    );
    if (added !== 1 || (await watchEvidenceReceipt(tx, checksum)) !== id)
      throw new GuardError(
        "시청 증빙 표 네 개와 이력 한 줄을 저장하지 못했습니다.",
      );
    await verify(tx);
    await requireEmpty(tx);
    result = "빈 시청 증빙 표 네 개와 이력을 확인함";
  } else {
    await verify(tx);
  }
  if (before !== (await existingCounts(tx)))
    throw new GuardError("기존 강의·학생·교재 표의 행 수가 바뀌었습니다.");
  return result;
}

async function main() {
  const { apply, revert } = options();
  readMigration();
  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient({ log: [], errorFormat: "minimal" });
  let result = "";
  try {
    await db.$transaction(
      async (tx) => {
        result = await migrate(
          {
            query: <T extends object>(
              sql: string,
              values: readonly unknown[] = [],
            ) => tx.$queryRawUnsafe<T[]>(sql, ...values),
            execute: (sql, values = []) => tx.$executeRawUnsafe(sql, ...values),
          },
          revert,
        );
        if (!apply) throw new DryRun();
      },
      { timeout: 120_000, maxWait: 30_000, isolationLevel: "ReadCommitted" },
    );
    console.log(`${result} · 저장 완료`);
  } catch (error) {
    if (!(error instanceof DryRun)) throw error;
    console.log(`${result} · 드라이런, 전체 롤백`);
  } finally {
    await db.$disconnect();
  }
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
  main().catch((error: unknown) => {
    console.error(
      error instanceof GuardError
        ? error.message
        : "처리 실패 · SQL 파일과 DB 연결·권한·잠금을 확인하세요.",
    );
    process.exitCode = 1;
  });
}
