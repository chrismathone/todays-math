/**
 * 개념 백지 학생별 인쇄 · 배정 QR. 공유 DB 적용은 리드가 먼저 하고 코드는 그 뒤에 배포한다.
 *
 *   npx tsx scripts/qa/cb-per-student/apply-print-assignment-migration.ts
 *   ALLOW_SHARED_IMPORT=1 npx tsx scripts/qa/cb-per-student/apply-print-assignment-migration.ts --apply
 *
 * 드라이런도 같은 거래에서 33문장과 이력 기록·거절 검사를 모두 마친 뒤 되돌린다.
 * 되돌리기 전에 새 발행을 닫고 작업을 멈춘다. 배정 자료나 발행된 QR이 있으면
 * 읽기 판과 이력을 유지하고 역삭제하지 않는다. 새 표가 모두 비고 사용 전일 때만
 * 이미 배포한 코드를 먼저 되돌린 뒤 백업하고 한 거래에서 다음 순서로 복구한다.
 *  1. 기존 네 표의 새 트리거를 내리고, 지면·제출·이름 촬영에 더한 다섯 칸을 지운다.
 *  2. cb_submission_link_method와 cb_context_link_method를 지우고 각각
 *     20261125190000_concept_blank_scan_names, 20261207120000_concept_blank_scan_submission_context의
 *     원래 이름과 허용 목록으로 두 검사식을 복원한다.
 *  3. 사진 시도·시작 요청·부별 배정·인쇄 묶음 표와 이번에 만든 다섯 트리거 함수를 내린다.
 *  4. 기존 행 수와 제약을 대조하고 이 이름·체크섬에 맞는 이력 한 건만 지운 뒤 확정한다.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import type { PrismaClient } from "@prisma/client";
import type { ScanSql } from "../../../src/lib/concept-blank/scan/database";

const MIGRATION_NAME = "20261213120000_concept_blank_print_assignment";
const MIGRATION_PATH = `prisma/migrations/${MIGRATION_NAME}/migration.sql`;
const STATEMENT_COUNT = 33;
const NEW_TABLES = [
  "concept_blank_print_batch",
  "concept_blank_print_assignment",
  "concept_blank_scan_start_request",
  "concept_blank_scan_photo_attempt",
];
const SHEET = "concept_blank_printed_sheet";
const SUBMISSION = "concept_blank_scan_submission";
const CAPTURE = "concept_blank_scan_name_capture";
const CONTEXT = "concept_blank_scan_submission_context";
const COLUMNS = {
  [SHEET]: ["print_batch_id", "print_version"],
  [SUBMISSION]: ["assignment_id", "print_batch_id"],
  [CAPTURE]: ["assignment_id"],
  [CONTEXT]: [],
};
const OLD_CHECKS = {
  concept_blank_scan_submission_name_match_method_check: SUBMISSION,
  concept_blank_scan_submission_context_student_link_method_check: CONTEXT,
};
const NEW_CONSTRAINTS = {
  cb_sheet_batch_pair: SHEET,
  cb_sheet_batch_version: SHEET,
  cb_submission_assignment: SUBMISSION,
  cb_submission_batch_student: SUBMISSION,
  cb_submission_link_method: SUBMISSION,
  cb_context_link_method: CONTEXT,
};

type Tx = ScanSql & {
  execute: (sql: string, values?: readonly unknown[]) => Promise<unknown>;
};
type Result = "already-applied" | "applied";
export type MigrationTransaction = (
  work: (tx: Tx) => Promise<Result>,
) => Promise<Result>;
class Stop extends Error {}
class DryRun extends Error {}

/** 함수와 DO 블록의 세미콜론은 그대로 둔다. */
function splitStatements(sql: string) {
  return sql
    .split(/^-- statement$/m)
    .map((part) =>
      part
        .split("\n")
        .filter((line) => !line.trimStart().startsWith("--"))
        .join("\n")
        .trim()
        .replace(/;$/, ""),
    )
    .filter(Boolean);
}

async function history(tx: Tx, checksum: string) {
  const rows = await tx.query<{ valid: boolean }>(
    `SELECT checksum=$2::text AND finished_at IS NOT NULL
    AND rolled_back_at IS NULL AND applied_steps_count=1 AS valid
    FROM "_prisma_migrations" WHERE migration_name=$1::text`,
    [MIGRATION_NAME, checksum],
  );
  if (!rows.length) return false;
  if (rows.length !== 1 || !rows[0].valid)
    throw new Stop("적용 이력의 개수·완료 상태·체크섬이 다릅니다. 중단합니다.");
  return true;
}

async function newTables(tx: Tx) {
  return tx.query<{
    ordinary: boolean;
    rls: boolean;
    exposed: boolean;
  }>(
    `
    WITH browser AS (SELECT oid FROM pg_roles WHERE rolname IN ('anon','authenticated'))
    SELECT c.relkind='r' AS ordinary,c.relrowsecurity AS rls,
      -- 새 권한(MAINTAIN 등)과 상속 권한까지 표의 실제 권한 목록에서 확인한다.
      EXISTS (SELECT 1 FROM aclexplode(COALESCE(c.relacl,acldefault('r',c.relowner))) a
        WHERE a.grantee=0 OR EXISTS (SELECT 1 FROM browser r
          WHERE pg_has_role(r.oid,NULLIF(a.grantee,0::oid),'USAGE')))
      OR EXISTS (SELECT 1 FROM browser r
        WHERE has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')) AS exposed
    FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname=current_schema() AND c.relname::text=ANY($1::text[])`,
    [NEW_TABLES],
  );
}

async function checkSchema(tx: Tx, applied: boolean) {
  const tables = await newTables(tx);
  if (!applied && tables.length)
    throw new Stop("이력 없이 새 표가 이미 있습니다. 중단합니다.");
  if (
    applied &&
    (tables.length !== NEW_TABLES.length ||
      tables.some((t) => !t.ordinary || !t.rls || t.exposed))
  )
    throw new Stop(
      "새 표 네 개의 존재·행 보안·공개 및 브라우저 권한을 확인해 주세요.",
    );

  const constraints = await tx.query<{ name: string; table_name: string }>(
    `
    SELECT k.conname::text AS name,c.relname::text AS table_name
    FROM pg_constraint k JOIN pg_class c ON c.oid=k.conrelid
    JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname=current_schema() AND k.convalidated AND k.conname::text=ANY($1::text[])`,
    [[...Object.keys(OLD_CHECKS), ...Object.keys(NEW_CONSTRAINTS)]],
  );
  const expected = applied ? NEW_CONSTRAINTS : OLD_CHECKS;
  for (const [name, table] of Object.entries(expected)) {
    if (!constraints.some((k) => k.name === name && k.table_name === table))
      throw new Stop(`필요한 제약 ${name}이 없습니다. 중단합니다.`);
  }
  if (applied && constraints.some((k) => Object.hasOwn(OLD_CHECKS, k.name)))
    throw new Stop("교체할 기존 제약이 남았습니다. 중단합니다.");
}

/** 식별자는 위에 정한 네 표와 다섯 칸만 사용한다. */
async function existingRows(tx: Tx, after: boolean) {
  const rows = await tx.query<{ name: string; n: string; filled: boolean }>(
    Object.entries(COLUMNS)
      .map(([table, columns]) => {
        const changed =
          after && columns.length
            ? columns.map((c) => c + " IS NOT NULL").join(" OR ")
            : "false";
        return `SELECT '${table}' AS name, count(*)::text AS n,
        count(*) FILTER (WHERE ${changed})>0 AS filled FROM ${table}`;
      })
      .join(" UNION ALL "),
  );
  if (rows.some((r) => r.filled))
    throw new Stop("기존 행의 새 칸에 값이 들어갔습니다. 중단합니다.");
  return new Map(rows.map((r) => [r.name, r.n]));
}

// CHECK가 외래 키보다 먼저 검사되므로 실제 학생·교사·지면을 읽거나 시험용 선행 행을 만들 필요가 없다.
const UNPAIRED_SHEET = `INSERT INTO concept_blank_printed_sheet
  (id,user_id,created_by,request_id,snapshot,layout,render_artifact,artifact_sha256,print_batch_id)
  SELECT gen_random_uuid(),teacher,teacher,gen_random_uuid(),
    '{"version":1,"pageCount":1,"bankFingerprint":"검사","pages":[]}',
    jsonb_build_object('version',1,'pages','[]'::jsonb,'printBatchId',batch::text),
    '{"version":1}',repeat('a',64),batch
  FROM (SELECT gen_random_uuid() AS teacher,gen_random_uuid() AS batch) probe`;
const UNKNOWN_METHOD = `INSERT INTO concept_blank_scan_submission
  (id,printed_sheet_id,student_id,captured_teacher_id,request_id,name_match_method)
  VALUES (gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),gen_random_uuid(),'unknown')`;

async function refusedWith(
  tx: Tx,
  sql: string,
  expected: string,
  rule = expected,
) {
  await tx.execute("SAVEPOINT probe");
  let refused = false;
  try {
    await tx.execute(sql);
  } catch (error) {
    refused = error instanceof Error && error.message.includes(expected);
  }
  await tx.execute("ROLLBACK TO SAVEPOINT probe");
  await tx.execute("RELEASE SAVEPOINT probe");
  if (!refused)
    throw new Stop(`${rule}의 거절 사유가 일치하지 않습니다. 중단합니다.`);
  console.log(`거절 확인 · ${rule}`);
}

export async function runPrintAssignmentMigration(
  transaction: MigrationTransaction,
  args: readonly string[],
) {
  const apply = args.includes("--apply");
  if (args.some((arg) => arg !== "--apply"))
    throw new Stop("허용하는 실행 옵션은 --apply 하나입니다.");
  if (apply && process.env.ALLOW_SHARED_IMPORT !== "1")
    throw new Stop(
      "공유 DB 쓰기에는 ALLOW_SHARED_IMPORT=1과 --apply가 모두 필요합니다.",
    );
  const raw = readFileSync(MIGRATION_PATH, "utf8").replaceAll("\r", "");
  const statements = splitStatements(raw);
  if (statements.length !== STATEMENT_COUNT)
    throw new Stop(
      `문장 ${statements.length}개가 예상한 ${STATEMENT_COUNT}개와 다릅니다. 중단합니다.`,
    );
  const checksum = createHash("sha256").update(raw).digest("hex");
  console.log(`학생별 인쇄 · 문장 ${statements.length}개 · 체크섬 ${checksum}`);

  const result = await transaction(async (tx) => {
    await tx.execute("SET LOCAL lock_timeout = '10s'");
    await tx.query(
      "SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtextextended($1::text,0))",
      [MIGRATION_NAME],
    );
    if (await history(tx, checksum)) {
      await checkSchema(tx, true);
      return "already-applied";
    }
    await checkSchema(tx, false);
    const before = await existingRows(tx, false);
    console.log("적용 전 · 새 표와 이력 없음 · 교체할 제약 2개 확인");
    console.log(
      `기존 행 · 지면 ${before.get(SHEET)} · 제출 ${before.get(SUBMISSION)} · 이름 촬영 ${before.get(CAPTURE)} · 첫 공개 ${before.get(CONTEXT)}`,
    );

    let checkedPair = false;
    for (const statement of statements) {
      await tx.execute(statement);
      // 뒤에 생길 BEFORE INSERT 트리거가 같은 입력을 먼저 막는다. 제약을 만든 직후 실제 표에서 검사한다.
      if (/^ALTER TABLE concept_blank_printed_sheet\b/.test(statement)) {
        await refusedWith(tx, UNPAIRED_SHEET, "cb_sheet_batch_pair");
        checkedPair = true;
      }
    }
    if (!checkedPair)
      throw new Stop("지면과 인쇄 묶음의 짝을 검사하지 못했습니다.");
    await tx.execute(
      `INSERT INTO "_prisma_migrations"
      (id,checksum,finished_at,migration_name,logs,rolled_back_at,started_at,applied_steps_count)
      VALUES (gen_random_uuid()::text,$1,now(),$2,NULL,NULL,now(),1)`,
      [checksum, MIGRATION_NAME],
    );
    if (!(await history(tx, checksum)))
      throw new Stop("적용 이력이 기록되지 않았습니다.");
    await checkSchema(tx, true);
    const [fresh] = await tx.query<{ empty: boolean }>(
      `SELECT NOT EXISTS (${NEW_TABLES.map((t) => "SELECT 1 FROM " + t).join(" UNION ALL ")}) AS empty`,
    );
    if (!fresh.empty) throw new Stop("새 표에 행이 생겼습니다. 중단합니다.");
    const after = await existingRows(tx, true);
    for (const [table, count] of before)
      if (after.get(table) !== count)
        throw new Stop(`${table}의 행 수가 달라졌습니다. 중단합니다.`);
    console.log(
      "적용 후 · 새 표 4개 · 행 보안 켜짐 · 브라우저 권한 없음 · 새 행 0건",
    );
    console.log(
      "기존 표 4개 행 수 유지 · 새 칸 5개 모두 비어 있음 · 새 제약 6개와 이력 확인",
    );
    await refusedWith(tx, UNKNOWN_METHOD, "cb_submission_link_method");
    await refusedWith(
      tx,
      UNPAIRED_SHEET,
      "발행과 인쇄 묶음이 다릅니다.",
      "cb_print_sheet_match",
    );
    if (!apply) throw new DryRun();
    return "applied";
  }).catch((error: unknown) => {
    if (error instanceof DryRun) return "dry-run" as const;
    throw error;
  });
  console.log(
    {
      "dry-run": "드라이런 · 모든 검사를 마치고 ROLLBACK 했습니다.",
      "already-applied": "이미 적용돼 있습니다. 변경 없이 중단합니다.",
      applied: "학생별 인쇄 마이그레이션을 적용했습니다.",
    }[result],
  );
  return result;
}

async function main() {
  let prisma: PrismaClient | undefined;
  try {
    await runPrintAssignmentMigration(async (work) => {
      const { PrismaClient } = await import("@prisma/client");
      prisma = new PrismaClient();
      return prisma.$transaction(
        (tx) =>
          work({
            query: <T extends object>(
              sql: string,
              values: readonly unknown[] = [],
            ) => tx.$queryRawUnsafe<T[]>(sql, ...values),
            execute: (sql, values = []) => tx.$executeRawUnsafe(sql, ...values),
          }),
        { timeout: 120_000, maxWait: 30_000 },
      );
    }, process.argv.slice(2));
  } finally {
    await prisma?.$disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  void main().catch((error: unknown) => {
    // 드라이버 오류 원문에는 접속 정보나 실패한 행이 포함될 수 있다.
    console.error(
      error instanceof Stop
        ? error.message
        : "인쇄 배정 마이그레이션을 마치지 못했습니다. 연결과 적용 이력을 확인해 주세요.",
    );
    process.exitCode = 1;
  });
