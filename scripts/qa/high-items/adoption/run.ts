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
 *
 * 공개한 문항을 고쳐 바꿀 때(`swap.ts`). `<옛>`은 앞서 공개한 명부의 지문이다(`published/<옛>.json.gz`).
 * 모든 swap 명령은 `--old-manifest-sha <옛> --expect <바꾸는 문항 수> --out <폴더>` 를 받고, `--batches` 를 주면
 * 그 묶음만(없으면 전체) 다룬다. 승인 표가 DB에 있으면 환경 변수와 상관없이 표로 판정한다.
 *   $T archive                                  지금 명부를 `published/`에 보관한다 (공개한 뒤 한 번)
 *   $T swap-check …                             바뀐 행 · 짝 · 운영 상태 · 승인을 읽는다(같은 문항이 둘 열려 있으면 실패)
 *   ALLOW_SHARED_IMPORT=1 $T swap-write   … --manifest-sha <새> --apply
 *   ALLOW_SHARED_IMPORT=1 $T swap-cutover … --manifest-sha <새> --apply --open-high-common1 --deployed-commit <커밋>
 *                                               묶음마다 한 거래에서 새 행을 승인하고 옛 행을 반려로(권장)
 *   ALLOW_SHARED_IMPORT=1 $T swap-release … --apply --open-high-common1        (새 행만 승인 — 거둘 때까지 둘 다 출제)
 *   ALLOW_SHARED_IMPORT=1 $T swap-withdraw … --apply --deployed-commit <커밋>   새 행이 전부 승인된 뒤 옛 행을 반려로
 *   ALLOW_SHARED_IMPORT=1 $T swap-revert   … --apply --deployed-commit <커밋> [--keep-out <수>]
 *                                               한 거래에서 옛 행을 되살리고 새 행을 반려로(운영은 --batches 로 나누어).
 *                                               되돌린 뒤 옛 것과 새 것이 모두 나오지 않게 될 문항(사람이 뺀 옛 행)의
 *                                               수를 먼저 알리고, --keep-out 으로 확인받아야 한다(그 행은 다시 열지 않는다)
 *   ALLOW_SHARED_IMPORT=1 $T swap-reset    … --apply                  되돌린 뒤 다시 바꾸려고, 이 도구가 닫은 새 행을 검수 대기로
 * `<커밋>` 은 origin/main 에 들어 있어야 한다(도구가 git 으로 본다). 운영이 그 커밋을 내는지는 배포 상태로 따로 본다.
 * 교체한 뒤의 일반 write · release 에는 늘 `--swap-out <교체 원장 폴더>` 를 준다 — 교체가 다룬 옛 행(잠긴 채 남은 것)을
 * 지나가고, 옛 행을 사람이 빼서 열지 않은 새 행(`held`)은 release 가 열지 않는다. 주지 않으면 교체가 다룬 문항에서 멈춘다.
 * 원장의 줄은 거래마다 작업 번호를 갖고, 거래가 끝나면 «끝남» 줄을 적는다. 끝남이 없는 줄은 DB 와 견주어 정한다.
 * 바꾸는 명령은 정한 것(끝남 · 되돌아감)도 원장에 적는다. 섞였으면 아무것도 바꾸지 않고 멈춘다.
 * `<커밋>` 은 운영에 배포된 커밋이다. 그 커밋의 OPEN_MANIFESTS 에 새 지문이 있는지 git 으로 본다.
 * 🔴 원장(`swap.ndjson`)이 되돌리기의 근거다. 모든 swap 명령에 늘 같은 --out 폴더를 준다.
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
import type { SwapLine } from "./swap";

const COMMANDS = [
  "verify",
  "check",
  "write",
  "release",
  "withdraw",
  "revert",
  "archive",
  "swap-check",
  "swap-write",
  "swap-release",
  "swap-withdraw",
  "swap-cutover",
  "swap-revert",
  "swap-reset",
] as const;
const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? undefined : process.argv[i + 1];
};
const flag = (name: string) => process.argv.includes(`--${name}`);
/** 교체 원장(`swap.ndjson`)을 읽는다. 없으면 빈 목록. 끊긴 줄이 있으면 멈춘다. */
function readSwapLines(file: string): SwapLine[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l, i) => {
      try {
        return JSON.parse(l) as SwapLine;
      } catch {
        throw new Error(`원장 ${i + 1}번 줄이 끊겼다 — DB는 그대로다. 그 줄을 지우고 다시 돌린다`);
      }
    });
}
/**
 * 공개를 허락하는 표지. 공통수학1(공개한 판 · `x1`)은 `--open-high-common1`, 그 뒤 과목은 그 과목의 판 이름으로
 * (`--edition common2` → `--open-high-common2`) — 한 과목을 연다는 허락이 다른 과목을 열지 않는다.
 */
const OPEN = ((e) => (e && e !== "x1" ? `open-high-${e}` : "open-high-common1"))(
  arg("edition"),
);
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
  if (command !== "verify" && command !== "archive") {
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
  const published = await import("./published");
  if (command === "archive") {
    if (arg("edition")) throw new Error("공개한 판의 명부만 보관한다");
    console.log(JSON.stringify({ archived: published.archivePublished(json) }));
    return;
  }
  if (command.startsWith("swap-")) {
    await swap(command, json, m, manifestSha);
    return;
  }
  // 고쳐 바꾸는 문항의 옛 행(보관한 명부와 지금 명부의 짝). 일반 명령은 그 짝의 옛 행이 아직 승인돼 있으면
  // 새 행을 넣거나 열지 않고(`assertNotReplacing`), 겹침 검사는 그 짝의 옛 행에만 예외를 준다.
  const { replacementsAgainst } = await import("./swap");
  const { retired, olds } = arg("edition")
    ? { retired: new Map<string, string>(), olds: new Map<string, string[]>() }
    : replacementsAgainst(
        json,
        published.publishedShas().map(published.readPublished),
      );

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
        store.inspect(tx, m, batches, contents, retired),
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
  if (command === "release" && !flag(OPEN))
    throw new Error(`공개하기로 정한 뒤 --${OPEN}`);
  const { db } = await import("@/lib/db");
  const host = db as unknown as Host;
  const journal = path.join(out, "journal.ndjson");
  const ledger = path.join(out, "ledger.ndjson");
  // 교체 원장(`--swap-out`): 교체가 다룬 옛 행은 지나가고, 사람이 뺀 옛 행의 새 행(`held`)은 열지 않는다.
  const swapLines = arg("swap-out")
    ? readSwapLines(path.join(path.resolve(arg("swap-out")!), "swap.ndjson"))
    : [];
  const { lastLines } = await import("./swap");
  // 원장을 받지 않으면(`undefined`) 교체가 다룬 문항을 만날 때 멈춘다(`assertNotReplacing`).
  const recorded = arg("swap-out")
    ? new Set(
        swapLines
          .filter((l) => l.kind === "withdrawn" || l.kind === "out" || l.kind === "reopened")
          .map((l) => l.externalId),
      )
    : undefined;
  const held = new Set(
    [...lastLines(swapLines).values()].filter((l) => l.kind === "held").map((l) => l.externalId),
  );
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
          ? await store.writeBatch(
              host,
              m,
              b,
              items,
              (rows) => append(ledger, rows),
              retired,
              olds.get(b.key) ?? [],
              recorded,
            )
          : command === "release"
            ? await store.releaseBatch(
                host,
                m,
                { ...b, rows: b.rows.filter((r) => !held.has(r.externalId)) },
                undefined,
                retired,
                olds.get(b.key) ?? [],
                recorded,
              )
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
/** 공개한 문항을 고쳐 바꾸는 명령(`swap.ts`) */
async function swap(
  command: string,
  json: string,
  m: ItemManifest,
  manifestSha: string,
) {
  if (arg("edition")) throw new Error("공개한 판의 명부만 바꾼다");
  const oldSha = arg("old-manifest-sha");
  if (!oldSha) throw new Error("--old-manifest-sha 가 필요하다");
  const expected = Number(arg("expect"));
  if (!Number.isInteger(expected) || expected <= 0)
    throw new Error("--expect <바꾸는 문항 수> 가 필요하다(보고서의 수)");
  const { readPublished } = await import("./published");
  const { replayBatch } = await import("./manifest");
  const tool = await import("./swap");
  const full = tool.diffManifests(readPublished(oldSha), json);
  tool.assertExpected(full, expected);
  // `--batches` 를 주면 그 묶음만, 없으면 바뀐 묶음 전체.
  const plan = tool.only(full, arg("batches")?.split(","));
  const summary = {
    oldSha,
    newSha: manifestSha,
    kept: plan.kept,
    scope: arg("batches") ? plan.batches.map((s) => s.key) : "전체",
    added: plan.batches.reduce((n, s) => n + s.added.length, 0),
    retired: plan.batches.reduce((n, s) => n + s.retired.length, 0),
    batches: plan.batches.map((s) => s.key),
    fresh: plan.fresh,
  };
  if (!arg("out")) throw new Error("--out 이 필요하다");
  const out = path.resolve(arg("out")!);
  mkdirSync(out, { recursive: true });
  const ledger = path.join(out, "swap.ndjson");
  const journal = path.join(out, "journal.ndjson");
  const at = () => new Date().toISOString();
  const past = () => readSwapLines(ledger);

  if (command === "swap-check") {
    const client = new PrismaClient({ log: [] });
    try {
      const state = await readOnly(client, (tx) => tool.swapState(tx, plan, past()));
      const line = { at: at(), command, ...summary, state };
      append(path.join(out, "check.ndjson"), [line]);
      console.log(JSON.stringify(line, null, 1));
      // 같은 문항의 옛 판과 새 판이 함께 출제 중이거나, 지문이 다른 행이 있다.
      // 둘 다 나오지 않는 문항은 원장이 무엇이라 하든 늘 수와 외부 ID 로 알린다. 사람이 뺀 근거가 있는 것은 따로 센다.
      const dead = state.batches.flatMap((b) => b.dead);
      const kept = state.batches.flatMap((b) => b.keptOut);
      if (dead.length)
        console.log(
          `옛 것과 새 것이 모두 출제되지 않는 문항 ${dead.length}개(사람이 뺀 근거가 있는 것 ${kept.length}개 · 없는 것 ${dead.length - kept.length}개): ${dead.join(" ")}`,
        );
      if (state.unsettled.length) console.log(`끝났는지 모르는 작업: ${state.unsettled.join(", ")}`);
      // 같은 문항의 옛 판과 새 판이 함께 출제 중이거나, 근거 없이 둘 다 빠졌거나, 지문이 다른 행이 있다.
      if (
        state.unsettled.length ||
        state.batches.some(
          (b) => b.bothLive || b.bothDead || b.added.changed || b.retired.changed,
        )
      )
        process.exitCode = 1;
    } finally {
      await client.$disconnect();
    }
    return;
  }
  if (process.env.ALLOW_SHARED_IMPORT !== "1" || !flag("apply"))
    throw new Error("ALLOW_SHARED_IMPORT=1 과 --apply 가 둘 다 있어야 쓴다");
  if (arg("manifest-sha") !== manifestSha)
    throw new Error(`--manifest-sha 가 다르다 (지금 명부: ${manifestSha})`);
  if (
    (command === "swap-release" || command === "swap-cutover") &&
    !flag("open-high-common1")
  )
    throw new Error("공개하기로 정한 뒤 --open-high-common1");
  if ((command === "swap-revert" || command === "swap-reset") && !existsSync(ledger))
    throw new Error("이 폴더에 원장이 없다");
  // 거두기 · 되돌리기는 운영에 배포된 커밋을 받아 그 커밋의 OPEN_MANIFESTS(또는 목록)로 본다.
  const needsDeploy = ["swap-withdraw", "swap-cutover", "swap-revert"].includes(command);
  const commit = arg("deployed-commit");
  if (needsDeploy && !commit)
    throw new Error("--deployed-commit <운영에 배포된 커밋> 이 필요하다");
  const deployed = needsDeploy ? tool.deployedAt(commit!) : null;
  const write = (lines: readonly SwapLine[]) => append(ledger, lines);
  const { db } = await import("@/lib/db");
  const host = db as unknown as Host;
  append(journal, [
    { at: at(), command, phase: "intent", ...summary, deployed: deployed?.commit ?? null },
  ]);
  try {
    let done: unknown;
    if (command === "swap-withdraw")
      done = await tool.swapWithdraw(host, m, plan, write, past(), deployed!);
    else if (command === "swap-cutover")
      done = await tool.swapCutover(host, m, plan, write, past(), deployed!);
    else if (command === "swap-revert")
      done = await tool.swapRevert(host, plan, write, past(), deployed!, {
        keepOut: Number(arg("keep-out") ?? 0),
      });
    else if (command === "swap-reset")
      done = await tool.swapReset(host, plan, write, past());
    else if (command === "swap-release")
      done = await tool.swapRelease(host, m, plan, past());
    else {
      const each: unknown[] = [];
      for (const s of plan.batches) {
        // 다시 만들기는 거래 밖에서 끝낸다.
        const items = await replayBatch(s.next);
        const r = await tool.swapWrite(host, m, plan, s, items, write, past());
        append(journal, [{ at: at(), command, batch: s.key, phase: "done", r }]);
        console.log(s.key, command, JSON.stringify(r));
        each.push({ batch: s.key, ...r });
      }
      done = each;
    }
    append(journal, [{ at: at(), command, phase: "done", done }]);
    console.log(command, JSON.stringify(done));
    if (command === "swap-cutover" || command === "swap-withdraw") {
      const list = done as import("./swap").SwitchDone[];
      const elsewhere = list.reduce((n, d) => n + d.elsewhere, 0);
      const held = list.flatMap((d) => d.held);
      // 다른 폴더의 원장으로 이미 바꾼 짝. 되돌리기는 그 폴더로 한다.
      if (elsewhere)
        console.log(`이미 바뀜 ${elsewhere}개 — 이 폴더의 원장에는 적지 않았다. 되돌리기는 처음 바꾼 폴더(--out)로 한다`);
      // 옛 행을 사람이 빼서 새 행을 열지 않았다. 사람이 읽고 정한다.
      if (held.length) console.log(`검수 대기로 둔 새 행 ${held.length}개: ${held.join(" ")}`);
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
