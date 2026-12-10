/**
 * 원본 연습 세트(D-166) — 문항 가장자리 문장의 구간을 **그 문장 소리**에 맞춰 자른다.
 *
 * 원장님(2026-12-11): 학생 시연(`/dev/listening-practice` · 원본 중1 2025-1)에서 문장 다시 듣기 때 문장 밖 소리가 들린다.
 * 문항의 첫 문장 앞에는 한국어 번호 · 발문 읽기(· 신호음)가, 끝 문장 뒤에는 답 쓰는 쉼과 다음 문항 번호 읽기가 있다.
 * 맞춤(`sentenceAlign.ts`)은 첫 · 끝 맞은 낱말에 여유(0.25 · 0.35초)와 «흘린 낱말 넓히기»를 붙이는데, 넓히기는 앞뒤
 * 문항의 문장까지 갈 수 있고 전사 낱말 시각은 쉼 쪽으로 일찍 · 늦게 찍힌다(24회차 첫 문장 386/469 에서 낱말 시작이 쉼 안).
 *
 * 그래서 문항 가장자리 문장만(문항 안 문장 사이는 이웃 문장이 막는다) 두 근거로 자른다.
 *  - 그 문장의 첫 · 끝 낱말 **자체의** 전사 시각(`firstWordMs` · `lastWordMs` — 흘린 낱말이면 없다).
 *  - 회차 음원의 쉼(`ffmpeg silencedetect` — 만드는 도구가 넣는다).
 * 낱말 시각이 쉼 안이면 소리는 그 쉼의 끝(시작)에서, 소리 덩이 가장자리 0.3초 안이면 덩이 가장자리에서 · 아니면 낱말 시각
 * 그대로. 여유는 쉼 안으로만 붙인다(앞 · 뒤 소리로 넘어가지 않는다). 쉼 없이 이웃 소리와 이어진 가장자리는 작은 여유(앞 0.12 ·
 * 뒤 0.13초)를 이웃 전사 낱말까지만 붙인다(3차 검토 3S1). **자르기만 한다** — 늘리지 않는다.
 *
 * 🔴 순수 함수다 — 음원을 읽지 않는다. 문항 음원 구간(듣기 단계에서 통째로 트는 것)은 이것으로 바꾸지 않는다(다리가 그대로 둔다).
 */
import { LISTENING_MIN_SENTENCE_MS } from "./sentenceAlign";

export interface QuietSpan {
  startMs: number;
  endMs: number;
}
/** 맞춤의 앞 여유와 같다. */
export const EDGE_LEAD_MS = 250;
/** 맞춤의 뒤 여유와 같다. */
export const EDGE_TAIL_MS = 350;
/** 낱말 시각이 소리 덩이 가장자리에서 이만큼 안이면 그 덩이가 그 낱말이다(전사가 조금 늦게 · 일찍 찍음). */
export const EDGE_SNAP_MS = 300;
/** 낱말 시각이 쉼 안으로 이보다 깊으면 쉼 가장자리를 소리 자리로 믿지 않는다(24회차 첫 문장 최대 1.6초). */
export const EDGE_TRUST_MS = 2_000;
/**
 * 쉼 없이 이웃 소리와 이어진 가장자리의 여유 — 근처에 쉼이 있는 가장자리로 잰 «전사 시각이 소리보다 안쪽» 눈금의 90%
 * (시작 424곳 가운데 7.8% 가 늦게 찍힘 · 90% 0.20초 → 앞은 0.12초 · 끝 396곳 가운데 41% 가 일찍 찍힘 · 90% 0.13초 — 3차 검토 3S1).
 * 이웃 전사 낱말(앞 문장 · 안내)을 넘지 않는다.
 */
export const EDGE_LOOSE_LEAD_MS = 120;
export const EDGE_LOOSE_TAIL_MS = 130;
/** 가드 — 여유보다 이만큼 넘게 낱말 밖이면 운다(앞 0.3초 · 뒤 0.4초). */
export const EDGE_GUARD_MS = 50;

const quietAt = (ms: number, quiet: readonly QuietSpan[]) =>
  quiet.find((q) => q.startMs <= ms && ms <= q.endMs);

/** 첫 낱말 전사 시작 `wordMs` 의 소리 시작과, 그 앞 쉼의 시작(앞 여유가 들어갈 수 있는 끝 — 없으면 `null`). */
export function wordOnset(
  wordMs: number,
  quiet: readonly QuietSpan[],
): { soundMs: number; quietFromMs: number | null } {
  const inside = quiet.find((q) => q.startMs <= wordMs && wordMs < q.endMs);
  if (inside)
    return {
      soundMs: inside.endMs - wordMs <= EDGE_TRUST_MS ? inside.endMs : wordMs,
      quietFromMs: inside.startMs,
    };
  const before = quiet.filter((q) => q.endMs <= wordMs).at(-1);
  return before && wordMs - before.endMs <= EDGE_SNAP_MS
    ? { soundMs: before.endMs, quietFromMs: before.startMs }
    : { soundMs: wordMs, quietFromMs: null };
}

/** 끝 낱말 전사 끝 `wordMs` 의 소리 끝과, 그 뒤 쉼의 끝(뒤 여유가 들어갈 수 있는 끝 — 없으면 `null`). */
export function wordOffset(
  wordMs: number,
  quiet: readonly QuietSpan[],
): { soundMs: number; quietToMs: number | null } {
  const inside = quiet.find((q) => q.startMs < wordMs && wordMs <= q.endMs);
  if (inside)
    return {
      soundMs:
        wordMs - inside.startMs <= EDGE_TRUST_MS ? inside.startMs : wordMs,
      quietToMs: inside.endMs,
    };
  const after = quiet.find((q) => q.startMs >= wordMs);
  return after && after.startMs - wordMs <= EDGE_SNAP_MS
    ? { soundMs: after.startMs, quietToMs: after.endMs }
    : { soundMs: wordMs, quietToMs: null };
}

/**
 * 문항 첫 문장의 새 시작 — 첫 낱말 소리 앞 여유(쉼 안으로만 · 쉼이 없으면 작은 여유를 앞 전사 낱말 끝 `outsideMs` 까지만).
 * 늘리지 않고, 200ms 아래가 되면 그대로.
 */
export function trimEdgeStart(
  startMs: number,
  endMs: number,
  firstWordMs: number,
  quiet: readonly QuietSpan[],
  outsideMs?: number,
): number {
  const { soundMs, quietFromMs } = wordOnset(firstWordMs, quiet);
  const want =
    quietFromMs === null
      ? Math.min(
          soundMs,
          Math.max(soundMs - EDGE_LOOSE_LEAD_MS, outsideMs ?? -Infinity),
        )
      : Math.max(soundMs - EDGE_LEAD_MS, quietFromMs);
  const next = Math.max(startMs, want);
  return endMs - next >= LISTENING_MIN_SENTENCE_MS ? next : startMs;
}

/**
 * 문항 끝 문장의 새 끝 — 끝 낱말 소리 뒤 여유(쉼 안으로만 · 쉼이 없으면 작은 여유를 뒤 전사 낱말 시작 `outsideMs` 까지만).
 * 늘리지 않고, 200ms 아래가 되면 그대로.
 */
export function trimEdgeEnd(
  startMs: number,
  endMs: number,
  lastWordMs: number,
  quiet: readonly QuietSpan[],
  outsideMs?: number,
): number {
  const { soundMs, quietToMs } = wordOffset(lastWordMs, quiet);
  const want =
    quietToMs === null
      ? Math.max(
          soundMs,
          Math.min(soundMs + EDGE_LOOSE_TAIL_MS, outsideMs ?? Infinity),
        )
      : Math.min(soundMs + EDGE_TAIL_MS, quietToMs);
  const next = Math.min(endMs, want);
  return next - startMs >= LISTENING_MIN_SENTENCE_MS ? next : endMs;
}

export type EdgeFlag =
  | { index: number; reason: "edge_lead_in" | "edge_tail_out"; wordMs: number }
  | { index: number; reason: "edge_word_missing"; side: "start" | "end" };

interface EdgeSentence {
  startMs: number;
  endMs: number;
  status: "aligned" | "review" | "unaligned";
  firstWordMs?: number;
  lastWordMs?: number;
  /** `timed` — 시각을 준 고침(사람 · 새 근거가 자리를 정함). 화자만 고친 것은 가드를 끄지 않는다(2차 검토 2S1). */
  override?: { by: string; at: string; timed: boolean };
}

/**
 * 문항 하나(문장 차례대로)의 가장자리 가드 — 문장 구간에 문장 밖 소리가 들었나.
 *  - 첫 문장이 첫 낱말 소리보다 0.3초 넘게 앞에서 시작 → `edge_lead_in` · 끝 문장이 끝 낱말 소리보다 0.4초 넘게 뒤에서 끝 → `edge_tail_out`.
 *    낱말 소리는 쉼을 알면 자르기와 같은 가장자리(`wordOnset` · `wordOffset`), 모르면 전사 시각 그대로. `wordMs` 는 잰 소리 자리.
 *  - 가장자리 낱말 시각이 없으면(전사가 그 낱말을 흘림) 구간 끝이 **소리 한가운데**일 때만 `edge_word_missing` — 쉼 안이면
 *    문장 소리를 다 품었다. 쉼을 모르면 이쪽은 보지 않는다.
 * 짝 없는 문장(`sentence_unaligned` 로 이미 확인 목록) · 시각을 고친 문장(사람 · 새 근거가 자리를 정함)은 보지 않는다.
 */
export function edgeFlags(
  sentences: readonly EdgeSentence[],
  quiet: readonly QuietSpan[] | undefined,
): EdgeFlag[] {
  const flags: EdgeFlag[] = [];
  if (!sentences.length) return flags;
  const last = sentences.length - 1;
  const watched = (s: EdgeSentence) =>
    s.status !== "unaligned" && !s.override?.timed;
  const first = sentences[0];
  if (watched(first)) {
    if (first.firstWordMs !== undefined) {
      // 쉼을 알면 자르기와 같은 소리 가장자리에서 잰다(전사 시각이 덩이 머리보다 조금 늦게 찍힌 것은 문장 소리다).
      const soundMs = quiet
        ? wordOnset(first.firstWordMs, quiet).soundMs
        : first.firstWordMs;
      if (soundMs - first.startMs > EDGE_LEAD_MS + EDGE_GUARD_MS)
        flags.push({ index: 0, reason: "edge_lead_in", wordMs: soundMs });
    } else if (quiet && !quietAt(first.startMs, quiet))
      flags.push({ index: 0, reason: "edge_word_missing", side: "start" });
  }
  const end = sentences[last];
  if (watched(end)) {
    if (end.lastWordMs !== undefined) {
      const soundMs = quiet
        ? wordOffset(end.lastWordMs, quiet).soundMs
        : end.lastWordMs;
      if (end.endMs - soundMs > EDGE_TAIL_MS + EDGE_GUARD_MS)
        flags.push({ index: last, reason: "edge_tail_out", wordMs: soundMs });
    } else if (quiet && !quietAt(end.endMs, quiet))
      flags.push({ index: last, reason: "edge_word_missing", side: "end" });
  }
  return flags;
}
