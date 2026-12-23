/**
 * 세트 음원의 차례표 — 무엇을 어떤 쉼으로 이어 붙이나, 그리고 그 시각.
 *
 * 짜임은 원본 음원에서 잰 것을 따른다(`measure-original.ts --analyze`, 2026-12-10):
 *   처음 안내 → «이제 시작하겠습니다» → 문항마다 [«N번 + 발문»(한국어 목소리) → 1.0초 → 대화(한 번만)
 *   → 답 쓰는 시간 13초] → 끝맺음 안내. 19 · 20 은 묶음 안내 뒤에 «19번» 을 다시 읽는다.
 * 원본의 시그널 음악(처음 15초 · 14초 · 끝)은 쓰지 않는다. 맨 앞(시작 시그널 자리)에만 우리가 만든 차임을 넣는다
 * (`startSignal` — 원장님 2026-12-11 «시작 신호음만», 소리는 `chime.ts`). 나머지 자리는 짧은 쉼이다.
 * 한 담화 두 문항(고2 · 고3 【19-20】, 고3 2025-1 원본에서 잼): 묶음 안내 → 담화(한 번) → «19번 + 발문» → 답 시간
 *   → «20번 + 발문» → 답 시간.
 * 학년마다 원본의 답 쓰는 시간은 12.6 ~ 13.3초(중1 · 중2 · 고1 잰 값)라 한 값(13초)을 쓴다.
 *
 * 시각은 표본 수로 센다(24kHz → 1ms = 24표본) — 조각 길이가 정확하면 문장 구간도 정확하다.
 */
import type { VariantSource } from "./source";
import { spokenItemNumbers } from "./korean";
import type { GradeKo } from "./paths";

export const SAMPLE_RATE = 24_000;
export const SAMPLES_PER_MS = SAMPLE_RATE / 1000;

/** 원본에서 잰 값(중앙값) — 보고서 «원본 음원의 짜임» 표와 같다. */
export const ORIGINAL_TIMING = {
  promptToDialogueMs: 1000,
  answerGapMs: 13_000,
  afterIntroMs: 1500,
  afterStartMs: 1600,
  afterGroupIntroMs: 1000,
  /** 은행만 — 따로 읽는 «N번.» 과 발문 사이. */
  numberToPromptMs: 400,
  /** 문항 음원 구간을 대화 끝에서 조금 더 둔다(마지막 숨). */
  itemTailMs: 500,
} as const;

export type ClipRole =
  "intro" | "start" | "group" | "number" | "prompt" | "line" | "outro";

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
/** 시작 신호음(우리 차임) — 표본 수만 차례표에 둔다. */
export interface SignalStep {
  kind: "signal";
  samples: number;
}
export type PlanStep = ClipStep | SilenceStep | SignalStep;

export const LEVEL_NAMES_KO = { low: "하", mid: "중", high: "상" } as const;

/** «중학교 2학년» · «고등학교 1학년». */
export function schoolYearText(grade: GradeKo): string {
  return `${grade.startsWith("고") ? "고등학교" : "중학교"} ${grade.slice(1)}학년`;
}

export function introText(
  level: VariantSource["level"],
  grade: GradeKo,
): string {
  return `지금부터 오늘의 영어 듣기 연습, ${schoolYearText(grade)} ${LEVEL_NAMES_KO[level]} 단계를 시작하겠습니다. 대화와 담화는 한 번씩만 나옵니다. 잘 듣고 알맞은 답을 고르세요.`;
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

/** 담화를 다른 문항과 같이 쓰는 앞 문항(`sharedWith` 가 가리키는 번호). */
export function passageNumbers(source: VariantSource): Set<number> {
  return new Set(
    source.items.flatMap((item) =>
      item.sharedWith === undefined ? [] : [item.sharedWith],
    ),
  );
}

/**
 * 묶음 안내를 받은 문항과 그 묶음의 나머지를 가린다 — 이 문항들은 번호만 읽는다. 묶음의 크기는 원고의 `groupSize`
 * (기본 2)로 정한다 — 발문 글이 우연히 같은 다음 문항까지 번호만 읽히지 않게(검토 S6). 원고 꼴이 «뒤 문항은 같은 발문»을 지킨다.
 * 한 담화 두 문항은 문항마다 발문이 달라 담화 뒤에 발문을 다 읽는다(여기에 넣지 않는다).
 */
export function sharedStemNumbers(source: VariantSource): Set<number> {
  const shared = new Set<number>();
  const passages = passageNumbers(source);
  source.items.forEach((item, position) => {
    if (!item.groupIntroKo || passages.has(item.number)) return;
    for (const member of source.items.slice(
      position,
      position + (item.groupSize ?? 2),
    ))
      shared.add(member.number);
  });
  return shared;
}

export interface PlanOptions {
  /** 처음 안내의 학년(기본 중2 — 시험용). 명령은 늘 `--grade` 로 준다. */
  grade?: GradeKo;
  /**
   * 은행만 — «N번.» 을 발문과 다른 조각으로 읽는다(2026-12-22). 문항만 골라 내도 번호가 어긋나지 않게, 문항 구간
   * (`itemSpans`)은 발문에서 시작하고 «N번.» 과 묶음 안내는 회차를 이어 틀 때만 들린다. 묶음 안내가 있는 문항도
   * 저마다 제 발문을 다 읽는다(번호만 읽히지 않게).
   */
  splitNumbers?: boolean;
  /** 맨 앞 시작 신호음과 그 뒤 쉼. */
  startSignal?: { samples: number; gapMs: number };
}

export function planSetAudio(
  source: VariantSource,
  options: PlanOptions = {},
): PlanStep[] {
  const steps: PlanStep[] = [];
  const clip = (step: Omit<ClipStep, "kind">) =>
    steps.push({ kind: "clip", ...step });
  const silence = (ms: number) => steps.push({ kind: "silence", ms });
  if (options.startSignal) {
    steps.push({ kind: "signal", samples: options.startSignal.samples });
    silence(options.startSignal.gapMs);
  }
  clip({
    clipId: "intro",
    role: "intro",
    text: introText(source.level, options.grade ?? "중2"),
    narrator: true,
  });
  silence(ORIGINAL_TIMING.afterIntroMs);
  clip({ clipId: "start", role: "start", text: START_TEXT, narrator: true });
  silence(ORIGINAL_TIMING.afterStartMs);
  const shared = sharedStemNumbers(source);
  const passages = passageNumbers(source);
  if (options.splitNumbers && passages.size)
    throw new Error("은행에는 한 담화 두 문항을 두지 않습니다.");
  const prompt = (item: VariantSource["items"][number]) => {
    if (options.splitNumbers) {
      clip({
        clipId: `q${item.number}-number`,
        role: "number",
        text: spokenItemNumbers(`${item.number}번.`),
        narrator: true,
        itemNumber: item.number,
      });
      silence(ORIGINAL_TIMING.numberToPromptMs);
      clip({
        clipId: `q${item.number}-prompt`,
        role: "prompt",
        text: item.stemSpokenKo ?? item.stemKo,
        narrator: true,
        itemNumber: item.number,
      });
      return;
    }
    clip({
      clipId: `q${item.number}-prompt`,
      role: "prompt",
      text: spokenItemNumbers(promptText(item, shared.has(item.number))),
      narrator: true,
      itemNumber: item.number,
    });
  };
  const dialogue = (item: VariantSource["items"][number]) =>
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
  source.items.forEach((item) => {
    // 한 담화 두 문항의 뒤 문항: 담화는 이미 나왔다 — 발문 → 답 시간.
    if (item.sharedWith !== undefined) {
      prompt(item);
      silence(ORIGINAL_TIMING.answerGapMs);
      return;
    }
    // 한 담화 두 문항의 앞 문항: 묶음 안내 → 담화 → 발문 → 답 시간.
    if (passages.has(item.number)) {
      clip({
        clipId: `q${item.number}-group`,
        role: "group",
        text: spokenItemNumbers(item.groupIntroKo!),
        narrator: true,
        itemNumber: item.number,
      });
      silence(ORIGINAL_TIMING.afterGroupIntroMs);
      dialogue(item);
      silence(ORIGINAL_TIMING.promptToDialogueMs);
      prompt(item);
      silence(ORIGINAL_TIMING.answerGapMs);
      return;
    }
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
    prompt(item);
    silence(ORIGINAL_TIMING.promptToDialogueMs);
    dialogue(item);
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
  /** 시작 신호음 자리. */
  signals: { startSample: number; endSample: number }[];
  totalSamples: number;
}

/** 조각마다 표본 수를 받아 시각을 매긴다. */
export function placeTimeline(
  steps: PlanStep[],
  clipSamples: (clipId: string) => number,
): Timeline {
  let cursor = 0;
  const clips: PlacedClip[] = [];
  const signals: Timeline["signals"] = [];
  for (const step of steps) {
    if (step.kind === "silence") {
      cursor += Math.round(step.ms * SAMPLES_PER_MS);
      continue;
    }
    if (step.kind === "signal") {
      signals.push({ startSample: cursor, endSample: cursor + step.samples });
      cursor += step.samples;
      continue;
    }
    const length = clipSamples(step.clipId);
    if (!Number.isInteger(length) || length <= 0)
      throw new Error(`조각 길이가 이상합니다: ${step.clipId}`);
    clips.push({ ...step, startSample: cursor, endSample: cursor + length });
    cursor += length;
  }
  return { clips, signals, totalSamples: cursor };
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

/**
 * 문항 음원 구간: 묶음 안내(있으면) 또는 «N번» 시작(«N번» 을 따로 읽는 은행은 발문 시작) → 마지막 말 끝 + 꼬리.
 * 한 담화 두 문항의 뒤 문항(`sharedWith` — 뒤 번호 → 앞 번호)은 앞 문항의 구간을 그대로 쓴다.
 */
export function itemSpans(
  timeline: Timeline,
  sharedWith: Map<number, number> = new Map(),
): ItemSpan[] {
  const byItem = new Map<number, PlacedClip[]>();
  for (const clip of timeline.clips) {
    if (clip.itemNumber === undefined) continue;
    const list = byItem.get(clip.itemNumber) ?? [];
    list.push(clip);
    byItem.set(clip.itemNumber, list);
  }
  const numbers = [...byItem.keys()].sort((a, b) => a - b);
  const spans = numbers.map((number, position) => {
    if (sharedWith.has(number)) return null;
    const clips = byItem.get(number)!;
    const lines = clips.filter((clip) => clip.role === "line");
    if (!lines.length) throw new Error(`${number}번에 대화가 없습니다.`);
    const nextStart =
      position + 1 < numbers.length
        ? byItem.get(numbers[position + 1])![0].startSample
        : timeline.totalSamples;
    const lastEnd = lines[lines.length - 1].endSample;
    // «N번.» 을 따로 읽는 음원(은행)은 발문에서 시작한다.
    const first = clips.some((clip) => clip.role === "number")
      ? clips.find((clip) => clip.role === "prompt")!
      : clips[0];
    const tail = Math.min(
      lastEnd + Math.round(ORIGINAL_TIMING.itemTailMs * SAMPLES_PER_MS),
      nextStart,
    );
    return {
      number,
      startMs: samplesToMs(first.startSample),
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
  const byNumber = new Map(
    spans.flatMap((span) => (span ? [[span.number, span]] : [])),
  );
  return numbers.map((number, position) => {
    const own = spans[position];
    if (own) return own;
    const passage = byNumber.get(sharedWith.get(number)!);
    if (!passage)
      throw new Error(
        `${number}번이 가리키는 담화(${sharedWith.get(number)}번)가 없습니다.`,
      );
    return {
      ...passage,
      number,
      sentences: passage.sentences.map((s) => ({ ...s })),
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
