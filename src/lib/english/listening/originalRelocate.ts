/**
 * 원본 연습 세트(D-166) — 사람 확인 문장(`sentenceAlignFlags` — 긴 틈 · review · unaligned)을 **새 근거로만** 옮긴다.
 *
 * 짐작으로 옮기지 않는다는 원칙은 그대로다. 근거를 새로 만든다:
 * 1. 확인 문장이 이어진 묶음마다 앞 닻(확인 대상이 아닌 앞 문장) 끝 ~ 뒤 닻 시작을 «틈»으로 잡는다(`relocationRuns`).
 * 2. 틈에서 쉼(`ffmpeg silencedetect`)을 뺀 말소리 구간만 짧게 다시 전사한다(`speechSpans` — 전사는 도구가).
 * 3. 앞 닻 · 확인 문장 · 뒤 닻을, 닻은 옛 전사 낱말로 · 틈은 새 전사 낱말로, 지금 맞춤 기준(`alignScriptToWords`) 그대로
 *    다시 맞춘다. 닻이 맞고 확인 문장이 `aligned` · 쓸 수 있는 구간일 때만 그 자리로 옮긴다(`relocateRun`).
 *    옮긴 결과가 묶음 안에서 차례를 어기면 묶음 전체를 옮기지 않는다.
 * 틈 안의 옛 전사 낱말은 쓰지 않는다 — 쉼 동안 지어낸 낱말이 거기 있었다(2026-12-11). 옮긴 구간은 새 전사의 그 문장
 * 낱말 자리를 크게 벗어나지 못한다(`STRETCH`).
 */
import {
  sentenceAlignFlags,
  textSha256,
  type OriginalAlignedQuestion,
  type OriginalAlignedSentence,
  type OriginalSentenceOverride,
  type SentenceAlignFlag,
} from "./originalSet";
import {
  alignScriptToWords,
  LISTENING_MIN_SENTENCE_MS,
  normalizeListeningTokens,
  type ListeningAsrWord,
} from "./sentenceAlign";

export interface TimeSpan {
  startMs: number;
  endMs: number;
}
export interface TimelineSentence extends OriginalAlignedSentence {
  number: number;
}
export interface RelocationRun {
  flagged: Array<TimelineSentence & { reasons: SentenceAlignFlag[] }>;
  previous: TimelineSentence | null;
  next: TimelineSentence | null;
  /** 앞 닻 끝 ~ 뒤 닻 시작. 새로 전사할 자리는 이 안의 말소리 구간뿐이다. */
  gap: TimeSpan;
}
export interface RelocationOutcome {
  number: number;
  index: number;
  reasons: SentenceAlignFlag[];
  /** 옮김 · 제자리에서 맞음(0.5초 안에서 구간을 다듬고 상태를 올림 — 2차 검토 2S7) · 그대로 둠. */
  outcome: "moved" | "confirmed" | "kept";
  why?:
    | "anchor_not_aligned"
    | "not_aligned"
    | "too_short"
    | "stretched"
    | "order"
    | "not_transcribed";
  before: {
    startMs: number;
    endMs: number;
    status: OriginalAlignedSentence["status"];
  };
  after?: {
    startMs: number;
    endMs: number;
    matchedTokens: number;
    totalTokens: number;
    /** 새 전사에서 문장 첫 · 끝 낱말 자체의 시각(흘렸으면 없다) — 다리가 문항 가장자리를 자를 때 쓴다. */
    firstWordMs?: number;
    lastWordMs?: number;
  };
}

/** 이보다 덜 움직이면 «옮김»이 아니라 «제자리에서 맞음»이다. */
const SAME_PLACE_MS = 500;
/**
 * 옮긴 구간은 새 전사에서 그 문장 낱말이 든 자리를 맞춤의 앞뒤 여유(0.25 · 0.35초)에 0.6초 넘게 벗어나지 못한다.
 * 닻 안의 옛 낱말이 문장 끝을 닻까지 끌어 늘린 것(26초짜리 «세 낱말» 문장)을 막는다 — 2026-12-11 첫 실행에서 셋.
 */
const STRETCH = { leadMs: 250 + 600, tailMs: 350 + 600 };

/** 이어진 확인 문장 묶음과 앞뒤 닻 · 틈. 묶음 지문은 앞 문항 한 벌만 본다. */
export function relocationRuns(
  questions: readonly OriginalAlignedQuestion[],
  durationMs: number,
): RelocationRun[] {
  const timeline: Array<TimelineSentence & { reasons: SentenceAlignFlag[] }> =
    questions
      .filter((q) => !q.shared || q.shared.from === q.number)
      .toSorted((a, b) => a.number - b.number)
      .flatMap((q) => {
        const reasons = new Map<number, SentenceAlignFlag[]>();
        for (const flag of sentenceAlignFlags(q.sentences))
          reasons.set(flag.index, [
            ...(reasons.get(flag.index) ?? []),
            flag.reason,
          ]);
        return q.sentences.map((s, index) => ({
          ...s,
          index,
          number: q.number,
          reasons: reasons.get(index) ?? [],
        }));
      });
  const runs: RelocationRun[] = [];
  for (let at = 0; at < timeline.length;) {
    if (!timeline[at].reasons.length) {
      at += 1;
      continue;
    }
    let stop = at;
    while (stop < timeline.length && timeline[stop].reasons.length) stop += 1;
    const strip = (
      sentence: TimelineSentence & { reasons: SentenceAlignFlag[] },
    ): TimelineSentence => {
      const rest: Partial<typeof sentence> = { ...sentence };
      delete rest.reasons;
      return rest as TimelineSentence;
    };
    const previous = at > 0 ? strip(timeline[at - 1]) : null;
    const next = stop < timeline.length ? strip(timeline[stop]) : null;
    runs.push({
      flagged: timeline.slice(at, stop),
      previous,
      next,
      gap: {
        startMs: previous?.endMs ?? 0,
        endMs: next?.startMs ?? durationMs,
      },
    });
    at = stop;
  }
  return runs;
}

/** 틈에서 쉼을 뺀 말소리 구간 — `minMs` 보다 짧은 것은 버리고, 앞뒤 `padMs` 를 붙여 틈 안으로 묶고 겹치면 잇는다. */
export function speechSpans(
  gap: TimeSpan,
  silences: readonly TimeSpan[],
  { padMs = 250, minMs = 200 } = {},
): TimeSpan[] {
  if (gap.endMs <= gap.startMs) return [];
  const speech: TimeSpan[] = [];
  let cursor = gap.startMs;
  for (const quiet of silences.toSorted((a, b) => a.startMs - b.startMs)) {
    if (quiet.endMs <= cursor || quiet.startMs >= gap.endMs) continue;
    if (quiet.startMs > cursor)
      speech.push({ startMs: cursor, endMs: quiet.startMs });
    cursor = Math.max(cursor, quiet.endMs);
  }
  if (cursor < gap.endMs) speech.push({ startMs: cursor, endMs: gap.endMs });
  const padded: TimeSpan[] = [];
  for (const span of speech) {
    if (span.endMs - span.startMs < minMs) continue;
    const next = {
      startMs: Math.max(gap.startMs, span.startMs - padMs),
      endMs: Math.min(gap.endMs, span.endMs + padMs),
    };
    const last = padded.at(-1);
    if (last && next.startMs <= last.endMs) last.endMs = next.endMs;
    else padded.push(next);
  }
  return padded;
}

/**
 * 묶음 하나를 새 근거로 다시 맞춘다. 닻은 옛 전사의 제 구간 낱말로, 틈은 새 전사 낱말로만.
 * 옮긴 자리는 앞 닻 끝 ~ 뒤 닻 시작 안으로 묶는다(닻은 바꾸지 않는다).
 */
export function relocateRun(
  run: RelocationRun,
  oldWords: readonly ListeningAsrWord[],
  newWords: readonly ListeningAsrWord[],
): RelocationOutcome[] {
  const within = (span: TimeSpan) => (word: ListeningAsrWord) =>
    word.startMs >= span.startMs && word.endMs <= span.endMs;
  // 닻의 옛 낱말은 틈 밖으로 걸친 것만 — 틈 경계에 붙은 길이 0 낱말은 옮기려는 문장의 옛 찌꺼기일 수 있다.
  const gapWords = newWords.filter(within(run.gap));
  const words = [
    ...(run.previous
      ? oldWords.filter(
          (w) => within(run.previous!)(w) && w.startMs < run.gap.startMs,
        )
      : []),
    ...gapWords,
    ...(run.next
      ? oldWords.filter((w) => within(run.next!)(w) && w.endMs > run.gap.endMs)
      : []),
  ].toSorted((a, b) => a.startMs - b.startMs);
  const script = [
    ...(run.previous ? [run.previous] : []),
    ...run.flagged,
    ...(run.next ? [run.next] : []),
  ].map(({ speaker, en }) => ({ speaker, en }));
  const window = {
    startMs: run.previous?.startMs ?? run.gap.startMs,
    endMs: run.next?.endMs ?? run.gap.endMs,
  };
  const base = (f: RelocationRun["flagged"][number]) => ({
    number: f.number,
    index: f.index,
    reasons: f.reasons,
    before: { startMs: f.startMs, endMs: f.endMs, status: f.status },
  });
  const keep = (why: RelocationOutcome["why"]) =>
    run.flagged.map((f): RelocationOutcome => ({
      ...base(f),
      outcome: "kept",
      why,
    }));

  const aligned = alignScriptToWords(script, words, { window }).sentences;
  const offset = run.previous ? 1 : 0;
  const anchors = [
    run.previous ? aligned[0] : null,
    run.next ? aligned[aligned.length - 1] : null,
  ];
  if (anchors.some((a) => a && a.status !== "aligned"))
    return keep("anchor_not_aligned");

  const outcomes = run.flagged.map((f, k): RelocationOutcome => {
    const found = aligned[offset + k];
    if (found.status !== "aligned" || !found.usableSpan)
      return { ...base(f), outcome: "kept", why: "not_aligned" };
    const startMs = Math.max(found.startMs, run.gap.startMs);
    const endMs = Math.min(found.endMs, run.gap.endMs);
    if (endMs - startMs < LISTENING_MIN_SENTENCE_MS)
      return { ...base(f), outcome: "kept", why: "too_short" };
    const tokens = new Set(normalizeListeningTokens(f.en));
    const evidence = gapWords.filter(
      (w) =>
        w.startMs >= startMs &&
        w.endMs <= endMs &&
        normalizeListeningTokens(w.text).some((t) => tokens.has(t)),
    );
    if (
      !evidence.length ||
      startMs < evidence[0].startMs - STRETCH.leadMs ||
      endMs > Math.max(...evidence.map((w) => w.endMs)) + STRETCH.tailMs
    )
      return { ...base(f), outcome: "kept", why: "stretched" };
    const same =
      Math.abs(startMs - f.startMs) <= SAME_PLACE_MS &&
      Math.abs(endMs - f.endMs) <= SAME_PLACE_MS;
    return {
      ...base(f),
      outcome: same ? "confirmed" : "moved",
      after: {
        startMs,
        endMs,
        matchedTokens: found.matchedTokens,
        totalTokens: found.totalTokens,
        ...(found.firstWordMs !== undefined
          ? { firstWordMs: found.firstWordMs }
          : {}),
        ...(found.lastWordMs !== undefined
          ? { lastWordMs: found.lastWordMs }
          : {}),
      },
    };
  });
  // 옮긴 것과 그대로 둔 것이 섞여 차례를 어기면 묶음 전체를 그대로 둔다.
  const spans = outcomes.map((o) => o.after ?? o.before);
  const ordered = spans.every(
    (span, k) => k === 0 || span.startMs >= spans[k - 1].endMs,
  );
  return ordered ? outcomes : keep("order");
}

/**
 * 옮긴 것 · 제자리에서 맞은 것을 고침(`work/overrides/{학년-연도-회}.json` 의 `sentences`)으로 낸다 — 다시 만들어도
 * 남고, 대본 읽기가 바뀌면 다리가 «못 맞댐»으로 운다. 묶음 지문은 앞 문항 번호로(다리가 두 문항 모두에 먹인다).
 */
export function relocationOverrides(
  questions: readonly OriginalAlignedQuestion[],
  outcomes: readonly RelocationOutcome[],
  { by = "relocate-flagged", at }: { by?: string; at: string },
): OriginalSentenceOverride[] {
  const en = new Map(
    questions.flatMap((q) =>
      q.sentences.map(
        (s, index) => [`${q.shared?.from ?? q.number}:${index}`, s.en] as const,
      ),
    ),
  );
  return outcomes.flatMap((o) =>
    o.after
      ? [
          {
            number: o.number,
            index: o.index,
            enSha256: textSha256(en.get(`${o.number}:${o.index}`) ?? ""),
            startMs: o.after.startMs,
            endMs: o.after.endMs,
            by,
            at,
            note: o.outcome,
            from: { startMs: o.before.startMs, endMs: o.before.endMs },
            ...(o.after.firstWordMs !== undefined
              ? { firstWordMs: o.after.firstWordMs }
              : {}),
            ...(o.after.lastWordMs !== undefined
              ? { lastWordMs: o.after.lastWordMs }
              : {}),
          },
        ]
      : [],
  );
}

/** 이미 전사한 구간이 덮지 못하는 말소리 구간 — 앞 회의 옮김으로 새로 생긴 묶음은 받아 둔 전사로만 다시 맞춘다. */
export function uncoveredSpans(
  spans: readonly TimeSpan[],
  transcribed: readonly TimeSpan[],
  slackMs = 300,
): TimeSpan[] {
  return spans.filter(
    (span) =>
      !transcribed.some(
        (t) =>
          span.startMs >= t.startMs - slackMs &&
          span.endMs <= t.endMs + slackMs,
      ),
  );
}
