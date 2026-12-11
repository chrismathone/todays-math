/**
 * 목소리 — 인물의 소리(성인 남 · 성인 여 · 남학생 · 여학생)마다 하나로 고정한다.
 * 세트 안에서 같은 인물은 같은 목소리다(인물 → 소리 → 목소리가 한 길).
 *
 * OpenAI 모델 · 목소리 · 값은 2026-12-10 공식 문서로 확인했다(보고서 §값):
 *   `gpt-4o-mini-tts-2025-12-15` · `/v1/audio/speech` · `speed` 0.25~4.0 (이 모델에서도 듣는다 — 시험 합성으로 확인)
 *   · `instructions`(tts-1 계열은 안 들음) · 응답 `pcm` = 24kHz 16비트 모노.
 *   🔴 tts-1 · tts-1-hd · gpt-4o-mini-tts 는 2027-01-06 에 닫힌다(2026-10-01 공지 · 대체는 Realtime API 의
 *   `gpt-realtime-2.1-mini`) — 72세트는 그 전에 만들거나 길을 옮겨야 한다.
 */
import type { CastMember } from "./source";

export const OPENAI_TTS_MODEL = "gpt-4o-mini-tts-2025-12-15";
export const OPENAI_TRANSCRIBE_MODEL = "gpt-4o-transcribe";

export interface OpenAiVoice {
  voice: string;
  instructions: string;
}

const DIALOGUE_STYLE =
  "Natural General American English, clear articulation, as in a recorded dialogue for a middle-school English listening test. Read exactly the given words; do not add or skip anything.";

export const OPENAI_VOICES: Record<
  CastMember["role"] | "narrator",
  OpenAiVoice
> = {
  man: {
    voice: "cedar",
    instructions: `Voice: a friendly adult man in his forties. ${DIALOGUE_STYLE}`,
  },
  woman: {
    voice: "marin",
    instructions: `Voice: a friendly adult woman in her thirties. ${DIALOGUE_STYLE}`,
  },
  boy: {
    voice: "echo",
    instructions: `Voice: a 14-year-old boy, bright and casual. ${DIALOGUE_STYLE}`,
  },
  girl: {
    voice: "nova",
    instructions: `Voice: a 14-year-old girl, bright and cheerful. ${DIALOGUE_STYLE}`,
  },
  narrator: {
    voice: "sage",
    instructions:
      "차분한 한국어 시험 안내 방송 진행자. 표준어로 또박또박, 보통 빠르기로 읽는다. 숫자 «1번»은 «일 번»으로 읽는다. 영어 낱말은 영어로 읽는다. 주어진 글만 읽는다.",
  },
};

/** 한 문항에 같은 소리의 두 인물이 나오면 둘째에게 다른 목소리를 준다. */
export const OPENAI_ALTERNATE_VOICES: Record<CastMember["role"], string> = {
  man: "onyx",
  woman: "coral",
  boy: "verse",
  girl: "shimmer",
};

/**
 * 세트 전체의 인물 → 목소리. 같은 문항에 같은 소리의 인물이 둘이면 뒤에 나온 인물이 갈음 목소리를 쓴다.
 * 결과는 세트 안에서 인물마다 하나로 고정된다.
 */
export function assignVoices(
  cast: Record<string, CastMember>,
  itemsWho: string[][],
): Record<string, OpenAiVoice> {
  const alternate = new Set<string>();
  for (const whoList of itemsWho) {
    const seen = new Map<CastMember["role"], string>();
    for (const who of whoList) {
      const role = cast[who].role;
      const first = seen.get(role);
      if (first && first !== who) alternate.add(who);
      else seen.set(role, who);
    }
  }
  return Object.fromEntries(
    Object.entries(cast).map(([who, member]) => {
      const base = OPENAI_VOICES[member.role];
      return [
        who,
        alternate.has(who)
          ? { ...base, voice: OPENAI_ALTERNATE_VOICES[member.role] }
          : base,
      ];
    }),
  );
}

/**
 * 값 어림. gpt-4o-mini-tts 는 글 입력 $0.60 / 1M 토큰 · 소리 출력 $12 / 1M 토큰(공식 가격표)이고
 * 분당 토큰 수는 문서에 없다 — 2025-03 출시 때 OpenAI 가 밝힌 «분당 약 $0.015» 로 어림한다.
 */
export const OPENAI_TTS_USD_PER_MINUTE = 0.015;
export const OPENAI_TEXT_INPUT_USD_PER_TOKEN = 0.6 / 1_000_000;
/** gpt-4o-transcribe 가격표의 «Estimated cost» 값. */
export const OPENAI_TRANSCRIBE_USD_PER_MINUTE = 0.006;
/** ElevenLabs 가격표(API) — Multilingual v2 · v3 · v4 는 1,000자에 $0.08. */
export const ELEVENLABS_USD_PER_1K_CHARS = 0.08;

export function estimateTtsUsd(
  audioSeconds: number,
  inputChars: number,
): number {
  return (
    (audioSeconds / 60) * OPENAI_TTS_USD_PER_MINUTE +
    (inputChars / 4) * OPENAI_TEXT_INPUT_USD_PER_TOKEN
  );
}
