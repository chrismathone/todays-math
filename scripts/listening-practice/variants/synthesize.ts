/**
 * 변형 세트 한 벌의 음원을 만든다 — 문장(말 차례) 하나씩 합성해 이어 붙인다.
 *
 *   npx tsx scripts/listening-practice/variants/synthesize.ts --grade 고1 --round 2025-1 --level low          # 계획(값 어림 · 예산) — 캐시가 다 있으면 잇기만
 *   npx tsx scripts/listening-practice/variants/synthesize.ts --grade 고1 --round 2025-1 --level low --yes    # 합성(값 듦)
 *
 * 받는 것: `{level}/source.json`(원고). 내는 것: `{level}/audio.mp3` · `{level}/set.json`(계약 parse 통과)
 *   · `{level}/timeline.json`(조각마다 시각 — 안내 · 발문 포함) · `{level}/synthesis.json`(값 · 길이).
 * 조각은 `_clip-cache/` 에 받아 두어 원고를 고쳐도 바뀐 문장만 다시 산다.
 * 맨 앞에 시작 신호음(우리 차임, `lib/chime.ts`)을 넣는다 — 모든 문장 시각이 그만큼 뒤로 간다.
 * 같은 차임을 `listening-variants/_shared/start-chime.wav` 에도 써 둔다(사람이 들어 볼 파일 · 늘 같은 바이트).
 *
 * 사기 전에 예산 문(`lib/budget.ts`)을 지난다. 계약 parse 가 실패하면 음원도 덮지 않는다(검토 S2).
 * 시범 회차(중2 2026-2)는 `--pilot` 을 같이 줄 때만 돈다.
 * 은행 묶음은 `--round` 대신 `--bank 1` — 자리 · 예산 · 열쇠 이름이 따로다(`lib/paths.ts` 의 `BankRef`).
 */
import type { ClipCut } from "./lib/clipCuts";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import {
  BANK_NARRATOR_CACHE,
  BANK_SHARED_DIR,
  openAiEnvFile,
  sharedDirFor,
  isBank,
  openAiKeyName,
  refFromArgs,
  clipCacheDir,
  guardPilotRound,
  hasYes,
  levelDir,
  levelFromArgs,
  readKeyFromFile,
  roundLabel,
  type GradeKo,
  type SetRef,
  type VariantLevel,
} from "./lib/paths";
import {
  sharedWithMap,
  sourceFileSha256,
  variantSourceSchema,
  type VariantSource,
} from "./lib/source";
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
  type PlanStep,
  type Timeline,
} from "./lib/timeline";
import {
  OPENAI_TTS_MODEL,
  OPENAI_VOICES,
  assignVoices,
  estimateTtsUsd,
} from "./lib/voices";
import {
  estimateSpeechSeconds,
  hasSpeech,
  mapLimit,
  speechCacheKey,
  speechPcm,
  writeFileAtomic,
  type SpeechRequest,
} from "./lib/openai";
import { answerDistribution, toBankSet, toPracticeSet } from "./lib/build";
import { budgetGate } from "./lib/budget";
import {
  attachImages,
  imageBriefs,
  imageFileSize,
  imagesDir,
  readImageManifest,
} from "./lib/images";

export function loadSource(ref: SetRef, level: VariantLevel) {
  const raw = JSON.parse(
    readFileSync(path.join(levelDir(ref, level), "source.json"), "utf8"),
  );
  return variantSourceSchema.parse(raw);
}

/**
 * `{level}/retakes.json` — 조각 → 몇 번째 녹음을 쓸지(`qa-clips.ts` 가 쓴다). 없으면 모두 0.
 * 값마다 그때 요청의 열쇠(`request`)를 같이 둔다 — 원고 · 빠르기가 바뀌면 그 기록은 버린다(다른 녹음을 가리키게 되므로).
 */
export type RetakeEntry = {
  take: number;
  request: string;
  /** 되풀이한 말을 잘라 낸 자리 — 깎은 소리의 [처음, 끝) 표본(은행만). */
  cut?: ClipCut;
};
export function loadRetakes(
  ref: SetRef,
  level: VariantLevel,
): Record<string, RetakeEntry> {
  const file = path.join(levelDir(ref, level), "retakes.json");
  if (!existsSync(file)) return {};
  return JSON.parse(readFileSync(file, "utf8")) as Record<string, RetakeEntry>;
}

/** 안내 목소리의 다시 녹음 — 요청 열쇠 → 몇 번째. 한 묶음에서 고르면 모든 묶음이 그 녹음을 쓴다. */
export const NARRATOR_TAKES = path.join(BANK_SHARED_DIR, "narrator-takes.json");
export const loadNarratorTakes = (): Record<string, number> =>
  existsSync(NARRATOR_TAKES)
    ? (JSON.parse(readFileSync(NARRATOR_TAKES, "utf8")) as Record<
        string,
        number
      >)
    : {};

/** 살 조각에서 같은 녹음(열쇠 · 회차 · 자리)을 하나로 — 한 세트에 같은 발문이 둘이면 두 번 사지 않게(은행만). */
export function uniqueSpeech(entries: SpeechEntry[]): SpeechEntry[] {
  return [
    ...new Map(
      entries.map((e) => [`${e.cacheDir ?? ""}/${e.requestKey}#${e.take}`, e]),
    ).values(),
  ];
}

/** 시작 신호음 — 모든 세트의 맨 앞(원본의 시작 시그널 자리)에. */
export const START_SIGNAL = {
  samples: START_CHIME_SAMPLES,
  gapMs: START_CHIME.gapAfterMs,
} as const;

export interface SpeechEntry {
  clip: ClipStep;
  request: SpeechRequest;
  take: number;
  requestKey: string;
  /** 이 녹음에서 쓸 자리(`RetakeEntry.cut`). */
  cut?: ClipCut;
  /** 이 조각을 받아 두는 곳이 세트의 캐시와 다를 때(은행의 안내 목소리). */
  cacheDir?: string;
}

/**
 * 원고 → 차례표(맨 앞 시작 신호음 포함)와 조각마다 합성 요청 — 파일 없이 부를 수 있다(시험이 «첫 단계가
 * 신호음»을 지킨다 — 검토 M3).
 */
export function buildSpeechRequests(
  source: VariantSource,
  retakes: Record<string, RetakeEntry>,
  grade: GradeKo,
  /** 은행 — «N번.» 을 따로 읽고 안내 목소리를 같이 쓴다(`narratorTakes` 는 요청 열쇠 → 몇 번째 녹음). */
  bank?: { narratorCache: string; narratorTakes: Record<string, number> },
): {
  steps: PlanStep[];
  requests: SpeechEntry[];
  voices: ReturnType<typeof assignVoices>;
} {
  const voices = assignVoices(
    source.cast,
    source.items.map((item) => item.lines.map((line) => line.who)),
  );
  const steps = planSetAudio(source, {
    grade,
    startSignal: START_SIGNAL,
    splitNumbers: bank !== undefined,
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
    const requestKey = speechCacheKey(request);
    if (bank && clip.narrator)
      return {
        clip,
        request,
        take: bank.narratorTakes[requestKey] ?? 0,
        requestKey,
        cacheDir: bank.narratorCache,
      };
    const retake = retakes[clip.clipId];
    const take = retake && retake.request === requestKey ? retake.take : 0;
    const cut = retake?.request === requestKey ? retake.cut : undefined;
    return { clip, request, take, requestKey, ...(cut && { cut }) };
  });
  return { steps, requests, voices };
}

export function speechRequests(ref: SetRef, level: VariantLevel) {
  const source = loadSource(ref, level);
  return {
    source,
    ...buildSpeechRequests(
      source,
      loadRetakes(ref, level),
      ref.grade,
      isBank(ref)
        ? {
            narratorCache: BANK_NARRATOR_CACHE,
            narratorTakes: loadNarratorTakes(),
          }
        : undefined,
    ),
  };
}

/** 조각 PCM(16비트) → 앞뒤 무음을 깎은 표본. */
export function trimmedSamples(pcm: Buffer): Int16Array {
  const view = new Int16Array(
    pcm.buffer,
    pcm.byteOffset,
    Math.floor(pcm.length / 2),
  );
  const { start, end } = trimSilence(view);
  return view.subarray(start, end);
}

/**
 * 고른 녹음(캐시)을 깎아 차례표에 놓는다 — 사지 않는다. 캐시에 없는 조각이 있으면 `missing` 에 담고 시각은 없다.
 * `synthesize` · `check-transcripts` · 옮김 도구가 같은 길로 시각을 얻는다(세트 음원과 표본까지 같다).
 */
export async function placeCachedClips(
  steps: PlanStep[],
  requests: SpeechEntry[],
  cacheDir: string,
): Promise<{
  pcmById: Map<string, Int16Array>;
  timeline: Timeline | null;
  missing: string[];
}> {
  const pcmById = new Map<string, Int16Array>();
  const missing: string[] = [];
  for (const { clip, request, take, cacheDir: own, cut } of requests) {
    const cached = await speechPcm(request, own ?? cacheDir, null, take);
    if (!cached) missing.push(clip.clipId);
    else {
      const samples = trimmedSamples(cached.pcm);
      pcmById.set(clip.clipId, cut ? samples.subarray(...cut) : samples);
    }
  }
  if (missing.length) return { pcmById, timeline: null, missing };
  const timeline = placeTimeline(steps, (id) => pcmById.get(id)!.length);
  return { pcmById, timeline, missing };
}

/** 세트 음원의 표본 — 신호음 자리에 차임, 조각 자리에 조각, 나머지는 쉼(검토 M4 — 시험이 지킨다). */
export function mixSetAudio(
  timeline: Timeline,
  pcmById: (clipId: string) => Int16Array,
  chime: Int16Array,
): Int16Array {
  const out = new Int16Array(timeline.totalSamples);
  for (const signal of timeline.signals) {
    if (signal.endSample - signal.startSample !== chime.length)
      throw new Error("시작 신호음 자리와 차임 길이가 다릅니다.");
    out.set(chime, signal.startSample);
  }
  for (const clip of timeline.clips)
    out.set(pcmById(clip.clipId), clip.startSample);
  return out;
}

/** 차례표 파일의 조각 시각(ms) — `check-transcripts` 가 지금 원고 · 고른 녹음과 같은 음원인지 견준다. */
export const timelineClipsForFile = (timeline: Timeline) =>
  timeline.clips.map((clip) => ({
    clipId: clip.clipId,
    role: clip.role,
    itemNumber: clip.itemNumber ?? null,
    lineIndex: clip.lineIndex ?? null,
    startMs: samplesToMs(clip.startSample),
    endMs: samplesToMs(clip.endSample),
  }));

async function main() {
  const ref = refFromArgs();
  if (!isBank(ref)) guardPilotRound(ref);
  const level = levelFromArgs();
  const yes = hasYes();
  // 원고 지문은 원고를 읽기 전에 잰다 — 그 사이에 원고가 바뀌면 남긴 지문이 옛것이라 표지가 «다시 합성 대기»로 닫힌다(3F2).
  const sourceSha256 = sourceFileSha256(
    path.join(levelDir(ref, level), "source.json"),
  );
  const { source, steps, requests, voices } = speechRequests(ref, level);
  const cacheDir = clipCacheDir(ref);

  const started = Date.now();
  // 1) 계획 — 캐시에 없는 조각과 어림 값. 사기 전에 예산 문을 지난다.
  const absent = requests.filter(
    ({ request, take, cacheDir: own }) =>
      !hasSpeech(request, own ?? cacheDir, take),
  );
  const missing = isBank(ref) ? uniqueSpeech(absent) : absent;
  const allChars = requests.reduce((n, r) => n + r.request.input.length, 0);
  let bought = 0;
  let boughtChars = 0;
  let boughtInputChars = 0;
  if (missing.length) {
    const missingChars = missing.reduce(
      (n, r) =>
        n + r.request.input.length + (r.request.instructions?.length ?? 0),
      0,
    );
    const missingSeconds = missing.reduce(
      (n, r) => n + estimateSpeechSeconds(r.request),
      0,
    );
    const planUsd = estimateTtsUsd(missingSeconds, missingChars);
    console.log(
      `[${roundLabel(ref)} ${level}] 조각 ${requests.length}개(글 ${allChars}자) 가운데 캐시에 없는 것 ${missing.length}개` +
        ` · 어림 말 길이 ${(missingSeconds / 60).toFixed(1)}분 · 어림 값 US$${planUsd.toFixed(3)}`,
    );
    budgetGate({ ref, command: `synthesize ${level}`, planUsd, yes });
    if (!yes) {
      console.log("계획만 출력했습니다. 합성하려면 --yes 를 붙이세요.");
      return;
    }
    const key = readKeyFromFile(openAiEnvFile(ref), openAiKeyName(ref));
    await mapLimit(missing, 4, async ({ request, take, cacheDir: own }) => {
      const result = await speechPcm(request, own ?? cacheDir, key, take);
      if (result && !result.cached) {
        bought++;
        boughtChars += request.input.length;
        boughtInputChars +=
          request.input.length + (request.instructions?.length ?? 0);
      }
    });
  }

  // 2) 잇기 — 캐시만.
  const placed = await placeCachedClips(steps, requests, cacheDir);
  if (!placed.timeline)
    throw new Error(`캐시에 없는 조각: ${placed.missing.join(", ")}`);
  const timeline = placed.timeline;
  const pcmOf = (id: string) => placed.pcmById.get(id)!;
  const chime = startChimePcm();
  const out = mixSetAudio(timeline, pcmOf, chime);
  const sharedDir = sharedDirFor(ref);
  mkdirSync(sharedDir, { recursive: true });
  const chimeFile = path.join(sharedDir, "start-chime.wav");
  const chimeWav = wavBytes(chime);
  if (!existsSync(chimeFile) || !readFileSync(chimeFile).equals(chimeWav))
    writeFileAtomic(chimeFile, chimeWav);

  // 3) 계약 parse 먼저 — 실패하면 아무것도 덮지 않는다(새 음원 옆에 옛 set · timeline 이 남지 않게).
  const spans = itemSpans(timeline, sharedWithMap(source));
  // 그림이 세트 폴더 `images/` 에 다 와 있으면 정식 열쇠로(`attach-images.ts` 와 같은 규칙 — 다시 합성해도 풀리지 않게).
  // 은행의 그림 자리는 비워 둔다(`pending/`) — 싣는 꼴이 정해지면 붙인다.
  const set = isBank(ref)
    ? toBankSet(source, spans, ref)
    : attachImages(
        toPracticeSet(source, spans, ref),
        ref,
        level,
        imageFileSize(ref, level),
        {
          briefs: imageBriefs(source),
          manifest: readImageManifest(imagesDir(ref, level)),
        },
      ).set;

  const dir = levelDir(ref, level);
  mkdirSync(dir, { recursive: true });
  const rawFile = path.join(dir, `audio.raw.${process.pid}.tmp`);
  const mp3Temp = path.join(dir, `audio.${process.pid}.tmp.mp3`);
  try {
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
      mp3Temp,
    ]);
    renameSync(mp3Temp, path.join(dir, "audio.mp3"));
  } finally {
    rmSync(rawFile, { force: true });
    rmSync(mp3Temp, { force: true });
  }
  writeFileAtomic(
    path.join(dir, "set.json"),
    `${JSON.stringify(set, null, 2)}\n`,
  );
  writeFileAtomic(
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
        clips: timelineClipsForFile(timeline),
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
    /** 이 세트를 지은 원고의 지문 — 표지 · 그림 붙이기가 «원고가 세트보다 새것»을 이것으로 가린다(3F2). */
    sourceSha256,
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
  writeFileAtomic(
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
