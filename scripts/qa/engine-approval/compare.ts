/**
 * 옛 정확 목록과 승인 표가 고르는 문항을 은행 전체에서 문항 ID 로 견준다. **읽기 전용 거래**에서만 돈다.
 *   npx tsx --conditions=react-server --env-file=<.env> scripts/qa/engine-approval/compare.ts [결과.json]
 *
 * 목록 쪽과 표 쪽을 각각 두 판(교재의 SQL · 은행의 Prisma 조건)으로 골라 넷이 모두 같은지 본다.
 * 하나라도 다르면 종료 코드가 1이고 `ENGINE_APPROVAL_TABLE` 을 켜면 안 된다.
 */
import { writeFileSync } from "node:fs";
import { Prisma, PrismaClient } from "@prisma/client";
import { OPEN_MANIFESTS } from "../../../src/lib/problem/engineApprovalManifests";
import {
  engineProvenanceFromApprovals,
  engineProvenanceWith,
  LIVE_HIGH_ENGINE_ENTRIES,
  type HighEngineEntry,
} from "../../../src/lib/problem/engineProvenance";
import { questionPredicateSql } from "../../../src/lib/problem/questionCountSql";
import { readOnly, safeCode } from "../../db/problem-actual-format";
import { tableExists, type Tx } from "./rows";

type Difference = {
  id: string;
  externalId: string | null;
  status: string;
  allowed: boolean;
  why: string;
};

export async function compare(
  tx: Tx,
  entries: readonly HighEngineEntry[] = LIVE_HIGH_ENGINE_ENTRIES,
  manifests: readonly string[] = OPEN_MANIFESTS.map((m) => m.sha256),
) {
  if (!(await tableExists(tx))) throw new Error("승인 표가 없다");
  const list = engineProvenanceWith(entries);
  const table = engineProvenanceFromApprovals(manifests);
  const pick = (predicate: Prisma.Sql) =>
    tx
      .$queryRaw<{ id: string }[]>(
        Prisma.sql`SELECT p.id::text AS id FROM public.problem p WHERE ${predicate}`,
      )
      .then((rows) => new Set(rows.map((r) => r.id)));
  const sets = {
    listSql: await pick(Prisma.raw(list.sql)),
    listPrisma: await pick(questionPredicateSql(list.where)),
    tableSql: await pick(Prisma.raw(table.sql)),
    tablePrisma: await pick(questionPredicateSql(table.where)),
  };
  const every = new Set(Object.values(sets).flatMap((s) => [...s]));
  const differ = [...every].filter((id) =>
    Object.values(sets).some((s) => !s.has(id)),
  );
  const differences = differ.length
    ? await tx.$queryRaw<Omit<Difference, "why">[]>(Prisma.sql`
        SELECT p.id::text AS id, p.external_id AS "externalId", p.review_status::text AS status,
          p.direct_use_allowed AS allowed
        FROM public.problem p WHERE p.id = ANY(${differ}::uuid[]) ORDER BY p.external_id, p.id`)
    : [];
  /** 표에 있으나 지문이 배포되지 않아 출제되지 않는 행 */
  const closed = await tx.$queryRaw<{ sha: string; rows: number }[]>(Prisma.sql`
    SELECT a.manifest_sha::text AS sha, count(*)::int AS rows FROM public.problem_engine_approval a
    WHERE NOT a.manifest_sha = ANY(${[...manifests]}::text[]) GROUP BY 1 ORDER BY 1`);
  const none = await pick(Prisma.raw(engineProvenanceWith([]).sql));
  return {
    same: differences.length === 0,
    selected: Object.fromEntries(
      Object.entries(sets).map(([k, v]) => [k, v.size]),
    ),
    /** 고등 목록이 더한 몫. 0이면 견준 것이 없다는 뜻이다. */
    high: [...sets.listSql].filter((id) => !none.has(id)).length,
    listed: entries.length,
    closed,
    differences: differences.map((d) => ({
      ...d,
      why: Object.entries(sets)
        .filter(([, s]) => s.has(d.id))
        .map(([k]) => k)
        .join(" · "),
    })),
  };
}

async function main() {
  const client = new PrismaClient({
    log: [],
    datasources: { db: { url: process.env.DIRECT_URL } },
  });
  try {
    const report = await readOnly(client, async (tx) => {
      await tx.$executeRaw`SET LOCAL statement_timeout = '120s'`;
      return compare(tx);
    });
    const line = { at: new Date().toISOString(), ...report };
    if (process.argv[2])
      writeFileSync(process.argv[2], `${JSON.stringify(line, null, 2)}\n`);
    console.log(
      JSON.stringify(
        { ...line, differences: report.differences.slice(0, 20) },
        null,
        1,
      ),
    );
    if (!report.same || !report.high) process.exitCode = 1;
  } finally {
    await client.$disconnect();
  }
}
if (process.argv[1]?.endsWith("engine-approval/compare.ts"))
  main().catch((e: unknown) => {
    const own = e instanceof Error && !("clientVersion" in e);
    console.error(own ? e.message : safeCode(e));
    process.exitCode = 1;
  });
