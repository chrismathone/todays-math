/**
 * 오늘의 개념 제작 목록 한 표만 적용한다. 저장소 루트에서 서버와 같은 DB 역할로 실행한다.
 *
 *   npx tsx scripts/qa/apply-concept-production-list-migration.ts
 *   ALLOW_SHARED_IMPORT=1 npx tsx scripts/qa/apply-concept-production-list-migration.ts --apply
 *
 * 각 명령에 --revert를 붙이면 되돌리기다. 행이 하나라도 있으면 지우지 않는다.
 * 기본값은 전체 절차를 한 트랜잭션 안에서 실행한 뒤 ROLLBACK이다. 검사용 행은 넣지 않는다.
 */
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { Prisma } from "@prisma/client";
import { splitSqlStatements } from "./textbook-sql-statements";

type Tx = Prisma.TransactionClient;
const migration = "20261213033500_concept_production_list";
// 검토한 파일 이외의 SQL(다른 표나 트랜잭션 제어문 포함)이 실행되는 것을 막는다.
const expectedChecksum =
  "054f08cbe80eb8a91cb01586e38857215dc96bafdfe019cd3eed04a063d286f3";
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
  ).replaceAll("\r", "");
  const checksum = createHash("sha256").update(sql).digest("hex");
  if (checksum !== expectedChecksum)
    throw new GuardError("검토한 제작 목록 SQL과 체크섬이 다릅니다.");
  const statements = splitSqlStatements(sql);
  if (statements.length !== 4)
    throw new GuardError("제작 목록 SQL이 네 문장으로 나뉘지 않았습니다.");
  return { checksum, statements };
}

/** 표와 완료 이력 한 줄이 함께 있을 때만 이미 적용된 것으로 인정한다. */
async function receipt(tx: Tx, checksum: string): Promise<string | null> {
  const history = await tx.$queryRaw<{ id: string; valid: boolean }[]>`
    SELECT id, (checksum = ${checksum} AND finished_at IS NOT NULL
               AND rolled_back_at IS NULL AND applied_steps_count = 1) AS valid
      FROM public._prisma_migrations WHERE migration_name = ${migration}`;
  const tables = await tx.$queryRaw<{ regular: boolean }[]>`
    SELECT relkind = 'r' AND relpersistence = 'p' AND NOT relispartition AS regular
      FROM pg_class WHERE oid = to_regclass('public.concept_production_list')`;
  if (!tables.length && !history.length) return null;
  if (
    !tables[0]?.regular ||
    history.length !== 1 ||
    !history[0]?.valid ||
    !history[0].id
  )
    throw new GuardError(
      "제작 목록 표와 이력이 맞지 않습니다. 표·중복·완료 여부·체크섬을 확인하세요.",
    );
  return history[0].id;
}

async function lectureCount(tx: Tx) {
  const [row] = await tx.$queryRaw<{ n: number; filtered: boolean }[]>`
    SELECT count(*)::int AS n, row_security_active('public.concept_lecture'::regclass) AS filtered
      FROM public.concept_lecture`;
  if (row.filtered)
    throw new GuardError("RLS로 기존 강의 전체 행 수를 확인할 수 없습니다.");
  return row.n;
}

async function checkShape(tx: Tx) {
  const expected = [
    ["id", "integer", "1"],
    ["revision", "character(64)", null],
    ["generated_at", "timestamp(3) with time zone", null],
    ["received_at", "timestamp(3) with time zone", "now()"],
    ["document", "jsonb", null],
    ["anchors", "jsonb", "'{}'::jsonb"],
  ] as const;
  const columns = await tx.$queryRaw<
    {
      name: string;
      type: string;
      required: boolean;
      initial: string | null;
    }[]
  >`
    SELECT a.attname AS name, format_type(a.atttypid, a.atttypmod) AS type,
           a.attnotnull AS required, pg_get_expr(d.adbin, d.adrelid) AS initial
      FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
     WHERE a.attrelid = 'public.concept_production_list'::regclass
       AND a.attnum > 0 AND NOT a.attisdropped ORDER BY a.attnum`;
  if (
    columns.length !== expected.length ||
    expected.some(([name, type, initial], i) => {
      const col = columns[i];
      return (
        !col?.required ||
        col.name !== name ||
        col.type !== type ||
        col.initial !== initial
      );
    })
  )
    throw new GuardError(
      "제작 목록 여섯 칸의 이름·형·필수 여부·기본값을 확인하세요.",
    );

  // id = 1만 허용하는 CHECK와 id 단독 기본 키가 함께 있어야 최대 한 행이다.
  const constraints = await tx.$queryRaw<
    {
      kind: string;
      id_only: boolean;
      expression: string | null;
    }[]
  >`
    SELECT k.contype::text AS kind, k.conkey = ARRAY[a.attnum] AS id_only,
           pg_get_expr(k.conbin, k.conrelid, true) AS expression
      FROM pg_constraint k JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attname = 'id'
     WHERE k.conrelid = 'public.concept_production_list'::regclass
       AND k.contype IN ('p','c') AND k.convalidated`;
  if (!constraints.some((k) => k.kind === "p" && k.id_only))
    throw new GuardError("제작 목록의 id 단독 기본 키가 없습니다.");
  const checks = constraints.filter((k) => k.kind === "c");
  if (
    checks.length !== 4 ||
    !checks.some((k) => k.id_only && k.expression === "id = 1")
  )
    throw new GuardError(
      "제작 목록 CHECK 네 개와 단일 행 조건 id = 1을 확인하세요.",
    );
}

/** PUBLIC은 역할 이름으로 조회할 수 없어 표·칸의 ACL에서 grantee 0을 확인한다. */
async function checkAccess(tx: Tx) {
  const [access] = await tx.$queryRaw<
    {
      rls: boolean;
      policies: number;
      browser: number;
      everyone: number;
      readable: boolean;
      insertable: boolean;
      updatable: boolean;
      filtered: boolean;
    }[]
  >`
    WITH target AS (
      SELECT oid, relowner, relacl, relrowsecurity
        FROM pg_class WHERE oid = 'public.concept_production_list'::regclass
    ), grants AS (
      SELECT g.grantee FROM target t, LATERAL aclexplode(coalesce(t.relacl, acldefault('r', t.relowner))) g
      UNION ALL
      SELECT g.grantee FROM target t JOIN pg_attribute a ON a.attrelid = t.oid,
             LATERAL aclexplode(a.attacl) g WHERE a.attnum > 0 AND NOT a.attisdropped
    )
    SELECT t.relrowsecurity AS rls,
           (SELECT count(*)::int FROM pg_policy WHERE polrelid = t.oid) AS policies,
           (SELECT count(*)::int FROM grants WHERE grantee = 0) AS everyone,
           (SELECT count(*)::int FROM pg_roles r
             WHERE r.rolname IN ('anon','authenticated') AND (
               has_any_column_privilege(r.oid, t.oid, 'SELECT, INSERT, UPDATE, REFERENCES') OR
               EXISTS (SELECT 1 FROM aclexplode(acldefault('r', t.relowner)) p
                        WHERE has_table_privilege(r.oid, t.oid, p.privilege_type))
             )) AS browser,
           has_table_privilege(current_user, t.oid, 'SELECT') AS readable,
           has_table_privilege(current_user, t.oid, 'INSERT') AS insertable,
           has_table_privilege(current_user, t.oid, 'UPDATE') AS updatable,
           row_security_active(t.oid) AS filtered
      FROM target t`;
  if (!access.rls || access.policies !== 0)
    throw new GuardError("제작 목록은 RLS가 켜져 있고 정책이 0개여야 합니다.");
  if (access.browser || access.everyone)
    throw new GuardError(
      "anon·authenticated·PUBLIC에 제작 목록 권한이 남았습니다.",
    );
  const missing = [
    !access.readable && "SELECT",
    !access.insertable && "INSERT",
    !access.updatable && "UPDATE",
  ].filter(Boolean);
  if (missing.length)
    throw new GuardError(
      `접속한 서버 역할에 ${missing.join("·")} 권한이 없습니다.`,
    );
  if (access.filtered)
    throw new GuardError(
      "접속한 서버 역할에 RLS가 적용돼 제작 목록을 읽고 쓸 수 없습니다.",
    );
  console.log(
    "  RLS 켜짐 · 정책 0 · anon·authenticated·PUBLIC 권한 0 · 서버 조회·삽입·갱신 가능",
  );
}

async function verify(tx: Tx) {
  await checkShape(tx);
  await checkAccess(tx);
  const [list] = await tx.$queryRaw<{ n: number }[]>`
    SELECT count(*)::int AS n FROM public.concept_production_list`;
  console.log(
    `  제작 목록 ${list.n}행 · 6칸 · id 기본 키와 CHECK 4개 · 이력 1행 · 체크섬 일치`,
  );
  return list.n;
}

async function install(
  tx: Tx,
  { statements, checksum }: ReturnType<typeof readMigration>,
) {
  console.log("  적용 전 · 표 없음 · 이력 0행");
  for (const statement of statements) await tx.$executeRawUnsafe(statement);
  const id = randomUUID();
  const added = await tx.$executeRaw`
    INSERT INTO public._prisma_migrations
      (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
    VALUES (${id}, ${checksum}, now(), ${migration}, NULL, NULL, now(), 1)`;
  if (added !== 1 || (await receipt(tx, checksum)) !== id)
    throw new GuardError("제작 목록 표와 이력 한 줄을 저장하지 못했습니다.");
  if ((await verify(tx)) !== 0)
    throw new GuardError("새로 만든 제작 목록에 행이 있습니다.");
}

async function revertEmpty(tx: Tx, id: string, checksum: string) {
  // 첫 수신이 빈 표 확인과 DROP 사이에 끼어들지 않게 잠근 뒤 다시 읽는다.
  await tx.$executeRaw`LOCK TABLE public.concept_production_list IN ACCESS EXCLUSIVE MODE`;
  if ((await verify(tx)) !== 0)
    throw new GuardError("제작 목록에 행이 있어 되돌릴 수 없습니다.");
  await tx.$executeRaw`DROP TABLE public.concept_production_list`;
  const removed = await tx.$executeRaw`
    DELETE FROM public._prisma_migrations
     WHERE id = ${id} AND migration_name = ${migration} AND checksum = ${checksum}
       AND finished_at IS NOT NULL AND rolled_back_at IS NULL AND applied_steps_count = 1`;
  if (removed !== 1 || (await receipt(tx, checksum)) !== null)
    throw new GuardError("제작 목록 표와 이력 한 줄을 되돌리지 못했습니다.");
  console.log("  되돌린 뒤 · 표 없음 · 이력 0행");
}

async function migrate(
  tx: Tx,
  revert: boolean,
  plan: ReturnType<typeof readMigration>,
) {
  await tx.$executeRaw`SET LOCAL lock_timeout = '10s'`;
  await tx.$executeRaw`SET LOCAL search_path = public, pg_temp`;
  // 첫 실행에는 표가 없다. 같은 적용기의 동시 실행을 이관 이름으로 직렬화한다.
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${migration}, 0))::text`;
  const before = await lectureCount(tx);
  const prior = await receipt(tx, plan.checksum);
  if (revert) {
    if (prior === null) console.log("  되돌릴 표와 이력이 없습니다.");
    else await revertEmpty(tx, prior, plan.checksum);
  } else if (prior === null) {
    await install(tx, plan);
  } else {
    await verify(tx);
    console.log("  이미 적용됨 · 변경 없음");
  }
  const after = await lectureCount(tx);
  console.log(`  기존 강의 ${before}행 → ${after}행`);
  if (before !== after) throw new GuardError("기존 강의 행 수가 바뀌었습니다.");
}

async function main() {
  const { apply, revert } = options();
  const plan = readMigration();
  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient({ log: [], errorFormat: "minimal" });
  const action = revert ? "되돌리기" : "적용";
  console.log(`${migration} · ${action}${apply ? "" : " 드라이런"}`);
  try {
    await db.$transaction(
      async (tx) => {
        await migrate(tx, revert, plan);
        if (!apply) throw new DryRun();
      },
      { timeout: 120_000, maxWait: 30_000, isolationLevel: "ReadCommitted" },
    );
    console.log(`${action} 확인 완료 · COMMIT`);
  } catch (error) {
    if (!(error instanceof DryRun)) throw error;
    console.log(`${action} 드라이런 완료 · ROLLBACK`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  // Prisma 원문·스택에는 접속 정보가 들어갈 수 있다. 직접 정한 문구만 내보낸다.
  console.error(
    error instanceof GuardError
      ? error.message
      : "처리 실패 · SQL 파일과 DB 연결·권한·잠금을 확인하세요.",
  );
  process.exitCode = 1;
});
