/**
 * 듣기평가 연습(D-166) 수동 도구의 공용 조각 — 키 읽기 · PDF 글 · 음원 길이 · 전사 API 한 번 부르기.
 *
 * 🔴 사람(리드)만 실행한다. 시험에서 import 하지 않는다 — `VITEST` · `CI` 가 켜져 있으면 전사를 거절한다.
 * 🔴 키는 이 워크트리의 `.env` 가 아니라 main 의 `.env` 를 **경로로** 읽는다(워크트리에는 `.env` 가 없다).
 *    키 값은 찍지 않는다.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { parseArgs, parseCap } from "./cliArgs.mts";

export const MAIN_ENV = "/Users/bagsoseon/orca/todays-math/.env";
/** whisper-1 의 알려진 단가(분당 $0.006). 보고서의 «값»은 이 단가로 어림한 것이다 — 청구서로 확인할 것. */
export const WHISPER_USD_PER_MINUTE = 0.006;
/** whisper-1 한 번에 받는 파일 상한 25MB — 넘으면 모노로 다시 눌러 보낸다. */
export const WHISPER_MAX_BYTES = 24.5 * 1024 * 1024;

export function args(argv = process.argv.slice(2)) {
  return parseArgs(argv);
}

/** 값 상한(달러) — 숫자가 아니거나 음수거나 값이 없으면 거절하고 끝낸다(`parseCap`). */
export function capArg(value: string | true | undefined, fallback: number) {
  const cap = parseCap(value, fallback);
  if (cap === null) {
    console.error(
      `--cap 은 0 이상의 숫자여야 합니다(받은 값: ${value === true ? "(값 없음)" : String(value)}).`,
    );
    process.exit(2);
  }
  return cap;
}

export function refuseUnderTests() {
  if (process.env.VITEST || process.env.CI)
    throw new Error("시험 · CI 에서는 유료 전사 API 를 부르지 않습니다.");
}

export function readEnvKey(name: string, envPath = MAIN_ENV): string {
  const line = readFileSync(envPath, "utf8")
    .split(/\r?\n/)
    .find((row) => row.startsWith(`${name}=`));
  const value = line
    ?.slice(name.length + 1)
    .trim()
    .replace(/^(['"])(.*)\1$/, "$2");
  if (!value) throw new Error(`${envPath} 에 ${name} 이 없습니다.`);
  return value;
}

export function sha256(file: string) {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

export function audioSeconds(file: string): number {
  const out = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=nw=1:nk=1",
      file,
    ],
    { encoding: "utf8" },
  );
  return Number(out.trim());
}

export function pdfText(file: string): string {
  return execFileSync("pdftotext", ["-layout", file, "-"], {
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  });
}

/** [startMs, endMs) 를 모노 16kHz mp3 로 잘라 낸다(원본은 그대로). */
export function cutClip(
  audio: string,
  startMs: number,
  endMs: number,
  out: string,
) {
  execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-y",
      "-ss",
      (startMs / 1000).toFixed(3),
      "-to",
      (endMs / 1000).toFixed(3),
      "-i",
      audio,
      "-ac",
      "1",
      "-ar",
      "16000",
      "-b:a",
      "48k",
      out,
    ],
    { stdio: "ignore" },
  );
}

/** 파일이 상한을 넘으면 모노 32kbps 로 다시 누른 사본을 돌려준다(시각은 그대로). */
export function uploadable(file: string, scratchDir: string): string {
  if (statSync(file).size <= WHISPER_MAX_BYTES) return file;
  const out = path.join(scratchDir, `${path.parse(file).name}.mono32.mp3`);
  execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-y",
      "-i",
      file,
      "-ac",
      "1",
      "-ar",
      "16000",
      "-b:a",
      "32k",
      out,
    ],
    { stdio: "ignore" },
  );
  return out;
}

export interface WhisperWord {
  word: string;
  start: number;
  end: number;
}
export interface WhisperResponse {
  text: string;
  duration?: number;
  language?: string;
  words?: WhisperWord[];
}

/** OpenAI 전사 API 한 번. 단어 시각이 필요하면 `words: true`. */
export async function whisper(
  file: string,
  {
    key,
    words = false,
    language = "en",
    model = "whisper-1",
  }: { key: string; words?: boolean; language?: string; model?: string },
): Promise<{ response: WhisperResponse; elapsedMs: number; calls: number }> {
  refuseUnderTests();
  const form = new FormData();
  form.append(
    "file",
    new Blob([readFileSync(file)], { type: "audio/mpeg" }),
    path.basename(file),
  );
  form.append("model", model);
  form.append("language", language);
  form.append("temperature", "0");
  form.append("response_format", words ? "verbose_json" : "json");
  if (words) form.append("timestamp_granularities[]", "word");
  const started = Date.now();
  for (let attempt = 1; ; attempt += 1) {
    const response = await fetch(
      "https://api.openai.com/v1/audio/transcriptions",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${key}` },
        body: form,
      },
    );
    if (response.ok)
      return {
        response: (await response.json()) as WhisperResponse,
        elapsedMs: Date.now() - started,
        calls: attempt,
      };
    const body = await response.text();
    if (attempt >= 3 || (response.status !== 429 && response.status < 500))
      throw new Error(`전사 API ${response.status}: ${body.slice(0, 300)}`);
    await new Promise((resolve) => setTimeout(resolve, 2_000 * attempt));
  }
}

/**
 * ffmpeg silencedetect — `minSeconds`(기본 0.35초) 넘게 -35dB 아래인 자리(기록은 stderr 로 나온다).
 * 다시 전사할 조각 나누기는 0.35초, 문항 가장자리 자르기(`originalEdges.ts`)는 0.2초 — 번호 · 발문 읽기와 대화 사이의
 * 짧은 쉼까지 본다.
 */
export function silenceSpans(audio: string, minSeconds = 0.35) {
  const log = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-i",
      audio,
      "-af",
      `silencedetect=noise=-35dB:d=${minSeconds}`,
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

/**
 * 음원을 16kHz 모노(−1 ~ 1)로 푼다 — 소리 덩이 꼴(`originalSound.ts`)과 10ms 칸 크기(`soundLevels`)를 재려고. 🔴 유료 호출 없음.
 */
export function decodeMono16k(audio: string): Float32Array {
  const pcm = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      audio,
      "-ac",
      "1",
      "-ar",
      "16000",
      "-f",
      "s16le",
      "-",
    ],
    { maxBuffer: 1 << 30 },
  ).stdout;
  const samples = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length >> 1);
  return Float32Array.from(samples, (v) => v / 32768);
}

/** 16kHz 표본의 10ms 칸 크기(RMS dB) — 칸 `i` 는 `i * 10` ms 부터. */
export function soundLevels(samples: Float32Array): Float32Array {
  const cells = Math.floor(samples.length / 160);
  const db = new Float32Array(cells);
  for (let i = 0; i < cells; i++) {
    let sum = 0;
    for (let j = 0; j < 160; j++) sum += samples[i * 160 + j] ** 2;
    db[i] = 10 * Math.log10(sum / 160 + 1e-12);
  }
  return db;
}
