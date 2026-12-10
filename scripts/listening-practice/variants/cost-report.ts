/**
 * 든 값 — 받아 둔 것(캐시)에서 다시 센다. 값이 드는 호출은 하지 않는다.
 *
 *   npx tsx scripts/listening-practice/variants/cost-report.ts
 *
 * · OpenAI 합성: `_clip-cache/*.pcm` 하나 = 산 녹음 하나(시험 · 다시 녹음 · 버린 빠르기 포함). 길이는 PCM 바이트로,
 *   글자는 곁의 `.json`(요청)으로. 값은 «분당 약 $0.015 + 글 입력 $0.60/1M 토큰(4자 = 1토큰 어림)».
 * · 전사: `{level}/transcripts` · `{level}/clip-transcripts` 의 `.json` 하나 = 전사 한 번. `seconds` 가 없는 첫 판은
 *   받아 적은 글 길이로 어림한다(영어 13자/초 · 한국어 7자/초).
 * · ElevenLabs: `compare/compare.json` 의 글자 수 × $0.08/1천 자.
 * · 원본 짜임 재기(whisper-1, 두 번)는 원본 길이로 센다.
 * 결과: `listening-variants/중2/2026-2/cost.json`.
 */
import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { CLIP_CACHE_DIR, LEVELS, VARIANT_ROOT, levelDir } from "./lib/paths";
import { SAMPLE_RATE } from "./lib/timeline";
import {
  ELEVENLABS_USD_PER_1K_CHARS,
  OPENAI_TRANSCRIBE_USD_PER_MINUTE,
  estimateTtsUsd,
} from "./lib/voices";

const MINI_TRANSCRIBE_USD_PER_MINUTE = 0.003;
const WHISPER_USD_PER_MINUTE = 0.006;
/** 원본 음원 길이(초) — `_original-structure/structure.json`. */
function originalSeconds(): number {
  const file = path.join(VARIANT_ROOT, "_original-structure", "structure.json");
  return existsSync(file)
    ? (JSON.parse(readFileSync(file, "utf8")) as { durationSeconds: number })
        .durationSeconds
    : 0;
}

function ttsSpend() {
  let clips = 0;
  let seconds = 0;
  let chars = 0;
  for (const name of readdirSync(CLIP_CACHE_DIR)) {
    if (!name.endsWith(".pcm")) continue;
    clips++;
    seconds += statSync(path.join(CLIP_CACHE_DIR, name)).size / 2 / SAMPLE_RATE;
    const meta = path.join(CLIP_CACHE_DIR, name.replace(/\.pcm$/, ".json"));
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

function transcribeSpend() {
  let calls = 0;
  let estimated = 0;
  let usd = 0;
  let minutes = 0;
  for (const level of LEVELS) {
    for (const sub of ["transcripts", "clip-transcripts"]) {
      const dir = path.join(levelDir(level), sub);
      if (!existsSync(dir)) continue;
      for (const name of readdirSync(dir)) {
        if (!name.endsWith(".json")) continue;
        const entry = JSON.parse(
          readFileSync(path.join(dir, name), "utf8"),
        ) as {
          model: string;
          language: string;
          seconds?: number;
          text: string;
        };
        calls++;
        let seconds = entry.seconds;
        if (seconds === undefined) {
          estimated++;
          seconds =
            entry.text.length / (entry.language === "ko" ? 7 : 13) + 0.5;
        }
        minutes += seconds / 60;
        usd +=
          (seconds / 60) *
          (entry.model === "gpt-4o-mini-transcribe"
            ? MINI_TRANSCRIBE_USD_PER_MINUTE
            : OPENAI_TRANSCRIBE_USD_PER_MINUTE);
      }
    }
  }
  return { calls, estimatedDurations: estimated, minutes, usd };
}

function elevenSpend() {
  const file = path.join(VARIANT_ROOT, "compare", "compare.json");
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

/** 마지막 판 한 세트를 처음부터 다시 만들면 드는 값(합성 + 다시 녹음 + 조각 전사 + 문항 전사). */
function perSet() {
  return LEVELS.map((level) => {
    const dir = levelDir(level);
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
    if (!synthesis || !qa || !check) return { level, missing: true };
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

function main() {
  const tts = ttsSpend();
  const transcribe = transcribeSpend();
  const eleven = elevenSpend();
  const whisperOriginal = { runs: 2, minutes: (originalSeconds() / 60) * 2 };
  const whisperUsd = whisperOriginal.minutes * WHISPER_USD_PER_MINUTE;
  const total =
    tts.usd + transcribe.usd + eleven.usd + eleven.transcribeUsd + whisperUsd;
  const sets = perSet();
  const complete = sets.filter(
    (s): s is Extract<(typeof sets)[number], { totalUsd: number }> =>
      "totalUsd" in s,
  );
  const average = complete.length
    ? complete.reduce((n, s) => n + s.totalUsd, 0) / complete.length
    : 0;
  const report = {
    spent: {
      openaiTts: tts,
      transcribe,
      elevenlabs: eleven,
      whisperOriginal: { ...whisperOriginal, usd: whisperUsd },
      totalUsd: total,
    },
    perSet: sets,
    perSetAverageUsd: average,
    estimate72SetsUsd: average * 72,
  };
  writeFileSync(
    path.join(VARIANT_ROOT, "cost.json"),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  const f = (n: number) => `US$${n.toFixed(3)}`;
  console.log(
    `OpenAI 합성: 녹음 ${tts.clips}개 · ${tts.minutes.toFixed(1)}분 · ${f(tts.usd)}`,
  );
  console.log(
    `전사: ${transcribe.calls}번 · ${transcribe.minutes.toFixed(1)}분 · ${f(transcribe.usd)}${transcribe.estimatedDurations ? ` (길이 어림 ${transcribe.estimatedDurations}번)` : ""}`,
  );
  console.log(
    `ElevenLabs: ${eleven.chars}자 · ${f(eleven.usd)} (+ 전사 ${f(eleven.transcribeUsd)})`,
  );
  console.log(
    `원본 짜임 재기(whisper-1 ×2): ${whisperOriginal.minutes.toFixed(1)}분 · ${f(whisperUsd)}`,
  );
  console.log(`합계 ${f(total)}`);
  console.log(
    "\n| 세트 | 음원 길이(분) | 조각 | 다시 녹음 | 합성 | 조각 전사 | 문항 전사 | 한 세트 |",
  );
  console.log("|---|---:|---:|---:|---:|---:|---:|---:|");
  for (const s of complete)
    console.log(
      `| ${s.level} | ${s.audioMinutes.toFixed(1)} | ${s.clips} | ${s.retakes} | ${f(s.ttsUsd)} | ${f(s.clipTranscribeUsd)} | ${f(s.itemTranscribeUsd)} | ${f(s.totalUsd)} |`,
    );
  console.log(`\n한 세트 평균 ${f(average)} → 72세트 어림 ${f(average * 72)}`);
}

main();
