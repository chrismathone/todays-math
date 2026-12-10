/**
 * 변형 세트 한 벌의 음원을 만든다 — 문장(말 차례) 하나씩 합성해 이어 붙인다.
 *
 *   npx tsx scripts/listening-practice/variants/synthesize.ts --grade 고1 --round 2025-1 --level low          # 계획만(값 어림)
 *   npx tsx scripts/listening-practice/variants/synthesize.ts --grade 고1 --round 2025-1 --level low --yes    # 합성(값 듦)
 *
 * 받는 것: `{level}/source.json`(원고). 내는 것: `{level}/audio.mp3` · `{level}/set.json`(계약 parse 통과)
 *   · `{level}/timeline.json`(조각마다 시각 — 안내 · 발문 포함) · `{level}/synthesis.json`(값 · 길이).
 * 조각은 `_clip-cache/` 에 받아 두어 원고를 고쳐도 바뀐 문장만 다시 산다.
 * 맨 앞에 시작 신호음(우리 차임, `lib/chime.ts`)을 넣는다 — 모든 문장 시각이 그만큼 뒤로 간다.
 * 같은 차임을 `listening-variants/_shared/start-chime.wav` 에도 써 둔다(사람이 들어 볼 파일 · 늘 같은 바이트).
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import {
  OPENAI_ENV_FILE,
  SHARED_DIR,
  clipCacheDir,
  hasYes,
  levelDir,
  levelFromArgs,
  readKeyFromFile,
  roundFromArgs,
  roundLabel,
  type RoundRef,
  type VariantLevel,
} from "./lib/paths";
import { sharedWithMap, variantSourceSchema } from "./lib/source";
import {
  START_CHIME,
  START_CHIME_SAMPLES,
  startChimePcm,
  wavBytes,
} from "./lib/chime";
import {
  SAMPLE_RATE,
  itemSpans,
  placeTimeline,
  planSetAudio,
  samplesToMs,
  trimSilence,
  type ClipStep,
} from "./lib/timeline";
import {
  OPENAI_TTS_MODEL,
  OPENAI_VOICES,
  assignVoices,
  estimateTtsUsd,
} from "./lib/voices";
import {
  mapLimit,
  speechCacheKey,
  speechPcm,
  type SpeechRequest,
} from "./lib/openai";
import { answerDistribution, toPracticeSet } from "./lib/build";

export function loadSource(ref: RoundRef, level: VariantLevel) {
  const raw = JSON.parse(
    readFileSync(path.join(levelDir(ref, level), "source.json"), "utf8"),
  );
  return variantSourceSchema.parse(raw);
}

/**
 * `{level}/retakes.json` — 조각 → 몇 번째 녹음을 쓸지(`qa-clips.ts` 가 쓴다). 없으면 모두 0.
 * 값마다 그때 요청의 열쇠(`request`)를 같이 둔다 — 원고 · 빠르기가 바뀌면 그 기록은 버린다(다른 녹음을 가리키게 되므로).
 */
export type RetakeEntry = { take: number; request: string };
export function loadRetakes(
  ref: RoundRef,
  level: VariantLevel,
): Record<string, RetakeEntry> {
  const file = path.join(levelDir(ref, level), "retakes.json");
  if (!existsSync(file)) return {};
  return JSON.parse(readFileSync(file, "utf8")) as Record<string, RetakeEntry>;
}

/** 시작 신호음 — 모든 세트의 맨 앞(원본의 시작 시그널 자리)에. */
export const START_SIGNAL = {
  samples: START_CHIME_SAMPLES,
  gapMs: START_CHIME.gapAfterMs,
} as const;

export function speechRequests(ref: RoundRef, level: VariantLevel) {
  const source = loadSource(ref, level);
  const retakes = loadRetakes(ref, level);
  const voices = assignVoices(
    source.cast,
    source.items.map((item) => item.lines.map((line) => line.who)),
  );
  const steps = planSetAudio(source, {
    grade: ref.grade,
    startSignal: START_SIGNAL,
  });
  const clips = steps.filter((step): step is ClipStep => step.kind === "clip");
  const requests = clips.map((clip) => {
    const voice = clip.narrator ? OPENAI_VOICES.narrator : voices[clip.who!];
    const request: SpeechRequest = {
      model: OPENAI_TTS_MODEL,
      voice: voice.voice,
      input: clip.text,
      instructions: voice.instructions,
      speed: clip.narrator ? 1 : source.speechSpeed,
    };
    const retake = retakes[clip.clipId];
    const take =
      retake && retake.request === speechCacheKey(request) ? retake.take : 0;
    return { clip, request, take, requestKey: speechCacheKey(request) };
  });
  return { source, steps, requests, voices };
}

async function main() {
  const ref = roundFromArgs();
  const level = levelFromArgs();
  const yes = hasYes();
  const { source, steps, requests, voices } = speechRequests(ref, level);
  const cacheDir = clipCacheDir(ref);
  const key = yes ? readKeyFromFile(OPENAI_ENV_FILE, "OPENAI_API_KEY") : null;

  const started = Date.now();
  let bought = 0;
  let boughtChars = 0;
  let boughtInputChars = 0;
  const pcmById = new Map<string, Int16Array>();
  const missing: string[] = [];
  const results = await mapLimit(
    requests,
    4,
    async ({ clip, request, take }) => {
      const result = await speechPcm(request, cacheDir, key, take);
      if (!result) {
        missing.push(clip.clipId);
        return null;
      }
      if (!result.cached) {
        bought++;
        boughtChars += request.input.length;
        boughtInputChars +=
          request.input.length + (request.instructions?.length ?? 0);
      }
      return { clip, result };
    },
  );
  const allChars = requests.reduce((n, r) => n + r.request.input.length, 0);
  if (missing.length) {
    const missingChars = requests
      .filter((r) => missing.includes(r.clip.clipId))
      .reduce(
        (n, r) =>
          n + r.request.input.length + (r.request.instructions?.length ?? 0),
        0,
      );
    // 말 1초 ≈ 영어 15자 · 한국어 7자 — 값 어림에만 쓴다.
    const missingSeconds = requests
      .filter((r) => missing.includes(r.clip.clipId))
      .reduce(
        (n, r) =>
          n +
          r.request.input.length /
            (r.clip.narrator ? 7 : 15) /
            (r.request.speed ?? 1),
        0,
      );
    console.log(
      `[${roundLabel(ref)} ${level}] 조각 ${requests.length}개(글 ${allChars}자) 가운데 캐시에 없는 것 ${missing.length}개` +
        ` · 어림 말 길이 ${(missingSeconds / 60).toFixed(1)}분 · 어림 값 US$${estimateTtsUsd(missingSeconds, missingChars).toFixed(3)}`,
    );
    console.log("계획만 출력했습니다. 합성하려면 --yes 를 붙이세요.");
    return;
  }
  for (const entry of results) {
    if (!entry) continue;
    const view = new Int16Array(
      entry.result.pcm.buffer,
      entry.result.pcm.byteOffset,
      Math.floor(entry.result.pcm.length / 2),
    );
    const { start, end } = trimSilence(view);
    pcmById.set(entry.clip.clipId, view.subarray(start, end));
  }
  const timeline = placeTimeline(
    steps,
    (clipId) => pcmById.get(clipId)!.length,
  );
  const out = new Int16Array(timeline.totalSamples);
  const chime = startChimePcm();
  for (const signal of timeline.signals) out.set(chime, signal.startSample);
  for (const clip of timeline.clips)
    out.set(pcmById.get(clip.clipId)!, clip.startSample);
  mkdirSync(SHARED_DIR, { recursive: true });
  const chimeFile = path.join(SHARED_DIR, "start-chime.wav");
  const chimeWav = wavBytes(chime);
  if (!existsSync(chimeFile) || !readFileSync(chimeFile).equals(chimeWav))
    writeFileSync(chimeFile, chimeWav);

  const dir = levelDir(ref, level);
  mkdirSync(dir, { recursive: true });
  const rawFile = path.join(dir, "audio.raw.tmp");
  writeFileSync(rawFile, Buffer.from(out.buffer));
  execFileSync("ffmpeg", [
    "-y",
    "-hide_banner",
    "-loglevel",
    "error",
    "-f",
    "s16le",
    "-ar",
    String(SAMPLE_RATE),
    "-ac",
    "1",
    "-i",
    rawFile,
    "-codec:a",
    "libmp3lame",
    "-b:a",
    "96k",
    path.join(dir, "audio.mp3"),
  ]);
  execFileSync("rm", ["-f", rawFile]);

  const spans = itemSpans(timeline, sharedWithMap(source));
  const set = toPracticeSet(source, spans, ref);
  writeFileSync(
    path.join(dir, "set.json"),
    `${JSON.stringify(set, null, 2)}\n`,
  );
  writeFileSync(
    path.join(dir, "timeline.json"),
    `${JSON.stringify(
      {
        sampleRate: SAMPLE_RATE,
        totalMs: samplesToMs(timeline.totalSamples),
        signals: timeline.signals.map((signal) => ({
          kind: "start-chime",
          startMs: samplesToMs(signal.startSample),
          endMs: samplesToMs(signal.endSample),
        })),
        clips: timeline.clips.map((clip) => ({
          clipId: clip.clipId,
          role: clip.role,
          itemNumber: clip.itemNumber ?? null,
          lineIndex: clip.lineIndex ?? null,
          startMs: samplesToMs(clip.startSample),
          endMs: samplesToMs(clip.endSample),
        })),
        spans,
      },
      null,
      2,
    )}\n`,
  );
  const speechSeconds =
    timeline.clips.reduce(
      (n, clip) => n + clip.endSample - clip.startSample,
      0,
    ) / SAMPLE_RATE;
  const synthesis = {
    round: roundLabel(ref),
    level,
    startChime: {
      ms: samplesToMs(START_CHIME_SAMPLES),
      gapAfterMs: START_CHIME.gapAfterMs,
      sha256: createHash("sha256").update(chimeWav).digest("hex"),
    },
    model: OPENAI_TTS_MODEL,
    voices: Object.fromEntries(
      Object.entries(voices).map(([who, v]) => [who, v.voice]),
    ),
    narratorVoice: OPENAI_VOICES.narrator.voice,
    speechSpeed: source.speechSpeed,
    clips: requests.length,
    retakes: Object.fromEntries(
      requests.filter((r) => r.take > 0).map((r) => [r.clip.clipId, r.take]),
    ),
    chars: allChars,
    boughtThisRun: {
      clips: bought,
      chars: boughtChars,
      inputChars: boughtInputChars,
    },
    totalMs: samplesToMs(timeline.totalSamples),
    speechSeconds: Math.round(speechSeconds * 10) / 10,
    /** 이 세트 전부를 한 번 사는 값(캐시 없이) — 말 길이 기준 어림. */
    estimatedUsdFullSet: Number(
      estimateTtsUsd(
        speechSeconds,
        requests.reduce(
          (n, r) =>
            n + r.request.input.length + (r.request.instructions?.length ?? 0),
          0,
        ),
      ).toFixed(4),
    ),
    answerDistribution: answerDistribution(
      source.items.map((item) => item.answer),
    ),
    wallSeconds: Math.round((Date.now() - started) / 1000),
  };
  writeFileSync(
    path.join(dir, "synthesis.json"),
    `${JSON.stringify(synthesis, null, 2)}\n`,
  );
  console.log(JSON.stringify(synthesis, null, 2));
}

if (process.argv[1]?.endsWith("synthesize.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
