/**
 * 기출분석 «지점 없음» — 시험지 · 학교 경향 줄 · 피드백의 지점 칸 NOT NULL 을 걷는다(원장님 2026-12-08
 * «슈퍼 관리자 지점없이 가능하게 세팅»). 마이그레이션 `20261208170000_mathlab_exam_no_branch` 하나만 적용한다.
 *
 *   npx tsx --env-file=<main 의 .env> scripts/qa/apply-mathlab-exam-no-branch-migration.ts            # 드라이런 — 다 해 보고 ROLLBACK
 *   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=<…> scripts/qa/apply-mathlab-exam-no-branch-migration.ts --apply
 *   … --revert                (드라이런) · ALLOW_SHARED_IMPORT=1 … --revert --apply
 *
 * 본뜬 것: `apply-mathlab-exam-analysis-migration.ts` — 같은 까닭으로 `prisma migrate deploy` 를 안 쓴다(다른 트랙의
 * 미적용 마이그레이션까지 같이 적용한다). 이 마이그레이션만 한 트랜잭션에서 적용하고 `_prisma_migrations` 에
 * 같은 방식(체크섬 = CR 제거 후 sha256)으로 기록한다. 🔴 앞 마이그레이션 `20261204120000_mathlab_exam_analysis` 의
 * 파일은 고치지 않는다(체크섬이 운영 기록과 묶여 있다) — 그래서 새 폴더다.
 *
 * 무엇을 확인하나(적용한 트랜잭션 안에서 읽기만):
 *   ⑴ 앞 조건 — 앞 마이그레이션이 기록돼 있다 / 칸 셋이 지금 NOT NULL 이다
 *   ⑵ 칸 셋이 비울 수 있게 됐다 · 주변 학교 묶음(`mathlab_tenant_nearby_group.branch_id`)은 그대로 NOT NULL
 *   ⑶ 시험지 → 지점 외래 키는 그대로(ON DELETE RESTRICT)
 *   ⑷ 🔴 행 무변경 — 적용 전후 세 표의 행 수 · 지점 칸이 빈 행 수(0)가 같다
 *
 * 순서: **DB 먼저 · 코드 나중.** NOT NULL 을 걷기만 하므로 지금 코드(지점 칸을 늘 채운다)는 그대로 산다.
 * 거꾸로(코드 먼저)면 지점 없는 최고관리자의 올리기만 500(NOT NULL 위반)이고 다른 길은 산다.
 * 되돌리기는 NOT NULL 을 다시 걸고 기록을 지운다 — 지점 칸이 빈 행이 하나라도 있으면 멈춘다(지우지 않는다).
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { PrismaClient } from "@prisma/client";

import { splitSqlStatements } from "./textbook-sql-statements";

const MIGRATION = "20261208170000_mathlab_exam_no_branch";
const BASE_MIGRATION = "20261204120000_mathlab_exam_analysis";
const TABLES = [
  "mathlab_exam_paper",
  "mathlab_exam_school_trend",
  "mathlab_exam_feedback",
] as const;
const KEPT = "mathlab_tenant_nearby_group";
const PAPER_FK = "mathlab_exam_paper_branch_id_fkey";

const APPLY = process.argv.includes("--apply");
const REVERT = process.argv.includes("--revert");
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

/** 표 → 지점 칸을 비울 수 있나 */
async function nullability(tx: Tx): Promise<Record<string, boolean>> {
  const found = await rows<{ t: string; nullable: boolean }>(
    tx,
    `SELECT table_name::text AS t, (is_nullable = 'YES') AS nullable
       FROM information_schema.columns
      WHERE table_schema = 'public' AND column_name = 'branch_id'
        AND table_name = ANY($1::text[])`,
    [...TABLES, KEPT],
  );
  const result: Record<string, boolean> = {};
  for (const table of [...TABLES, KEPT]) {
    const row = found.find((r) => r.t === table);
    if (!row) fail(`${table}.branch_id 칸이 없다`);
    result[table] = row.nullable;
  }
  return result;
}

/** 표 → [행 수, 지점 칸이 빈 행 수] */
async function counts(tx: Tx): Promise<Record<string, [number, number]>> {
  const result: Record<string, [number, number]> = {};
  for (const table of TABLES) {
    const [{ n, empty }] = await rows<{ n: number; empty: number }>(
      tx,
      `SELECT count(*)::int AS n, (count(*) FILTER (WHERE "branch_id" IS NULL))::int AS empty FROM "${table}"`,
    );
    result[table] = [n, empty];
  }
  return result;
}

async function paperForeignKey(tx: Tx): Promise<string> {
  const [row] = await rows<{ def: string }>(
    tx,
    `SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname = $1::text`,
    PAPER_FK,
  );
  return row?.def ?? fail(`${PAPER_FK} 제약이 없다`);
}

async function checkPrecondition(tx: Tx): Promise<void> {
  const base = await rows(
    tx,
    `SELECT 1 FROM "_prisma_migrations" WHERE migration_name = $1::text AND finished_at IS NOT NULL`,
    BASE_MIGRATION,
  );
  if (!base.length)
    fail(`${BASE_MIGRATION} 이(가) 기록돼 있지 않다 — 기출분석 표가 먼저다`);
  const before = await nullability(tx);
  const loose = TABLES.filter((t) => before[t]);
  if (loose.length)
    fail(`이미 비울 수 있는 칸이 있다(손으로 바꿨나?): ${loose.join(", ")}`);
  if (before[KEPT]) fail(`${KEPT}.branch_id 가 이미 비울 수 있다 — 멈춘다`);
  console.log(
    `  ⑴ 앞 조건 — ${BASE_MIGRATION} 기록 있음 · 칸 셋 NOT NULL · ${KEPT} NOT NULL`,
  );
}

async function checkApplied(tx: Tx, fkBefore: string): Promise<void> {
  const after = await nullability(tx);
  const still = TABLES.filter((t) => !after[t]);
  if (still.length) fail(`아직 NOT NULL 인 칸: ${still.join(", ")}`);
  if (after[KEPT]) fail(`${KEPT}.branch_id 까지 풀렸다 — 그대로여야 한다`);
  console.log(
    `  ⑵ 비울 수 있음: ${TABLES.join(" · ")} — ${KEPT} 는 그대로 NOT NULL`,
  );
  const fkAfter = await paperForeignKey(tx);
  if (fkAfter !== fkBefore || !fkAfter.includes("ON DELETE RESTRICT"))
    fail(`시험지 → 지점 외래 키가 바뀌었다\n  전 ${fkBefore}\n  후 ${fkAfter}`);
  console.log(`  ⑶ ${PAPER_FK} 그대로 — ${fkAfter}`);
}

async function revert(): Promise<void> {
  const applied = await rows(
    prisma,
    `SELECT 1 FROM "_prisma_migrations" WHERE migration_name = $1::text`,
    MIGRATION,
  );
  const now = await nullability(prisma);
  if (!applied.length && !TABLES.some((t) => now[t])) {
    console.log("되돌릴 것이 없다(적용 전).");
    return;
  }
  const present = await counts(prisma);
  const empty = TABLES.filter((t) => present[t]![1] > 0);
  for (const t of TABLES)
    console.log(
      `  ${t} ${present[t]![0]}행 · 지점 칸이 빈 행 ${present[t]![1]}`,
    );
  if (empty.length)
    fail(
      `지점 칸이 빈 행이 있다(${empty.join(", ")}) — NOT NULL 을 다시 걸 수 없다. ` +
        "«지점 없음» 시험지를 지우거나 지점을 넣은 뒤(학교 경향 줄은 cron 이 다시 만든다) 다시 돌린다. 멈춘다.",
    );
  const statements = [
    ...TABLES.map(
      (t) => `ALTER TABLE "${t}" ALTER COLUMN "branch_id" SET NOT NULL`,
    ),
    `DELETE FROM "_prisma_migrations" WHERE migration_name = '${MIGRATION}'`,
  ];
  console.log(`되돌리기: ${statements.length}문장`);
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
  if (statements.length !== TABLES.length)
    fail(`문장이 ${statements.length}개다 — ${TABLES.length}개여야 한다`);
  const applied = await rows(
    prisma,
    `SELECT 1 FROM "_prisma_migrations" WHERE migration_name = $1::text`,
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
        // ALTER 는 표에 짧은 배타 잠금을 건다 — 앱이 쓰는 중이면 10초에서 포기한다
        await tx.$executeRawUnsafe(`SET LOCAL lock_timeout = '10s'`);
        await checkPrecondition(tx);
        const beforeCounts = await counts(tx);
        const fkBefore = await paperForeignKey(tx);
        for (const statement of statements)
          await tx.$executeRawUnsafe(statement);
        await tx.$executeRawUnsafe(
          `INSERT INTO "_prisma_migrations"
             (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
           VALUES (gen_random_uuid()::text, $1::text, now(), $2::text, NULL, NULL, now(), 1)`,
          checksum,
          MIGRATION,
        );
        console.log("  적용됨. 확인:");
        await checkApplied(tx, fkBefore);
        const afterCounts = await counts(tx);
        console.log(
          `  ⑷ 행 수 · 빈 지점 칸 — ${TABLES.map((t) => `${t} ${beforeCounts[t]!.join("/")} → ${afterCounts[t]!.join("/")}`).join(" · ")} (같아야 한다)`,
        );
        if (
          TABLES.some(
            (t) =>
              beforeCounts[t]![0] !== afterCounts[t]![0] ||
              beforeCounts[t]![1] !== afterCounts[t]![1],
          )
        )
          fail("행 수 또는 빈 지점 칸 수가 바뀌었다");
        if (!APPLY) throw new DryRun();
      },
      { timeout: 120_000, maxWait: 30_000 },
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
