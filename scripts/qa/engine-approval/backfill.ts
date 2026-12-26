/**
 * 채택 명부의 문항을 승인 표에 채운다. 기본은 드라이런(읽기 전용 거래)이다.
 *
 *   T="npx tsx --conditions=react-server --env-file=<.env> scripts/qa/engine-approval/backfill.ts"
 *   $T --source recovery|items|x1|common2|gap|five|gap1 [--batches HC10104/객관식,…]   넣을 행 · 이미 있는 행 · 없는 행 · 다른 행을 센다
 *   ALLOW_SHARED_IMPORT=1 $T --source items --out <폴더> --manifest-sha <지문> --apply [--leave-out <수>]
 *
 * 행 지문을 다시 만들어 명부와 같은 것만 넣는다. 다시 돌리면 0행을 넣는다.
 * DB 에 없거나 명부와 다른 행이 있으면 멈춘다. 드라이런에서 그 행들을 확인한 뒤 --leave-out 에 정확한 수를
 * 적으면 그 행을 빼고 넣는다. 뺀 행은 승인 표로 바꾼 뒤 출제되지 않는다.
 *
 * 넣는 것만으로는 출제되지 않는다. 명부 지문이 `OPEN_MANIFESTS` 로 배포돼야 한다.
 */
import { appendFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { OPEN_MANIFESTS } from "../../../src/lib/problem/engineApprovalManifests";
import { readOnly, safeCode } from "../../db/problem-actual-format";
import {
  approve,
  plan,
  readWanted,
  SOURCES,
  tableExists,
  type Host,
  type Source,
} from "./rows";

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? undefined : process.argv[i + 1];
};

async function main() {
  const source = arg("source") as Source;
  if (!Object.hasOwn(SOURCES, source ?? ""))
    throw new Error(`--source ${Object.keys(SOURCES).join(" · ")}`);
  const apply = process.argv.includes("--apply");
  // 늘린 판은 차시를 몇 개씩 올린다. 올리는 묶음만 넣는다(나머지를 «없는 행»으로 세지 않는다).
  const keys = arg("batches")?.split(",");
  if (keys && (source === "recovery" || source === "gap" || source === "gap1"))
    throw new Error("--batches 는 items · x1 · common2 만");
  if (source === "gap1" && process.argv.includes("--leave-out"))
    throw new Error("공통수학1 보강은 260행이 모두 맞아야 한다");
  const wanted = readWanted(source, keys);
  const manifestSha = wanted[0]!.manifestSha;
  if (apply) {
    if (process.env.ALLOW_SHARED_IMPORT !== "1")
      throw new Error("ALLOW_SHARED_IMPORT=1 과 --apply 가 둘 다 있어야 쓴다");
    if (arg("manifest-sha") !== manifestSha)
      throw new Error(`--manifest-sha 가 다르다 (지금 명부: ${manifestSha})`);
    if (!arg("out")) throw new Error("--out 이 필요하다");
  }
  if (!process.env.DIRECT_URL) throw new Error("DIRECT_URL 이 없다");
  const client = new PrismaClient({
    log: [],
    datasources: { db: { url: process.env.DIRECT_URL } },
  });
  try {
    const { table, found } = await readOnly(client, async (tx) => ({
      table: await tableExists(tx),
      found: await plan(tx, wanted),
    }));
    const left = found.missing.length + found.faults.length;
    console.log(
      JSON.stringify(
        {
          mode: apply ? "쓰기" : "드라이런",
          source,
          manifestSha,
          open: OPEN_MANIFESTS.some((m) => m.sha256 === manifestSha),
          table,
          listed: wanted.length,
          existing: found.existing,
          ready: found.ready.length,
          missing: found.missing.length,
          faults: found.faults.length,
          examples: {
            missing: found.missing.slice(0, 20),
            faults: found.faults.slice(0, 20),
          },
        },
        null,
        1,
      ),
    );
    if (!apply) {
      if (left) process.exitCode = 1;
      return;
    }
    if (!table) throw new Error("승인 표가 없다. 마이그레이션이 먼저다");
    if (left !== Number(arg("leave-out") ?? 0))
      throw new Error(
        `없거나 다른 행이 ${left}개다. 확인한 뒤 --leave-out ${left}`,
      );
    const out = path.resolve(arg("out")!);
    mkdirSync(out, { recursive: true });
    const inserted = await approve(
      client as unknown as Host,
      found.ready,
      (rows) => {
        appendFileSync(
          path.join(out, "approvals.ndjson"),
          rows
            .map(
              (r) =>
                `${JSON.stringify({ at: new Date().toISOString(), manifestSha, ...r })}\n`,
            )
            .join(""),
        );
      },
    );
    const after = await readOnly(client, (tx) => plan(tx, wanted));
    console.log(
      JSON.stringify({
        inserted,
        approved: after.existing,
        left: after.ready.length,
      }),
    );
    if (after.ready.length || after.existing + left !== wanted.length)
      process.exitCode = 1;
  } finally {
    await client.$disconnect();
  }
}
main().catch((e: unknown) => {
  // Prisma 오류의 문장에는 접속 정보나 문항 글이 섞일 수 있다.
  const own = e instanceof Error && !("clientVersion" in e);
  console.error(own ? e.message : safeCode(e));
  process.exitCode = 1;
});
