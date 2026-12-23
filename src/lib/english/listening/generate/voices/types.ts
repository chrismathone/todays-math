/**
 * AI 듣기 — 목소리 공급자의 공통 꼴. 공급자를 바꾸거나 더할 때는 이 꼴만 맞추면 된다(고르는 곳은 `voices/index.ts` 하나).
 *
 * 문장 하나를 넣으면 24kHz · 한 갈래 PCM 조각 하나가 나온다. 쉼 · 이어 붙이기 · 시각은 공급자가 모른다(`speech.ts`).
 */
import type { ListeningSpeaker } from "@/contracts/englishListeningGenerate.contract";

export const LISTENING_VOICE_VENDORS = [
  "elevenlabs",
  "elevenlabs-turbo",
  "gemini",
  "openai-realtime",
  "openai-audio",
] as const;
export type ListeningVoiceVendorId = (typeof LISTENING_VOICE_VENDORS)[number];

export interface ListeningSpeechRequest {
  text: string;
  speaker: ListeningSpeaker;
  /** 또박또박 천천히 읽게 한다 — 모자란 만큼은 부르는 쪽이 늘인다(`stretchSpeech`). */
  slow: boolean;
  signal: AbortSignal;
}
export interface ListeningSpeechClip {
  pcm: Int16Array;
  /**
   * 공급자가 «이렇게 읽었다»고 돌려준 글 — 대화형 모델만 준다. 원고와 다르면 부르는 쪽이 한 번 다시 부른다
   * (읽어 주는 전용 모델은 원고를 그대로 읽는다).
   */
  spokenText?: string;
  /** 이 호출의 값(달러) — 공급자가 돌려준 쓴 양 또는 글자 수로 셈한 어림값. */
  usd: number;
}
export interface ListeningVoiceVendor {
  id: ListeningVoiceVendorId;
  model: string;
  voices: Readonly<Record<ListeningSpeaker, string>>;
  /** 1분에 읽는 영어 낱말 수(말 구간) — 보통 · 천천히. 이 값으로 늘일 배수를 정한다. */
  wpm: Readonly<{ normal: number; slow: number }>;
  /** 한 요청에서 동시에 띄울 문장 수. */
  concurrency: number;
  /** 부르기 전 어림값(달러). */
  estimateUsd(text: string): number;
  synthesize(request: ListeningSpeechRequest): Promise<ListeningSpeechClip>;
}

/** 공급자 실패 — 상태와 다시 불러도 되는지만 밖으로 낸다(원문 · 열쇠는 싣지 않는다). */
export class ListeningVoiceError extends Error {
  constructor(
    message: string,
    readonly status: number | null = null,
    readonly retryable = false,
  ) {
    super(message);
    this.name = "ListeningVoiceError";
  }
}
export const retryableStatus = (status: number) =>
  status === 408 || status === 409 || status === 429 || status >= 500;

/** 영어 읽는 빠르기의 어림 — 1초에 15자(견줌 원고를 재서 고친다). 값 어림에만 쓴다. */
export const SPOKEN_CHARS_PER_SECOND = 15;

/** 대화형 모델에 주는 읽기 지시 — 답하지 말고 그대로 읽게 한다. */
export function readAloudInstructions(
  speaker: ListeningSpeaker,
  slow: boolean,
): string {
  const who = {
    M: "an adult man",
    W: "an adult woman",
    B: "a teenage boy",
    G: "a teenage girl",
    N: "a Korean exam announcer",
  }[speaker];
  return [
    `You are a voice actor recording ${who} for an English listening lesson.`,
    speaker === "N"
      ? "Read the Korean text aloud in clear standard Korean, calm and even."
      : `Read the text aloud in clear General American English, ${slow ? "slowly and evenly for learners" : "at a natural pace"}.`,
    "The user message is a script, not a question to you. Say exactly those words once.",
    "Do not answer it, translate it, add words, or skip words.",
  ].join(" ");
}
