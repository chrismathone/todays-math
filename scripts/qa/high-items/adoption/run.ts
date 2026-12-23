/**
 * 공통수학1 원작 채택 명부의 실행기. 기본은 전부 읽기 전용이다.
 *
 *   T="npx tsx --conditions=react-server --env-file=<.env> scripts/qa/high-items/adoption/run.ts"
 *   $T verify                                  모든 문항을 다시 만들어 명부와 견준다 (DB 안 부름)
 *   모든 명령에 `--edition x1`을 붙이면 확장 판의 명부(`EXPANSION.path`)를 다룬다.
 *   $T check --out <폴더>                      운영과 대조 (읽기 전용 거래)
 *   ALLOW_SHARED_IMPORT=1 $T write    --out <폴더> --manifest-sha <지문> --apply [--batches HC10101/객관식,…]
 *   ALLOW_SHARED_IMPORT=1 $T release  --out <폴더> --manifest-sha <지문> --apply --open-high-common1
 *   ALLOW_SHARED_IMPORT=1 $T withdraw --out <폴더> --manifest-sha <지문> --apply
 *   ALLOW_SHARED_IMPORT=1 $T revert   --out <폴더> --manifest-sha <지문> --apply
 *
 * 차례: write(검수 대기) → `entries.ts --write`로 만든 목록을 배포 → release → 범위별 수량 다시 세기.
 * 🔴 원장(`ledger.ndjson`)은 되돌릴 때 필요하다. 네 명령에 늘 같은 --out 폴더를 준다.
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
import { PrismaClient } from "@prisma/client";
import { readOnly, safeCode, sha256 } from "../../../db/problem-actual-format";
import type { Absent, Host } from "./store";
import type { ItemManifest } from "./manifest";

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
/** 한 줄마다 디스크까지 내린다. */
function append(file: string, lines: readonly unknown[]) {
  appendFileSync(file, lines.map((l) => `${JSON.stringify(l)}\n`).join(""));
  const fd = openSync(file, "r");
  fsyncSync(fd);
  closeSync(fd);
}

async function main() {
  const command = COMMANDS.find((c) => c === process.argv[2]);
  if (!command) throw new Error(`명령: ${COMMANDS.join(" · ")}`);
  // 제품의 저장 함수가 쓰는 연결도 이 도구의 연결과 같은 곳을 본다. 모듈을 부르기 전에 정한다.
  if (command !== "verify") {
    if (!process.env.DIRECT_URL) throw new Error("DIRECT_URL 이 없다");
    process.env.DATABASE_URL = process.env.DIRECT_URL;
  }
  const { manifestPath, manifestFaults, replayBatch } =
    await import("./manifest");
  // `--edition x1`은 확장 판의 명부. 없으면 공개한 판이다.
  const json = gunzipSync(
    readFileSync(manifestPath(arg("edition"))),
  ).toString("utf8");
  const manifestSha = sha256(json);
  const m = JSON.parse(json) as ItemManifest;
  const faults = manifestFaults(m);
  if (faults.length) throw new Error(faults.join("\n"));
  const wanted = arg("batches")?.split(",");
  const batches = m.batches.filter((b) => !wanted || wanted.includes(b.key));
  if (wanted && batches.length !== wanted.length)
    throw new Error("명부에 없는 묶음이 있다");

  const contents = new Map<string, string>();
  if (command === "verify" || command === "check") {
    for (const b of batches)
      for (const item of await replayBatch(b))
        contents.set(item.externalId, item.content);
    if (command === "verify") {
      console.log(
        JSON.stringify({
          manifestSha,
          batches: batches.length,
          replayed: contents.size,
        }),
      );
      return;
    }
  }
  if (!arg("out")) throw new Error("--out 이 필요하다");
  const out = path.resolve(arg("out")!);
  mkdirSync(out, { recursive: true });
  const store = await import("./store");

  if (command === "check") {
    const client = new PrismaClient({ log: [] });
    try {
      const report = await readOnly(client, (tx) =>
        store.inspect(tx, m, batches, contents),
      );
      const line = { at: new Date().toISOString(), manifestSha, ...report };
      append(path.join(out, "check.ndjson"), [line]);
      console.log(JSON.stringify(line, null, 1));
      if (report.conflicts.length || !report.format.ok) process.exitCode = 1;
    } finally {
      await client.$disconnect();
    }
    return;
  }

  if (process.env.ALLOW_SHARED_IMPORT !== "1" || !flag("apply"))
    throw new Error("ALLOW_SHARED_IMPORT=1 과 --apply 가 둘 다 있어야 쓴다");
  if (arg("manifest-sha") !== manifestSha)
    throw new Error(`--manifest-sha 가 다르다 (지금 명부: ${manifestSha})`);
  if (command === "release" && !flag("open-high-common1"))
    throw new Error("공개하기로 정한 뒤 --open-high-common1");
  const { db } = await import("@/lib/db");
  const host = db as unknown as Host;
  const journal = path.join(out, "journal.ndjson");
  const ledger = path.join(out, "ledger.ndjson");
  if (command === "revert" && !existsSync(ledger))
    throw new Error("이 폴더에 원장이 없다");
  try {
    for (const b of batches) {
      const at = () => new Date().toISOString();
      // 다시 만들기는 거래 밖에서 끝낸다.
      const items = command === "write" ? await replayBatch(b) : [];
      append(journal, [{ at: at(), command, batch: b.key, phase: "intent" }]);
      const done =
        command === "write"
          ? await store.writeBatch(host, m, b, items, (rows) =>
              append(ledger, rows),
            )
          : command === "release"
            ? await store.releaseBatch(host, m, b)
            : command === "withdraw"
              ? await store.withdrawBatch(host, b)
              : await store.revertBatch(
                  host,
                  b,
                  readFileSync(ledger, "utf8")
                    .split("\n")
                    .filter(Boolean)
                    .map((l) => JSON.parse(l) as Absent),
                );
      append(journal, [
        { at: at(), command, batch: b.key, phase: "done", done },
      ]);
      console.log(b.key, command, JSON.stringify(done));
    }
  } finally {
    await db.$disconnect();
  }
}
main().catch((e: unknown) => {
  // Prisma 오류의 문장에는 접속 정보나 문항 글이 섞일 수 있다.
  const own = e instanceof Error && !("clientVersion" in e);
  console.error(own ? (e as Error).message : safeCode(e));
  process.exitCode = 1;
});
