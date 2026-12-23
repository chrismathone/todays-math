/**
 * 승인 표 마이그레이션 하나만 적용한다. 기본은 읽기 전용으로 지금 상태를 알린다.
 *
 *   npx tsx --env-file=<.env> scripts/qa/engine-approval/apply-migration.ts
 *   ALLOW_SHARED_IMPORT=1 npx tsx --env-file=<.env> scripts/qa/engine-approval/apply-migration.ts --apply
 *
 * 한 거래: 잠금 대기 3초 · 문장 60초 · 마이그레이션 · Prisma 이력 한 줄 · 사후 확인. 하나라도 어긋나면 전부 되돌아간다.
 * `prisma migrate deploy` 를 쓰지 않는 까닭: 공유 DB 의 이력에 다른 작업의 마이그레이션이 있고, 잠금 대기 제한을 걸 수 없다.
 */
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { PrismaClient, type Prisma } from "@prisma/client";
import {
  readOnly,
  safeCode,
  sha256,
  splitMigration,
} from "../../db/problem-actual-format";

const NAME = "20261223120000_problem_engine_approval";
const TRIGGERS = 5;
type Tx = Pick<Prisma.TransactionClient, "$queryRaw">;

async function state(tx: Tx) {
  const [found] = await tx.$queryRaw<
    { table: string | null; history: number; triggers: number }[]
  >`SELECT to_regclass('public.problem_engine_approval')::text AS "table",
      (SELECT count(*)::int FROM public._prisma_migrations WHERE migration_name = ${NAME}) AS history,
      (SELECT count(*)::int FROM pg_trigger
        WHERE NOT tgisinternal AND tgname LIKE '%problem_engine_approval%') AS triggers`;
  return found!;
}
/** 표가 비었고, RLS 가 켜졌고, 공개 역할에 권한이 없고, 이력의 지문이 같은지 본다. */
async function verify(tx: Tx, checksum: string) {
  const now = await state(tx);
  const [kept] = await tx.$queryRaw<
    { rows: number; rls: boolean; open: boolean; recorded: number }[]
  >`SELECT (SELECT count(*)::int FROM public.problem_engine_approval) AS rows,
      (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.problem_engine_approval'::regclass) AS rls,
      (has_table_privilege('anon', 'public.problem_engine_approval', 'SELECT, INSERT, UPDATE, DELETE')
        OR has_table_privilege('authenticated', 'public.problem_engine_approval', 'SELECT, INSERT, UPDATE, DELETE')) AS open,
      (SELECT count(*)::int FROM public._prisma_migrations WHERE migration_name = ${NAME}
        AND checksum = ${checksum} AND finished_at IS NOT NULL AND rolled_back_at IS NULL) AS recorded`;
  const ok =
    now.triggers === TRIGGERS &&
    now.history === 1 &&
    kept!.rls &&
    !kept!.open &&
    kept!.recorded === 1;
  return { ok, ...now, ...kept! };
}

async function main() {
  const apply = process.argv.includes("--apply");
  if (apply && process.env.ALLOW_SHARED_IMPORT !== "1")
    throw new Error("ALLOW_SHARED_IMPORT=1 과 --apply 가 둘 다 있어야 쓴다");
  if (!process.env.DIRECT_URL) throw new Error("DIRECT_URL 이 없다");
  const raw = readFileSync(`prisma/migrations/${NAME}/migration.sql`, "utf8");
  const checksum = sha256(raw);
  const client = new PrismaClient({
    log: [],
    datasources: { db: { url: process.env.DIRECT_URL } },
  });
  try {
    const before = await readOnly(client, state);
    console.log(JSON.stringify({ mode: apply ? "적용" : "확인", ...before }));
    if (before.table) {
      const done = await readOnly(client, (tx) => verify(tx, checksum));
      console.log(JSON.stringify(done));
      if (!done.ok) process.exitCode = 1;
      return;
    }
    if (before.history || before.triggers)
      throw new Error("표는 없는데 이력이나 트리거가 남아 있다");
    if (!apply) return;
    const started = Date.now();
    await client.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT set_config('lock_timeout', '3s', true),
          set_config('statement_timeout', '60s', true)`;
        for (const statement of splitMigration(raw))
          await tx.$executeRawUnsafe(statement);
        await tx.$executeRaw`INSERT INTO public._prisma_migrations
          (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
          VALUES (${randomUUID()}, ${checksum}, now(), ${NAME}, NULL, NULL, now(), 1)`;
        const made = await verify(tx, checksum);
        if (!made.ok || made.rows !== 0)
          throw new Error(`사후 확인이 다르다: ${JSON.stringify(made)}`);
      },
      { timeout: 90_000, maxWait: 15_000 },
    );
    console.log(
      JSON.stringify({
        ms: Date.now() - started,
        ...(await readOnly(client, (tx) => verify(tx, checksum))),
      }),
    );
  } finally {
    await client.$disconnect();
  }
}
main().catch((e: unknown) => {
  const own = e instanceof Error && !("clientVersion" in e);
  const state = (e as { meta?: { code?: string } }).meta?.code;
  console.error(own ? e.message : `${safeCode(e)} ${state ?? ""}`);
  process.exitCode = 1;
});
