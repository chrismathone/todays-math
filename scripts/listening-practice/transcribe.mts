/**
 * 듣기평가 연습(D-166) — 회차 음원 하나를 whisper-1 로 전사해 단어 시각을 받아 둔다.
 *
 * 🔴 사람(리드)만 실행 · 유료 API · `--call` 이 없으면 계획만 찍고 부르지 않는다. 시험에서 import 하지 않는다.
 * 🔴 결과는 저장소 밖에 둔다(원본 음원의 전사다 — 저장소 · 운영 DB 에 넣지 않는다).
 *
 *   npx tsx scripts/listening-practice/transcribe.mts \
 *     --audio /Users/bagsoseon/todays-math-data/listening-originals/중2/2026-2/audio.mp3 \
 *     --out /Users/bagsoseon/todays-math-data/listening-practice-work/asr/중2-2026-2.whisper-1.json \
 *     [--env /Users/bagsoseon/orca/todays-math/.env] [--call]
 */
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  args,
  audioSeconds,
  MAIN_ENV,
  readEnvKey,
  sha256,
  uploadable,
  whisper,
  WHISPER_USD_PER_MINUTE,
} from "./common.mts";
import { checkedOutPath } from "./outPath.mts";

const options = args();
const audio = String(options.audio ?? "");
if (!audio || !options.out) {
  console.error("--audio 와 --out 이 필요합니다.");
  process.exit(2);
}
// 저장소 안 · 원본 폴더 안이면 쓰기 전에 거절한다(검토 R3).
const out = checkedOutPath(String(options.out));
const seconds = audioSeconds(audio);
const plan = {
  audio,
  bytes: statSync(audio).size,
  sha256: sha256(audio),
  seconds,
  costUsdEstimate: Number(((seconds / 60) * WHISPER_USD_PER_MINUTE).toFixed(4)),
};
console.log(JSON.stringify({ plan }, null, 2));
if (options.call !== true) {
  console.log("--call 이 없어 부르지 않았습니다.");
  process.exit(0);
}
const scratch = mkdtempSync(path.join(os.tmpdir(), "listening-practice-"));
try {
  const file = uploadable(audio, scratch);
  const key = readEnvKey("OPENAI_API_KEY", String(options.env ?? MAIN_ENV));
  const requestedAt = new Date().toISOString();
  const { response, elapsedMs, calls } = await whisper(file, {
    key,
    words: true,
  });
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(
    out,
    JSON.stringify(
      {
        model: "whisper-1",
        language: "en",
        requestedAt,
        elapsedMs,
        calls,
        uploaded: file === audio ? "original" : "mono32",
        ...plan,
        words: (response.words ?? []).map((word) => ({
          text: word.word,
          startMs: Math.round(word.start * 1000),
          endMs: Math.round(word.end * 1000),
        })),
        text: response.text,
      },
      null,
      1,
    ),
  );
  console.log(
    JSON.stringify({
      out,
      words: response.words?.length ?? 0,
      elapsedMs,
      calls,
    }),
  );
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
