/**
 * 듣기평가 연습(D-166) — 24회차를 한 번에 전사 → 맞춤한다.
 *
 * 🔴 사람(리드)만 실행 · 유료 API(whisper-1). 먼저 계획(회차마다 길이 · 값 어림 · 합)을 찍는다.
 *    합이 `--cap`(기본 $5)을 넘으면 부르지 않고 끝낸다. `--yes` 가 없으면 계획만 찍고 끝낸다.
 *    이미 받아 둔 전사(`asr/{학년}-{연도}-{회}.whisper-1.json`)가 있는 회차는 다시 부르지 않는다(값 0).
 * 🔴 운영 DB · 저장소에 아무것도 넣지 않는다 — `--work` 는 저장소 밖이어야 한다(`outPath.mts`).
 *
 *   npx tsx scripts/listening-practice/align-all.mts \
 *     [--originals /Users/bagsoseon/todays-math-data/listening-originals] \
 *     [--work /Users/bagsoseon/todays-math-data/listening-practice-work] \
 *     [--only 중1/2025-1,고3/2026-2] [--cap 5] [--parallel 3] [--yes]
 */
import { spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  capArg,
  args,
  audioSeconds,
  WHISPER_USD_PER_MINUTE,
} from "./common.mts";
import { checkedOutPath } from "./outPath.mts";

const options = args();
const originals = String(
  options.originals ?? "/Users/bagsoseon/todays-math-data/listening-originals",
);
const work = checkedOutPath(
  String(
    options.work ?? "/Users/bagsoseon/todays-math-data/listening-practice-work",
  ),
);
const cap = capArg(options.cap, 5);
const parallel = Math.max(1, Math.min(4, Number(options.parallel ?? 3)));
const only =
  typeof options.only === "string" ? new Set(options.only.split(",")) : null;
const here = path.dirname(fileURLToPath(import.meta.url));

const GRADES = ["중1", "중2", "중3", "고1", "고2", "고3"];
const rounds = GRADES.flatMap((grade) =>
  existsSync(path.join(originals, grade))
    ? readdirSync(path.join(originals, grade))
        .filter((name) => /^20\d\d-[12]$/.test(name))
        .sort()
        .map((name) => ({
          id: `${grade}/${name}`,
          dir: path.join(originals, grade, name),
          stem: `${grade}-${name}`,
        }))
    : [],
).filter((round) => !only || only.has(round.id));

const plan = rounds.map((round) => {
  const asr = path.join(work, "asr", `${round.stem}.whisper-1.json`);
  const seconds = audioSeconds(path.join(round.dir, "audio.mp3"));
  const transcribe = !existsSync(asr);
  return {
    ...round,
    asr,
    align: path.join(work, "align", `${round.stem}.final`),
    seconds: Number(seconds.toFixed(1)),
    transcribe,
    costUsdEstimate: transcribe
      ? Number(((seconds / 60) * WHISPER_USD_PER_MINUTE).toFixed(4))
      : 0,
  };
});
const total = plan.reduce((sum, row) => sum + row.costUsdEstimate, 0);
console.table(
  plan.map(({ id, seconds, transcribe, costUsdEstimate }) => ({
    id,
    seconds,
    transcribe,
    costUsdEstimate,
  })),
);
console.log(
  JSON.stringify({
    rounds: plan.length,
    calls: plan.filter((row) => row.transcribe).length,
    costUsdEstimate: Number(total.toFixed(4)),
    capUsd: cap,
    parallel,
  }),
);
if (total > cap) {
  console.error(
    `값 어림 $${total.toFixed(2)} 이 상한 $${cap} 을 넘어 부르지 않습니다.`,
  );
  process.exit(2);
}
if (options.yes !== true) {
  console.log("--yes 가 없어 부르지 않았습니다(계획만).");
  process.exit(0);
}

function run(script: string, argv: string[]): Promise<number> {
  return new Promise((resolve) => {
    const child = spawn("npx", ["tsx", path.join(here, script), ...argv], {
      stdio: ["ignore", "inherit", "inherit"],
    });
    child.on("close", (code) => resolve(code ?? 1));
  });
}

const failed: string[] = [];
const queue = [...plan];
await Promise.all(
  Array.from({ length: parallel }, async () => {
    for (let row = queue.shift(); row; row = queue.shift()) {
      if (row.transcribe) {
        const code = await run("transcribe.mts", [
          "--audio",
          path.join(row.dir, "audio.mp3"),
          "--out",
          row.asr,
          "--call",
        ]);
        if (code !== 0) {
          failed.push(`${row.id} 전사`);
          continue;
        }
      }
      const code = await run("align-round.mts", [
        "--round",
        row.dir,
        "--asr",
        row.asr,
        "--out",
        row.align,
      ]);
      if (code !== 0) failed.push(`${row.id} 맞춤`);
      console.log(`끝: ${row.id}${code === 0 ? "" : " (맞춤 실패)"}`);
    }
  }),
);
console.log(JSON.stringify({ done: plan.length - failed.length, failed }));
if (failed.length) process.exit(1);
