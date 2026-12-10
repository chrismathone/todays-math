/**
 * 듣기평가 연습(D-166) — 맞춤이 안 된 구간만 짧게 잘라 다시 전사하고, 그 낱말을 끼워 다시 맞춘다.
 *
 * 왜: 회차 전체를 한 번에 전사하면 whisper 가 한국어 안내를 영어로 옮긴 뒤 같은 문장을 수백 초 되풀이하며 대화를
 * 덮는다(2026-12-11 — 고3 2026-2 는 1 ~ 14번이 통째로). 회차를 다시 부르지 않고 그 구간만 90초 이하 조각으로.
 * 구간 고르기 · 나누기 · 끼우기는 `src/lib/english/listening/asrRepair.ts`(시험).
 *
 * 🔴 사람(리드)만 실행 · 유료 API. 계획(회차마다 조각 수 · 초 · 값 어림 · 합)을 먼저 찍는다. 합이 `--cap`(기본 $2)을
 *    넘으면 부르지 않는다. `--yes` 가 없으면 계획만 찍는다.
 * 🔴 `--work` 는 저장소 밖이어야 한다(`outPath.mts`). 원본 전사 · 맞춤은 덮지 않는다 — `{stem}.whisper-1.repaired.json`
 *    · `align/{stem}.repaired/` 에 새로 쓴다. `--from repaired` 면 고친 것을 한 번 더 고친다.
 *
 * 두 번째 고침은 조각을 짧게(`--min-ms 6000 --max-ms 20000`) — 남는 자리는 «한국어 안내를 영어로 옮긴 뒤 대화를
 * 건너뛴» 곳이라, 쉼에서 잘라 안내와 대화를 다른 조각으로 떼어 부른다.
 *
 *   npx tsx scripts/listening-practice/repair-asr.mts [--only 고3/2026-2] [--cap 2] [--parallel 3] [--from repaired]
 *     [--min-ms 30000] [--max-ms 90000] [--yes]
 */
import { spawn, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  args,
  cutClip,
  MAIN_ENV,
  readEnvKey,
  whisper,
  WHISPER_USD_PER_MINUTE,
} from "./common.mts";
import { checkedOutPath } from "./outPath.mts";

type RepairModule = typeof import("@/lib/english/listening/asrRepair");
const repairModule =
  (await import("@/lib/english/listening/asrRepair")) as RepairModule & {
    default?: RepairModule;
  };
const { repairSpans, splitAtSilences, mergeRepairedWords, looksLooped } =
  repairModule.default ?? repairModule;

const options = args();
const originals = String(
  options.originals ?? "/Users/bagsoseon/todays-math-data/listening-originals",
);
const work = checkedOutPath(
  String(
    options.work ?? "/Users/bagsoseon/todays-math-data/listening-practice-work",
  ),
);
const cap = Number(options.cap ?? 2);
const parallel = Math.max(1, Math.min(4, Number(options.parallel ?? 3)));
const pieceMs = {
  minMs: Number(options["min-ms"] ?? 30_000),
  maxMs: Number(options["max-ms"] ?? 90_000),
};
const fromRepaired = options.from === "repaired";
const only =
  typeof options.only === "string" ? new Set(options.only.split(",")) : null;
const here = path.dirname(fileURLToPath(import.meta.url));

interface AsrFile {
  seconds: number;
  calls: number;
  words: Array<{ text: string; startMs: number; endMs: number }>;
  repairs?: unknown[];
  [key: string]: unknown;
}
interface AlignQuestion {
  number: number;
  shared: { from: number; to: number } | null;
  sentences: Array<{
    startMs: number;
    endMs: number;
    status: "aligned" | "review" | "unaligned";
    usableSpan?: boolean;
  }>;
}

/** ffmpeg silencedetect — 0.35초 넘게 -35dB 아래인 자리(기록은 stderr 로 나온다). */
function silenceSpans(audio: string) {
  const log = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-i",
      audio,
      "-af",
      "silencedetect=noise=-35dB:d=0.35",
      "-f",
      "null",
      "-",
    ],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  ).stderr;
  const spans: Array<{ startMs: number; endMs: number }> = [];
  let start: number | null = null;
  for (const line of (log ?? "").split("\n")) {
    const s = line.match(/silence_start: ([\d.]+)/);
    if (s) start = Math.round(Number(s[1]) * 1000);
    const e = line.match(/silence_end: ([\d.]+)/);
    if (e && start !== null) {
      spans.push({ startMs: start, endMs: Math.round(Number(e[1]) * 1000) });
      start = null;
    }
  }
  return spans;
}

const rounds = ["중1", "중2", "중3", "고1", "고2", "고3"]
  .flatMap((grade) =>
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
  )
  .filter((round) => !only || only.has(round.id));

const plan = rounds.flatMap((round) => {
  const suffix = fromRepaired ? ".repaired" : ".final";
  const asrPath = path.join(
    work,
    "asr",
    `${round.stem}.whisper-1${fromRepaired ? ".repaired" : ""}.json`,
  );
  const alignPath = path.join(
    work,
    "align",
    `${round.stem}${suffix}`,
    "questions.json",
  );
  if (!existsSync(asrPath) || !existsSync(alignPath)) return [];
  const asr = JSON.parse(readFileSync(asrPath, "utf8")) as AsrFile;
  const questions = JSON.parse(
    readFileSync(alignPath, "utf8"),
  ) as AlignQuestion[];
  const sentences = questions
    .filter((q) => !q.shared || q.shared.from === q.number)
    .flatMap((q) => q.sentences)
    .sort((a, b) => a.startMs - b.startMs);
  const durationMs = Math.round(asr.seconds * 1000);
  const spans = repairSpans(sentences, durationMs);
  if (!spans.length) return [];
  const audio = path.join(round.dir, "audio.mp3");
  const quiet = silenceSpans(audio);
  const pieces = spans.flatMap((span) => splitAtSilences(span, quiet, pieceMs));
  const seconds = pieces.reduce((n, p) => n + (p.endMs - p.startMs), 0) / 1000;
  return [
    {
      ...round,
      audio,
      asr,
      asrPath,
      pieces,
      seconds,
      costUsdEstimate: Number(
        ((seconds / 60) * WHISPER_USD_PER_MINUTE).toFixed(4),
      ),
    },
  ];
});
const total = plan.reduce((n, row) => n + row.costUsdEstimate, 0);
console.table(
  plan.map(({ id, pieces, seconds, costUsdEstimate }) => ({
    id,
    pieces: pieces.length,
    seconds: Number(seconds.toFixed(1)),
    costUsdEstimate,
  })),
);
console.log(
  JSON.stringify({
    rounds: plan.length,
    calls: plan.reduce((n, row) => n + row.pieces.length, 0),
    seconds: Number(plan.reduce((n, row) => n + row.seconds, 0).toFixed(1)),
    costUsdEstimate: Number(total.toFixed(4)),
    capUsd: cap,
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

const key = readEnvKey("OPENAI_API_KEY", String(options.env ?? MAIN_ENV));
const scratch = mkdtempSync(path.join(os.tmpdir(), "listening-repair-"));
const failed: string[] = [];
try {
  const jobs = plan.flatMap((row) =>
    row.pieces.map((piece, index) => ({ row, piece, index })),
  );
  const results = new Map<
    string,
    Array<{
      startMs: number;
      endMs: number;
      calls: number;
      elapsedMs: number;
      looped: boolean;
      words: Array<{ text: string; startMs: number; endMs: number }>;
    }>
  >();
  const queue = [...jobs];
  await Promise.all(
    Array.from({ length: parallel }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        const clip = path.join(scratch, `${job.row.stem}-${job.index}.mp3`);
        cutClip(job.row.audio, job.piece.startMs, job.piece.endMs, clip);
        try {
          const { response, elapsedMs, calls } = await whisper(clip, {
            key,
            words: true,
          });
          const list = results.get(job.row.stem) ?? [];
          list.push({
            ...job.piece,
            calls,
            elapsedMs,
            looped: looksLooped(response.text),
            words: (response.words ?? []).map((w) => ({
              text: w.word,
              startMs: job.piece.startMs + Math.round(w.start * 1000),
              endMs: job.piece.startMs + Math.round(w.end * 1000),
            })),
          });
          results.set(job.row.stem, list);
        } catch (error) {
          failed.push(
            `${job.row.id} 조각 ${job.index}: ${(error as Error).message.slice(0, 120)}`,
          );
        }
      }
    }),
  );
  for (const row of plan) {
    const repairs = (results.get(row.stem) ?? []).sort(
      (a, b) => a.startMs - b.startMs,
    );
    if (!repairs.length) continue;
    const out = path.join(work, "asr", `${row.stem}.whisper-1.repaired.json`);
    writeFileSync(
      out,
      JSON.stringify(
        {
          ...row.asr,
          repairedAt: new Date().toISOString(),
          calls: row.asr.calls + repairs.reduce((n, r) => n + r.calls, 0),
          repairs: [
            ...((row.asr.repairs as unknown[]) ?? []),
            ...repairs.map(({ words, ...rest }) => ({
              ...rest,
              words: words.length,
            })),
          ],
          words: mergeRepairedWords(row.asr.words, repairs),
        },
        null,
        1,
      ),
    );
    const code = await new Promise<number>((resolve) => {
      const child = spawn(
        "npx",
        [
          "tsx",
          path.join(here, "align-round.mts"),
          "--round",
          row.dir,
          "--asr",
          out,
          "--out",
          path.join(work, "align", `${row.stem}.repaired`),
        ],
        { stdio: ["ignore", "ignore", "inherit"] },
      );
      child.on("close", (c) => resolve(c ?? 1));
    });
    if (code !== 0) failed.push(`${row.id} 맞춤`);
    console.log(
      `끝: ${row.id} · 조각 ${repairs.length} · 되풀이 ${repairs.filter((r) => r.looped).length}`,
    );
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
console.log(JSON.stringify({ failed }));
if (failed.length) process.exit(1);
