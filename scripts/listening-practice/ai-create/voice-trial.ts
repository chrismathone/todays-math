/**
 * AI 듣기의 목소리 견줌 — 같은 짧은 원고를 후보마다 읽혀 mp3 로 둔다(원장님이 듣고 고르신다).
 *
 *   npx tsx scripts/listening-practice/ai-create/voice-trial.ts --out <저장소 밖 폴더>            # 계획(글자 수 · 어림값)만
 *   npx tsx scripts/listening-practice/ai-create/voice-trial.ts --out <저장소 밖 폴더> --yes      # 실제로 산다
 *   … --only elevenlabs,openai-audio                                                             # 후보를 골라서
 *
 * 합성 · 무음 깎기 · 이어 붙이기는 제품과 같은 함수(`src/lib/english/listening/generate/`)다. mp3 로 바꾸는 것만 이 기계의
 * ffmpeg 를 쓴다. 다 만든 뒤 전사 모델로 받아 적어 원고와 견준다(글을 바꿔 읽은 곳을 찾는다).
 * 열쇠는 `variants/lib/paths.ts` 의 자리에서 읽기만 한다. Gemini 열쇠는 이 기계에 없어 그 후보는 «열쇠 없음»으로 건너뛴다.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  SAMPLES_PER_MS,
  joinSpeech,
  levelSpeech,
  padToMs,
  stretchSpeech,
  trimSilence,
  wavFromPcm,
} from "../../../src/lib/english/listening/generate/pcm";
import { createElevenLabsVoice } from "../../../src/lib/english/listening/generate/voices/elevenlabs";
import { createGeminiVoice } from "../../../src/lib/english/listening/generate/voices/gemini";
import {
  createOpenAiAudioVoice,
  createOpenAiRealtimeVoice,
} from "../../../src/lib/english/listening/generate/voices/openai";
import {
  LISTENING_VOICE_VENDORS,
  ListeningVoiceError,
  type ListeningVoiceVendor,
  type ListeningVoiceVendorId,
} from "../../../src/lib/english/listening/generate/voices/types";
import {
  ELEVENLABS_ENV_FILE,
  OPENAI_ENV_FILE,
  hasYes,
  readKeyFromFile,
} from "../variants/lib/paths";
import { lineErrors } from "../variants/lib/transcriptCheck";
import { TRIAL_LINES } from "./trial-script";

/** 이 도구 한 번에 쓸 수 있는 돈 — 어림값이 넘으면 사지 않는다. */
const MAX_USD = 1;
/** 받아 적기 — ElevenLabs Scribe. 값: https://elevenlabs.io/pricing/api (1시간 $0.20) */
const TRANSCRIBE_MODEL = "scribe_v2";
const TRANSCRIBE_USD_PER_MINUTE = 0.2 / 60;

const CREATE: Record<
  ListeningVoiceVendorId,
  (key: string) => ListeningVoiceVendor
> = {
  elevenlabs: (key) => createElevenLabsVoice(key),
  "elevenlabs-turbo": (key) => createElevenLabsVoice(key, "elevenlabs-turbo"),
  gemini: createGeminiVoice,
  "openai-realtime": (key) => createOpenAiRealtimeVoice(key),
  "openai-audio": createOpenAiAudioVoice,
};
const KEY_AT: Record<ListeningVoiceVendorId, [file: string, name: string]> = {
  elevenlabs: [ELEVENLABS_ENV_FILE, "ELEVENLABS_API_KEY"],
  "elevenlabs-turbo": [ELEVENLABS_ENV_FILE, "ELEVENLABS_API_KEY"],
  gemini: [OPENAI_ENV_FILE, "GEMINI_API_KEY"],
  "openai-realtime": [OPENAI_ENV_FILE, "OPENAI_API_KEY"],
  "openai-audio": [OPENAI_ENV_FILE, "OPENAI_API_KEY"],
};
const argument = (name: string) => {
  const at = process.argv.indexOf(name);
  return at < 0 ? undefined : process.argv[at + 1];
};
const keyFor = (id: ListeningVoiceVendorId) => {
  try {
    return readKeyFromFile(...KEY_AT[id]) || null;
  } catch {
    return null;
  }
};
const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}초`;

async function transcribe(file: string, key: string) {
  const form = new FormData();
  form.set("model_id", TRANSCRIBE_MODEL);
  form.set("tag_audio_events", "false");
  form.set("file", new Blob([readFileSync(file)]), path.basename(file));
  const response = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
    method: "POST",
    headers: { "xi-api-key": key },
    body: form,
    signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok) throw new Error(`전사 실패(${response.status})`);
  return ((await response.json()) as { text: string }).text;
}

/** 견줌은 고1 «중» 의 빠르기로 읽힌다(72세트에서 잰 말 구간 낱말 수). 한국어 안내는 본디 빠르기. */
const TARGET_WPM = 157;

async function record(vendor: ListeningVoiceVendor, out: string) {
  const slow = TARGET_WPM < vendor.wpm.normal * 0.9;
  const stretch = vendor.wpm[slow ? "slow" : "normal"] / TARGET_WPM;
  const started = Date.now();
  let usd = 0;
  const retold: string[] = [];
  const clips: { pcm: Int16Array; gapAfterMs: number }[] = [];
  for (const line of TRIAL_LINES) {
    const clip = await vendor.synthesize({
      text: line.text,
      speaker: line.speaker,
      slow: slow && line.speaker !== "N",
      signal: AbortSignal.timeout(60_000),
    });
    usd += clip.usd;
    if (clip.spokenText !== undefined && clip.spokenText.trim() !== line.text)
      retold.push(`${line.speaker}: ${clip.spokenText}`);
    clips.push({
      pcm: padToMs(
        levelSpeech(
          stretchSpeech(
            trimSilence(clip.pcm),
            line.speaker === "N" ? 1 : stretch,
          ),
        ),
      ),
      gapAfterMs: line.gapAfterMs,
    });
  }
  const joined = joinSpeech(clips);
  const wav = path.join(out, `${vendor.id}.wav`);
  const mp3 = path.join(out, `${vendor.id}.mp3`);
  writeFileSync(wav, wavFromPcm(joined.pcm));
  execFileSync("ffmpeg", [
    ...["-y", "-loglevel", "error", "-i", wav, "-map_metadata", "-1"],
    ...["-codec:a", "libmp3lame", "-b:a", "96k", mp3],
  ]);
  rmSync(wav);
  const words = (text: string) => text.split(/\s+/).length;
  const english = TRIAL_LINES.flatMap((line, i) =>
    line.speaker === "N" ? [] : [{ ...line, ...joined.spans[i] }],
  );
  return {
    mp3,
    usd,
    wpm: Math.round(
      english.reduce((sum, line) => sum + words(line.text), 0) /
        (english.reduce((sum, l) => sum + l.endMs - l.startMs, 0) / 60_000),
    ),
    retold,
    elapsedMs: Date.now() - started,
    audioMs: joined.pcm.length / SAMPLES_PER_MS,
    lines: TRIAL_LINES.map((line, i) => ({ ...line, ...joined.spans[i] })),
  };
}

async function main() {
  const out = argument("--out");
  if (!out || !path.isAbsolute(out))
    throw new Error("--out 에 저장소 밖 폴더의 절대 경로를 주세요.");
  const only = argument("--only")?.split(",");
  const unknown = only?.filter(
    (id) => !LISTENING_VOICE_VENDORS.some((known) => known === id),
  );
  if (unknown?.length) throw new Error(`모르는 후보: ${unknown.join(", ")}`);
  const chars = TRIAL_LINES.reduce((sum, line) => sum + line.text.length, 0);
  console.log(`원고 ${TRIAL_LINES.length}줄 · ${chars}자`);
  let total = 0;
  const ready: ListeningVoiceVendor[] = [];
  for (const id of LISTENING_VOICE_VENDORS) {
    if (only && !only.includes(id)) continue;
    const key = keyFor(id);
    if (!key) {
      console.log(`- ${id}: 열쇠 없음 — 건너뜀`);
      continue;
    }
    const vendor = CREATE[id](key);
    const usd = TRIAL_LINES.reduce((s, l) => s + vendor.estimateUsd(l.text), 0);
    total += usd + TRANSCRIBE_USD_PER_MINUTE;
    ready.push(vendor);
    console.log(`- ${id} (${vendor.model}): 어림 $${usd.toFixed(4)}`);
  }
  console.log(`합계 어림(전사 포함) $${total.toFixed(4)} · 상한 $${MAX_USD}`);
  if (total > MAX_USD) throw new Error("어림값이 상한을 넘어 멈춥니다.");
  if (!hasYes()) return console.log("계획만 냈습니다. 사려면 --yes");
  mkdirSync(out, { recursive: true });
  const transcribeKey = keyFor("elevenlabs");
  let spent = 0;
  const results = [];
  for (const vendor of ready) {
    try {
      const result = await record(vendor, out);
      spent += result.usd;
      let heard: string | null = null;
      let errors: number | null = null;
      if (transcribeKey) {
        heard = await transcribe(result.mp3, transcribeKey).catch(
          (cause: Error) => (console.log(`  ${cause.message}`), null),
        );
        spent += (result.audioMs / 60_000) * TRANSCRIBE_USD_PER_MINUTE;
        if (heard)
          errors = lineErrors(
            TRIAL_LINES.filter((l) => l.speaker !== "N").map((l) => l.text),
            heard.replace(/^[^A-Za-z]*/, ""),
          ).lines.reduce((sum, line) => sum + line.errors, 0);
      }
      results.push({
        id: vendor.id,
        model: vendor.model,
        voices: vendor.voices,
        ...result,
        heard,
        errors,
      });
      console.log(
        `${vendor.id}: ${result.mp3} · 소리 ${seconds(result.audioMs)} · 1분에 ${result.wpm}낱말 · 걸린 시간 ${seconds(result.elapsedMs)} · $${result.usd.toFixed(4)} · 받아 적기 흠 ${errors ?? "안 잼"} · 바꿔 읽음 ${result.retold.length}`,
      );
    } catch (cause) {
      const status = cause instanceof ListeningVoiceError ? cause.status : null;
      console.log(
        `${vendor.id}: 실패 — ${(cause as Error).message}${status ? ` (${status})` : ""}`,
      );
    }
  }
  writeFileSync(
    path.join(out, "trial.json"),
    JSON.stringify({ chars, spentUsd: spent, results }, null, 2),
  );
  console.log(`쓴 돈(전사 포함) $${spent.toFixed(4)}`);
}
main().catch((cause: Error) => {
  console.error(cause.message);
  process.exitCode = 1;
});
