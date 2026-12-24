/**
 * 명부의 행에만 «실제 형식» 세 칸을 채운다. 은행 전체를 훑는 `backfill-problem-actual-format.ts` 는 명부 밖의
 * 빈 행까지 채우므로 쓰지 않는다. 기본은 드라이런(읽기 전용 거래)이다.
 *
 *   T="npx tsx --conditions=react-server --env-file=<.env> scripts/qa/high-gap-audit/open/fill-format.ts"
 *   $T [--list five]
 *   ALLOW_SHARED_IMPORT=1 $T --out <폴더> --manifest-sha <지문> --apply
 *
 * `--list five` 는 새 판 명부(`../five/manifest.ts`)의 «그대로» 행을 채운다. 새 행은 넣을 때 형식까지 들어간다.
 * 쓰기 전에 지금 값을 `format-before.ndjson` 에 남긴다. 다시 돌리면 0행을 쓴다.
 */
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { Prisma, PrismaClient } from "@prisma/client";
import { updateLockedRows } from "../../../db/backfill-problem-actual-format";
import {
  cachedSelect,
  classifyFact,
  formatRuleVersion,
  inputSelect,
  matchesFact,
  readOnly,
  safeCode,
  sha256,
  type FormatRow,
  type SqlClient,
} from "../../../db/problem-actual-format";
import {
  fiveFaults,
  FIVE_PATH,
  type FiveManifest,
  isNew,
} from "../five/manifest";
import { openFaults, OPEN_PATH, type OpenManifest } from "./manifest";

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? undefined : process.argv[i + 1];
};
const CHUNK = 400;

async function main() {
  const five = arg("list") === "five";
  const json = gunzipSync(readFileSync(five ? FIVE_PATH : OPEN_PATH)).toString(
    "utf8",
  );
  const manifest = JSON.parse(json) as OpenManifest | FiveManifest;
  const broken = five
    ? fiveFaults(manifest as FiveManifest)
    : openFaults(manifest as OpenManifest);
  if (broken.length) throw new Error(broken.slice(0, 10).join("\n"));
  const version = formatRuleVersion();
  if (version !== manifest.formatVersion)
    throw new Error("형식 규칙의 판이 명부를 만든 때와 다르다");
  const apply = process.argv.includes("--apply");
  if (apply) {
    if (process.env.ALLOW_SHARED_IMPORT !== "1")
      throw new Error("ALLOW_SHARED_IMPORT=1 과 --apply 가 둘 다 있어야 쓴다");
    if (arg("manifest-sha") !== sha256(json))
      throw new Error(`--manifest-sha 가 다르다 (지금 명부: ${sha256(json)})`);
    if (!arg("out")) throw new Error("--out 이 필요하다");
  }
  if (!process.env.DIRECT_URL) throw new Error("DIRECT_URL 이 없다");
  const client = new PrismaClient({
    log: [],
    datasources: { db: { url: process.env.DIRECT_URL } },
  });
  const want = new Map(
    (five
      ? (manifest as FiveManifest).rows.filter((r) => !isNew(r))
      : (manifest as OpenManifest).rows
    ).map((r) => [r.externalId, r]),
  );
  const read = (tx: Pick<SqlClient, "$queryRaw">) =>
    tx.$queryRaw<(FormatRow & { externalId: string })[]>(Prisma.sql`
      SELECT ${inputSelect}, ${cachedSelect}, p.external_id AS "externalId"
      FROM public.problem p WHERE p.external_id = ANY(${[...want.keys()]}::text[])
      ORDER BY p.id`);
  const survey = async () => {
    const rows = await readOnly(client, read);
    const todo: FormatRow[] = [];
    let wrong = 0;
    for (const row of rows) {
      const fact = classifyFact(row, version);
      if (fact.actualFormat !== want.get(row.externalId)!.actualFormat) wrong++;
      if (!matchesFact(row, fact)) todo.push(row);
    }
    return { found: rows.length, wrong, todo };
  };
  try {
    const before = await survey();
    console.log(
      JSON.stringify({
        mode: apply ? "쓰기" : "드라이런",
        listed: want.size,
        found: before.found,
        differentFormat: before.wrong,
        toFill: before.todo.length,
      }),
    );
    if (before.found !== want.size || before.wrong)
      throw new Error("명부와 다른 행이 있다");
    if (!apply) return;
    const out = path.resolve(arg("out")!);
    mkdirSync(out, { recursive: true });
    let written = 0;
    for (let i = 0; i < before.todo.length; i += CHUNK)
      written += await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`SET LOCAL lock_timeout='3s'`;
          return updateLockedRows(
            tx,
            before.todo.slice(i, i + CHUNK),
            version,
            (entry) =>
              appendFileSync(
                path.join(out, "format-before.ndjson"),
                JSON.stringify(entry) + "\n",
              ),
          );
        },
        { timeout: 60_000, maxWait: 15_000 },
      );
    const after = await survey();
    console.log(JSON.stringify({ written, left: after.todo.length }));
    if (after.todo.length) process.exitCode = 1;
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
