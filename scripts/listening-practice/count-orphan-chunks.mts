/**
 * 듣기평가 연습(D-166) — 원본 연습 세트의 «문장 밖 덩이»를 센다(6차 검토 6S3 · 재는 자 · 아무것도 쓰지 않는다).
 *
 * 회차마다 세트(`set.json` · 없으면 `set.pending.json`)의 문항 음원 안에서 어느 문장 구간에도 들지 않는 큰 소리 덩이
 * (`originalEdges.ts` `orphanChunks`)와 그 꼴(말소리 · 신호음 · 잡음 — `originalSound.ts`)을 찍는다. 말소리 꼴은 세트를 만들 때
 * 확인 목록(`orphan_speech`)에 든다. 쉼은 `build-original-sets.mts` 와 같은 `silencedetect` −35dB · 0.2초이고,
 * 소리 크기는 음원을 16kHz 모노로 풀어 10ms 칸의 RMS(dB)로 잰다. 번호 · 시각만 찍는다(대본 글 없음). 🔴 유료 호출 없음.
 *
 *   npx tsx scripts/listening-practice/count-orphan-chunks.mts [--only 고3/2025-1] [--sets …] [--originals …]
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { args, decodeMono16k, silenceSpans, soundLevels } from "./common.mts";

type EdgesModule = typeof import("@/lib/english/listening/originalEdges");
const loaded =
  (await import("@/lib/english/listening/originalEdges")) as EdgesModule & {
    default?: EdgesModule;
  };
const { orphanChunks } = loaded.default ?? loaded;
type SoundModule = typeof import("@/lib/english/listening/originalSound");
const soundLoaded =
  (await import("@/lib/english/listening/originalSound")) as SoundModule & {
    default?: SoundModule;
  };
const { chunkSound, chunkKind } = soundLoaded.default ?? soundLoaded;

const options = args();
const sets = String(
  options.sets ?? "/Users/bagsoseon/todays-math-data/listening-original-sets",
);
const originals = String(
  options.originals ?? "/Users/bagsoseon/todays-math-data/listening-originals",
);
const only = typeof options.only === "string" ? options.only : undefined;

interface SetFile {
  items: Array<{
    number: number;
    audio: { startMs: number; endMs: number };
    sentences: Array<{ startMs: number; endMs: number }>;
  }>;
}

let total = 0;
let inSetJson = 0;
const kinds = { speech: 0, tone: 0, noise: 0 };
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
    const samples = decodeMono16k(audioFile);
    const db = soundLevels(samples);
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
        const sound = chunkSound(
          samples.subarray(chunk.startMs * 16, chunk.endMs * 16),
        );
        const kind = chunkKind(sound);
        kinds[kind]++;
        console.log(
          `${id} · ${item.number}번 · ${chunk.startMs} ~ ${chunk.endMs}ms · 큰 소리 ${chunk.loudMs}ms · ${kind}` +
            ` (크기 변화 ${sound.deltaDb}dB · 유성 ${sound.voicedShare} · 높이 ${sound.f0Hz ?? "-"}Hz · 범위 ${sound.f0SpreadSt ?? "-"}반음) · ${file}`,
        );
      }
    }
  }
}
console.log(
  `문장 밖 덩이 ${total}(말소리 ${kinds.speech} · 신호음 ${kinds.tone} · 잡음 ${kinds.noise}) · 읽은 세트 파일이 set.json 인 것 ${inSetJson}`,
);
