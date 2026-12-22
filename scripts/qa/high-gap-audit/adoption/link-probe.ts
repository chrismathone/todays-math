/**
 * 공통수학1 출제 자격 연결의 운영 실측 — **읽기 전용 거래**에서만 돈다. 문장마다 60초 제한.
 *   npx tsx --conditions=react-server --env-file=<env> scripts/qa/high-gap-audit/adoption/link-probe.ts <결과.json>
 *
 * 앱의 읽기 함수 가운데 형식을 채워 쓰는 길(`loadQuestionCounts`)은 부르지 않는다. 그 SQL 만 만들어 돌린다.
 */
import { writeFileSync } from "node:fs";
import { Prisma, PrismaClient } from "@prisma/client";
import {
  engineProvenanceWith,
  LIVE_HIGH_ENGINE_ENTRIES,
} from "../../../../src/lib/problem/engineProvenance";
import {
  questionCountsSql,
  questionPredicateSql,
} from "../../../../src/lib/problem/questionCountSql";
import { generalBankWhere } from "../../../../src/lib/problemEligibility";
import { listQuickCreateUnits } from "../../../../src/lib/textbook/server/quickCreate";
import { refuseWrites } from "../../../../src/lib/textbook/server/quickCreate/preview";
import { readOnly } from "../../../db/problem-actual-format";

const ids = LIVE_HIGH_ENGINE_ENTRIES.map((e) => e.externalId);
const live = engineProvenanceWith(LIVE_HIGH_ENGINE_ENTRIES);
const before = engineProvenanceWith([]);

async function main() {
  const out = process.argv[2];
  if (!out) throw new Error("결과를 적을 파일을 적는다");
  const client = new PrismaClient({ log: [] });
  const report: Record<string, unknown> = { at: new Date().toISOString() };
  const timings: Record<string, number[]> = {};
  try {
    await readOnly(client, async (tx) => {
      await tx.$executeRaw`SET LOCAL statement_timeout = '60s'`;
      const timed = async <T>(
        name: string,
        run: () => Promise<T>,
        times = 3,
      ) => {
        let value!: T;
        for (let i = 0; i < times; i++) {
          const start = performance.now();
          value = await run();
          (timings[name] ??= []).push(Math.round(performance.now() - start));
        }
        return value;
      };
      const raw = <T>(text: string, ...values: unknown[]) =>
        tx.$queryRawUnsafe<T[]>(text, ...values);

      report.cohort = (
        await raw(
          `SELECT count(*)::int AS rows,
            count(*) FILTER (WHERE review_status = 'approved' AND direct_use_allowed)::int AS open,
            count(*) FILTER (WHERE review_status = 'approved' AND NOT direct_use_allowed)::int AS locked,
            count(*) FILTER (WHERE review_status = 'pending')::int AS pending,
            count(*) FILTER (WHERE ${live.sql})::int AS "bySql",
            count(*) FILTER (WHERE ${before.sql})::int AS "byOldSql"
          FROM problem p WHERE p.external_id = ANY($1::text[])`,
          ids,
        )
      )[0];
      const byPrisma = await timed("명부 849행 Prisma", () =>
        tx.problem.findMany({
          where: { AND: [{ externalId: { in: ids } }, live.where] },
          select: { externalId: true },
        }),
      );
      const expected = [...ids].sort().join("\n");
      report.prismaSameAsList =
        byPrisma
          .map((r) => r.externalId!)
          .sort()
          .join("\n") === expected;

      // 은행 전체 — 고등이 더해진 것 말고는 옛 정의와 같은가, 두 판이 같은가
      const compiled = questionPredicateSql(live.where);
      report.bankByGrade = await timed(
        "은행 전체 세 정의 대조",
        () =>
          tx.$queryRaw(Prisma.sql`SELECT u.grade, count(*)::int AS rows,
            count(*) FILTER (WHERE x.now)::int AS engine,
            count(*) FILTER (WHERE x.now AND NOT x.old)::int AS added,
            count(*) FILTER (WHERE x.old AND NOT x.now)::int AS lost,
            count(*) FILTER (WHERE x.now IS DISTINCT FROM x.prisma)::int AS mismatch
          FROM problem p JOIN unit u ON u.id = p.unit_id
          CROSS JOIN LATERAL (SELECT ${Prisma.raw(live.sql)} AS now, ${Prisma.raw(before.sql)} AS old,
            COALESCE(${compiled}, FALSE) AS prisma) x
          GROUP BY u.grade ORDER BY u.grade`),
        1,
      );
      report.highOutsideList = (
        await raw(
          `SELECT count(*)::int AS rows, count(*) FILTER (WHERE ${live.sql})::int AS engine
          FROM problem p JOIN unit u ON u.id = p.unit_id
          WHERE u.grade !~ '^[초중][0-9]$' AND (p.external_id IS NULL OR NOT p.external_id = ANY($1::text[]))`,
          ids,
        )
      )[0];

      // 실제 화면이 부르는 읽기
      const sql = refuseWrites({
        query: (text: string, params: readonly unknown[] = []) =>
          tx.$queryRawUnsafe(text, ...params),
      } as never);
      const catalog = await timed("교재 범위 · 공통수학1", () =>
        listQuickCreateUnits(sql, {
          schoolLevel: "high",
          grade: 1,
          semester: 1,
        }),
      );
      const middle = await timed("교재 범위 · 중2 1학기", () =>
        listQuickCreateUnits(sql, {
          schoolLevel: "middle",
          grade: 2,
          semester: 1,
        }),
      );
      report.catalog = {
        high: {
          units: catalog.units.length,
          stocked: catalog.units
            .filter((u) => u.problemCount > 0)
            .map((u) => ({
              section: u.section,
              problems: u.problemCount,
              families: u.families,
            })),
        },
        middle: {
          units: middle.units.length,
          problems: middle.units.reduce((n, u) => n + u.problemCount, 0),
          hasFamilies: middle.units.some((u) => u.families),
        },
      };

      // 시험지 만들기 — 차시를 고른 뒤의 수량 (저장 집계가 없을 때의 길)
      const counts = (where: Prisma.ProblemWhereInput, unitIds: string[]) =>
        tx.$queryRaw<{ axis: string; available: number }[]>(
          questionCountsSql(
            {
              AND: [
                generalBankWhere(),
                where,
                { source: { in: ["manual"] } },
                { unitId: { in: unitIds } },
              ],
            },
            ["unit", "family"],
            undefined,
            new Map(),
            undefined,
            false,
          )!,
        );
      const highUnits = catalog.units.map((u) => u.id);
      const middleUnits = middle.units.map((u) => u.id);
      const high = await timed("시험지 수량 · 공통수학1 53차시", () =>
        counts(live.where, highUnits),
      );
      await timed("시험지 수량 · 중2 1학기 · 새 정의", () =>
        counts(live.where, middleUnits),
      );
      await timed("시험지 수량 · 중2 1학기 · 옛 정의", () =>
        counts(before.where, middleUnits),
      );
      report.examHighAvailable = high.find((b) => b.axis === "all")?.available;
    });
  } finally {
    await client.$disconnect();
  }
  report.timingsMs = timings;
  report.sqlBytes = {
    now: Buffer.byteLength(live.sql),
    old: Buffer.byteLength(before.sql),
  };
  writeFileSync(out, JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(report));
}
void main().catch((error: unknown) => {
  // 접속 정보가 오류 문장에 섞일 수 있어 이름과 코드만 남긴다.
  const e = error as { name?: string; code?: string; meta?: { code?: string } };
  console.error(e.name, e.code, e.meta?.code);
  process.exitCode = 1;
});
