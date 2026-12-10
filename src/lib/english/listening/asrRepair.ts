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

const middle = (w: ListeningAsrWord) => (w.startMs + w.endMs) / 2;
const inside = (w: ListeningAsrWord, p: ListeningTimeSpan) =>
  middle(w) >= p.startMs && middle(w) < p.endMs;
const byTime = (a: ListeningAsrWord, b: ListeningAsrWord) =>
  a.startMs - b.startMs || a.endMs - b.endMs;

/**
 * 다시 전사한 조각의 낱말(시각은 회차 음원 기준으로 옮긴 것)을 끼운다. 조각 안에 가운데가 오는 옛 낱말은 걷고,
 * 조각 밖에 가운데가 오는 새 낱말(자른 끝의 군더더기)은 버린다. 조각 머리의 낱말은 `restorePieceEdges` 로 옛 시각을 지킨다.
 */
export function mergeRepairedWords(
  words: readonly ListeningAsrWord[],
  pieces: ReadonlyArray<
    ListeningTimeSpan & { words: readonly ListeningAsrWord[] }
  >,
): ListeningAsrWord[] {
  const merged = [
    ...words.filter((w) => !pieces.some((p) => inside(w, p))),
    ...pieces.flatMap((p) => p.words.filter((w) => inside(w, p))),
  ].sort(byTime);
  return restorePieceEdges(merged, words, pieces);
}

/** 조각 머리에서 옛 낱말을 찾는 폭 — 다시 전사할 구간의 여유(`repairSpans` 1.5초)에 넉넉히. */
export const PIECE_EDGE_MS = 3_000;
/** 같은 글의 낱말이 이보다 넘게 옮겨졌으면 옛 시각을 쓴다. */
export const PIECE_EDGE_SHIFT_MS = 1_000;

const spoken = (text: string) =>
  text.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "");

/** `old` 의 앞에서 `skip` 개를 건너뛰고 `now` 의 앞과 같은 글로 몇 개가 이어지나. */
function sameRun(
  now: readonly ListeningAsrWord[],
  old: readonly ListeningAsrWord[],
  skip: number,
): number {
  let run = 0;
  while (
    run < now.length &&
    skip + run < old.length &&
    spoken(now[run].text) !== "" &&
    spoken(now[run].text) === spoken(old[skip + run].text)
  )
    run += 1;
  return run;
}

/**
 * 조각 머리 낱말의 옛 시각 지키기(2026-12-11 · 3차 검토 3F1).
 *
 * 다시 전사할 구간은 앞 «맞은 문장» 안으로 1.5초 들어가서 시작한다(`repairSpans`) — 말 한가운데서 잘린 조각이다.
 * whisper 는 그런 조각의 첫 낱말 몇 개를 **10초 남짓 뒤**(그 사이 한국어 안내 · 답 쓰는 쉼이 지난 자리)에 찍는 일이 있었다.
 * 그러면 맞은 문장의 끝 낱말이 쉼 너머로 가서 문장 구간과 문항 음원이 9 ~ 13초 늘어난다(24회차 문장 안 3초 넘는 틈 27곳 가운데
 * 26곳이 문항 끝 문장 · 이것으로 27 → 8).
 *
 * 그래서 조각의 머리 낱말이 옛 전사의 그 조각 머리 `PIECE_EDGE_MS` 안 낱말과 **같은 글로 차례대로** 이어지고, 그 가운데
 * 하나라도 `PIECE_EDGE_SHIFT_MS` 넘게 옮겨졌으면 그 낱말들을 옛 것으로 되돌린다. 잘린 자리의 반쪽 낱말을 새 전사가 흘렸을
 * 수 있어 옛 쪽의 첫 낱말 하나는 건너뛰어 맞춰 보고, 건너뛴 그 낱말도 옛 것으로 되살린다. 글이 다르면(옛 전사가 되풀이 환각이던
 * 자리) 손대지 않는다.
 *
 * 🔴 꼬리는 되돌리지 않는다 — 같은 규칙을 꼬리에 걸어 재 보니 옛 전사가 조각 끝 3초에 낱말 열 몇 개를 몰아 찍은 자리를
 * «옛 것이 맞다»로 되돌려 맞은 문장 둘이 «review» · «unaligned» 로 떨어졌다(고친 것을 한 번 더 고친 7 ~ 18초 조각).
 * 꼬리 쪽 밀림은 보지 못했다.
 *
 * `pieces` 는 끼운 차례다 — 뒤 조각이 덮은 머리는 이제 머리가 아니라 건너뛴다(고친 것을 한 번 더 고친 회차).
 */
export function restorePieceEdges(
  words: readonly ListeningAsrWord[],
  oldWords: readonly ListeningAsrWord[],
  pieces: readonly ListeningTimeSpan[],
): ListeningAsrWord[] {
  let current = [...words];
  pieces.forEach((piece, at) => {
    const covered = pieces
      .slice(at + 1)
      .some((q) => q.startMs <= piece.startMs && piece.startMs < q.endMs);
    if (covered) return;
    const now = current.filter((w) => inside(w, piece));
    const old = oldWords
      .filter(
        (w) => inside(w, piece) && w.startMs < piece.startMs + PIECE_EDGE_MS,
      )
      .sort(byTime);
    const best = [0, 1]
      .map((skip) => ({ skip, run: sameRun(now, old, skip) }))
      .reduce((a, b) => (b.run > a.run ? b : a));
    if (!best.run) return;
    const moved = now
      .slice(0, best.run)
      .some(
        (w, k) =>
          Math.abs(w.startMs - old[best.skip + k].startMs) >
          PIECE_EDGE_SHIFT_MS,
      );
    if (!moved) return;
    const remove = new Set(now.slice(0, best.run));
    current = [
      ...current.filter((w) => !remove.has(w)),
      ...old.slice(0, best.skip + best.run),
    ].sort(byTime);
  });
  return current;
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
