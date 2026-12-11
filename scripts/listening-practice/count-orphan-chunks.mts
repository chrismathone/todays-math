/**
 * 듣기평가 연습(D-166) — 원본 연습 세트의 «문장 밖 덩이»를 센다(6차 검토 6S3 · 재는 자 · 아무것도 쓰지 않는다).
 *
 * 회차마다 세트(`set.json` · 없으면 `set.pending.json`)의 문항 음원 안에서 어느 문장 구간에도 들지 않는 큰 소리 덩이
 * (`originalEdges.ts` `orphanChunks`)를 찍는다. 쉼은 `build-original-sets.mts` 와 같은 `silencedetect` −35dB · 0.2초이고,
 * 소리 크기는 음원을 16kHz 모노로 풀어 10ms 칸의 RMS(dB)로 잰다. 번호 · 시각만 찍는다(대본 글 없음). 🔴 유료 호출 없음.
 *
 *   npx tsx scripts/listening-practice/count-orphan-chunks.mts [--only 고3/2025-1] [--sets …] [--originals …]
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { args, silenceSpans } from "./common.mts";

type EdgesModule = typeof import("@/lib/english/listening/originalEdges");
const loaded =
  (await import("@/lib/english/listening/originalEdges")) as EdgesModule & {
    default?: EdgesModule;
  };
const { orphanChunks } = loaded.default ?? loaded;

const options = args();
const sets = String(
  options.sets ?? "/Users/bagsoseon/todays-math-data/listening-original-sets",
);
const originals = String(
  options.originals ?? "/Users/bagsoseon/todays-math-data/listening-originals",
);
const only = typeof options.only === "string" ? options.only : undefined;

function loudness(audio: string): Float32Array {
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
  const cells = Math.floor(samples.length / 160);
  const db = new Float32Array(cells);
  for (let i = 0; i < cells; i++) {
    let sum = 0;
    for (let j = 0; j < 160; j++) sum += (samples[i * 160 + j] / 32768) ** 2;
    db[i] = 10 * Math.log10(sum / 160 + 1e-12);
  }
  return db;
}

interface SetFile {
  items: Array<{
    number: number;
    audio: { startMs: number; endMs: number };
    sentences: Array<{ startMs: number; endMs: number }>;
  }>;
}

let total = 0;
let inSetJson = 0;
for (const grade of readdirSync(sets).sort()) {
  if (!existsSync(path.join(originals, grade))) continue;
  for (const name of readdirSync(path.join(sets, grade)).sort()) {
    const id = `${grade}/${name}`;
    if (only && only !== id) continue;
    const dir = path.join(sets, grade, name);
    const file = ["set.json", "set.pending.json"].find((f) =>
      existsSync(path.join(dir, f)),
    );
    if (!file) continue;
    const set = JSON.parse(
      readFileSync(path.join(dir, file), "utf8"),
    ) as SetFile;
    const audioFile = path.join(originals, grade, name, "audio.mp3");
    const quiet = silenceSpans(audioFile, 0.2);
    const db = loudness(audioFile);
    const seen = new Set<string>();
    for (const item of set.items) {
      const key = `${item.audio.startMs}-${item.audio.endMs}`;
      if (seen.has(key)) continue; // 묶음 지문은 한 번만
      seen.add(key);
      for (const chunk of orphanChunks(
        item.audio,
        item.sentences,
        quiet,
        (ms) => db[Math.floor(ms / 10)] ?? -120,
      )) {
        total++;
        if (file === "set.json") inSetJson++;
        console.log(
          `${id} · ${item.number}번 · ${chunk.startMs} ~ ${chunk.endMs}ms · 큰 소리 ${chunk.loudMs}ms · ${file}`,
        );
      }
    }
  }
}
console.log(`문장 밖 덩이 ${total} · set.json 회차 ${inSetJson}`);
