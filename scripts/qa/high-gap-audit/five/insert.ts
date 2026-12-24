/**
 * 명부의 «새 행»을 넣는다. 기본은 드라이런(읽기 전용 거래)이다.
 *
 *   T="npx tsx --conditions=react-server --env-file=<.env> scripts/qa/high-gap-audit/five/insert.ts"
 *   $T
 *   ALLOW_SHARED_IMPORT=1 $T --out <폴더> --manifest-sha <지문> --apply
 *
 * 저장된 행은 하나도 고치지 않는다. 넣은 행은 승인 표(`engine-approval/backfill.ts --source five`)에 오르고 명부의 지문이
 * `OPEN_MANIFESTS` 로 배포되기 전에는 출제되지 않는다. 과목 하나가 한 거래이고, 다시 돌리면 0행을 넣는다.
 */
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { Prisma, PrismaClient } from "@prisma/client";
import {
  formatRuleVersion,
  readOnly,
  safeCode,
  sha256,
} from "../../../db/problem-actual-format";
import { textKey } from "../../high-items/shape";
import { insertRows, type Host } from "../adoption/store";
import {
  FIVE_PATH,
  fiveFaults,
  type FiveManifest,
  isNew,
  type NewRow,
} from "./manifest";

type Tx = Pick<Prisma.TransactionClient, "$queryRaw">;
export type InsertPlan = {
  existing: number;
  missing: NewRow[];
  faults: string[];
};

/** 넣을 행 · 이미 있는 행 · 막는 까닭. 이미 있는 행의 글이 같은지는 승인할 때 행 지문으로 본다. */
export async function insertPlan(
  tx: Tx,
  m: FiveManifest,
  grade: string,
): Promise<InsertPlan> {
  const wanted = m.rows.filter(isNew).filter((r) => r.grade === grade);
  const faults: string[] = [];
  const units = await tx.$queryRaw<
    { id: string; chapter: string; section: string }[]
  >(Prisma.sql`
    SELECT id::text AS id, chapter, section FROM public.unit WHERE grade = ${grade}`);
  const unitOf = new Map(units.map((u) => [u.id, u]));
  for (const r of wanted) {
    const u = unitOf.get(r.unitId);
    if (!u || u.chapter !== r.body.chapter || u.section !== r.body.section)
      faults.push(`${r.externalId}: 차시가 다르다`);
  }
  const found = await tx.$queryRaw<
    { id: string; externalId: string | null; own: boolean }[]
  >(Prisma.sql`
    SELECT p.id::text AS id, p.external_id AS "externalId",
      p.external_id = ANY(${wanted.map((r) => r.externalId)}::text[]) AS own
    FROM public.problem p
    WHERE p.external_id = ANY(${wanted.map((r) => r.externalId)}::text[])
      OR p.id = ANY(${wanted.map((r) => r.id)}::uuid[])`);
  const idOf = new Map(wanted.map((r) => [r.externalId, r.id]));
  const here = new Set<string>();
  for (const f of found)
    if (f.externalId && idOf.get(f.externalId) === f.id) here.add(f.externalId);
    else faults.push(`${f.externalId ?? f.id}: 같은 열쇠의 다른 문항이 있다`);
  // 이미 있는 짝에 붙는 행은 그 짝의 묶음 열쇠가 DB 에 있어야 한다.
  const kept = m.rows.filter((r) => !isNew(r)).map((r) => r.externalId);
  const inside = new Map<string, number>();
  for (const r of wanted)
    if (r.groupKey) inside.set(r.groupKey, (inside.get(r.groupKey) ?? 0) + 1);
  const lone = [...inside].filter(([, n]) => n === 1).map(([k]) => k);
  const partners = await tx.$queryRaw<{ key: string }[]>(Prisma.sql`
    SELECT DISTINCT p.question_group_key AS key FROM public.problem p
    LEFT JOIN public.problem_engine_approval a ON a.problem_id = p.id
    WHERE p.question_group_key = ANY(${lone}::text[])
      AND p.external_id LIKE 'engine-high:high-gap-20261222|%'
      AND (a.problem_id IS NOT NULL OR p.external_id = ANY(${kept}::text[]))`);
  if (partners.length !== lone.length)
    faults.push(
      `${grade}: 짝의 묶음 열쇠를 못 찾은 행 ${lone.length - partners.length}개`,
    );
  // 명부 밖의 문항과 발문이 같으면 멈춘다. 막힌 옛 판과 그 짝은 같은 발문이 맞다.
  const others = await tx.$queryRaw<
    { externalId: string | null; content: string }[]
  >(
    Prisma.sql`
    SELECT p.external_id AS "externalId", p.content FROM public.problem p
    JOIN public.unit u ON u.id = p.unit_id
    WHERE u.grade = ${grade} AND p.pool = 'shared'
      AND (p.external_id IS NULL OR p.external_id NOT LIKE 'engine-high:high-gap-%')`,
  );
  // `textKey` 는 보기를 버린다. 보기로만 갈리는 유형(오답의 까닭을 따로 적지 않은 객관식)은 글 전체로 견준다.
  const whole = (s: string) => s.replace(/\s+/g, "");
  const taken = new Map(others.map((o) => [textKey(o.content), o.externalId]));
  const same = new Map(others.map((o) => [whole(o.content), o.externalId]));
  for (const r of wanted) {
    const builtIn =
      r.questionType === "객관식" &&
      !r.metadata.details.distractorMarks?.length;
    const other = builtIn
      ? same.get(whole(r.body.content))
      : taken.get(textKey(r.body.content));
    if (other !== undefined)
      faults.push(`${r.externalId}: 발문이 같은 문항이 있다 — ${other}`);
  }
  return {
    existing: here.size,
    missing: wanted.filter((r) => !here.has(r.externalId)),
    faults,
  };
}

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? undefined : process.argv[i + 1];
};

async function main() {
  const json = gunzipSync(readFileSync(FIVE_PATH)).toString("utf8");
  const manifest = JSON.parse(json) as FiveManifest;
  const broken = fiveFaults(manifest);
  if (broken.length) throw new Error(broken.slice(0, 10).join("\n"));
  if (formatRuleVersion() !== manifest.formatVersion)
    throw new Error("형식 규칙의 판이 명부를 만든 때와 다르다");
  const sha = sha256(json);
  const apply = process.argv.includes("--apply");
  if (apply) {
    if (process.env.ALLOW_SHARED_IMPORT !== "1")
      throw new Error("ALLOW_SHARED_IMPORT=1 과 --apply 가 둘 다 있어야 쓴다");
    if (arg("manifest-sha") !== sha)
      throw new Error(`--manifest-sha 가 다르다 (지금 명부: ${sha})`);
    if (!arg("out")) throw new Error("--out 이 필요하다");
  }
  if (!process.env.DIRECT_URL) throw new Error("DIRECT_URL 이 없다");
  const client = new PrismaClient({
    log: [],
    datasources: { db: { url: process.env.DIRECT_URL } },
  });
  try {
    const grades = [...new Set(manifest.rows.map((r) => r.grade))];
    const plans = await readOnly(client, async (tx) => {
      const out: Record<string, InsertPlan> = {};
      for (const g of grades) out[g] = await insertPlan(tx, manifest, g);
      return out;
    });
    const faults = Object.values(plans).flatMap((p) => p.faults);
    console.log(
      JSON.stringify(
        {
          mode: apply ? "쓰기" : "드라이런",
          manifestSha: sha,
          grades: Object.fromEntries(
            grades.map((g) => [
              g,
              {
                missing: plans[g]!.missing.length,
                existing: plans[g]!.existing,
              },
            ]),
          ),
          faults: faults.length,
          examples: faults.slice(0, 20),
        },
        null,
        1,
      ),
    );
    if (faults.length) throw new Error("넣지 않는다");
    if (!apply) return;
    const out = path.resolve(arg("out")!);
    mkdirSync(out, { recursive: true });
    for (const g of grades) {
      const done = await (client as unknown as Host).$transaction(
        async (tx) => {
          await tx.$executeRaw`SET LOCAL lock_timeout = '5s'`;
          const now = await insertPlan(tx, manifest, g);
          if (now.faults.length) throw new Error(now.faults[0]);
          if (now.missing.length) {
            // 되돌릴 때 지울 ID 를 먼저 남긴다. 거래가 실패하면 DB 에는 없는 ID 가 적힐 뿐이다.
            appendFileSync(
              path.join(out, "inserted.ndjson"),
              now.missing
                .map(
                  (r) =>
                    `${JSON.stringify({ at: new Date().toISOString(), manifestSha: sha, id: r.id, externalId: r.externalId })}\n`,
                )
                .join(""),
            );
            await insertRows(
              tx,
              now.missing,
              manifest.formatVersion,
              "approved",
            );
          }
          const after = await insertPlan(tx, manifest, g);
          if (after.missing.length || after.faults.length)
            throw new Error(`${g}: 넣은 뒤의 수가 다르다`);
          return now.missing.length;
        },
        { timeout: 120_000, maxWait: 15_000 },
      );
      console.log(JSON.stringify({ grade: g, inserted: done }));
    }
  } finally {
    await client.$disconnect();
  }
}
if (process.argv[1]?.endsWith("five/insert.ts"))
  main().catch((e: unknown) => {
    // Prisma 오류의 문장에는 접속 정보나 문항 글이 섞일 수 있다.
    const own = e instanceof Error && !("clientVersion" in e);
    console.error(own ? e.message : safeCode(e));
    process.exitCode = 1;
  });
