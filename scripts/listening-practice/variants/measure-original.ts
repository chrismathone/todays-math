/**
 * 원본 음원의 짜임을 잰다 — 처음 안내 · 번호와 발문(한국어) · 대화 · 문항 사이 쉼.
 *
 * 원본에는 문항 사이에도 배경음이 깔려 있어 무음 검출로는 경계가 안 나온다(음량이 끝까지 -20 ~ -25dB).
 * 그래서 whisper-1 의 낱말 시각(verbose_json · word)으로 잰다 — 전사 한 번 ≈ 20분 × $0.006.
 * (구간 시각은 30초 창에 붙어 어긋났다 — 첫 측정 2026-12-10 에서 버렸다.)
 *
 *   npx tsx scripts/listening-practice/variants/measure-original.ts          # 계획만
 *   npx tsx scripts/listening-practice/variants/measure-original.ts --yes    # 전사(값 듦)
 *   npx tsx scripts/listening-practice/variants/measure-original.ts --analyze  # 받아 둔 전사로 짜임 계산
 *
 * 🔴 원본은 읽기만 한다. 전사 글(원본 대본)은 저장소 밖 `_original-structure/` 에만 둔다 —
 *    저장소 보고서에는 수치만 옮긴다.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import {
  OPENAI_ENV_FILE,
  ORIGINAL_DIR,
  ORIGINAL_STRUCTURE_DIR,
  hasYes,
  readKeyFromFile,
} from "./lib/paths";
import {
  summarizeOriginalStructure,
  type WhisperWord,
} from "./lib/originalStructure";

const AUDIO = path.join(ORIGINAL_DIR, "audio.mp3");
const OUT = path.join(ORIGINAL_STRUCTURE_DIR, "whisper-1.words.json");
const SUMMARY = path.join(ORIGINAL_STRUCTURE_DIR, "structure.json");

function durationSeconds(file: string): number {
  const out = execFileSync("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=nw=1:nk=1",
    file,
  ]).toString();
  return Number(out.trim());
}

async function transcribe() {
  const key = readKeyFromFile(OPENAI_ENV_FILE, "OPENAI_API_KEY");
  const form = new FormData();
  form.append(
    "file",
    new Blob([readFileSync(AUDIO)], { type: "audio/mpeg" }),
    "audio.mp3",
  );
  form.append("model", "whisper-1");
  form.append("response_format", "verbose_json");
  // 구간 시각은 30초 창에 붙어 어긋난다(첫 측정에서 확인) — 낱말 시각으로 잰다.
  form.append("timestamp_granularities[]", "word");
  form.append("timestamp_granularities[]", "segment");
  const response = await fetch(
    "https://api.openai.com/v1/audio/transcriptions",
    {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: form,
    },
  );
  const text = await response.text();
  if (!response.ok)
    throw new Error(`전사 실패 ${response.status}: ${text.slice(0, 300)}`);
  mkdirSync(ORIGINAL_STRUCTURE_DIR, { recursive: true });
  writeFileSync(OUT, text);
  console.log(`전사를 받아 두었습니다: ${OUT}`);
}

async function main() {
  const seconds = durationSeconds(AUDIO);
  if (process.argv.includes("--analyze")) {
    if (!existsSync(OUT))
      throw new Error("받아 둔 전사가 없습니다 — --yes 로 먼저 전사하세요.");
    const parsed = JSON.parse(readFileSync(OUT, "utf8")) as {
      words: WhisperWord[];
    };
    const summary = summarizeOriginalStructure(parsed.words, seconds);
    writeFileSync(SUMMARY, JSON.stringify(summary, null, 2));
    console.log(JSON.stringify(summary, null, 2));
    return;
  }
  const cost = (seconds / 60) * 0.006;
  console.log(
    `원본 음원 ${seconds.toFixed(1)}초 · whisper-1 전사 어림 US$${cost.toFixed(3)}`,
  );
  if (!hasYes()) {
    console.log("계획만 출력했습니다. 전사하려면 --yes 를 붙이세요.");
    return;
  }
  await transcribe();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
