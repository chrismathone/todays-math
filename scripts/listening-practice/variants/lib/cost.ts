/**
 * 든 값 — 받아 둔 것(캐시 · 장부)에서 다시 센다. 값이 드는 호출은 하지 않는다.
 * `cost-report.ts`(표 · `cost.json`)와 예산 문(`budget.ts` — 값이 드는 명령이 `--yes` 앞에서)이 같이 쓴다.
 *
 * · OpenAI 합성: `_clip-cache/*.pcm` 하나 = 산 녹음 하나(시험 · 다시 녹음 · 버린 빠르기 포함). 길이는 PCM 바이트로,
 *   글자는 곁의 `.json`(요청)으로. 값은 «분당 약 $0.015 + 글 입력 $0.60/1M 토큰(4자 = 1토큰 어림)».
 * · 전사: `{level}/transcripts` · `{level}/clip-transcripts` 의 `.json` 하나 = 전사 한 번. `seconds` 가 없는 첫 판은
 *   받아 적은 글 길이로 어림한다(영어 13자/초 · 한국어 7자/초). 새 열쇠로 옮겨 붙인 사본(`migratedFrom`)은
 *   값을 다시 내지 않았으므로 세지 않는다(원래 파일을 센다).
 * · ElevenLabs: `compare/compare.json` 의 글자 수 × $0.08/1천 자.
 * · 원본 짜임 재기(whisper-1): 장부 `_original-structure/whisper-runs.json`(살 때마다 한 줄) + 장부에 없는 옛 전사 파일
 *   하나에 한 번(길이는 그 파일의 `duration`). 같은 파일을 덮어 산 값도 장부가 센다(검토 F3).
 * · 다시 함 장부(`_shared/retry-ledger.jsonl`): 시간 초과 · 받은 뒤 버린 응답 — 서버가 만들었으면 값이 든 것(검토 S4).
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import {
  DATA_ROOT,
  GRADES,
  LEVELS,
  SHARED_DIR,
  clipCacheDir,
  levelDir,
  originalStructureDir,
  parseRoundRef,
  roundLabel,
  variantRoot,
  type BankRef,
  type RoundRef,
  type SetRef,
  BANK_BUNDLES,
  BANK_NARRATOR_CACHE,
  BANK_ROOT,
  BANK_SHARED_DIR,
} from "./paths";
import { SAMPLE_RATE } from "./timeline";
import {
  ELEVENLABS_USD_PER_1K_CHARS,
  OPENAI_TRANSCRIBE_USD_PER_MINUTE,
  estimateTtsUsd,
} from "./voices";

export const MINI_TRANSCRIBE_USD_PER_MINUTE = 0.003;
export const WHISPER_USD_PER_MINUTE = 0.006;

/** 원본 전사를 살 때마다 한 줄 — `measure-original.ts --whisper --yes`. */
export const WHISPER_LEDGER = "whisper-runs.json";
export interface WhisperRun {
  at: string;
  file: string;
  seconds: number;
  /** 장부가 생기기 전에 산 것을 다시 사기 직전에 옮겨 적은 줄(2차 검토 2S2). */
  legacy?: true;
}

export function readWhisperLedger(dir: string): WhisperRun[] {
  const file = path.join(dir, WHISPER_LEDGER);
  return existsSync(file)
    ? (JSON.parse(readFileSync(file, "utf8")) as WhisperRun[])
    : [];
}

/**
 * 장부에 없는 옛 원본 전사 파일 하나 — 그 구매를 장부 한 줄 꼴로(길이는 파일의 `duration`, 없으면 `structure.json` 의 길이).
 * 장부에 이미 있거나 파일이 없으면 null.
 */
export function legacyWhisperRun(dir: string, name: string): WhisperRun | null {
  const file = path.join(dir, name);
  if (!existsSync(file)) return null;
  if (readWhisperLedger(dir).some((run) => run.file === name)) return null;
  const structureFile = path.join(dir, "structure.json");
  let seconds = existsSync(structureFile)
    ? ((
        JSON.parse(readFileSync(structureFile, "utf8")) as {
          durationSeconds?: number;
        }
      ).durationSeconds ?? 0)
    : 0;
  try {
    seconds =
      (JSON.parse(readFileSync(file, "utf8")) as { duration?: number })
        .duration ?? seconds;
  } catch {
    /* 읽지 못하면 구조의 길이로 */
  }
  return {
    at: statSync(file).mtime.toISOString(),
    file: name,
    seconds: Math.round(seconds * 100) / 100,
    legacy: true,
  };
}

/**
 * 장부 + (같은 이름의 옛 파일이 장부에 없으면) 그 옛 구매 한 줄 — 2차 검토 2S2. 장부가 생기기 전에 산 파일 위에
 * `--force` 로 다시 사면 새 줄이 같은 이름을 «장부에 있음»으로 바꿔 앞의 값이 셈에서 빠졌다.
 */
export function withLegacyRun(dir: string, name: string): WhisperRun[] {
  const legacy = legacyWhisperRun(dir, name);
  return [...readWhisperLedger(dir), ...(legacy ? [legacy] : [])];
}

/** 원본 짜임 재기에 든 전사 — 장부의 줄 + 장부에 없는 옛 파일(한 번씩). */
export function originalWhisper(
  ref: RoundRef,
  dir = originalStructureDir(ref),
): {
  runs: number;
  minutes: number;
} {
  if (!existsSync(dir)) return { runs: 0, minutes: 0 };
  const ledger = readWhisperLedger(dir);
  let seconds = ledger.reduce((n, run) => n + run.seconds, 0);
  let runs = ledger.length;
  for (const name of readdirSync(dir)) {
    if (!/^whisper-1\..*\.json$/.test(name)) continue;
    const legacy = legacyWhisperRun(dir, name);
    if (!legacy) continue;
    seconds += legacy.seconds;
    runs++;
  }
  return { runs, minutes: seconds / 60 };
}

export function ttsSpend(ref: SetRef) {
  return cacheSpend(clipCacheDir(ref));
}
/** 받아 둔 조각 폴더 하나에 든 값. */
export function cacheSpend(cacheDir: string) {
  let clips = 0;
  let seconds = 0;
  let chars = 0;
  for (const name of existsSync(cacheDir) ? readdirSync(cacheDir) : []) {
    if (!name.endsWith(".pcm")) continue;
    clips++;
    seconds += statSync(path.join(cacheDir, name)).size / 2 / SAMPLE_RATE;
    const meta = path.join(cacheDir, name.replace(/\.pcm$/, ".json"));
    if (existsSync(meta)) {
      const request = JSON.parse(readFileSync(meta, "utf8")) as {
        input: string;
        instructions?: string;
      };
      chars += request.input.length + (request.instructions?.length ?? 0);
    }
  }
  return {
    clips,
    minutes: seconds / 60,
    chars,
    usd: estimateTtsUsd(seconds, chars),
  };
}

export interface TranscriptRecord {
  model: string;
  language: string;
  seconds?: number;
  text: string;
  /** 새 열쇠로 옮겨 붙인 사본이면 원래 파일 이름 — 값은 원래 파일이 센다. */
  migratedFrom?: string;
}

/** 전사 한 번의 값. */
export function transcriptUsd(entry: TranscriptRecord): {
  seconds: number;
  estimated: boolean;
  usd: number;
} {
  let seconds = entry.seconds;
  let estimated = false;
  if (seconds === undefined) {
    estimated = true;
    seconds = entry.text.length / (entry.language === "ko" ? 7 : 13) + 0.5;
  }
  const rate =
    entry.model === "gpt-4o-mini-transcribe"
      ? MINI_TRANSCRIBE_USD_PER_MINUTE
      : OPENAI_TRANSCRIBE_USD_PER_MINUTE;
  return { seconds, estimated, usd: (seconds / 60) * rate };
}

/**
 * 회차의 전사 값 — `cost-report` 와 예산 문(`lib/budget.ts` → `roundCost` · `allRoundCosts`)이 같은 이 합을 쓴다.
 * 옮김(`migrate-transcript-keys.ts`)이 만든 사본(`migratedFrom`)은 값 0 — 산 것은 원래 파일 하나다.
 * 🔴 다만 원래 파일이 같은 폴더에 있을 때만이다(2차 검토 2S3). 누가 옛 파일을 지우면 사본이 그 값을 센다 —
 * 그러지 않으면 지운 만큼 든 값이 사라져 예산 문이 느슨해진다. (옛 파일은 지우지 않는다 — README.)
 * `roundDir` 은 시험용(기본은 그 회차의 폴더).
 */
export function transcribeSpend(ref: RoundRef, roundDir = variantRoot(ref)) {
  let calls = 0;
  let estimated = 0;
  let usd = 0;
  let minutes = 0;
  let migratedCopies = 0;
  for (const level of LEVELS) {
    for (const sub of ["transcripts", "clip-transcripts"]) {
      const dir = path.join(roundDir, level, sub);
      if (!existsSync(dir)) continue;
      for (const name of readdirSync(dir)) {
        if (!name.endsWith(".json")) continue;
        let entry: TranscriptRecord;
        try {
          entry = JSON.parse(
            readFileSync(path.join(dir, name), "utf8"),
          ) as TranscriptRecord;
        } catch {
          continue; // 쓰는 중인 파일 — 다음에 센다
        }
        if (
          entry.migratedFrom &&
          existsSync(path.join(dir, path.basename(entry.migratedFrom)))
        ) {
          migratedCopies++;
          continue;
        }
        calls++;
        const one = transcriptUsd(entry);
        if (one.estimated) estimated++;
        minutes += one.seconds / 60;
        usd += one.usd;
      }
    }
  }
  return { calls, estimatedDurations: estimated, minutes, usd, migratedCopies };
}

export function elevenSpend(ref: RoundRef) {
  const file = path.join(variantRoot(ref), "compare", "compare.json");
  if (!existsSync(file)) return { chars: 0, usd: 0, transcribeUsd: 0 };
  const report = JSON.parse(readFileSync(file, "utf8")) as {
    elevenlabs: { chars: number };
    transcribe: { estimatedUsd: number };
  };
  return {
    chars: report.elevenlabs.chars,
    usd: (report.elevenlabs.chars / 1000) * ELEVENLABS_USD_PER_1K_CHARS,
    transcribeUsd: report.transcribe.estimatedUsd,
  };
}

/* ───────────── 다시 함 장부(검토 S4) ───────────── */

export const RETRY_LEDGER = path.join(SHARED_DIR, "retry-ledger.jsonl");
export interface RetryLedgerEntry {
  at: string;
  /** 회차 폴더 «고1/2025-1» — 모르면 null. */
  round: string | null;
  kind: "speech" | "transcribe";
  reason: string;
  usd: number;
}

export function readRetryLedger(file = RETRY_LEDGER): RetryLedgerEntry[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .filter((line) => line.trim())
    .flatMap((line) => {
      try {
        return [JSON.parse(line) as RetryLedgerEntry];
      } catch {
        return [];
      }
    });
}

export const roundKey = (ref: RoundRef) =>
  `${ref.grade}/${ref.year}-${ref.round}`;

/** 마지막 판 한 세트를 처음부터 다시 만들면 드는 값(합성 + 다시 녹음 + 조각 전사 + 문항 전사). */
export function perSet(ref: RoundRef) {
  return LEVELS.map((level) => {
    const dir = levelDir(ref, level);
    const read = <T>(name: string): T | null =>
      existsSync(path.join(dir, name))
        ? (JSON.parse(readFileSync(path.join(dir, name), "utf8")) as T)
        : null;
    const synthesis = read<{
      estimatedUsdFullSet: number;
      clips: number;
      speechSeconds: number;
      totalMs: number;
    }>("synthesis.json");
    const qa = read<{
      clips: number;
      results: { takes: { take: number; ms: number }[] }[];
    }>("clip-qa.json");
    const check = read<{ estimatedUsd: number; transcribedMinutes: number }>(
      "transcript-check.json",
    );
    if (!synthesis || !qa || !check) return { level, missing: true as const };
    const extraTakes = qa.results.flatMap((r) =>
      r.takes.filter((t) => t.take > 0),
    );
    const extraSeconds = extraTakes.reduce((n, t) => n + t.ms / 1000, 0);
    const allTakeSeconds = qa.results
      .flatMap((r) => r.takes)
      .reduce((n, t) => n + t.ms / 1000, 0);
    const tts =
      synthesis.estimatedUsdFullSet +
      estimateTtsUsd(extraSeconds, extraTakes.length * 300);
    const clipTranscribe =
      (allTakeSeconds / 60) * OPENAI_TRANSCRIBE_USD_PER_MINUTE;
    return {
      level,
      audioMinutes: synthesis.totalMs / 60_000,
      clips: synthesis.clips,
      retakes: extraTakes.length,
      ttsUsd: tts,
      clipTranscribeUsd: clipTranscribe,
      itemTranscribeUsd: check.estimatedUsd,
      totalUsd: tts + clipTranscribe + check.estimatedUsd,
    };
  });
}

export function roundCost(ref: RoundRef, retries = readRetryLedger()) {
  const tts = ttsSpend(ref);
  const transcribe = transcribeSpend(ref);
  const eleven = elevenSpend(ref);
  const whisperOriginal = originalWhisper(ref);
  const whisperUsd = whisperOriginal.minutes * WHISPER_USD_PER_MINUTE;
  const key = roundKey(ref);
  const retryUsd = retries
    .filter((entry) => entry.round === key)
    .reduce((n, entry) => n + entry.usd, 0);
  const total =
    tts.usd +
    transcribe.usd +
    eleven.usd +
    eleven.transcribeUsd +
    whisperUsd +
    retryUsd;
  const sets = perSet(ref);
  const complete = sets.filter(
    (s): s is Extract<(typeof sets)[number], { totalUsd: number }> =>
      "totalUsd" in s,
  );
  const average = complete.length
    ? complete.reduce((n, s) => n + s.totalUsd, 0) / complete.length
    : 0;
  return {
    round: roundLabel(ref),
    spent: {
      openaiTts: tts,
      transcribe,
      elevenlabs: eleven,
      whisperOriginal: { ...whisperOriginal, usd: whisperUsd },
      retries: { usd: retryUsd },
      totalUsd: total,
    },
    perSet: sets,
    complete,
    perSetAverageUsd: average,
    estimate72SetsUsd: average * 72,
  };
}

/** 만든 회차 모두(`listening-variants/{학년}/{해-회}/`) — 회차마다 든 값. 회차에 안 묶인 다시 함 값은 따로. */
export function allRoundCosts(
  root = path.join(DATA_ROOT, "listening-variants"),
) {
  const retries = readRetryLedger();
  const rows: {
    ref: RoundRef;
    round: string;
    totalUsd: number;
    sets: number;
  }[] = [];
  for (const grade of GRADES) {
    const gradeDir = path.join(root, grade);
    if (!existsSync(gradeDir)) continue;
    for (const name of readdirSync(gradeDir).sort()) {
      let ref: RoundRef;
      try {
        ref = parseRoundRef(grade, name);
      } catch {
        continue;
      }
      const report = roundCost(ref, retries);
      rows.push({
        ref,
        round: report.round,
        totalUsd: report.spent.totalUsd,
        sets: report.complete.length,
      });
    }
  }
  const unassigned = retries
    .filter((entry) => entry.round === null)
    .reduce((n, entry) => n + entry.usd, 0);
  const total = rows.reduce((n, row) => n + row.totalUsd, 0) + unassigned;
  return { rows, unassignedRetryUsd: unassigned, totalUsd: total };
}

/** 은행의 다시 함 장부 — 변형 장부와 따로. `round` 칸은 «bank/중2/1». */
export const BANK_RETRY_LEDGER = path.join(
  BANK_SHARED_DIR,
  "retry-ledger.jsonl",
);
export const bankKey = (ref: BankRef) => `bank/${ref.grade}/${ref.bank}`;

/** 은행 묶음 하나에 든 값 — 합성과 다시 함뿐이다(은행은 유료 전사를 쓰지 않는다). */
export function bankCost(
  ref: BankRef,
  retries = readRetryLedger(BANK_RETRY_LEDGER),
): number {
  return (
    ttsSpend(ref).usd +
    retries
      .filter((entry) => entry.round === bankKey(ref))
      .reduce((n, entry) => n + entry.usd, 0)
  );
}

/** 은행 전체에 든 값(같이 쓰는 안내 목소리까지) — 변형에 든 값은 넣지 않는다. */
export function allBankCosts(): number {
  const retries = readRetryLedger(BANK_RETRY_LEDGER);
  let total = retries
    // 묶음에 속하지 않는 것 — 같이 쓰는 안내 목소리의 다시 함.
    .filter(
      (entry) =>
        entry.round === null || entry.round.startsWith("bank/_shared/"),
    )
    .reduce((n, entry) => n + entry.usd, 0);
  total += cacheSpend(BANK_NARRATOR_CACHE).usd;
  for (const grade of GRADES)
    for (const bank of BANK_BUNDLES)
      if (existsSync(path.join(BANK_ROOT, grade, String(bank))))
        total += bankCost({ grade, bank }, retries);
  return total;
}

/**
 * 상한 판정(순수) — `capText` 가 없으면 판정하지 않는다(null). 값이 숫자가 아니거나 0 이하면 거절한다.
 * 같거나 작으면 안, 크면 넘음.
 */
export function checkCap(
  total: number,
  capText: string | null,
): { cap: number; over: boolean } | null {
  if (capText === null) return null;
  const cap = Number(capText);
  if (!Number.isFinite(cap) || cap <= 0)
    throw new Error(`--cap 은 달러 수여야 합니다: «${capText}»`);
  return { cap, over: total > cap };
}
