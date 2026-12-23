/**
 * 수학 학습실 과제(배정) 표 둘과 한 판의 과제 칸(`20261223210000_math_study_homework`).
 *
 *   npx tsx scripts/qa/apply-math-study-homework-migration.ts            # 드라이런 — 다 해 보고 ROLLBACK
 *   ALLOW_SHARED_IMPORT=1 npx tsx scripts/qa/apply-math-study-homework-migration.ts --apply
 *
 * 새 표 둘 · `math_arcade_round` 에 NULL 칸 둘. 있는 행은 만지지 않는다. 🔴 DB 먼저 · 코드 나중.
 * 본뜬 것: `apply-math-arcade-round-migration.ts`. 확인: 표 둘 · CHECK 셋 · 새 칸 둘 · RLS · 브라우저 역할 권한 없음 · CHECK 가 실제로 막는다.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { PrismaClient } from "@prisma/client";

const MIGRATION_NAME = "20261223210000_math_study_homework";
const MIGRATION_PATH = `prisma/migrations/${MIGRATION_NAME}/migration.sql`;
const TABLES = ["math_study_homework", "math_study_homework_target"];
const CHECKS = [
  "math_study_homework_dates_check",
  "math_study_homework_settings_check",
  "math_arcade_round_homework_pair_check",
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

const splitStatements = (sql: string) =>
  sql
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
function expect(what: string, got: number, want: number) {
  console.log(`  ${what}: ${got}`);
  if (got !== want) throw new Error(`${what} — 기대 ${want}, 실제 ${got}`);
}

async function main() {
  const raw = readFileSync(MIGRATION_PATH, "utf8");
  const checksum = createHash("sha256")
    .update(raw.replaceAll("\r", ""))
    .digest("hex");
  const statements = splitStatements(raw);
  expect("문장", statements.length, 14);
  const history = (await prisma.$queryRawUnsafe(
    `SELECT checksum, finished_at, rolled_back_at FROM "_prisma_migrations" WHERE migration_name = $1`,
    MIGRATION_NAME,
  )) as {
    checksum: string;
    finished_at: Date | null;
    rolled_back_at: Date | null;
  }[];
  if (history.length) {
    const [only] = history;
    if (
      history.length === 1 &&
      only!.finished_at &&
      !only!.rolled_back_at &&
      only!.checksum === checksum &&
      (await tables(prisma)) === 2
    )
      return console.log("이미 적용돼 있다. 아무것도 하지 않는다.");
    throw new Error("이력이 적용된 꼴과 다르다 — 손대지 않고 멈춘다.");
  }
  expect("앞 — 있는 표", await tables(prisma), 0);
  try {
    await prisma.$transaction(
      async (tx) => {
        await tx.$executeRawUnsafe(`SET LOCAL lock_timeout = '10s'`);
        for (const statement of statements)
          await tx.$executeRawUnsafe(statement);
        await tx.$executeRawUnsafe(
          `INSERT INTO "_prisma_migrations"
             (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
           VALUES (gen_random_uuid()::text, $1, now(), $2, NULL, NULL, now(), 1)`,
          checksum,
          MIGRATION_NAME,
        );
        expect("뒤 — 있는 표", await tables(tx), 2);
        expect(
          "새 칸",
          await count(
            tx,
            `SELECT count(*)::int AS n FROM information_schema.columns
              WHERE table_name = 'math_arcade_round' AND column_name IN ('homework_id', 'homework_date') AND is_nullable = 'YES'`,
          ),
          2,
        );
        expect(
          "CHECK",
          await count(
            tx,
            `SELECT count(*)::int AS n FROM pg_constraint WHERE conname = ANY($1::text[])`,
            CHECKS,
          ),
          CHECKS.length,
        );
        expect(
          "RLS 켜짐",
          await count(
            tx,
            `SELECT count(*)::int AS n FROM pg_class WHERE relname = ANY($1::text[]) AND relrowsecurity`,
            TABLES,
          ),
          2,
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
        // 학생이 없는 id 라 외래 키로도 거절된다 — CHECK 의 이름으로 거절됐는지를 본다.
        await tx.$executeRawUnsafe(`SAVEPOINT probe`);
        const refused = await tx
          .$executeRawUnsafe(
            `INSERT INTO "math_study_homework" (id, user_id, settings, start_date, end_date, request_id)
             VALUES (gen_random_uuid(), gen_random_uuid(), '{}', DATE '2026-12-24', DATE '2026-12-23', gen_random_uuid())`,
          )
          .then(
            () => false,
            (error: unknown) => String(error).includes(CHECKS[0]!),
          );
        await tx.$executeRawUnsafe(`ROLLBACK TO SAVEPOINT probe`);
        expect("끝날이 시작날보다 이른 과제를 CHECK 가 거절", Number(refused), 1);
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
