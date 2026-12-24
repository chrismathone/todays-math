/**
 * 오늘 영어 «지문 과제»의 표 여섯 — 마이그레이션 셋을 **한 거래로** 적용한다(원장님 승인 2026-12-24).
 *
 *   npx tsx scripts/qa/apply-english-reading-migrations.ts            # 드라이런 — 다 해 보고 ROLLBACK
 *   ALLOW_SHARED_IMPORT=1 npx tsx scripts/qa/apply-english-reading-migrations.ts --apply
 *
 * 새 표만 만든다. 있는 표 · 칸 · 행은 만지지 않는다. 🔴 DB 먼저 · 코드 나중. `migrate deploy` 를 쓰지 않는다(다른 갈래의 미적용
 * 마이그레이션까지 같이 나간다). 본뜬 것: `apply-math-study-homework-migration.ts`.
 * 확인: 표 여섯 · CHECK 와 외래 키의 수 · 색인 이름 · RLS · 브라우저 역할의 권한 없음 · CHECK 가 실제로 막는다.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { PrismaClient } from "@prisma/client";

const MIGRATIONS = [
  { name: "20261224033000_english_reading_task", statements: 11 },
  { name: "20261224033100_english_reading_suggestion", statements: 8 },
  { name: "20261224033200_english_reading_weekly", statements: 3 },
].map((entry) => {
  const raw = readFileSync(
    `prisma/migrations/${entry.name}/migration.sql`,
    "utf8",
  ).replaceAll("\r", "");
  return {
    ...entry,
    checksum: createHash("sha256").update(raw).digest("hex"),
    // 첫 표지 앞은 머리말이다. `DO $$ … $$` 안의 쌍반점은 자르지 않는다 — 가르는 것은 `-- statement` 줄뿐이다
    sql: raw
      .split(/^-- statement$/m)
      .slice(1)
      .map((part) => part.trim()),
  };
});
const TABLES = [
  "english_reading_task",
  "english_reading_target",
  "english_reading_attempt",
  "english_reading_suggestion_call",
  "english_reading_suggestion",
  "english_reading_review_answer",
];
const INDEXES = [
  "english_reading_task_request_key",
  "english_reading_task_owner_idx",
  "english_reading_task_branch_idx",
  "english_reading_target_student_idx",
  "english_reading_attempt_ordinal_key",
  "english_reading_attempt_open_key",
  "english_reading_attempt_student_idx",
  "english_reading_suggestion_call_running_key",
  "english_reading_suggestion_call_result_key",
  "english_reading_suggestion_call_ask_idx",
  "english_reading_suggestion_call_month_idx",
  "english_reading_suggestion_call_id_idx",
  "english_reading_review_answer_student_idx",
];
const APPLY = process.argv.includes("--apply");

if (APPLY && process.env.ALLOW_SHARED_IMPORT !== "1") {
  console.error(
    "공유 DB 쓰기가 막혀 있다. ALLOW_SHARED_IMPORT=1 과 --apply 가 둘 다 필요하다.",
  );
  process.exit(1);
}

const prisma = new PrismaClient();
type Tx = Pick<PrismaClient, "$queryRawUnsafe" | "$executeRawUnsafe">;
class DryRun extends Error {}

async function count(tx: Tx, sql: string, ...values: unknown[]) {
  const [row] = (await tx.$queryRawUnsafe(sql, ...values)) as { n: number }[];
  return row!.n;
}
const tables = (tx: Tx) =>
  count(
    tx,
    `SELECT count(*)::int AS n FROM information_schema.tables
      WHERE table_schema = current_schema() AND table_name = ANY($1::text[])`,
    TABLES,
  );
/** 이 표들의 제약 — `c` 는 CHECK, `f` 는 외래 키 */
const constraints = (tx: Tx, type: "c" | "f") =>
  count(
    tx,
    `SELECT count(*)::int AS n FROM pg_constraint
      WHERE contype = $2::text::"char" AND conrelid IN (
        SELECT oid FROM pg_class WHERE relnamespace = current_schema()::regnamespace AND relname = ANY($1::text[]))`,
    TABLES,
    type,
  );
function expect(what: string, got: number, want: number) {
  console.log(`  ${what}: ${got}`);
  if (got !== want) throw new Error(`${what} — 기대 ${want}, 실제 ${got}`);
}

async function main() {
  for (const { name, sql, statements } of MIGRATIONS)
    expect(`${name} 문장`, sql.length, statements);
  const history = (await prisma.$queryRawUnsafe(
    `SELECT migration_name AS name, checksum, finished_at, rolled_back_at
       FROM "_prisma_migrations" WHERE migration_name = ANY($1::text[])`,
    MIGRATIONS.map(({ name }) => name),
  )) as {
    name: string;
    checksum: string;
    finished_at: Date | null;
    rolled_back_at: Date | null;
  }[];
  if (history.length) {
    if (
      history.length === MIGRATIONS.length &&
      history.every(
        (row) =>
          row.finished_at &&
          !row.rolled_back_at &&
          MIGRATIONS.some(
            ({ name, checksum }) =>
              name === row.name && checksum === row.checksum,
          ),
      ) &&
      (await tables(prisma)) === TABLES.length
    )
      return console.log("이미 적용돼 있다. 아무것도 하지 않는다.");
    throw new Error("이력이 적용된 꼴과 다르다 — 손대지 않고 멈춘다.");
  }
  expect("앞 — 있는 표", await tables(prisma), 0);
  try {
    await prisma.$transaction(
      async (tx) => {
        await tx.$executeRawUnsafe(`SET LOCAL lock_timeout = '10s'`);
        for (const { name, checksum, sql } of MIGRATIONS) {
          for (const statement of sql) await tx.$executeRawUnsafe(statement);
          await tx.$executeRawUnsafe(
            `INSERT INTO "_prisma_migrations"
               (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
             VALUES (gen_random_uuid()::text, $1, now(), $2, NULL, NULL, now(), 1)`,
            checksum,
            name,
          );
        }
        expect("뒤 — 있는 표", await tables(tx), TABLES.length);
        expect("CHECK", await constraints(tx, "c"), 55);
        expect("외래 키", await constraints(tx, "f"), 10);
        expect(
          "색인",
          await count(
            tx,
            `SELECT count(*)::int AS n FROM pg_indexes WHERE schemaname = current_schema() AND indexname = ANY($1::text[])`,
            INDEXES,
          ),
          INDEXES.length,
        );
        expect(
          "RLS 켜짐",
          await count(
            tx,
            `SELECT count(*)::int AS n FROM pg_class
              WHERE relnamespace = current_schema()::regnamespace AND relname = ANY($1::text[]) AND relrowsecurity`,
            TABLES,
          ),
          TABLES.length,
        );
        expect(
          "브라우저 역할 권한",
          await count(
            tx,
            `SELECT count(*)::int AS n FROM information_schema.role_table_grants
              WHERE table_name = ANY($1::text[]) AND grantee IN ('anon', 'authenticated', 'PUBLIC')`,
            TABLES,
          ),
          0,
        );
        // 없는 사용자라 외래 키로도 거절된다 — CHECK 가 먼저 막았는지를 이름으로 본다
        await tx.$executeRawUnsafe(`SAVEPOINT probe`);
        const refused = await tx
          .$executeRawUnsafe(
            `INSERT INTO english_reading_task (id, owner_id, request_id, request_digest, title, snapshot, rules, start_date)
             VALUES (gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), repeat('a', 64), ' ', '{}', '{}', DATE '2026-12-24')`,
          )
          .then(
            () => false,
            (error: unknown) =>
              String(error).includes("english_reading_task_title_check"),
          );
        await tx.$executeRawUnsafe(`ROLLBACK TO SAVEPOINT probe`);
        expect("빈 이름의 과제를 CHECK 가 거절", Number(refused), 1);
        if (!APPLY) throw new DryRun();
      },
      { timeout: 120_000, maxWait: 30_000 },
    );
    console.log("적용했다.");
  } catch (error) {
    if (!(error instanceof DryRun)) throw error;
    console.log("드라이런 — ROLLBACK 했다. 공유 DB 는 그대로다.");
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
