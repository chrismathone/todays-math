/**
 * 미리 센 범위 수(시험지 만들기 «출제 범위 불러오기» — 2026-12-22) — 처음 세기 · 큰 적재 뒤 다시 세기.
 * 계획: docs/planning/tracks/reports/bank-scope-counts-precompute-20261222.md §6
 *
 * 기본은 READ ONLY 드라이런 — 표가 있나 · 저장된 판 · 표지 수 · 지금 코드의 판을 보이고, 범위 전체를 세어
 * 걸린 시간과 칸 수를 적는다(쓰지 않는다 · 읽는 길의 형식 채워 쓰기도 READ ONLY 라 돌지 않는다).
 * `--apply` 는 리드만(`ALLOW_SHARED_IMPORT=1`) — `refreshBankScopeCounts` 를 한 번 부른다(마이그레이션이 먼저).
 *
 *   node --env-file=.env node_modules/.bin/tsx --conditions=react-server scripts/db/refresh-bank-scope-counts.ts [--apply]
 *
 * 출력에 접속 문자열 · 비밀값을 싣지 않는다(수와 판만).
 */
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Prisma, PrismaClient } from "@prisma/client";

const safeCode = (error: unknown) => {
  const e = error as { code?: string; message?: string };
  return (
    e?.code ??
    String(e?.message ?? error)
      .replace(/postgres(?:ql)?:\/\/\S+/g, "<url>")
      .slice(0, 200)
  );
};

async function main() {
  const args = process.argv.slice(2);
  if (args.some((a) => a !== "--apply") || args.length > 1)
    throw new Error("UNKNOWN_ARGUMENT");
  const apply = args.includes("--apply");
  if (apply && process.env.ALLOW_SHARED_IMPORT !== "1")
    throw new Error("SHARED_WRITE_GATE_CLOSED");
  const raw = new PrismaClient({ log: [] });
  // 앱 모듈(`@/lib/db`)이 같은 클라이언트를 쓰게 — 불러오기 전에 둔다.
  (globalThis as { prisma?: PrismaClient }).prisma = raw;
  const {
    BANK_SCOPE_COUNT_SCOPES,
    bankScopeProbeSql,
    bankScopeVersion,
    bankScopeWhere,
    computeBankScopeRows,
    refreshBankScopeCounts,
  } = await import("../../src/lib/bankScopeCounts");
  try {
    if (apply) {
      const started = performance.now();
      const result = await refreshBankScopeCounts(raw, { timeoutMs: 600_000 });
      console.log(
        JSON.stringify({
          mode: "apply",
          result,
          ms: Math.round(performance.now() - started),
        }),
      );
      return;
    }
    await raw.$transaction(
      async (tx) => {
        await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
        const [probe] =
          await tx.$queryRaw<{ table: string | null }[]>(bankScopeProbeSql());
        const stored = probe?.table
          ? await tx.$queryRaw<{ key: string; version: string }[]>(
              Prisma.sql`SELECT scope_key AS key, predicate_version AS version FROM public.bank_scope_count_state`,
            )
          : [];
        const [dirty] = probe?.table
          ? await tx.$queryRaw<{ rows: number; units: number }[]>(
              Prisma.sql`SELECT count(*)::int AS rows, count(DISTINCT unit_id)::int AS units FROM public.bank_scope_dirty_unit`,
            )
          : [{ rows: 0, units: 0 }];
        for (const scope of BANK_SCOPE_COUNT_SCOPES) {
          const version = await bankScopeVersion(scope);
          const started = performance.now();
          const rows = await computeBankScopeRows(
            tx,
            await bankScopeWhere(scope),
            null,
          );
          console.log(
            JSON.stringify({
              mode: "read-only-preflight",
              table: probe?.table ? "present" : "missing",
              scope: scope.key,
              version,
              storedVersion:
                stored.find((row) => row.key === scope.key)?.version ?? null,
              dirty,
              unitRows: rows.units.length,
              familyRows: rows.families.length,
              available: rows.units.reduce(
                (sum, row) => sum + row.available,
                0,
              ),
              countMs: Math.round(performance.now() - started),
            }),
          );
        }
      },
      { timeout: 600_000, maxWait: 20_000 },
    );
  } finally {
    await raw.$disconnect();
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
)
  main().catch((error) => {
    console.error(`BANK_SCOPE_COUNTS_REFRESH_FAILED: ${safeCode(error)}`);
    process.exitCode = 1;
  });
