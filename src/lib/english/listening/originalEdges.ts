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
 * 문항 첫 낱말 시각이 쉼 없는 소리 안이면 전사 시각이 제 소리에서 어긋났을 수 있다(4차 검토 4F1 — 24회차 46문항). 파형(쉼)으로
 * 첫 소리를 정하는 꼴이 둘이다(`headOnset`).
 *  - **A꼴(«prompt»)** — 첫 낱말이 앞 한국어 안내 덩이 **끝**에 길게 찍혔다. 그 덩이 뒤 쉼 다음의 짧은 소리가 실제 첫 낱말이다.
 *    → 시작을 그 쉼 안으로 옮긴다(첫 문장이 그 짧은 소리 앞에서 끝나면 끝도 다음 문장 시작까지). 문항 음원 시작도 따라간다(다리).
 *  - **B꼴(«late»)** — 쉼 뒤 짧은 덩이(0.9초 아래)가 첫 낱말인데 전사가 덩이 뒤쪽에 늦게 찍었다. → 시작을 덩이 머리 앞 여유까지
 *    **당긴다**(이 꼴만 늘린다 — 앞 쉼 시작 · 앞 전사 낱말 끝까지만).
 * 어느 꼴도 아니면 전처럼 낱말 시각에서 끊고, 다리가 «시작이 쉼 없는 소리 안»을 확인 목록에 낸다.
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
/**
 * A꼴 — 첫 낱말이 찍힌 소리 덩이가 이만큼 넘게 길고(앞 안내), 그 덩이 뒤 쉼이 `HEAD_PROMPT_GAP_MS` 넘고, 그 쉼 끝이 낱말 시각에서
 * `HEAD_PROMPT_REACH_MS` 안이고, 낱말 뒤 그 덩이 안에서 시작하는 전사 낱말이 하나 이하일 때(대화가 이어지는 덩이가 아님).
 * 24회차 A꼴: 덩이 1.06 ~ 6.62초 · 쉼 0.56 ~ 1.94초 · 쉼 끝까지 0.65 ~ 2.55초 · 덩이 안 뒤 낱말 0 ~ 1(2026-12-11 · 4차 검토 4F1).
 */
export const HEAD_PROMPT_CHUNK_MS = 1_000;
export const HEAD_PROMPT_GAP_MS = 500;
export const HEAD_PROMPT_REACH_MS = 3_000;
/** B꼴 — 쉼 뒤 이보다 짧은 덩이는 한 낱말 소리다(24회차 B꼴 0.53 ~ 0.88초 · 대화 덩이는 1초를 넘는다). */
export const HEAD_LATE_CHUNK_MS = 900;

const quietAt = (ms: number, quiet: readonly QuietSpan[]) =>
  quiet.find((q) => q.startMs <= ms && ms <= q.endMs);

/** 자리 `ms` 가 쉼 안인가(앞뒤 `EDGE_GUARD_MS` 너그러움) — 다리의 «시작이 쉼 없는 소리 안» 가드. */
export function inQuiet(ms: number, quiet: readonly QuietSpan[]): boolean {
  return quiet.some(
    (q) => q.startMs - EDGE_GUARD_MS <= ms && ms <= q.endMs + EDGE_GUARD_MS,
  );
}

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

export type HeadKind = "quiet" | "snap" | "prompt" | "late" | "none";
export interface HeadOnset {
  soundMs: number;
  quietFromMs: number | null;
  kind: HeadKind;
  /** A꼴 — 첫 소리(짧은 덩이)의 끝과, 그 뒤 쉼 안의 뒤 여유 끝. */
  headEndMs?: number;
  headTailMs?: number;
}
export interface AsrTime {
  startMs: number;
  endMs: number;
}

/**
 * 문항 첫 낱말의 첫 소리 — `wordOnset`(쉼 안 · 덩이 머리 0.3초 안) 위에, 낱말 시각이 쉼 없는 소리 안이면 파형으로 A꼴 · B꼴을
 * 가린다(머리 주석). A꼴은 전사 낱말(`words`)을 알 때만 본다. B꼴은 덩이 머리 ~ 첫 낱말 사이에 걸친 다른 전사 낱말이 있으면
 * 아니다(그 낱말이 덩이 머리의 소리다).
 */
export function headOnset(
  wordMs: number,
  quiet: readonly QuietSpan[],
  words?: readonly AsrTime[],
): HeadOnset {
  const base = wordOnset(wordMs, quiet);
  if (base.quietFromMs !== null)
    return {
      ...base,
      kind: quiet.some((q) => q.startMs <= wordMs && wordMs < q.endMs)
        ? "quiet"
        : "snap",
    };
  const before = quiet.filter((q) => q.endMs <= wordMs).at(-1);
  const after = quiet.find((q) => q.startMs > wordMs);
  if (words && before && after) {
    const later = words.filter(
      (w) => w.startMs > wordMs && w.startMs < after.startMs,
    ).length;
    const next = quiet.find((q) => q.startMs > after.endMs);
    if (
      next &&
      after.startMs - before.endMs >= HEAD_PROMPT_CHUNK_MS &&
      after.endMs - after.startMs >= HEAD_PROMPT_GAP_MS &&
      after.endMs - wordMs <= HEAD_PROMPT_REACH_MS &&
      later <= 1
    )
      return {
        soundMs: after.endMs,
        quietFromMs: after.startMs,
        kind: "prompt",
        headEndMs: next.startMs,
        headTailMs: Math.min(next.startMs + EDGE_TAIL_MS, next.endMs),
      };
  }
  if (
    before &&
    after &&
    after.startMs - before.endMs < HEAD_LATE_CHUNK_MS &&
    !(words ?? []).some((w) => w.endMs > before.endMs && w.startMs < wordMs)
  )
    return { soundMs: before.endMs, quietFromMs: before.startMs, kind: "late" };
  return { ...base, kind: "none" };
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

export interface EdgeStart {
  startMs: number;
  endMs: number;
  kind: HeadKind;
  /** A꼴 — 다음 문장 시작도 옮겼을 때 그 새 시작(= 이 문장의 새 끝). */
  nextStartMs?: number;
}

/**
 * 문항 첫 문장의 새 시작(· A꼴이면 끝) — 첫 소리(`headOnset`) 앞 여유(쉼 안으로만 · 쉼이 없으면 작은 여유를 앞 전사 낱말 끝
 * `outsideMs` 까지만).
 *  - A꼴: 시작을 안내 뒤 쉼 안으로 옮긴다. 문장이 첫 소리 끝보다 일찍 끝나면 끝을 첫 소리 뒤 여유까지(다음 문장 시작까지만).
 *    다음 문장 시작이 첫 소리 덩이 안인데 다음 문장 첫 낱말 소리가 그 덩이 뒤면(맞춤의 «첫 낱말 − 0.25초»가 덩이 꼬리에 떨어졌다)
 *    두 문장의 경계를 그 뒤 쉼 안으로 함께 옮긴다(`nextStartMs` — 다음 문장이 200ms 아래가 되면 안 옮긴다).
 *  - B꼴: 시작을 덩이 머리 앞 여유까지 **당긴다**(앞 쉼 시작 · 앞 전사 낱말 끝까지만).
 *  - 그 밖: 자르기만 한다.
 * 200ms 아래가 되면 그대로.
 */
export function edgeStart(
  span: { startMs: number; endMs: number; firstWordMs: number },
  quiet: readonly QuietSpan[],
  options: {
    outsideMs?: number;
    words?: readonly AsrTime[];
    /** 다음 문장 — 첫 낱말 시각은 시각을 바꾼 고침이 없을 때만 준다(없으면 경계를 옮기지 않는다). */
    next?: { startMs: number; endMs: number; firstWordMs?: number };
  } = {},
): EdgeStart {
  const head = headOnset(span.firstWordMs, quiet, options.words);
  const keep = { startMs: span.startMs, endMs: span.endMs, kind: head.kind };
  const fits = (startMs: number, endMs: number) =>
    endMs - startMs >= LISTENING_MIN_SENTENCE_MS
      ? { startMs, endMs, kind: head.kind }
      : keep;
  if (
    head.kind === "prompt" &&
    head.quietFromMs !== null &&
    head.headEndMs !== undefined &&
    head.headTailMs !== undefined
  ) {
    const startMs = Math.max(head.soundMs - EDGE_LEAD_MS, head.quietFromMs);
    const next = options.next;
    if (span.endMs >= head.headEndMs) return fits(startMs, span.endMs);
    if (
      next &&
      next.startMs < head.headEndMs &&
      next.firstWordMs !== undefined
    ) {
      const onset = wordOnset(next.firstWordMs, quiet).soundMs;
      const boundary = Math.min(
        head.headTailMs,
        Math.max(onset - EDGE_LEAD_MS, head.headEndMs),
      );
      if (
        onset >= head.headEndMs &&
        boundary > next.startMs &&
        next.endMs - boundary >= LISTENING_MIN_SENTENCE_MS
      ) {
        const moved = fits(startMs, boundary);
        return moved.startMs === startMs
          ? { ...moved, nextStartMs: boundary }
          : moved;
      }
    }
    return fits(
      startMs,
      Math.max(
        span.endMs,
        Math.min(head.headTailMs, next?.startMs ?? Infinity),
      ),
    );
  }
  if (head.kind === "late" && head.quietFromMs !== null)
    return fits(
      Math.max(
        head.soundMs - EDGE_LEAD_MS,
        head.quietFromMs,
        options.outsideMs ?? -Infinity,
      ),
      span.endMs,
    );
  const want =
    head.quietFromMs === null
      ? Math.min(
          head.soundMs,
          Math.max(
            head.soundMs - EDGE_LOOSE_LEAD_MS,
            options.outsideMs ?? -Infinity,
          ),
        )
      : Math.max(head.soundMs - EDGE_LEAD_MS, head.quietFromMs);
  return fits(Math.max(span.startMs, want), span.endMs);
}

/** `edgeStart` 의 시작만 — 전사 낱말을 주면 A꼴도 본다. */
export function trimEdgeStart(
  startMs: number,
  endMs: number,
  firstWordMs: number,
  quiet: readonly QuietSpan[],
  outsideMs?: number,
  words?: readonly AsrTime[],
): number {
  return edgeStart({ startMs, endMs, firstWordMs }, quiet, { outsideMs, words })
    .startMs;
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
  words?: readonly AsrTime[],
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
        ? headOnset(first.firstWordMs, quiet, words).soundMs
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
