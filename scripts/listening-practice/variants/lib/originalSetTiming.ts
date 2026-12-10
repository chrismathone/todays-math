/**
 * 원본의 대화 속도 · 쉼을 «원본 연습 세트»(listen-core 가 맞춘 `listening-original-sets/{학년}/{해-회}/set.json`)의
 * 문장 시각으로 잰다 — 값이 들지 않는다. whisper 전사는 대화 줄을 통째로 빠뜨려 기준(10문항)에 못 미친 회차가
 * 있었다(중3 2025-1 — 4문항).
 *
 * 정의는 whisper 판(`alignDialogueSpans` — 첫 말 시작 → 마지막 말 끝, 말 사이 쉼 포함)에 맞춘다. 갈래 2 가 일회용으로
 * 쓴 방법(2026-12-11, 중2 2026-1 · 중3 2025-1)과 같다:
 *   · 원본 세트의 문장은 거의 붙어 있다(문장 끝 = 다음 문장 시작) — 말 사이 쉼이 이미 들어 있다.
 *   · 문항의 마지막 문장은 뒤 침묵까지 늘어나 있기도 하다 — 그래서 구간 = 첫 문장 시작 → 마지막 문장 시작,
 *     낱말 = 마지막 문장을 뺀 문장들의 낱말(`englishTokens`).
 *   · `review.json` 의 `issues` 에 걸린 문항과, 시각을 믿기 어려운 확인 목록(long_gap · sentence_unaligned ·
 *     sentence_review)의 문항은 뺀다. 초당 1 ~ 4.5 낱말 밖도 뺀다(whisper 판과 같은 거름).
 *   · 한 담화 두 문항(19 · 20 이 같은 문장)은 한 번만 센다.
 * 🔴 원본 글은 읽기만 한다 — 결과에는 번호 · 수치만 싣는다.
 */
import { englishTokens } from "./textMetrics";

export interface OriginalSetSentence {
  startMs: number;
  endMs: number;
  en: string;
}
export interface OriginalSetItem {
  number: number;
  sentences: OriginalSetSentence[];
}
export interface OriginalSetReview {
  issues?: { number?: number }[];
  review?: { number?: number; reason?: string }[];
}

/** 시각을 믿기 어려운 확인 이유 — 이 문항은 속도에서 뺀다. */
export const TIMING_REVIEW_REASONS = new Set([
  "long_gap",
  "sentence_unaligned",
  "sentence_review",
]);

const median = (values: number[]): number | null => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

export function dialogueTimingFromOriginalSet(
  items: OriginalSetItem[],
  review: OriginalSetReview | null,
) {
  const excluded: { number: number; reason: string }[] = [];
  const flagged = new Map<number, string>();
  for (const issue of review?.issues ?? [])
    if (issue.number !== undefined) flagged.set(issue.number, "issues");
  for (const entry of review?.review ?? [])
    if (
      entry.number !== undefined &&
      entry.reason &&
      TIMING_REVIEW_REASONS.has(entry.reason) &&
      !flagged.has(entry.number)
    )
      flagged.set(entry.number, entry.reason);
  let seconds = 0;
  let words = 0;
  const used: number[] = [];
  const turnGaps: number[] = [];
  let pairs = 0;
  let contiguous = 0;
  const betweenItems: number[] = [];
  let previous: OriginalSetItem | null = null;
  for (const item of items) {
    const sentences = item.sentences;
    const sameAsPrevious =
      previous !== null &&
      previous.sentences.length === sentences.length &&
      previous.sentences.every(
        (s, i) =>
          s.startMs === sentences[i].startMs && s.endMs === sentences[i].endMs,
      );
    if (sameAsPrevious) {
      excluded.push({
        number: item.number,
        reason: "한 담화 두 문항의 뒤 문항",
      });
      continue;
    }
    if (previous?.sentences.length && sentences.length)
      betweenItems.push(
        sentences[0].startMs -
          previous.sentences[previous.sentences.length - 1].endMs,
      );
    previous = item;
    const reason = flagged.get(item.number);
    if (reason) {
      excluded.push({ number: item.number, reason });
      continue;
    }
    if (sentences.length < 2) {
      excluded.push({ number: item.number, reason: "문장 하나" });
      continue;
    }
    const span =
      (sentences[sentences.length - 1].startMs - sentences[0].startMs) / 1000;
    const count = sentences
      .slice(0, -1)
      .reduce((n, s) => n + englishTokens(s.en).length, 0);
    const perSecond = span > 0 ? count / span : 0;
    if (perSecond < 1 || perSecond > 4.5) {
      excluded.push({
        number: item.number,
        reason: `초당 ${perSecond.toFixed(2)}낱말`,
      });
      continue;
    }
    seconds += span;
    words += count;
    used.push(item.number);
    sentences.slice(1).forEach((s, i) => {
      pairs++;
      const gap = s.startMs - sentences[i].endMs;
      if (gap <= 0) contiguous++;
      else turnGaps.push(gap);
    });
  }
  return {
    method:
      "listening-original-sets 문장 시각 · 첫 문장 시작 → 마지막 문장 시작(마지막 문장의 낱말은 뺌)",
    wpm: seconds > 0 ? words / (seconds / 60) : null,
    used,
    excluded,
    seconds: Math.round(seconds * 100) / 100,
    words,
    /** 참고값 — 원본 세트의 문장은 대개 붙어 있어 말 사이 쉼은 맞춤이 틈을 둔 곳만 잰다. */
    pauses: {
      turnGapMedianMs: median(turnGaps),
      turnPairsMeasured: turnGaps.length,
      turnPairsContiguous: contiguous,
      turnPairs: pairs,
      /** 앞 대화 마지막 문장 끝 → 다음 대화 첫 문장 시작(발문 · 답 쓰는 시간 포함). */
      betweenDialoguesMedianMs: median(betweenItems),
    },
  };
}
