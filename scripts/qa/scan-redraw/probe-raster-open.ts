/**
 * 운영 탐침 — «스캔(래스터) 그림인데 출제에 열린 문항»이 0 인가(읽기만).
 *
 *   npx tsx --env-file=.env scripts/qa/scan-redraw/probe-raster-open.ts          # 표
 *   npx tsx --env-file=.env scripts/qa/scan-redraw/probe-raster-open.ts --json   # JSON
 *
 * 마이그레이션 `20261217180000_problem_raster_figure_locked`(CHECK)를 걸기 **전**에 0 인지 보고, 건 뒤에는
 * 적재 · 배포 뒤마다 돌린다. 0 이 아니면 종료 코드 1 이다. 판정 글은 `src/lib/problem/rasterFigure.ts` 한 벌.
 *
 * 🔴 읽기만 한다 — `SET TRANSACTION READ ONLY` 거래 안에서 SELECT 만 보낸다. 접속 문자열 · 키를 찍지 않는다.
 */
import { PrismaClient } from "@prisma/client";

import {
  RASTER_FIGURE_CONSTRAINT,
  rasterFigureSql,
} from "../../../src/lib/problem/rasterFigure";

interface BySource {
  source: string;
  raster: number;
  open: number;
  dataUrl: number;
  svgPath: number;
}

export function probeSql(): string {
  const raster = rasterFigureSql("p.figure_urls");
  return `
    SELECT p.source::text AS source,
           count(*) FILTER (WHERE ${raster})::int AS raster,
           count(*) FILTER (WHERE ${raster} AND p.direct_use_allowed)::int AS open,
           count(*) FILTER (WHERE array_to_string(p.figure_urls, E'\\n') ~* '(?n)^data:image/')::int AS "dataUrl",
           count(*) FILTER (WHERE array_to_string(p.figure_urls, E'\\n') ~ '(?n)^/figures-svg/')::int AS "svgPath"
      FROM problem p
     WHERE cardinality(p.figure_urls) > 0
     GROUP BY 1
     ORDER BY 1`;
}

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    const { rows, constraint } = await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
      const rows = await tx.$queryRawUnsafe<BySource[]>(probeSql());
      const found = await tx.$queryRawUnsafe<{ n: number }[]>(
        `SELECT count(*)::int AS n FROM pg_constraint WHERE conname = '${RASTER_FIGURE_CONSTRAINT}'`,
      );
      return { rows, constraint: (found[0]?.n ?? 0) > 0 };
    });
    const open = rows.reduce((sum, row) => sum + row.open, 0);
    if (process.argv.includes("--json")) {
      console.log(JSON.stringify({ constraint, open, rows }, null, 1));
    } else {
      console.log(
        `제약 ${RASTER_FIGURE_CONSTRAINT}: ${constraint ? "걸려 있다" : "아직 없다"}`,
      );
      console.log(
        "출처 · 래스터 그림 문항 · 그중 출제 열림 · data 주소 · /figures-svg/ 문항",
      );
      for (const row of rows)
        console.log(
          `  ${row.source.padEnd(16)} ${String(row.raster).padStart(6)} ${String(row.open).padStart(6)} ${String(row.dataUrl).padStart(6)} ${String(row.svgPath).padStart(6)}`,
        );
      console.log(`스캔 그림인데 출제 열림: ${open}`);
    }
    if (open > 0) process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1] && /probe-raster-open\.ts$/.test(process.argv[1]))
  main().catch((error) => {
    console.error(error instanceof Error ? error.name : "Error");
    process.exitCode = 1;
  });
