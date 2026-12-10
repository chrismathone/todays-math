/**
 * 세트 음원의 차례표 — 무엇을 어떤 쉼으로 이어 붙이나, 그리고 그 시각.
 *
 * 짜임은 원본 음원에서 잰 것을 따른다(`measure-original.ts --analyze`, 2026-12-10):
 *   처음 안내 → «이제 시작하겠습니다» → 문항마다 [«N번 + 발문»(한국어 목소리) → 1.0초 → 대화(한 번만)
 *   → 답 쓰는 시간 13초] → 끝맺음 안내. 19 · 20 은 묶음 안내 뒤에 «19번» 을 다시 읽는다.
 * 원본의 시그널 음악(처음 15초 · 14초 · 끝)은 우리 음원에 없다 — 그 자리는 짧은 쉼이다.
 *
 * 시각은 표본 수로 센다(24kHz → 1ms = 24표본) — 조각 길이가 정확하면 문장 구간도 정확하다.
 */
import type { VariantSource } from "./source";
import { spokenItemNumbers } from "./korean";

export const SAMPLE_RATE = 24_000;
export const SAMPLES_PER_MS = SAMPLE_RATE / 1000;

/** 원본에서 잰 값(중앙값) — 보고서 «원본 음원의 짜임» 표와 같다. */
export const ORIGINAL_TIMING = {
  promptToDialogueMs: 1000,
  answerGapMs: 13_000,
  afterIntroMs: 1500,
  afterStartMs: 1600,
  afterGroupIntroMs: 1000,
  /** 문항 음원 구간을 대화 끝에서 조금 더 둔다(마지막 숨). */
  itemTailMs: 500,
} as const;

export type ClipRole =
  "intro" | "start" | "group" | "prompt" | "line" | "outro";

export interface ClipStep {
  kind: "clip";
  clipId: string;
  role: ClipRole;
  /** 읽을 글. */
  text: string;
  /** 한국어 안내 목소리인가(아니면 대화의 인물). */
  narrator: boolean;
  /** 대화 인물(`cast` 열쇠). */
  who?: string;
  itemNumber?: number;
  lineIndex?: number;
}
export interface SilenceStep {
  kind: "silence";
  ms: number;
}
export type PlanStep = ClipStep | SilenceStep;

export const LEVEL_NAMES_KO = { low: "하", mid: "중", high: "상" } as const;

export function introText(level: VariantSource["level"]): string {
  return `지금부터 오늘의 영어 듣기 연습, 중학교 2학년 ${LEVEL_NAMES_KO[level]} 단계를 시작하겠습니다. 대화와 담화는 한 번씩만 나옵니다. 잘 듣고 알맞은 답을 고르세요.`;
}
export const START_TEXT = "이제 시작하겠습니다.";
export const OUTRO_TEXT =
  "듣기 연습을 모두 마쳤습니다. 오늘도 수고 많았습니다.";

/** 안내 목소리가 읽는 «N번 + 발문». 묶음 문항(20 처럼 앞 문항의 안내를 나눠 쓰는 것)은 번호만. */
export function promptText(
  item: VariantSource["items"][number],
  sharedStem: boolean,
): string {
  if (sharedStem) return `${item.number}번.`;
  return `${item.number}번. ${item.stemSpokenKo ?? item.stemKo}`;
}

/** 묶음 안내를 받은 문항과 그 묶음의 나머지(같은 발문)를 가린다. */
export function sharedStemNumbers(source: VariantSource): Set<number> {
  const shared = new Set<number>();
  source.items.forEach((item, position) => {
    if (!item.groupIntroKo) return;
    shared.add(item.number);
    for (const next of source.items.slice(position + 1)) {
      if (next.groupIntroKo || next.stemKo !== item.stemKo) break;
      shared.add(next.number);
    }
  });
  return shared;
}

export function planSetAudio(source: VariantSource): PlanStep[] {
  const steps: PlanStep[] = [];
  const clip = (step: Omit<ClipStep, "kind">) =>
    steps.push({ kind: "clip", ...step });
  const silence = (ms: number) => steps.push({ kind: "silence", ms });
  clip({
    clipId: "intro",
    role: "intro",
    text: introText(source.level),
    narrator: true,
  });
  silence(ORIGINAL_TIMING.afterIntroMs);
  clip({ clipId: "start", role: "start", text: START_TEXT, narrator: true });
  silence(ORIGINAL_TIMING.afterStartMs);
  const shared = sharedStemNumbers(source);
  source.items.forEach((item) => {
    if (item.groupIntroKo) {
      clip({
        clipId: `q${item.number}-group`,
        role: "group",
        text: spokenItemNumbers(item.groupIntroKo),
        narrator: true,
        itemNumber: item.number,
      });
      silence(ORIGINAL_TIMING.afterGroupIntroMs);
    }
    clip({
      clipId: `q${item.number}-prompt`,
      role: "prompt",
      text: spokenItemNumbers(promptText(item, shared.has(item.number))),
      narrator: true,
      itemNumber: item.number,
    });
    silence(ORIGINAL_TIMING.promptToDialogueMs);
    item.lines.forEach((line, index) => {
      if (index > 0) silence(source.turnPauseMs);
      clip({
        clipId: `q${item.number}-l${index}`,
        role: "line",
        text: line.en,
        narrator: false,
        who: line.who,
        itemNumber: item.number,
        lineIndex: index,
      });
    });
    silence(ORIGINAL_TIMING.answerGapMs);
  });
  clip({ clipId: "outro", role: "outro", text: OUTRO_TEXT, narrator: true });
  silence(1000);
  return steps;
}

export interface PlacedClip extends ClipStep {
  startSample: number;
  endSample: number;
}
export interface Timeline {
  clips: PlacedClip[];
  totalSamples: number;
}

/** 조각마다 표본 수를 받아 시각을 매긴다. */
export function placeTimeline(
  steps: PlanStep[],
  clipSamples: (clipId: string) => number,
): Timeline {
  let cursor = 0;
  const clips: PlacedClip[] = [];
  for (const step of steps) {
    if (step.kind === "silence") {
      cursor += Math.round(step.ms * SAMPLES_PER_MS);
      continue;
    }
    const length = clipSamples(step.clipId);
    if (!Number.isInteger(length) || length <= 0)
      throw new Error(`조각 길이가 이상합니다: ${step.clipId}`);
    clips.push({ ...step, startSample: cursor, endSample: cursor + length });
    cursor += length;
  }
  return { clips, totalSamples: cursor };
}

export const samplesToMs = (samples: number) =>
  Math.round(samples / SAMPLES_PER_MS);

export interface ItemSpan {
  number: number;
  startMs: number;
  endMs: number;
  /** 대화만(첫 말 시작 → 마지막 말 끝). */
  dialogueStartMs: number;
  dialogueEndMs: number;
  sentences: { lineIndex: number; startMs: number; endMs: number }[];
}

/** 문항 음원 구간: 묶음 안내(있으면) 또는 «N번» 시작 → 마지막 말 끝 + 꼬리. */
export function itemSpans(timeline: Timeline): ItemSpan[] {
  const byItem = new Map<number, PlacedClip[]>();
  for (const clip of timeline.clips) {
    if (clip.itemNumber === undefined) continue;
    const list = byItem.get(clip.itemNumber) ?? [];
    list.push(clip);
    byItem.set(clip.itemNumber, list);
  }
  const numbers = [...byItem.keys()].sort((a, b) => a - b);
  return numbers.map((number, position) => {
    const clips = byItem.get(number)!;
    const lines = clips.filter((clip) => clip.role === "line");
    if (!lines.length) throw new Error(`${number}번에 대화가 없습니다.`);
    const nextStart =
      position + 1 < numbers.length
        ? byItem.get(numbers[position + 1])![0].startSample
        : timeline.totalSamples;
    const lastEnd = lines[lines.length - 1].endSample;
    const tail = Math.min(
      lastEnd + Math.round(ORIGINAL_TIMING.itemTailMs * SAMPLES_PER_MS),
      nextStart,
    );
    return {
      number,
      startMs: samplesToMs(clips[0].startSample),
      endMs: samplesToMs(tail),
      dialogueStartMs: samplesToMs(lines[0].startSample),
      dialogueEndMs: samplesToMs(lastEnd),
      sentences: lines.map((line) => ({
        lineIndex: line.lineIndex!,
        startMs: samplesToMs(line.startSample),
        endMs: samplesToMs(line.endSample),
      })),
    };
  });
}

/**
 * PCM 조각의 앞뒤 무음을 깎는다 — 문장 구간이 말에 붙게.
 * 문턱(절댓값)을 처음 넘는 표본 앞뒤로 `marginMs` 만 남긴다. 다 무음이면 그대로.
 */
export function trimSilence(
  samples: Int16Array,
  threshold = 300,
  marginMs = 40,
): { start: number; end: number } {
  let first = -1;
  let last = -1;
  for (let i = 0; i < samples.length; i++)
    if (Math.abs(samples[i]) > threshold) {
      first = i;
      break;
    }
  for (let i = samples.length - 1; i >= 0; i--)
    if (Math.abs(samples[i]) > threshold) {
      last = i;
      break;
    }
  if (first < 0) return { start: 0, end: samples.length };
  const margin = Math.round(marginMs * SAMPLES_PER_MS);
  return {
    start: Math.max(0, first - margin),
    end: Math.min(samples.length, last + 1 + margin),
  };
}
