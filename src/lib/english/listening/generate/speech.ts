/**
 * AI 듣기 — 문장들을 음원 하나로. 문장마다 합성하고(이미 있는 문장은 앞 음원에서 잘라 쓰고) 쉼과 함께 이어 문장 시각을 낸다.
 * 저장은 모른다(`speechService.ts`). 목소리 공급자는 받은 것을 쓴다(`voices/index.ts`).
 */
import { createHash } from "node:crypto";
import type { EnglishGrade } from "@/contracts/english.contract";
import type { ListeningTranscriptLine } from "@/contracts/englishListening.contract";
import type { ListeningDifficulty } from "@/contracts/englishListeningGenerate.contract";
import { LISTENING_SPEECH_WPM } from "./levels";
import {
  joinSpeech,
  levelSpeech,
  msToSamples,
  padToMs,
  stretchSpeech,
  trimSilence,
  wavFromPcm,
} from "./pcm";
import { ListeningVoiceError, type ListeningVoiceVendor } from "./voices/types";

/** 소리를 만드는 법의 판 — 깎기 · 늘이기 · 크기 맞추기를 바꾸면 올린다(옛 조각을 다시 쓰지 않게). */
const SPEECH_VERSION = 1;
const SENTENCE_TIMEOUT_MS = 60_000;
const ATTEMPTS = 3;
/** 쉼 — 같은 사람이 이어 말할 때 · 말하는 사람이 바뀔 때 · 한국어 안내 뒤 · 끝. */
const GAP_MS = { same: 250, turn: 450, announcement: 1000, end: 500 };

export interface SpeechPace {
  /** 공급자에게 «천천히»를 부탁한다 */
  slow: boolean;
  /** 받은 소리를 이 배수로 늘인다(1보다 크면 느리게) */
  stretch: number;
}
/** 학년 · 난이도의 빠르기에 맞추는 법. 한국어 안내(N)는 본디 빠르기로 둔다. */
export function speechPace(
  vendor: Pick<ListeningVoiceVendor, "wpm">,
  grade: EnglishGrade,
  difficulty: ListeningDifficulty,
): SpeechPace {
  const target = LISTENING_SPEECH_WPM[grade][difficulty];
  const slow = target < vendor.wpm.normal * 0.9;
  const stretch = vendor.wpm[slow ? "slow" : "normal"] / target;
  // 이보다 늘이거나 줄이면 소리가 티 난다 — 넘는 만큼은 빠르기를 양보한다.
  return {
    slow,
    stretch: Math.round(Math.min(1.35, Math.max(0.8, stretch)) * 100) / 100,
  };
}
type SpokenLine = Pick<ListeningTranscriptLine, "speaker" | "text">;
const paceOf = (line: SpokenLine, pace: SpeechPace): SpeechPace =>
  line.speaker === "N" ? { slow: false, stretch: 1 } : pace;

/** 같은 소리가 나올 조건 전부의 지문 — 하나라도 다르면 다시 산다. */
export function speechClipKey(
  vendor: ListeningVoiceVendor,
  line: SpokenLine,
  pace: SpeechPace,
): string {
  const { slow, stretch } = paceOf(line, pace);
  return createHash("sha256")
    .update(
      JSON.stringify([
        SPEECH_VERSION,
        vendor.id,
        vendor.model,
        vendor.voices[line.speaker],
        slow,
        stretch,
        line.text,
      ]),
    )
    .digest("hex");
}

const tokens = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’']/g, "")
    .split(/[^\p{L}\p{N}]+/u)
    // 숫자는 «$5»를 «five dollars»로 적어 돌려줄 수 있어 견주지 않는다
    .filter((word) => word && !/\p{N}/u.test(word));
/** 대화형 모델이 원고를 읽었나 — 답하거나 옮기거나 덧붙이지 않았는지 낱말 차례로 본다. */
export function readsScript(script: string, spoken: string): boolean {
  const wanted = tokens(script);
  const heard = tokens(spoken);
  let row = new Array<number>(heard.length + 1).fill(0);
  for (const word of wanted) {
    const next = [0];
    heard.forEach((other, i) =>
      next.push(word === other ? row[i] + 1 : Math.max(row[i + 1], next[i])),
    );
    row = next;
  }
  return (
    row[heard.length] >= wanted.length * 0.8 &&
    heard.length <= wanted.length * 1.3 + 3
  );
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const timer = setTimeout(done, ms);
    function done() {
      signal.removeEventListener("abort", stop);
      resolve();
    }
    function stop() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener("abort", stop, { once: true });
  });

/** 문장 하나를 산다 — 잠깐의 실패와 «원고와 다르게 읽음»은 다시 부른다. */
export async function recordSentence(
  vendor: ListeningVoiceVendor,
  line: SpokenLine,
  linePace: SpeechPace,
  signal: AbortSignal,
  retryDelayMs = 700,
): Promise<{ pcm: Int16Array; usd: number }> {
  const { slow, stretch } = paceOf(line, linePace);
  let usd = 0;
  for (let attempt = 1; ; attempt++) {
    signal.throwIfAborted();
    try {
      const clip = await vendor.synthesize({
        text: line.text,
        speaker: line.speaker,
        slow,
        signal: AbortSignal.any([
          signal,
          AbortSignal.timeout(SENTENCE_TIMEOUT_MS),
        ]),
      });
      usd += clip.usd;
      const spoken = trimSilence(clip.pcm);
      if (!spoken.length)
        throw new ListeningVoiceError("소리가 없습니다.", null, true);
      if (
        clip.spokenText !== undefined &&
        !readsScript(line.text, clip.spokenText)
      )
        throw new ListeningVoiceError("원고와 다르게 읽었습니다.", null, true);
      return {
        pcm: padToMs(levelSpeech(stretchSpeech(spoken, stretch))),
        usd,
      };
    } catch (cause) {
      signal.throwIfAborted();
      if (
        attempt >= ATTEMPTS ||
        !(cause instanceof ListeningVoiceError) ||
        !cause.retryable
      )
        throw cause;
      await wait(retryDelayMs * attempt, signal);
    }
  }
}

/** 앞 음원에서 잘라 쓸 수 있는 문장들. `pcm` 은 그 음원 전체. */
export interface PreviousSpeech {
  pcm: Int16Array;
  lines: readonly Pick<ListeningTranscriptLine, "time" | "clipKey">[];
}
export interface ListeningSpeech {
  wav: Buffer;
  durationMs: number;
  /** 받은 차례대로 — 문장 시각과 조각 지문 */
  spans: { startMs: number; endMs: number; clipKey: string }[];
  boughtLines: number;
  reusedLines: number;
  boughtChars: number;
  usd: number;
}

/** 이미 있는 조각과 새로 살 문장을 가른다 — 같은 문장이 두 번 나오면 한 번만 산다. */
export function planSpeech(
  vendor: ListeningVoiceVendor,
  lines: readonly SpokenLine[],
  pace: SpeechPace,
  previous: Pick<PreviousSpeech, "lines"> | null,
) {
  const keys = lines.map((line) => speechClipKey(vendor, line, pace));
  const known = new Map(
    (previous?.lines ?? []).flatMap(({ time, clipKey }) =>
      time && clipKey ? [[clipKey, time] as const] : [],
    ),
  );
  const buy = new Map<string, SpokenLine>();
  keys.forEach((clipKey, i) => {
    if (!known.has(clipKey)) buy.set(clipKey, lines[i]);
  });
  return {
    keys,
    known,
    buy,
    chars: [...buy.values()].reduce((sum, line) => sum + line.text.length, 0),
  };
}

export async function buildListeningSpeech(input: {
  vendor: ListeningVoiceVendor;
  lines: readonly SpokenLine[];
  pace: SpeechPace;
  previous: PreviousSpeech | null;
  signal: AbortSignal;
  retryDelayMs?: number;
}): Promise<ListeningSpeech> {
  const { vendor, lines, pace, previous } = input;
  const plan = planSpeech(vendor, lines, pace, previous);
  const clips = new Map<string, Int16Array>();
  for (const [clipKey, { startMs, endMs }] of plan.known) {
    const clip = previous!.pcm.subarray(
      msToSamples(startMs),
      msToSamples(endMs),
    );
    if (clip.length !== msToSamples(endMs - startMs))
      throw new Error("앞 음원의 문장 시각이 음원보다 깁니다.");
    clips.set(clipKey, clip);
  }
  // 한 문장이 끝내 실패하면 나머지를 더 사지 않는다.
  const failed = new AbortController();
  const signal = AbortSignal.any([input.signal, failed.signal]);
  const queue = [...plan.buy];
  let usd = 0;
  await Promise.all(
    Array.from(
      { length: Math.min(vendor.concurrency, queue.length) },
      async () => {
        for (let next = queue.shift(); next; next = queue.shift()) {
          const [clipKey, line] = next;
          try {
            const clip = await recordSentence(
              vendor,
              line,
              pace,
              signal,
              input.retryDelayMs,
            );
            usd += clip.usd;
            clips.set(clipKey, clip.pcm);
          } catch (cause) {
            failed.abort(cause);
            throw cause;
          }
        }
      },
    ),
  );
  const joined = joinSpeech(
    lines.map((line, i) => {
      const next = lines[i + 1];
      return {
        pcm: clips.get(plan.keys[i])!,
        gapAfterMs: !next
          ? GAP_MS.end
          : line.speaker === "N"
            ? GAP_MS.announcement
            : next.speaker === line.speaker
              ? GAP_MS.same
              : GAP_MS.turn,
      };
    }),
  );
  return {
    wav: wavFromPcm(joined.pcm),
    durationMs: joined.durationMs,
    spans: joined.spans.map((span, i) => ({ ...span, clipKey: plan.keys[i] })),
    boughtLines: plan.keys.filter((key) => plan.buy.has(key)).length,
    reusedLines: plan.keys.filter((key) => !plan.buy.has(key)).length,
    boughtChars: plan.chars,
    usd,
  };
}
