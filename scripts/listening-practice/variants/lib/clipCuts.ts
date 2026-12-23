/**
 * 되풀이한 말을 잘라 살린다(값 0) — 합성이 짧은 말을 두 번 읽거나 앞을 흘리고 다시 읽는 일이 조각 백에 몇 번 있다.
 * 사이의 쉼에서 앞이나 뒤만 남겼을 때 대본과 낱말까지 똑같이 들리는 것만 쓴다(고르는 일은 `bank-voice.ts`).
 */
import { SAMPLE_RATE } from "./timeline";

/** 깎은 소리의 [처음, 끝) 표본. */
export type ClipCut = [number, number];

const FRAME = Math.round(SAMPLE_RATE * 0.02);
const THRESHOLD = 300;
/** 이만큼은 쉬어야 말과 말 사이로 본다. */
const MIN_GAP_FRAMES = 10;
/** 말끝의 여운과 첫소리를 자르지 않게 남기는 자리. */
const TAIL = Math.round(SAMPLE_RATE * 0.08);
const HEAD = Math.round(SAMPLE_RATE * 0.04);

/** 쉼마다 앞만 · 뒤만 남긴 후보 — 긴 쉼부터. */
export function cutCandidates(samples: Int16Array): ClipCut[] {
  const gaps: { start: number; end: number }[] = [];
  let from = -1;
  for (let start = 0; start < samples.length; start += FRAME) {
    let loud = false;
    for (let i = start; i < Math.min(start + FRAME, samples.length); i++)
      if (Math.abs(samples[i]) >= THRESHOLD) {
        loud = true;
        break;
      }
    if (!loud) {
      if (from < 0) from = start;
      continue;
    }
    if (from > 0 && start - from >= MIN_GAP_FRAMES * FRAME)
      gaps.push({ start: from, end: start });
    from = -1;
  }
  return gaps
    .sort((a, b) => b.end - b.start - (a.end - a.start))
    .slice(0, 4)
    .flatMap(({ start, end }): ClipCut[] => [
      [0, Math.min(start + TAIL, end)],
      [Math.max(end - HEAD, start), samples.length],
    ]);
}
