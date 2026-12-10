/**
 * 전사 고치기(D-166) — 회차 전체를 한 번에 전사하면 whisper 가 한국어 안내를 영어로 옮긴 뒤 같은 문장을 수백 초
 * 되풀이하며 대화를 덮는 일이 있다(2026-12-11 · 24회차 가운데 여럿). 회차를 다시 부르지 않고, 맞춤이 안 된 문장
 * 앞뒤의 «맞은 문장» 사이만 짧게(조용한 곳에서 끊어) 다시 전사해 그 구간의 낱말만 바꿔 끼운다.
 *
 * 순수 함수만 둔다 — 자르기 · 전사 호출은 `scripts/listening-practice/repair-asr.mts`.
 */
import type { ListeningAsrWord } from "./sentenceAlign";

export interface ListeningTimeSpan {
  startMs: number;
  endMs: number;
}

interface AlignedSentenceLike extends ListeningTimeSpan {
  status: "aligned" | "review" | "unaligned";
  usableSpan?: boolean;
}

/**
 * 다시 전사할 구간. 믿는 문장(`aligned` 이고 쓸 수 있는 구간)을 닻으로, 그 밖의 문장마다 앞 닻의 끝 ~ 뒤 닻의 시작을
 * 잡고 `marginMs` 만큼 넓힌 뒤, `joinMs` 안으로 가까운 구간끼리 잇는다. 문장은 시각 차례여야 한다.
 */
export function repairSpans(
  sentences: readonly AlignedSentenceLike[],
  durationMs: number,
  { marginMs = 1_500, joinMs = 2_000 } = {},
): ListeningTimeSpan[] {
  const anchor = (s: AlignedSentenceLike) =>
    s.status === "aligned" && s.usableSpan !== false;
  const spans: ListeningTimeSpan[] = [];
  sentences.forEach((sentence, index) => {
    if (anchor(sentence)) return;
    let low = 0;
    for (let i = index - 1; i >= 0; i -= 1)
      if (anchor(sentences[i])) {
        low = sentences[i].endMs;
        break;
      }
    let high = durationMs;
    for (let i = index + 1; i < sentences.length; i += 1)
      if (anchor(sentences[i])) {
        high = sentences[i].startMs;
        break;
      }
    spans.push({
      startMs: Math.max(0, low - marginMs),
      endMs: Math.min(durationMs, high + marginMs),
    });
  });
  spans.sort((a, b) => a.startMs - b.startMs);
  const merged: ListeningTimeSpan[] = [];
  for (const span of spans) {
    const last = merged[merged.length - 1];
    if (last && span.startMs <= last.endMs + joinMs)
      last.endMs = Math.max(last.endMs, span.endMs);
    else merged.push({ ...span });
  }
  return merged;
}

/**
 * 긴 구간을 `maxMs` 이하 조각으로 나눈다. 자르는 자리는 지금 자리에서 `minMs` ~ `maxMs` 뒤에 가운데가 오는 쉼 가운데
 * 가장 늦은 것의 가운데다(낱말을 자르지 않으려고). 그런 쉼이 없으면 `maxMs` 에서 자른다.
 */
export function splitAtSilences(
  span: ListeningTimeSpan,
  silences: readonly ListeningTimeSpan[],
  { maxMs = 90_000, minMs = 30_000 } = {},
): ListeningTimeSpan[] {
  const middles = silences
    .map((s) => Math.round((s.startMs + s.endMs) / 2))
    .sort((a, b) => a - b);
  const pieces: ListeningTimeSpan[] = [];
  let cursor = span.startMs;
  while (span.endMs - cursor > maxMs) {
    const candidates = middles.filter(
      (m) => m > cursor + minMs && m <= cursor + maxMs,
    );
    const cut = candidates.length
      ? candidates[candidates.length - 1]
      : cursor + maxMs;
    pieces.push({ startMs: cursor, endMs: cut });
    cursor = cut;
  }
  pieces.push({ startMs: cursor, endMs: span.endMs });
  return pieces;
}

/**
 * 다시 전사한 조각의 낱말(시각은 회차 음원 기준으로 옮긴 것)을 끼운다. 조각 안에 가운데가 오는 옛 낱말은 걷고,
 * 조각 밖에 가운데가 오는 새 낱말(자른 끝의 군더더기)은 버린다.
 */
export function mergeRepairedWords(
  words: readonly ListeningAsrWord[],
  pieces: ReadonlyArray<
    ListeningTimeSpan & { words: readonly ListeningAsrWord[] }
  >,
): ListeningAsrWord[] {
  const middle = (w: ListeningAsrWord) => (w.startMs + w.endMs) / 2;
  const inside = (w: ListeningAsrWord, p: ListeningTimeSpan) =>
    middle(w) >= p.startMs && middle(w) < p.endMs;
  return [
    ...words.filter((w) => !pieces.some((p) => inside(w, p))),
    ...pieces.flatMap((p) => p.words.filter((w) => inside(w, p))),
  ].sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);
}

/** 같은 여섯 낱말이 네 번 넘게 나오면 되풀이 환각으로 본다. */
export function looksLooped(text: string, { size = 6, times = 4 } = {}) {
  const tokens = text.toLowerCase().match(/[a-z0-9']+/g) ?? [];
  const counts = new Map<string, number>();
  for (let i = 0; i + size <= tokens.length; i += 1) {
    const gram = tokens.slice(i, i + size).join(" ");
    const count = (counts.get(gram) ?? 0) + 1;
    if (count >= times) return true;
    counts.set(gram, count);
  }
  return false;
}
