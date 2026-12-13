import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  watchEvidenceReceipt,
  type Tx,
} from "./apply-lecture-watch-evidence-migration";
import { splitSqlStatements } from "./textbook-sql-statements";

const migration = "20261213220000_lecture_watch_summary_intervals";
const expectedChecksum =
  "62bd98ea434772d0f415ef903e70e30d75343ee1bdb0306d54ff9c827d018090";
class GuardError extends Error {}
class DryRun extends Error {}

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

function readMigration() {
  const sql = readFileSync(
    `prisma/migrations/${migration}/migration.sql`,
    "utf8",
  );
  const checksum = createHash("sha256").update(sql).digest("hex");
  if (checksum !== expectedChecksum)
    throw new GuardError("검토한 시청 증빙 SQL과 체크섬이 다릅니다.");
  const statements = splitSqlStatements(sql);
  if (statements.length !== 1)
    throw new GuardError("구간 SQL을 한 문장으로 나누지 못했습니다.");
  return { checksum, statements };
}

async function receipt(tx: Tx) {
  const history = await tx.query<{ id: string; valid: boolean }>(
    `SELECT id, (checksum = $1 AND finished_at IS NOT NULL
       AND rolled_back_at IS NULL AND applied_steps_count = 1) AS valid
       FROM public._prisma_migrations WHERE migration_name = $2`,
    [expectedChecksum, migration],
  );
  const columns = await tx.query<{ valid: boolean }>(
    `SELECT (a.atttypid = 'jsonb'::regtype AND a.attnotnull
       AND pg_get_expr(d.adbin,d.adrelid) = $$'[]'::jsonb$$) AS valid
       FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
       WHERE a.attrelid = 'public.lecture_watch_summary'::regclass
       AND NOT a.attisdropped AND a.attname IN ('covered_intervals','skip_intervals')`,
  );
  const checks = await tx.query<{ valid: boolean }>(
    `SELECT contype = 'c' AND convalidated AS valid FROM pg_constraint
       WHERE conrelid = 'public.lecture_watch_summary'::regclass
       AND conname = 'lecture_watch_summary_intervals_check'`,
  );
  if (!history.length && !columns.length && !checks.length) return null;
  if (
    history.length !== 1 ||
    !history[0]?.valid ||
    columns.length !== 2 ||
    columns.some((column) => !column.valid) ||
    checks.length !== 1 ||
    !checks[0]?.valid
  )
    throw new GuardError("구간 칸·제약·완료 이력이 맞지 않습니다.");
  return history[0].id;
}

export async function migrate(tx: Tx, revert: boolean) {
  const { statements } = readMigration();
  await tx.execute("SET LOCAL lock_timeout = '10s'");
  await tx.execute("SET LOCAL search_path = public, pg_temp");
  await tx.query(
    "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))::text",
    ["20261213210000_lecture_watch_evidence"],
  );
  if (!(await watchEvidenceReceipt(tx)))
    throw new GuardError("시청 증빙 기본 마이그레이션이 필요합니다.");
  const tables = revert
    ? [
        "lecture_watch_session",
        "lecture_video_revision",
        "lecture_watch_event",
        "lecture_watch_summary",
      ]
    : ["lecture_watch_summary"];
  await tx.execute(
    `LOCK TABLE ${tables.map((table) => `public.${table}`).join(", ")} IN ACCESS EXCLUSIVE MODE`,
  );
  const prior = await receipt(tx);
  if (!revert && prior !== null) return "이미 적용됨 · 변경 없음";
  if (revert && prior === null) return "되돌릴 구간 칸과 이력 없음";
  for (const table of tables) {
    const [row] = await tx.query<{ filtered: boolean; occupied: boolean }>(
      `SELECT row_security_active('public.${table}'::regclass) AS filtered,
        EXISTS (SELECT 1 FROM public.${table}) AS occupied`,
    );
    if (!row || row.filtered)
      throw new GuardError("RLS로 전체 시청 증빙 행을 확인할 수 없습니다.");
    if (row.occupied)
      throw new GuardError(`${table}에 행이 있어 처리할 수 없습니다.`);
  }
  if (revert) {
    await tx.execute(`ALTER TABLE public.lecture_watch_summary DROP CONSTRAINT lecture_watch_summary_intervals_check,
      DROP COLUMN covered_intervals, DROP COLUMN skip_intervals`);
    const removed = await tx.execute(
      "DELETE FROM public._prisma_migrations WHERE id = $1 AND migration_name = $2 AND checksum = $3",
      [prior, migration, expectedChecksum],
    );
    if (removed !== 1 || (await receipt(tx)) !== null)
      throw new GuardError("구간 칸과 이력을 되돌리지 못했습니다.");
    return "빈 요약 표의 구간 칸과 이력을 되돌림";
  }
  for (const statement of statements) await tx.execute(statement);
  const id = randomUUID();
  const added = await tx.execute(
    `INSERT INTO public._prisma_migrations
    (id, checksum, finished_at, migration_name, started_at, applied_steps_count)
    VALUES ($1, $2, now(), $3, now(), 1)`,
    [id, expectedChecksum, migration],
  );
  if (added !== 1 || (await receipt(tx)) !== id)
    throw new GuardError("구간 칸과 이력을 확인하지 못했습니다.");
  return "시청 요약의 구간 칸 두 개와 이력을 확인함";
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
