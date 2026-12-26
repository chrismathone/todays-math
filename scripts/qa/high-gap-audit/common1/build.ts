/** 공통수학1 적재 원장의 문항을 운영과 읽기 전용 거래에서 대조한다. --write 는 로컬 명부만 쓴다. */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { Prisma, PrismaClient } from "@prisma/client";
import { engineProvenanceFromApprovals } from "../../../../src/lib/problem/engineProvenance";
import type { Difficulty } from "../../../../src/contracts/difficulty";
import {
  classifyFact,
  formatRuleVersion,
  readOnly,
  safeCode,
  sha256,
} from "../../../db/problem-actual-format";
import { readApprovalRows, wantedOf } from "../../engine-approval/rows";
import { replayStored } from "../adoption/stored";
import {
  digestOf,
  OPEN_VERSION,
  type OpenManifest,
  type OpenRow,
} from "../open/manifest";
import { pairedRows } from "./pairs";
import { COMMON1_PATH, loadedCommon1 } from "./manifest";

async function main() {
  const ids = loadedCommon1();
  if (!process.env.DIRECT_URL) throw new Error("DIRECT_URL 이 없다");
  const client = new PrismaClient({
    log: [],
    datasources: { db: { url: process.env.DIRECT_URL } },
  });
  const stored = await readOnly(client, async (tx) => {
    const rows = await readApprovalRows(tx, [...ids.keys()], true);
    const units = await tx.$queryRaw<
      { id: string; chapter: string; section: string }[]
    >`
      SELECT id::text, chapter, section FROM public.unit WHERE grade = '공통수학1'`;
    const [current] = await tx.$queryRaw<{ n: number }[]>(Prisma.sql`
      SELECT count(*)::int AS n FROM public.problem p
      WHERE p.id = ANY(${[...ids.values()]}::uuid[])
        AND p.review_status = 'approved' AND p.direct_use_allowed
        AND ${Prisma.raw(engineProvenanceFromApprovals().sql)}`);
    return { rows, units, engine: current!.n };
  }).finally(() => client.$disconnect());
  if (stored.rows.size !== ids.size)
    throw new Error(
      `원장 ${ids.size}행, 운영 ${stored.rows.size}행, 누락 ${[...ids.keys()].filter((id) => !stored.rows.has(id)).join(", ")}`,
    );
  const made = await replayStored([...ids.keys()], stored.units);
  const formatVersion = formatRuleVersion();
  const rows: OpenRow[] = [];
  const faults: string[] = [];
  for (const m of pairedRows(made, ids)) {
    const { externalId } = m;
    const fact = classifyFact(
      {
        ...m,
        questionGroupKey: m.groupKey,
        actualFormat: null,
        actualFormatVersion: null,
        actualFormatDigest: null,
      },
      formatVersion,
    );
    rows.push({
      externalId,
      familyKey: m.familyKey,
      unitId: m.unitId,
      grade: m.grade,
      difficulty: m.difficulty as Difficulty,
      questionType: m.questionType as OpenRow["questionType"],
      actualFormat: fact.actualFormat,
      rowDigest: digestOf({ ...m, ...fact }),
    });
  }
  const manifest: OpenManifest = {
    version: OPEN_VERSION,
    formatVersion,
    rows: rows.sort((a, b) => (a.externalId < b.externalId ? -1 : 1)),
  };
  const json = JSON.stringify(manifest) + "\n";
  // 명부 지문은 엔진으로 만들고, 운영 행에는 형식 세 칸만 가정해 승인 때와 같은 검사를 한다.
  for (const want of wantedOf("gap1", json)) {
    const r = stored.rows.get(want.externalId)!;
    const fact = classifyFact(
      {
        ...r,
        questionGroupKey: r.groupKey,
        actualFormat: null,
        actualFormatDigest: null,
        actualFormatVersion: null,
      },
      formatVersion,
    );
    const why = want.faults({ ...r, ...fact });
    if (!r.plain) why.push("출처 칸");
    if (why.length) faults.push(`${r.externalId}: ${why.join(" · ")}`);
  }
  const write = process.argv.includes("--write") && !faults.length;
  console.log(
    JSON.stringify({
      rows: rows.length,
      engine: stored.engine,
      faults: faults.length,
      examples: faults.slice(0, 20),
      sha256: sha256(json),
      written: write,
    }),
  );
  if (faults.length) process.exitCode = 1;
  else if (write) {
    mkdirSync(path.dirname(COMMON1_PATH), { recursive: true });
    writeFileSync(COMMON1_PATH, gzipSync(json, { level: 9 }));
  }
}
main().catch((e: unknown) => {
  const own = e instanceof Error && !("clientVersion" in e);
  console.error(own ? e.message : safeCode(e));
  process.exitCode = 1;
});
