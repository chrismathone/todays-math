/**
 * 지어낸 세트의 소리 — 시연에서 재생 · 문장마다 듣기 · 구간의 끝을 귀로 확인하는 신호음(말이 아니다).
 * 문장마다 한 음, 말하는 사람마다 높이가 다르다. 세트 한 벌을 브라우저에서 바로 짓고 다시 쓴다.
 */
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";

/** 브라우저가 읽는 가장 낮은 표본율 — 20분짜리도 몇 MB */
const RATE = 3000;
const made = new Map<string, string>();

export function demoToneUrl(set: ListeningPracticeSet): string {
  const have = made.get(set.setId);
  if (have) return have;
  const end = Math.max(...set.items.map((i) => i.audio.endMs));
  const size = Math.ceil((end / 1000) * RATE);
  const bytes = new Uint8Array(44 + size).fill(128, 44);
  const view = new DataView(bytes.buffer);
  const text = (at: number, value: string) =>
    [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + size, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // 한 채널
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(36, "data");
  view.setUint32(40, size, true);
  for (const { sentences } of set.items)
    for (const line of sentences) {
      const from = Math.floor((line.startMs / 1000) * RATE);
      const to = Math.min(size, Math.floor((line.endMs / 1000) * RATE));
      const pitch =
        (line.speaker === "W" ? 330 : 220) * (1 + (line.index % 4) / 12);
      for (let i = from; i < to; i++) {
        const fade = Math.min(1, (i - from) / 150, (to - i) / 150);
        bytes[44 + i] =
          128 + 26 * fade * Math.sin((2 * Math.PI * pitch * (i - from)) / RATE);
      }
    }
  const url = URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
  made.set(set.setId, url);
  return url;
}
