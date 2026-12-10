/**
 * 원본 음원을 영어로 받아 적어(whisper-1 · `language=en` · 낱말 시각) 문항마다 대화 구간과 원본의 대화 속도를 잰다.
 * metrics 의 «속도 — 원본 대비» 기준이 이 값을 쓴다.
 *
 * 원본에는 문항 사이에도 배경음이 깔려 있어 무음 검출로는 경계가 안 나온다(음량이 끝까지 -20 ~ -25dB).
 * 언어를 정하지 않으면 whisper 가 첫 30초(한국어 안내)로 한국어를 고르고 영어 대화를 한국어로 **옮겨** 적는다
 * (고3 2025-1: 낱말 818개 가운데 영어 2개 — 대본 앞부분을 길잡이(prompt)로 줘도 같았다, 2026-12-11).
 * 그래서 영어로 받아 적고 문항마다 대본의 앞 · 뒤 다섯 낱말을 맞대 대화의 처음과 끝을 찾는다(`alignDialogueSpans`).
 * 값은 원본 길이 × $0.006/분(한 회차 $0.10 ~ 0.15). 전사 API 상한(25MB)을 넘는 원본(고등 모두)은 임시 사본을 줄여 보낸다.
 *
 *   npx tsx scripts/listening-practice/variants/measure-original.ts --grade 고1 --round 2025-1            # 계획만
 *   npx tsx scripts/listening-practice/variants/measure-original.ts --grade 고1 --round 2025-1 --yes      # 전사(값 듦)
 *   npx tsx scripts/listening-practice/variants/measure-original.ts --grade 고1 --round 2025-1 --analyze  # 대화 구간 · 속도
 *
 * 시범(중2 2026-2)은 언어를 정하지 않은 첫 판(`whisper-1.words.json` — 번호 · 발문의 한국어 시각)으로 쟀다 —
 * 그 파일이 있으면 `--analyze` 가 예전 짜임 표(`summarizeOriginalStructure`)도 같이 낸다.
 *
 * 🔴 원본은 읽기만 한다. 전사 글(원본 대본)은 저장소 밖 `_original-structure/` 에만 둔다 —
 *    저장소 보고서에는 수치만 옮긴다.
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import {
  OPENAI_ENV_FILE,
  hasYes,
  originalDir,
  originalStructureDir,
  readKeyFromFile,
  roundFromArgs,
  roundLabel,
  type RoundRef,
} from "./lib/paths";
import {
  alignDialogueSpans,
  dialogueWpmFromSpans,
  summarizeOriginalStructure,
  type WhisperWord,
} from "./lib/originalStructure";
import { readOriginalScriptPdf } from "./lib/originalScript";

const files = (ref: RoundRef) => ({
  audio: path.join(originalDir(ref), "audio.mp3"),
  dir: originalStructureDir(ref),
  /** 시범의 첫 판(언어를 정하지 않음). */
  words: path.join(originalStructureDir(ref), "whisper-1.words.json"),
  /** 영어로 받아 적은 판 — 새 회차는 이것 하나. */
  english: path.join(originalStructureDir(ref), "whisper-1.en.words.json"),
  summary: path.join(originalStructureDir(ref), "structure.json"),
});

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

/** 전사 API 의 파일 상한은 25MB(26,214,400바이트)다 — 넉넉히 24MB 를 넘으면 줄인 사본을 보낸다. */
export const WHISPER_UPLOAD_LIMIT_BYTES = 24_000_000;
export const needsSmallerUpload = (bytes: number) =>
  bytes > WHISPER_UPLOAD_LIMIT_BYTES;

/**
 * 보낼 음원 — 상한 안이면 원본 그대로, 넘으면 임시 폴더에 모노 64kbps 사본을 만든다(시각은 같다).
 * 고등 원본은 모두 31 ~ 35MB 라 상한을 넘는다(2026-12-11). 원본은 건드리지 않는다.
 */
function uploadableAudio(audio: string): { file: string; cleanup: () => void } {
  if (!needsSmallerUpload(statSync(audio).size))
    return { file: audio, cleanup: () => {} };
  const dir = mkdtempSync(path.join(tmpdir(), "listening-measure-"));
  const file = path.join(dir, "audio-mono-64k.mp3");
  execFileSync("ffmpeg", [
    "-y",
    "-hide_banner",
    "-loglevel",
    "error",
    "-i",
    audio,
    "-ac",
    "1",
    "-b:a",
    "64k",
    file,
  ]);
  return { file, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

async function transcribe(ref: RoundRef) {
  const { audio, dir, english } = files(ref);
  const key = readKeyFromFile(OPENAI_ENV_FILE, "OPENAI_API_KEY");
  const upload = uploadableAudio(audio);
  const bytes = (() => {
    try {
      return readFileSync(upload.file);
    } finally {
      upload.cleanup();
    }
  })();
  const form = new FormData();
  form.append("file", new Blob([bytes], { type: "audio/mpeg" }), "audio.mp3");
  form.append("model", "whisper-1");
  // 언어를 정하지 않으면 영어 대화를 한국어로 옮겨 적는다(위 머리말) — 영어로 정한다.
  form.append("language", "en");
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
  mkdirSync(dir, { recursive: true });
  writeFileSync(english, text);
  console.log(`전사를 받아 두었습니다: ${english}`);
}

async function main() {
  const ref = roundFromArgs();
  const { audio, words, english, summary: summaryFile } = files(ref);
  const seconds = durationSeconds(audio);
  if (process.argv.includes("--analyze")) {
    const read = (file: string) =>
      (JSON.parse(readFileSync(file, "utf8")) as { words: WhisperWord[] })
        .words;
    if (!existsSync(english) && !existsSync(words))
      throw new Error("받아 둔 전사가 없습니다 — --yes 로 먼저 전사하세요.");
    const summary: Record<string, unknown> = {
      round: roundLabel(ref),
      durationSeconds: Math.round(seconds * 100) / 100,
    };
    // 시범의 첫 판(한국어 번호 · 발문 시각) — 있으면 예전 표도 같이.
    if (existsSync(words))
      Object.assign(summary, summarizeOriginalStructure(read(words), seconds));
    if (existsSync(english)) {
      const script = readOriginalScriptPdf(
        path.join(originalDir(ref), "script.pdf"),
      );
      const spans = alignDialogueSpans(read(english), script);
      const dialogue = dialogueWpmFromSpans(spans);
      summary.dialogue = {
        method: "whisper-1 language=en · 대본 맞대기",
        ...dialogue,
        spans,
      };
      console.log(
        `[${roundLabel(ref)}] 원본 대본 ${script.length}문항(말 있는 것) 가운데 대화 구간을 찾은 것 ${spans.length} · 속도에 쓴 것 ${dialogue.used.length} · 원본 대화 속도 ${dialogue.wpm === null ? "—" : dialogue.wpm.toFixed(0)} wpm`,
      );
    }
    writeFileSync(summaryFile, `${JSON.stringify(summary, null, 2)}\n`);
    return;
  }
  const cost = (seconds / 60) * 0.006;
  console.log(
    `[${roundLabel(ref)}] 원본 음원 ${seconds.toFixed(1)}초 · whisper-1 전사 어림 US$${cost.toFixed(3)}`,
  );
  if (!hasYes()) {
    console.log("계획만 출력했습니다. 전사하려면 --yes 를 붙이세요.");
    return;
  }
  await transcribe(ref);
}

if (process.argv[1]?.endsWith("measure-original.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
