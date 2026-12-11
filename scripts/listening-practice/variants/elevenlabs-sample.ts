/**
 * ElevenLabs 견줌 — **같은 두 문항만**(중 세트 10번 독백 · 13번 대화) 같은 방식(문장 하나씩 합성 → 같은 쉼으로 잇기)으로
 * 만들어 OpenAI 판과 나란히 둔다. 두 판 모두 같은 전사 모델로 받아 적어 낱말 오류율을 견준다.
 *
 *   npx tsx scripts/listening-practice/variants/elevenlabs-sample.ts --grade 중2 --round 2026-2 --pilot            # 계획(글자 수 · 값)
 *   npx tsx scripts/listening-practice/variants/elevenlabs-sample.ts --grade 중2 --round 2026-2 --pilot --yes      # 합성 + 전사(값 듦)
 *
 * 시범 회차에 쓰므로 `--pilot` 이 있어야 돈다(검토 F5). 예산 문(`lib/budget.ts`)은 OpenAI 몫만 세므로 이 도구에는 없다.
 *
 * 엔진은 OpenAI 로 정해졌다(원장님 2026-12-11) — 이 도구는 시범의 견줌 기록을 다시 낼 때만 쓴다.
 *
 * 키: `ELEVENLABS_API_KEY` 는 at-lec 의 `.env.local` 에서 **읽기만** 한다(그 폴더의 다른 것은 만지지 않는다).
 * 내는 것(저장소 밖): `listening-variants/{학년}/{해-회}/compare/` — `openai-q10.mp3` · `elevenlabs-q10.mp3` · … · `compare.json`.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  ELEVENLABS_ENV_FILE,
  NGSL_FORMS_CSV,
  NGSL_STATS_CSV,
  OPENAI_ENV_FILE,
  hasYes,
  levelDir,
  readKeyFromFile,
  roundFromArgs,
  guardPilotRound,
  variantRoot,
  type RoundRef,
} from "./lib/paths";
import { speechRequests } from "./synthesize";
import { transcribe, withRetry } from "./lib/openai";
import { SAMPLE_RATE, trimSilence } from "./lib/timeline";
import {
  ELEVENLABS_USD_PER_1K_CHARS,
  OPENAI_TRANSCRIBE_MODEL,
  OPENAI_TRANSCRIBE_USD_PER_MINUTE,
} from "./lib/voices";
import { lineErrors } from "./lib/transcriptCheck";
import {
  FALLBACK_TRANSCRIBE_MODEL,
  TRUNCATION_DELETE_SHARE,
} from "./check-transcripts";
import { nameTokens } from "./lib/metrics";
import { parseNgsl, werTokens } from "./lib/textMetrics";
import type { CastMember } from "./lib/source";

export const COMPARE_LEVEL = "mid" as const;
export const COMPARE_ITEMS = [10, 13] as const;
export const ELEVENLABS_MODEL = "eleven_multilingual_v2";
const compareDir = (ref: RoundRef) => path.join(variantRoot(ref), "compare");

interface ElevenVoice {
  voice_id: string;
  name: string;
  category?: string;
  labels?: Record<string, string>;
}

/** 역할마다 미리 만든(premade) 목소리 하나 — 미국 억양 · 성별 · 나이로 고른다(같은 목록이면 같은 결과). */
export function pickElevenVoices(
  voices: ElevenVoice[],
): Record<CastMember["role"], ElevenVoice> {
  const premade = voices
    .filter((v) => (v.category ?? "premade") === "premade")
    .sort((a, b) => a.name.localeCompare(b.name));
  const find = (gender: string, ages: string[]) => {
    const pool = premade.filter((v) => v.labels?.gender === gender);
    const american = pool.filter((v) =>
      /american/i.test(v.labels?.accent ?? ""),
    );
    for (const list of [american, pool])
      for (const age of ages) {
        const hit = list.find(
          (v) => (v.labels?.age ?? "").replace(/[\s-]/g, "_") === age,
        );
        if (hit) return hit;
      }
    if (!pool.length) throw new Error(`${gender} 목소리가 없습니다.`);
    return pool[0];
  };
  return {
    man: find("male", ["middle_aged", "young"]),
    woman: find("female", ["middle_aged", "young"]),
    boy: find("male", ["young"]),
    girl: find("female", ["young"]),
  };
}

function decodeToPcm(audio: Buffer): Int16Array {
  const out = execFileSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      "pipe:0",
      "-f",
      "s16le",
      "-ar",
      String(SAMPLE_RATE),
      "-ac",
      "1",
      "pipe:1",
    ],
    { input: audio, maxBuffer: 64 * 1024 * 1024 },
  );
  return new Int16Array(out.buffer, out.byteOffset, Math.floor(out.length / 2));
}

function encodeMp3(pcm: Int16Array, file: string) {
  execFileSync(
    "ffmpeg",
    [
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
      "pipe:0",
      "-codec:a",
      "libmp3lame",
      "-b:a",
      "96k",
      file,
    ],
    { input: Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength) },
  );
}

function cutMp3(file: string, startMs: number, endMs: number): Buffer {
  return execFileSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      file,
      "-ss",
      (startMs / 1000).toFixed(3),
      "-to",
      (endMs / 1000).toFixed(3),
      "-ac",
      "1",
      "-codec:a",
      "libmp3lame",
      "-b:a",
      "96k",
      "-f",
      "mp3",
      "pipe:1",
    ],
    { maxBuffer: 64 * 1024 * 1024 },
  );
}

async function elevenSpeech(
  cacheDir: string,
  key: string | null,
  voiceId: string,
  text: string,
  speed: number,
): Promise<Buffer | null> {
  const body = {
    text,
    model_id: ELEVENLABS_MODEL,
    voice_settings: {
      stability: 0.5,
      similarity_boost: 0.75,
      style: 0,
      use_speaker_boost: true,
      speed,
    },
  };
  const hash = createHash("sha256")
    .update(JSON.stringify({ voiceId, body }))
    .digest("hex");
  const file = path.join(cacheDir, `${hash}.mp3`);
  if (existsSync(file)) return readFileSync(file);
  if (!key) return null;
  const audio = await withRetry(`eleven ${text.slice(0, 30)}`, async () => {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": key,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(120_000),
      },
    );
    if (!response.ok)
      throw new Error(
        `ElevenLabs ${response.status}: ${(await response.text()).slice(0, 200)}`,
      );
    return Buffer.from(await response.arrayBuffer());
  });
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, audio);
  writeFileSync(
    file.replace(/\.mp3$/, ".json"),
    JSON.stringify({ voiceId, ...body }, null, 2),
  );
  return audio;
}

async function main() {
  const ref = roundFromArgs();
  guardPilotRound(ref);
  const COMPARE_DIR = compareDir(ref);
  const yes = hasYes();
  const { source } = speechRequests(ref, COMPARE_LEVEL);
  const items = source.items.filter((item) =>
    (COMPARE_ITEMS as readonly number[]).includes(item.number),
  );
  const chars = items.reduce(
    (n, item) => n + item.lines.reduce((m, line) => m + line.en.length, 0),
    0,
  );
  const usd = (chars / 1000) * ELEVENLABS_USD_PER_1K_CHARS;
  if (!yes) {
    console.log(
      `ElevenLabs ${ELEVENLABS_MODEL} · ${COMPARE_LEVEL} ${COMPARE_ITEMS.join(" · ")}번 · 문장 ${items.reduce((n, i) => n + i.lines.length, 0)}개 · ${chars}자 · 어림 US$${usd.toFixed(3)} (+ 전사 두 판)`,
    );
    console.log("계획만 출력했습니다. 하려면 --yes 를 붙이세요.");
    return;
  }
  const elevenKey = readKeyFromFile(ELEVENLABS_ENV_FILE, "ELEVENLABS_API_KEY");
  const openaiKey = readKeyFromFile(OPENAI_ENV_FILE, "OPENAI_API_KEY");
  const started = Date.now();
  const voicesResponse = await fetch(
    "https://api.elevenlabs.io/v2/voices?page_size=100",
    {
      headers: { "xi-api-key": elevenKey },
    },
  );
  if (!voicesResponse.ok)
    throw new Error(`목소리 목록 ${voicesResponse.status}`);
  const voices = pickElevenVoices(
    ((await voicesResponse.json()) as { voices: ElevenVoice[] }).voices,
  );

  const timeline = JSON.parse(
    readFileSync(
      path.join(levelDir(ref, COMPARE_LEVEL), "timeline.json"),
      "utf8",
    ),
  ) as {
    spans: { number: number; dialogueStartMs: number; dialogueEndMs: number }[];
  };
  const synthesis = JSON.parse(
    readFileSync(
      path.join(levelDir(ref, COMPARE_LEVEL), "synthesis.json"),
      "utf8",
    ),
  ) as {
    voices: Record<string, string>;
  };
  const list = parseNgsl(
    readFileSync(NGSL_FORMS_CSV, "utf8"),
    readFileSync(NGSL_STATS_CSV, "utf8"),
  );
  mkdirSync(COMPARE_DIR, { recursive: true });
  const rows = [];
  let elevenChars = 0;
  let transcribeSeconds = 0;
  for (const item of items) {
    // ElevenLabs — 같은 쉼(`turnPauseMs`)으로 잇는다. 빠르기는 ElevenLabs 의 speed(0.7~1.2)에 세트 값을 그대로.
    const pause = new Int16Array(
      Math.round((source.turnPauseMs / 1000) * SAMPLE_RATE),
    );
    const parts: Int16Array[] = [];
    for (const [index, line] of item.lines.entries()) {
      const role = source.cast[line.who].role;
      const audio = await elevenSpeech(
        path.join(COMPARE_DIR, "_eleven-cache"),
        elevenKey,
        voices[role].voice_id,
        line.en,
        source.speechSpeed,
      );
      elevenChars += line.en.length;
      const pcm = decodeToPcm(audio!);
      const { start, end } = trimSilence(pcm);
      if (index > 0) parts.push(pause);
      parts.push(pcm.subarray(start, end));
    }
    const total = new Int16Array(parts.reduce((n, p) => n + p.length, 0));
    let cursor = 0;
    for (const part of parts) {
      total.set(part, cursor);
      cursor += part.length;
    }
    const label = `q${item.number}`;
    const elevenFile = path.join(COMPARE_DIR, `elevenlabs-${label}.mp3`);
    encodeMp3(total, elevenFile);
    const span = timeline.spans.find((s) => s.number === item.number)!;
    const openaiAudio = cutMp3(
      path.join(levelDir(ref, COMPARE_LEVEL), "audio.mp3"),
      span.dialogueStartMs - 150,
      span.dialogueEndMs + 250,
    );
    const openaiFile = path.join(COMPARE_DIR, `openai-${label}.mp3`);
    writeFileSync(openaiFile, openaiAudio);

    const lines = item.lines.map((line) => line.en);
    const names = [...nameTokens(lines, list)].flatMap((name) =>
      werTokens(name),
    );
    const result: Record<string, unknown> = {
      number: item.number,
      type: item.type,
    };
    for (const [engine, file] of [
      ["openai", openaiFile],
      ["elevenlabs", elevenFile],
    ] as const) {
      const audio = readFileSync(file);
      const seconds = Number(
        execFileSync("ffprobe", [
          "-v",
          "error",
          "-show_entries",
          "format=duration",
          "-of",
          "csv=p=0",
          file,
        ])
          .toString()
          .trim(),
      );
      transcribeSeconds += seconds;
      let text = await transcribe(audio, path.basename(file), {
        key: openaiKey,
        model: OPENAI_TRANSCRIBE_MODEL,
        language: "en",
      });
      let check = lineErrors(lines, text, names);
      let transcribedWith = OPENAI_TRANSCRIBE_MODEL;
      // 문항 검사와 같은 규칙 — 받아 적기가 멈추면(원고 낱말 30% 넘게 빠짐) 다른 전사 모델로 한 번 더.
      if (
        check.refWords &&
        check.deletions / check.refWords > TRUNCATION_DELETE_SHARE
      ) {
        const second = await transcribe(audio, path.basename(file), {
          key: openaiKey,
          model: FALLBACK_TRANSCRIBE_MODEL,
          language: "en",
        });
        const secondCheck = lineErrors(lines, second, names);
        transcribeSeconds += seconds;
        if (secondCheck.wer < check.wer) {
          text = second;
          check = secondCheck;
          transcribedWith = FALLBACK_TRANSCRIBE_MODEL;
        }
      }
      result[engine] = {
        file,
        seconds: Number(seconds.toFixed(2)),
        wer: Number(check.wer.toFixed(4)),
        transcribedWith,
        criticalMisses: check.criticalMisses,
        transcript: text,
      };
    }
    rows.push(result);
  }
  const report = {
    level: COMPARE_LEVEL,
    items: COMPARE_ITEMS,
    elevenlabs: {
      model: ELEVENLABS_MODEL,
      outputFormat: "mp3_44100_128",
      speed: source.speechSpeed,
      voices: Object.fromEntries(
        Object.entries(voices).map(([role, v]) => [
          role,
          { id: v.voice_id, name: v.name, labels: v.labels },
        ]),
      ),
      chars: elevenChars,
      estimatedUsd: Number(
        ((elevenChars / 1000) * ELEVENLABS_USD_PER_1K_CHARS).toFixed(4),
      ),
    },
    openai: { voices: synthesis.voices },
    transcribe: {
      model: OPENAI_TRANSCRIBE_MODEL,
      seconds: Number(transcribeSeconds.toFixed(1)),
      estimatedUsd: Number(
        ((transcribeSeconds / 60) * OPENAI_TRANSCRIBE_USD_PER_MINUTE).toFixed(
          4,
        ),
      ),
    },
    wallSeconds: Math.round((Date.now() - started) / 1000),
    rows,
  };
  writeFileSync(
    path.join(COMPARE_DIR, "compare.json"),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  for (const row of rows as {
    number: number;
    openai: { wer: number; seconds: number };
    elevenlabs: { wer: number; seconds: number };
  }[])
    console.log(
      `${row.number}번 — OpenAI ${row.openai.seconds}초 WER ${(row.openai.wer * 100).toFixed(1)}% · ElevenLabs ${row.elevenlabs.seconds}초 WER ${(row.elevenlabs.wer * 100).toFixed(1)}%`,
    );
  console.log(
    `ElevenLabs 목소리: ${Object.entries(voices)
      .filter(([r]) => r === "man" || r === "woman")
      .map(([r, v]) => `${r}=${v.name}`)
      .join(
        ", ",
      )} · ${elevenChars}자 ≈ US$${report.elevenlabs.estimatedUsd} · 전사 ≈ US$${report.transcribe.estimatedUsd}`,
  );
}

if (process.argv[1]?.endsWith("elevenlabs-sample.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
