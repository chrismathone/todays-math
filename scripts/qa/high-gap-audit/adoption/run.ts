/**
 * 공통수학1 회복 849행의 실행기. 기본은 전부 읽기 전용이다.
 *
 *   T="node --conditions=react-server --env-file=<.env> --import tsx scripts/qa/high-gap-audit/adoption/run.ts"
 *   $T verify                                    명부만 전수 재검사 (DB 안 부름)
 *   $T check --out <폴더>                        운영과 대조 (읽기 전용 거래)
 *   ALLOW_SHARED_IMPORT=1 $T write    --out <폴더> --manifest-sha <지문> --apply [--types H1-001,…]
 *   ALLOW_SHARED_IMPORT=1 $T release  --out <폴더> --manifest-sha <지문> --apply --open-high-common1
 *   ALLOW_SHARED_IMPORT=1 $T withdraw --out <폴더> --manifest-sha <지문> --apply
 *   ALLOW_SHARED_IMPORT=1 $T revert   --out <폴더> --manifest-sha <지문> --apply
 *
 * 🔴 release 를 돌리는 순간 문제은행과 시험지 만들기에 공통수학1이 나온다. 그 두 화면은 지원 학년
 *    목록(SUPPORTED_GRADES)을 보지 않는다. 그래서 공개를 정한 뒤에만 쓰는 인자를 따로 둔다.
 * 🔴 write 는 코드의 형식 해시 · ACTUAL_FORMAT_VERSION · 운영의 판이 모두 같을 때만 돈다.
 */
import {
  appendFileSync,
  closeSync,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
} from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { Prisma, PrismaClient } from "@prisma/client";
import { ACTUAL_FORMAT_VERSION } from "../../../../src/lib/problem/actualFormat";
import { formatRuleVersion, sha256 } from "../../../db/problem-actual-format";
import {
  insertFaults,
  RECOVERY_VERSION,
  relationFaults,
  type Manifest,
} from "./manifest";
import {
  inspectType,
  releaseType,
  revertType,
  typesOf,
  withdrawType,
  writeType,
  type Before,
  type Host,
} from "./store";

const FILE = "scripts/qa/reports/high-common1-recovery/manifest.json.gz";
const COMMANDS = [
  "verify",
  "check",
  "write",
  "release",
  "withdraw",
  "revert",
] as const;

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? undefined : process.argv[i + 1];
};
const flag = (name: string) => process.argv.includes(`--${name}`);

function client() {
  const url = process.env.DIRECT_URL;
  if (!url) throw new Error("DIRECT_URL 이 없다");
  return new PrismaClient({ log: [], datasources: { db: { url } } });
}

/** 한 줄마다 디스크까지 내린다. 원장은 늘기만 하고, 끊긴 줄이 있으면 되돌리기가 멈춘다. */
function append(file: string, lines: readonly unknown[]) {
  appendFileSync(file, lines.map((l) => `${JSON.stringify(l)}\n`).join(""));
  const fd = openSync(file, "r");
  fsyncSync(fd);
  closeSync(fd);
}

async function assertFormatVersion(
  db: Pick<Prisma.TransactionClient, "$queryRaw">,
  m: Manifest,
) {
  const [live] = await db.$queryRaw<{ v: string }[]>`
    SELECT format_version AS v FROM public.bank_read_revision WHERE id = 1`;
  const seen = {
    manifest: m.formatVersion,
    constant: ACTUAL_FORMAT_VERSION,
    code: formatRuleVersion(),
    database: live?.v ?? null,
  };
  return { ok: new Set(Object.values(seen)).size === 1, ...seen };
}

async function main() {
  const command = COMMANDS.find((c) => c === process.argv[2]);
  if (!command) throw new Error(`명령: ${COMMANDS.join(" · ")}`);
  const bytes = gunzipSync(readFileSync(arg("manifest") ?? FILE));
  const manifestSha = sha256(bytes.toString("utf8"));
  const m = JSON.parse(bytes.toString("utf8")) as Manifest;
  if (m.version !== RECOVERY_VERSION) throw new Error("다른 판의 명부다");
  const all = typesOf(m);
  const types = arg("types")?.split(",") ?? all;
  const unknown = types.filter((t) => !all.includes(t));
  if (unknown.length) throw new Error(`명부에 없는 유형: ${unknown.join()}`);

  if (command === "verify") {
    const faults = relationFaults(m);
    for (const r of m.rows)
      if (r.action === "insert")
        for (const f of await insertFaults(r))
          faults.push(`${r.externalId}: ${f}`);
    console.log(
      JSON.stringify({ manifestSha, rows: m.rows.length, faults }, null, 1),
    );
    if (faults.length) process.exitCode = 1;
    return;
  }

  const out = path.resolve(arg("out") ?? "");
  if (!arg("out")) throw new Error("--out 이 필요하다");
  mkdirSync(out, { recursive: true });
  const db = client();
  try {
    if (command === "check") {
      const report = await db.$transaction(
        async (tx) => {
          await tx.$executeRawUnsafe(
            "SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY",
          );
          const format = await assertFormatVersion(tx, m);
          const conflicts: string[] = [];
          const total = { toRecover: 0, toInsert: 0, toOpen: 0 };
          for (const type of types)
            try {
              const r = await inspectType(tx, m, type);
              total.toRecover += r.toRecover;
              total.toInsert += r.toInsert;
              total.toOpen += r.toOpen;
            } catch (e) {
              conflicts.push(`${type}: ${(e as Error).message}`);
            }
          return { ...total, conflicts, format };
        },
        { timeout: 300_000, maxWait: 20_000 },
      );
      const line = { at: new Date().toISOString(), manifestSha, ...report };
      append(path.join(out, "check.ndjson"), [line]);
      console.log(JSON.stringify(line, null, 1));
      if (report.conflicts.length) process.exitCode = 1;
      return;
    }

    if (process.env.ALLOW_SHARED_IMPORT !== "1" || !flag("apply"))
      throw new Error("ALLOW_SHARED_IMPORT=1 과 --apply 가 둘 다 있어야 쓴다");
    if (arg("manifest-sha") !== manifestSha)
      throw new Error(`--manifest-sha 가 다르다 (지금 명부: ${manifestSha})`);
    if (command === "release" && !flag("open-high-common1"))
      throw new Error("공통수학1을 공개하기로 정한 뒤 --open-high-common1");
    if (command === "write" || command === "release") {
      const format = await assertFormatVersion(db, m);
      if (!format.ok)
        throw new Error(`형식 판이 다르다: ${JSON.stringify(format)}`);
    }
    const host = db as unknown as Host;
    const journal = path.join(out, "journal.ndjson");
    const ledger = path.join(out, "ledger.ndjson");
    for (const type of types) {
      append(journal, [
        { at: new Date().toISOString(), command, type, phase: "intent" },
      ]);
      let done: unknown;
      if (command === "write")
        done = await writeType(host, m, type, (rows) => append(ledger, rows));
      else if (command === "release") done = await releaseType(host, m, type);
      else if (command === "withdraw") done = await withdrawType(host, m, type);
      else {
        const kept = existsSync(ledger)
          ? readFileSync(ledger, "utf8")
              .split("\n")
              .filter(Boolean)
              .map((l) => JSON.parse(l) as Before)
          : [];
        // 끊긴 쓰기를 다시 돌리면 같은 행이 두 번 적힌다. 처음 값이 하나뿐인지 확인하고 하나만 쓴다.
        const first = new Map<string, Before>();
        for (const b of kept) {
          const seen = first.get(b.id);
          if (seen && JSON.stringify(seen) !== JSON.stringify(b))
            throw new Error(`원장에 처음 값이 둘이다: ${b.externalId}`);
          first.set(b.id, b);
        }
        done = await revertType(host, m, type, [...first.values()]);
      }
      append(journal, [
        { at: new Date().toISOString(), command, type, phase: "done", done },
      ]);
      console.log(type, command, JSON.stringify(done));
    }
  } finally {
    await db.$disconnect();
  }
}
main().catch((e: unknown) => {
  console.error((e as Error).message);
  process.exitCode = 1;
});
