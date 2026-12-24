/**
 * 지문 문항 은행의 표 둘 — 마이그레이션 하나를 한 거래로 적용한다. 🔴 원장님 승인 뒤에만 `--apply`.
 *
 *   npx tsx scripts/qa/apply-english-reading-bank-migration.ts            # 읽기만 — 적용할 수 있는 꼴인지 본다
 *   npx tsx scripts/qa/apply-english-reading-bank-migration.ts --rehearse # 다 해 보고 ROLLBACK(문항 표를 잠깐 잠근다)
 *   ALLOW_SHARED_IMPORT=1 npx tsx scripts/qa/apply-english-reading-bank-migration.ts --apply
 *
 * 새 표 둘을 만들고, 있는 문항 표(`english_item`)는 CHECK 둘의 폭만 넓힌다 — 줄은 만지지 않는다. 🔴 DB 먼저 · 코드 나중.
 * `migrate deploy` 를 쓰지 않는다(다른 갈래의 미적용 마이그레이션까지 같이 나간다). 본뜬 것: `apply-english-reading-migrations.ts`.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { PrismaClient } from "@prisma/client";

const NAME = "20261225120000_english_reading_bank";
const STATEMENTS = 11;
const raw = readFileSync(
  `prisma/migrations/${NAME}/migration.sql`,
  "utf8",
).replaceAll("\r", "");
const checksum = createHash("sha256").update(raw).digest("hex");
// 첫 표지 앞은 머리말이다. `DO $$ … $$` 안의 쌍반점은 자르지 않는다 — 가르는 것은 `-- statement` 줄뿐이다
const sql = raw
  .split(/^-- statement$/m)
  .slice(1)
  .map((part) => part.trim());
const TABLES = [
  "english_reading_bank_unit",
  "english_reading_bank_unit_version",
];
const INDEXES = [
  "english_reading_bank_unit_name_key",
  "english_reading_bank_unit_passage_idx",
];
/** 폭을 넓힐 CHECK — 이름이 다르면 `DROP … IF EXISTS` 가 말없이 지나가 옛 제약이 남는다 */
const WIDENED = ["english_item_store_check", "english_item_check"];
const APPLY = process.argv.includes("--apply");
const REHEARSE = process.argv.includes("--rehearse");

if (APPLY && process.env.ALLOW_SHARED_IMPORT !== "1") {
  console.error(
    "공유 DB 쓰기가 막혀 있다. ALLOW_SHARED_IMPORT=1 과 --apply 가 둘 다 필요하다.",
  );
  process.exit(1);
}

const prisma = new PrismaClient();
type Tx = Pick<PrismaClient, "$queryRawUnsafe" | "$executeRawUnsafe">;
class DryRun extends Error {}

async function count(tx: Tx, query: string, ...values: unknown[]) {
  const [row] = (await tx.$queryRawUnsafe(query, ...values)) as {
    n: number;
  }[];
  return row!.n;
}
const tables = (tx: Tx) =>
  count(
    tx,
    `SELECT count(*)::int AS n FROM information_schema.tables
      WHERE table_schema = current_schema() AND table_name = ANY($1::text[])`,
    TABLES,
  );
/** 새 표들의 제약 — `c` 는 CHECK, `f` 는 외래 키 */
const constraints = (tx: Tx, type: "c" | "f") =>
  count(
    tx,
    `SELECT count(*)::int AS n FROM pg_constraint
      WHERE contype = $2::text::"char" AND conrelid IN (
        SELECT oid FROM pg_class WHERE relnamespace = current_schema()::regnamespace AND relname = ANY($1::text[]))`,
    TABLES,
    type,
  );
/** 문항 표에서 원본의 종류를 가르는 CHECK — 이름으로 고르고, 새 종류를 아는지로 센다 */
const itemChecks = (tx: Tx, named: boolean, knows: boolean) =>
  count(
    tx,
    `SELECT count(*)::int AS n FROM pg_constraint
      WHERE conrelid = 'english_item'::regclass AND contype = 'c'
        AND pg_get_constraintdef(oid) LIKE '%practice_set%'
        AND (NOT $1::boolean OR conname = ANY($2::text[]))
        AND (pg_get_constraintdef(oid) LIKE '%reading_unit%') = $3::boolean`,
    named,
    WIDENED,
    knows,
  );
const itemRows = (tx: Tx) =>
  count(tx, `SELECT count(*)::int AS n FROM english_item`);
function expect(what: string, got: number, want: number) {
  console.log(`  ${what}: ${got}`);
  if (got !== want) throw new Error(`${what} — 기대 ${want}, 실제 ${got}`);
}

async function main() {
  expect(`${NAME} 문장`, sql.length, STATEMENTS);
  const history = (await prisma.$queryRawUnsafe(
    `SELECT checksum, finished_at, rolled_back_at FROM "_prisma_migrations" WHERE migration_name = $1::text`,
    NAME,
  )) as {
    checksum: string;
    finished_at: Date | null;
    rolled_back_at: Date | null;
  }[];
  if (history.length) {
    const [row] = history;
    if (
      history.length === 1 &&
      row!.finished_at &&
      !row!.rolled_back_at &&
      row!.checksum === checksum &&
      (await tables(prisma)) === TABLES.length
    )
      return console.log("이미 적용돼 있다. 아무것도 하지 않는다.");
    throw new Error("이력이 적용된 꼴과 다르다 — 손대지 않고 멈춘다.");
  }
  expect("앞 — 있는 새 표", await tables(prisma), 0);
  expect(
    "앞 — 넓힐 CHECK(이름으로)",
    await itemChecks(prisma, true, false),
    WIDENED.length,
  );
  expect(
    "앞 — 넓힐 CHECK(내용으로)",
    await itemChecks(prisma, false, false),
    WIDENED.length,
  );
  const rows = await itemRows(prisma);
  console.log(`  앞 — 문항 표의 줄: ${rows}`);
  if (!APPLY && !REHEARSE)
    return console.log(
      "적용할 수 있는 꼴이다. 읽기만 했다 — 해 보려면 --rehearse.",
    );
  try {
    await prisma.$transaction(
      async (tx) => {
        // 문항 표를 쓰는 다른 일을 오래 기다리지 않는다 — 그 사이 찾기까지 뒤에 줄을 선다
        await tx.$executeRawUnsafe(`SET LOCAL lock_timeout = '5s'`);
        for (const statement of sql) await tx.$executeRawUnsafe(statement);
        await tx.$executeRawUnsafe(
          `INSERT INTO "_prisma_migrations"
             (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
           VALUES (gen_random_uuid()::text, $1, now(), $2, NULL, NULL, now(), 1)`,
          checksum,
          NAME,
        );
        expect("뒤 — 있는 새 표", await tables(tx), TABLES.length);
        expect("CHECK", await constraints(tx, "c"), 7);
        expect("외래 키", await constraints(tx, "f"), 3);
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
        expect(
          "뒤 — 새 종류를 아는 CHECK",
          await itemChecks(tx, false, true),
          WIDENED.length,
        );
        expect(
          "뒤 — 새 종류를 모르는 CHECK",
          await itemChecks(tx, false, false),
          0,
        );
        expect("뒤 — 문항 표의 줄", await itemRows(tx), rows);
        await tx.$executeRawUnsafe(`SAVEPOINT probe`);
        const refused = await tx
          .$executeRawUnsafe(
            `INSERT INTO english_reading_bank_unit (id, name, grade, passage_key, current_version, created_at, updated_at)
             VALUES (gen_random_uuid(), '시험', '초6', repeat('a', 64), 1, now(), now())`,
          )
          .then(
            () => false,
            (error: unknown) =>
              String(error).includes("english_reading_bank_unit_grade_check"),
          );
        await tx.$executeRawUnsafe(`ROLLBACK TO SAVEPOINT probe`);
        expect("모르는 학년의 지문을 CHECK 가 거절", Number(refused), 1);
        if (!APPLY) throw new DryRun();
      },
      { timeout: 60_000, maxWait: 30_000 },
    );
    console.log("적용했다.");
  } catch (error) {
    if (!(error instanceof DryRun)) throw error;
    console.log("해 보고 ROLLBACK 했다. 공유 DB 는 그대로다.");
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
