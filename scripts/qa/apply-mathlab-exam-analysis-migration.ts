/**
 * mathlab «기출분석» 이식 1단계 — 새 표 16개 · enum 4개 · 메뉴 CHECK 넓히기를 공유 DB 에 적용한다
 * (docs/planning/mathlab-merge-review-20261204.md §7 ③ · 원장님 승인 2026-12-07 «공유db에 새 표로 해»).
 *
 *   npx tsx --env-file=<main 의 .env> scripts/qa/apply-mathlab-exam-analysis-migration.ts            # 드라이런 — 다 해 보고 ROLLBACK
 *   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=<…> scripts/qa/apply-mathlab-exam-analysis-migration.ts --apply
 *   … --revert                (드라이런) · ALLOW_SHARED_IMPORT=1 … --revert --apply
 *
 * 본뜬 것: `apply-textbook-studio-migration.ts` — 같은 까닭으로 `prisma migrate deploy` 를 안 쓴다(다른 트랙의
 * 미적용 마이그레이션까지 같이 적용한다). 이 마이그레이션만 한 트랜잭션에서 적용하고 `_prisma_migrations` 에
 * 같은 방식(체크섬 = CR 제거 후 sha256)으로 기록한다.
 *
 * 무엇을 확인하나(적용한 트랜잭션 안에서 읽기만):
 *   ⑴ 앞 조건 — FK 가 설 표(user · branch · student)가 있다 / mathlab_* 표 · enum 이 아직 없다
 *   ⑵ 표 16개가 정확히 그 이름으로 생겼다 · enum 4개
 *   ⑶ 16개 전부 RLS 켜짐 · 정책 0 · PUBLIC/anon/authenticated 권한 0 (Supabase 공개 API 로 못 읽는다)
 *   ⑷ 외래 키 16개
 *   ⑸ 메뉴 CHECK 셋 — 적용 전 값 그대로 + 'examAnalysis' 하나만 늘었다 · 지금 코드의 메뉴 전부를 받는다
 *   ⑹ 🔴 기존 표 무변경 — 적용 전후 user · branch · student 행 수가 같다
 *
 * 순서: DB 먼저 · 코드 나중. 새 표는 지금 코드가 안 읽고, CHECK 는 넓히기만 하므로 적용해도 지금 앱은 그대로다.
 * 되돌리기는 새 표 · enum 을 걷고 기록을 지운다(넓힌 CHECK 는 둔다 — 해가 없다). 행이 있으면 `--drop-rows` 가 있어야 한다.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { PrismaClient } from "@prisma/client";

import { ALL_WORKSPACE_MENUS } from "@/contracts/accountAccess.contract";

import { splitSqlStatements } from "./textbook-sql-statements";

const MIGRATION = "20261204120000_mathlab_exam_analysis";
const NEW_MENU = "examAnalysis";

const TABLES = [
  "mathlab_concept",
  "mathlab_question",
  "mathlab_school",
  "mathlab_tenant_nearby_group",
  "mathlab_exam_paper",
  "mathlab_exam_analysis",
  "mathlab_exam_analysis_extension",
  "mathlab_article_copy_event",
  "mathlab_exam_error_pattern",
  "mathlab_exam_prompt_template",
  "mathlab_exam_school_trend",
  "mathlab_exam_question_reference",
  "mathlab_exam_feedback",
  "mathlab_learned_pattern",
  "mathlab_metadata_calibration",
  "mathlab_metadata_correction_log",
].sort();

const ENUMS = [
  "mathlab_exam_paper_status",
  "mathlab_exam_subject",
  "mathlab_question_difficulty",
  "mathlab_question_type",
].sort();

const MENU_CHECKS = [
  "user_disabled_menus_valid",
  "branch_disabled_menus_valid",
  "branch_owner_disabled_menus_valid",
];

const UNCHANGED_TABLES = ["user", "branch", "student"];

const APPLY = process.argv.includes("--apply");
const REVERT = process.argv.includes("--revert");
const DROP_ROWS = process.argv.includes("--drop-rows");
if (APPLY && process.env.ALLOW_SHARED_IMPORT !== "1") {
  console.error(
    "공유 DB 쓰기가 막혀 있다. ALLOW_SHARED_IMPORT=1 과 --apply 가 둘 다 필요하다.",
  );
  process.exit(1);
}

const prisma = new PrismaClient();
type Tx = Pick<PrismaClient, "$queryRawUnsafe" | "$executeRawUnsafe">;

/** Prisma 체크섬 = 마이그레이션 파일에서 CR 을 뺀 뒤 sha256 (apply-problem-code-migration.ts 에서 실측). */
const prismaChecksum = (text: string): string =>
  createHash("sha256").update(text.replaceAll("\r", "")).digest("hex");

class DryRun extends Error {}

async function rows<T>(
  tx: Tx,
  sql: string,
  ...params: unknown[]
): Promise<T[]> {
  return (await tx.$queryRawUnsafe(sql, ...params)) as T[];
}

function fail(message: string): never {
  throw new Error(message);
}

const same = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

async function mathlabTables(tx: Tx): Promise<string[]> {
  return (
    await rows<{ t: string }>(
      tx,
      `SELECT tablename AS t FROM pg_tables WHERE schemaname = 'public' AND tablename LIKE 'mathlab\\_%' ORDER BY tablename`,
    )
  ).map((r) => r.t);
}

async function mathlabEnums(tx: Tx): Promise<string[]> {
  return (
    await rows<{ t: string }>(
      tx,
      `SELECT typname AS t FROM pg_type WHERE typtype = 'e' AND typnamespace = 'public'::regnamespace AND typname LIKE 'mathlab\\_%' ORDER BY typname`,
    )
  ).map((r) => r.t);
}

async function counts(tx: Tx): Promise<Record<string, number>> {
  const result: Record<string, number> = {};
  for (const table of UNCHANGED_TABLES) {
    const [{ n }] = await rows<{ n: number }>(
      tx,
      `SELECT count(*)::int AS n FROM "${table}"`,
    );
    result[table] = n;
  }
  return result;
}

/** CHECK 정의에서 따옴표 값만 뽑는다 — PG 는 `ARRAY['a'::text, …]` 로 다시 적는다 */
async function menuValues(tx: Tx): Promise<Record<string, string[]>> {
  const defs = await rows<{ conname: string; def: string }>(
    tx,
    `SELECT conname, pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname = ANY($1::text[])`,
    MENU_CHECKS,
  );
  const result: Record<string, string[]> = {};
  for (const name of MENU_CHECKS) {
    const def =
      defs.find((d) => d.conname === name)?.def ?? fail(`${name} 제약이 없다`);
    result[name] = [
      ...new Set(
        [...def.matchAll(/'((?:[^']|'')*)'::text/g)].map((m) =>
          m[1]!.replaceAll("''", "'"),
        ),
      ),
    ].sort();
  }
  return result;
}

async function checkPrecondition(tx: Tx): Promise<void> {
  for (const table of ["user", "branch", "student"]) {
    const [{ found }] = await rows<{ found: boolean }>(
      tx,
      `SELECT to_regclass($1) IS NOT NULL AS found`,
      `public."${table}"`,
    );
    if (!found) fail(`${table} 표가 없다 — 외래 키가 설 곳이 없다`);
  }
  const tables = await mathlabTables(tx);
  if (tables.length) fail(`mathlab_* 표가 이미 있다: ${tables.join(", ")}`);
  const enums = await mathlabEnums(tx);
  if (enums.length) fail(`mathlab_* enum 이 이미 있다: ${enums.join(", ")}`);
  console.log("  ⑴ 앞 조건 — FK 대상 표 셋 있음 · mathlab_* 표 · enum 없음");
}

async function checkApplied(
  tx: Tx,
  before: Record<string, string[]>,
): Promise<void> {
  const tables = await mathlabTables(tx);
  if (!same(tables, TABLES)) fail(`표가 다르다 — 있음: ${tables.join(", ")}`);
  const enums = await mathlabEnums(tx);
  if (!same(enums, ENUMS)) fail(`enum 이 다르다 — 있음: ${enums.join(", ")}`);
  console.log(
    `  ⑵ 표 ${tables.length}개 · enum ${enums.length}개 — 이름까지 맞음`,
  );

  const noRls = await rows<{ t: string }>(
    tx,
    `SELECT relname AS t FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relname = ANY($1::text[]) AND NOT relrowsecurity`,
    TABLES,
  );
  if (noRls.length) fail(`RLS 가 꺼진 표: ${noRls.map((r) => r.t).join(", ")}`);
  const [{ policies }] = await rows<{ policies: number }>(
    tx,
    `SELECT count(*)::int AS policies FROM pg_policies WHERE schemaname = 'public' AND tablename = ANY($1::text[])`,
    TABLES,
  );
  if (policies) fail(`정책이 ${policies}개 있다 — 0 이어야 한다`);
  const grants = await rows<{ grantee: string; t: string; p: string }>(
    tx,
    `SELECT grantee, table_name AS t, privilege_type AS p FROM information_schema.role_table_grants
       WHERE table_schema = 'public' AND table_name = ANY($1::text[]) AND grantee IN ('PUBLIC', 'anon', 'authenticated')`,
    TABLES,
  );
  if (grants.length)
    fail(
      `공개 역할에 권한이 남았다: ${grants
        .slice(0, 5)
        .map((g) => `${g.grantee}/${g.t}/${g.p}`)
        .join(", ")}`,
    );
  for (const role of ["anon", "authenticated"]) {
    const [{ any }] = await rows<{ any: boolean }>(
      tx,
      `SELECT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = $1) AND bool_or(has_table_privilege($1, ('public.' || quote_ident(t))::regclass, 'SELECT')) AS any
         FROM unnest($2::text[]) AS t`,
      role,
      TABLES,
    );
    if (any) fail(`${role} 이(가) 읽을 수 있는 표가 있다`);
  }
  console.log(`  ⑶ RLS 16/16 켜짐 · 정책 0 · PUBLIC/anon/authenticated 권한 0`);

  const [{ fks }] = await rows<{ fks: number }>(
    tx,
    `SELECT count(*)::int AS fks FROM pg_constraint WHERE contype = 'f' AND conrelid::regclass::text = ANY($1::text[])`,
    TABLES.map((t) => `"${t}"`).concat(TABLES),
  );
  if (fks !== 16) fail(`외래 키가 ${fks}개다 — 16 이어야 한다`);
  console.log(`  ⑷ 외래 키 ${fks}개`);

  const after = await menuValues(tx);
  for (const name of MENU_CHECKS) {
    const want = [...new Set([...before[name]!, NEW_MENU])].sort();
    if (!same(after[name]!, want))
      fail(
        `${name} — 적용 전 값 + ${NEW_MENU} 가 아니다\n  전 ${before[name]!.join(",")}\n  후 ${after[name]!.join(",")}`,
      );
    const missing = ALL_WORKSPACE_MENUS.filter(
      (m) => !after[name]!.includes(m),
    );
    if (missing.length)
      fail(`${name} 가 지금 코드의 메뉴를 거부한다: ${missing.join(", ")}`);
  }
  console.log(
    `  ⑸ 메뉴 CHECK 셋 — 적용 전 값 그대로 + ${NEW_MENU} · 지금 코드의 메뉴 ${ALL_WORKSPACE_MENUS.length}개 전부 받음`,
  );
}

async function revert(): Promise<void> {
  const present = await mathlabTables(prisma);
  if (!present.length) {
    console.log("되돌릴 것이 없다(적용 전).");
    return;
  }
  let total = 0;
  for (const table of present) {
    const [{ n }] = await rows<{ n: number }>(
      prisma,
      `SELECT count(*)::int AS n FROM "${table}"`,
    );
    if (n) console.log(`  ${table} ${n}행`);
    total += n;
  }
  if (total > 0 && !DROP_ROWS)
    fail("행이 쌓여 있다 — 지워도 되면 --drop-rows 를 같이 준다. 멈춘다.");
  const statements = [
    ...TABLES.map((table) => `DROP TABLE IF EXISTS "${table}" CASCADE`),
    ...ENUMS.map((name) => `DROP TYPE IF EXISTS "${name}"`),
    `DELETE FROM "_prisma_migrations" WHERE migration_name = '${MIGRATION}'`,
  ];
  console.log(
    `되돌리기: ${statements.length}문장 (메뉴 CHECK 는 넓힌 채로 둔다)`,
  );
  if (!APPLY) {
    console.log(
      "드라이런이다. 실제로 되돌리려면 ALLOW_SHARED_IMPORT=1 … --revert --apply.",
    );
    return;
  }
  await prisma.$transaction(
    async (tx) => {
      await tx.$executeRawUnsafe(`SET LOCAL lock_timeout = '10s'`);
      for (const statement of statements) await tx.$executeRawUnsafe(statement);
    },
    { timeout: 120_000, maxWait: 30_000 },
  );
  console.log("되돌렸다.");
}

async function main() {
  if (REVERT) return await revert();
  const raw = readFileSync(
    `prisma/migrations/${MIGRATION}/migration.sql`,
    "utf8",
  );
  const checksum = prismaChecksum(raw);
  const statements = splitSqlStatements(raw.replaceAll("\r", ""));
  const applied = await rows(
    prisma,
    `SELECT 1 FROM "_prisma_migrations" WHERE migration_name = $1`,
    MIGRATION,
  );
  console.log(
    `${MIGRATION}\n  문장 ${statements.length}개 · 체크섬 ${checksum}${applied.length ? " · 이미 적용됨" : ""}`,
  );
  if (applied.length) {
    console.log("적용할 것이 없다(기록돼 있다).");
    return;
  }

  await prisma
    .$transaction(
      async (tx) => {
        // 외래 키 · CHECK 를 걸 때 기존 표에 짧은 잠금이 선다 — 앱이 쓰는 중이면 10초에서 포기한다
        await tx.$executeRawUnsafe(`SET LOCAL lock_timeout = '10s'`);
        await checkPrecondition(tx);
        const beforeCounts = await counts(tx);
        const beforeMenus = await menuValues(tx);
        for (const statement of statements)
          await tx.$executeRawUnsafe(statement);
        await tx.$executeRawUnsafe(
          `INSERT INTO "_prisma_migrations"
             (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
           VALUES (gen_random_uuid()::text, $1, now(), $2, NULL, NULL, now(), 1)`,
          checksum,
          MIGRATION,
        );
        console.log("  적용됨. 확인:");
        await checkApplied(tx, beforeMenus);
        const afterCounts = await counts(tx);
        console.log(
          `  ⑹ 기존 표 행 수 — ${UNCHANGED_TABLES.map((t) => `${t} ${beforeCounts[t]} → ${afterCounts[t]}`).join(" · ")} (같아야 한다)`,
        );
        if (UNCHANGED_TABLES.some((t) => beforeCounts[t] !== afterCounts[t]))
          fail("기존 표의 행 수가 바뀌었다");
        if (!APPLY) throw new DryRun();
      },
      { timeout: 180_000, maxWait: 30_000 },
    )
    .catch((error: unknown) => {
      if (error instanceof DryRun) {
        console.log(
          "\n드라이런이라 되돌렸다(ROLLBACK). 실제로 적용하려면 ALLOW_SHARED_IMPORT=1 … --apply",
        );
        return;
      }
      throw error;
    });
  if (APPLY) console.log("\n적용 완료.");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
