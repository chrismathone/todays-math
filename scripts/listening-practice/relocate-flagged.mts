/**
 * 듣기평가 연습(D-166) — 사람 확인 문장(긴 틈 · review · unaligned)을 새 근거로만 옮긴다(`originalRelocate.ts`).
 *
 * 회차마다: 확인 문장 묶음의 앞 닻 끝 ~ 뒤 닻 시작에서 쉼(`silencedetect`)을 뺀 말소리 구간만 짧게 다시 전사하고, 그
 * 낱말로 지금 맞춤 기준 그대로 다시 맞춰 «aligned» 일 때만 옮긴다. 옮긴 것은 고침 파일
 * `{work}/overrides/{학년-연도-회}.json` 의 `sentences` 로 낸다(`by: "relocate-flagged"` — 다리가 먹는다 · 다시 만들어도
 * 남는다). 사람이 쓴 고침은 그대로 두고, 그 문장은 옮기지 않는다. 옮긴 뒤 새로 드러난 확인 문장은 받아 둔 전사로만 다시
 * 맞춘다(세 회까지 — 새로 부르지 않는다).
 *
 * - 새 전사는 `asr/{…}.relocate.json` 에 받아 두고, 이미 받은 구간은 다시 부르지 않는다.
 * - 회차마다 무엇을 했는지(옮기기 전후 구간 · 까닭)는 `relocate/{…}.json`.
 *
 * 🔴 사람(리드)만 실행 · 유료 API. 계획을 먼저 찍고 합이 `--cap`(기본 $0.5)을 넘으면 부르지 않는다. 부를 구간이 있는데
 *    `--yes` 가 없으면 계획만. 🔴 `--work` 는 저장소 밖이어야 한다(`outPath.mts`). 맞춤 결과(`.repaired` · `.final`)는 덮지 않는다.
 *
 *   npx tsx scripts/listening-practice/relocate-flagged.mts [--only 고1/2025-1] [--cap 0.5] [--parallel 3] [--yes]
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  capArg,
  args,
  cutClip,
  MAIN_ENV,
  readEnvKey,
  silenceSpans,
  whisper,
  WHISPER_USD_PER_MINUTE,
} from "./common.mts";
import { checkedOutPath } from "./outPath.mts";

type RelocateModule = typeof import("@/lib/english/listening/originalRelocate");
type SetModule = typeof import("@/lib/english/listening/originalSet");
const relocateModule =
  (await import("@/lib/english/listening/originalRelocate")) as RelocateModule & {
    default?: RelocateModule;
  };
const setModule =
  (await import("@/lib/english/listening/originalSet")) as SetModule & {
    default?: SetModule;
  };
const {
  relocationRuns,
  speechSpans,
  relocateRun,
  relocationOverrides,
  uncoveredSpans,
} = relocateModule.default ?? relocateModule;
const { applySentenceOverrides } = setModule.default ?? setModule;
type Outcome =
  import("@/lib/english/listening/originalRelocate").RelocationOutcome;
type Question =
  import("@/lib/english/listening/originalSet").OriginalAlignedQuestion;
type Overrides =
  import("@/lib/english/listening/originalSet").OriginalOverrides;
type SentenceOverride =
  import("@/lib/english/listening/originalSet").OriginalSentenceOverride;
interface Word {
  text: string;
  startMs: number;
  endMs: number;
}
interface Span {
  startMs: number;
  endMs: number;
}
interface Saved {
  spans: Array<Span & { words: Word[] }>;
  calls?: number;
}

const TOOL = "relocate-flagged";
const PASSES = 3;
const options = args();
const originals = String(
  options.originals ?? "/Users/bagsoseon/todays-math-data/listening-originals",
);
const work = checkedOutPath(
  String(
    options.work ?? "/Users/bagsoseon/todays-math-data/listening-practice-work",
  ),
);
const cap = capArg(options.cap, 0.5);
const parallel = Math.max(1, Math.min(4, Number(options.parallel ?? 3)));
const only =
  typeof options.only === "string" ? new Set(options.only.split(",")) : null;
const today = new Date().toISOString().slice(0, 10);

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

const readJson = <T,>(file: string, fallback: T): T =>
  existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : fallback;

/**
 * 옮기기를 세 회까지 돌린다 — 받아 둔 전사로 덮이지 않는 묶음은 «not_transcribed» 로 두고 그 구간을 `need` 로 낸다.
 * 계획은 이것으로 부를 구간을 세고, 부른 뒤 다시 돌린다. 앞 회의 옮김으로 드러난 묶음이 새 구간을 바라면 다음
 * 실행의 계획에 나온다(부를 구간이 0 이 될 때까지 돌린다).
 */
function runPasses(
  row: {
    questions: Question[];
    human: SentenceOverride[];
    durationMs: number;
    quiet: Span[];
    oldWords: Word[];
  },
  saved: Saved,
) {
  const newWords = saved.spans.flatMap((s) => s.words);
  const tool: SentenceOverride[] = [];
  const log: Array<Outcome & { pass: number }> = [];
  const need: Span[] = [];
  const tried = new Set<string>();
  for (let pass = 1; pass <= PASSES; pass += 1) {
    const current = applySentenceOverrides(row.questions, [
      ...row.human,
      ...tool,
    ]).questions;
    // 한 문장은 한 번만 해 본다 — 앞 회에 남긴 문장은 뒤 회에서도 근거가 같다.
    const runs = relocationRuns(current, row.durationMs).filter((run) =>
      run.flagged.some((f) => !tried.has(`${f.number}:${f.index}`)),
    );
    if (!runs.length) break;
    const outcomes = runs.flatMap((run): Outcome[] => {
      for (const f of run.flagged) tried.add(`${f.number}:${f.index}`);
      const missing = uncoveredSpans(
        speechSpans(run.gap, row.quiet),
        saved.spans,
      );
      need.push(...missing);
      return missing.length
        ? run.flagged.map((f) => ({
            number: f.number,
            index: f.index,
            reasons: f.reasons,
            outcome: "kept",
            why: "not_transcribed",
            before: { startMs: f.startMs, endMs: f.endMs, status: f.status },
          }))
        : relocateRun(run, row.oldWords, newWords);
    });
    log.push(...outcomes.map((o) => ({ ...o, pass })));
    const found = relocationOverrides(current, outcomes, {
      by: TOOL,
      at: today,
    });
    if (!found.length) break;
    tool.push(...found);
  }
  return { tool, log, need };
}

const plan = rounds.flatMap((round) => {
  const alignDir = ["repaired", "final"]
    .map((s) => path.join(work, "align", `${round.stem}.${s}`))
    .find((d) => existsSync(path.join(d, "questions.json")));
  const asrPath = [".repaired", ""]
    .map((s) => path.join(work, "asr", `${round.stem}.whisper-1${s}.json`))
    .find((p) => existsSync(p));
  if (!alignDir || !asrPath) return [];
  const questions = readJson<Question[]>(
    path.join(alignDir, "questions.json"),
    [],
  );
  const asr = readJson<{ seconds: number; words: Word[] }>(asrPath, {
    seconds: 0,
    words: [],
  });
  const durationMs = Math.round(asr.seconds * 1000);
  const overridesPath = path.join(work, "overrides", `${round.stem}.json`);
  const overrides = readJson<Overrides>(overridesPath, {});
  const human = (overrides.sentences ?? []).filter((o) => o.by !== TOOL);
  const base = applySentenceOverrides(questions, human).questions;
  const runs = relocationRuns(base, durationMs);
  if (!runs.length) return [];
  const audio = path.join(round.dir, "audio.mp3");
  const quiet = silenceSpans(audio);
  const savedPath = path.join(work, "asr", `${round.stem}.relocate.json`);
  const saved = readJson<Saved>(savedPath, { spans: [] });
  const need = runPasses(
    { questions, human, durationMs, quiet, oldWords: asr.words },
    saved,
  ).need;
  const seconds = need.reduce((n, s) => n + (s.endMs - s.startMs), 0) / 1000;
  return [
    {
      ...round,
      audio,
      questions,
      oldWords: asr.words,
      durationMs,
      overridesPath,
      overrides,
      human,
      runs,
      quiet,
      savedPath,
      saved,
      need,
      seconds,
      costUsdEstimate: Number(
        ((seconds / 60) * WHISPER_USD_PER_MINUTE).toFixed(4),
      ),
    },
  ];
});
const total = plan.reduce((n, row) => n + row.costUsdEstimate, 0);
const calls = plan.reduce((n, row) => n + row.need.length, 0);
console.table(
  plan.map(({ id, runs, need, seconds, costUsdEstimate }) => ({
    id,
    runs: runs.length,
    flagged: runs.reduce((n, r) => n + r.flagged.length, 0),
    calls: need.length,
    seconds: Number(seconds.toFixed(1)),
    costUsdEstimate,
  })),
);
console.log(
  JSON.stringify({
    rounds: plan.length,
    flagged: plan.reduce(
      (n, row) => n + row.runs.reduce((m, r) => m + r.flagged.length, 0),
      0,
    ),
    calls,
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
if (calls && options.yes !== true) {
  console.log("--yes 가 없어 부르지 않았습니다(계획만).");
  process.exit(0);
}

/** 받아 두지 않은 말소리 구간만 전사해 받아 둔 것에 더한다. */
async function transcribe(row: (typeof plan)[number], key: string | null) {
  const failed: string[] = [];
  if (!row.need.length) return { saved: row.saved, failed };
  const scratch = mkdtempSync(path.join(os.tmpdir(), "listening-relocate-"));
  const done: Saved["spans"] = [];
  let made = 0;
  try {
    const queue = row.need.map((span, k) => ({ span, k }));
    await Promise.all(
      Array.from({ length: parallel }, async () => {
        for (let job = queue.shift(); job; job = queue.shift()) {
          const clip = path.join(scratch, `${job.k}.mp3`);
          cutClip(row.audio, job.span.startMs, job.span.endMs, clip);
          try {
            const result = await whisper(clip, { key: key!, words: true });
            made += result.calls;
            done.push({
              ...job.span,
              words: (result.response.words ?? []).map((w) => ({
                text: w.word,
                startMs: job.span.startMs + Math.round(w.start * 1000),
                endMs: job.span.startMs + Math.round(w.end * 1000),
              })),
            });
          } catch (error) {
            failed.push(
              `${row.id} ${job.span.startMs}: ${(error as Error).message.slice(0, 120)}`,
            );
          }
        }
      }),
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
  const saved: Saved = {
    spans: [...row.saved.spans, ...done].sort((a, b) => a.startMs - b.startMs),
    calls: (row.saved.calls ?? 0) + made,
  };
  writeFileSync(row.savedPath, JSON.stringify(saved, null, 1));
  return { saved, failed };
}

const key = calls
  ? readEnvKey("OPENAI_API_KEY", String(options.env ?? MAIN_ENV))
  : null;
const failedAll: string[] = [];
const summary: Array<Record<string, unknown>> = [];
for (const row of plan) {
  const { saved, failed } = await transcribe(row, key);
  failedAll.push(...failed);
  const { tool, log, need } = runPasses(row, saved);
  if (need.length)
    console.log(
      `${row.id} · 앞 회의 옮김으로 드러난 묶음이 받지 않은 구간 ${need.length}개를 바랍니다 — 다시 돌리면 계획에 나옵니다.`,
    );
  mkdirSync(path.dirname(row.overridesPath), { recursive: true });
  writeFileSync(
    row.overridesPath,
    JSON.stringify(
      {
        round: row.id,
        sentences: [...row.human, ...tool],
        stems: row.overrides.stems ?? [],
        ...(row.overrides.heard ? { heard: row.overrides.heard } : {}),
      },
      null,
      1,
    ),
  );
  const logPath = path.join(work, "relocate", `${row.stem}.json`);
  mkdirSync(path.dirname(logPath), { recursive: true });
  writeFileSync(
    logPath,
    JSON.stringify({ round: row.id, at: today, outcomes: log }, null, 1),
  );
  const tally = (outcome: Outcome["outcome"]) =>
    log.filter((o) => o.outcome === outcome).length;
  summary.push({
    id: row.id,
    tried: log.length,
    moved: tally("moved"),
    confirmed: tally("confirmed"),
    kept: tally("kept"),
    passes: Math.max(0, ...log.map((o) => o.pass)),
  });
}
console.table(summary);
console.log(JSON.stringify({ failed: failedAll }));
if (failedAll.length) process.exit(1);
