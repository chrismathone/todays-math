/**
 * 목소리 공급자를 고르는 한 곳. 원장님이 고르시면 운영 변수 `ENGLISH_LISTENING_VOICE` 에 이름을 적는다 — 코드는 안 바꾼다.
 *
 * 🔴 기본값이 없다 — 값이 없으면 음성 만들기는 닫혀 있다(503). 고르기 전에 유료 호출이 나가지 않는다.
 * 열쇠가 없다고 다른 공급자로 조용히 넘어가지 않는다(지문 생성의 `resolveEnglishVendor` 와 같은 규칙).
 */
import { AiConfigError } from "@/lib/ai/errors";
import { createElevenLabsVoice } from "./elevenlabs";
import { createGeminiVoice } from "./gemini";
import { createOpenAiAudioVoice, createOpenAiRealtimeVoice } from "./openai";
import {
  LISTENING_VOICE_VENDORS,
  type ListeningVoiceVendor,
  type ListeningVoiceVendorId,
} from "./types";

export const LISTENING_VOICE_ENV = "ENGLISH_LISTENING_VOICE";
/** 공급자마다의 열쇠 이름과 만드는 법 — 견줌 도구(`voice-trial.ts`)도 이 표를 쓴다. */
export const LISTENING_VOICE_CATALOG: Record<
  ListeningVoiceVendorId,
  { keyName: string; create: (key: string) => ListeningVoiceVendor }
> = {
  elevenlabs: {
    keyName: "ELEVENLABS_API_KEY",
    create: (key) => createElevenLabsVoice(key),
  },
  "elevenlabs-turbo": {
    keyName: "ELEVENLABS_API_KEY",
    create: (key) => createElevenLabsVoice(key, "elevenlabs-turbo"),
  },
  gemini: { keyName: "GEMINI_API_KEY", create: createGeminiVoice },
  "openai-realtime": {
    keyName: "OPENAI_API_KEY",
    create: (key) => createOpenAiRealtimeVoice(key),
  },
  "openai-audio": { keyName: "OPENAI_API_KEY", create: createOpenAiAudioVoice },
};

export function resolveListeningVoice(
  env: Readonly<Record<string, string | undefined>> = process.env,
): ListeningVoiceVendor {
  const chosen = env[LISTENING_VOICE_ENV]?.trim();
  if (!chosen)
    throw new AiConfigError(`${LISTENING_VOICE_ENV} 가 정해지지 않았습니다.`);
  const id = LISTENING_VOICE_VENDORS.find((vendor) => vendor === chosen);
  if (!id)
    throw new AiConfigError(
      `${LISTENING_VOICE_ENV} 는 ${LISTENING_VOICE_VENDORS.join(" · ")} 가운데 하나여야 합니다.`,
    );
  const key = env[LISTENING_VOICE_CATALOG[id].keyName]?.trim();
  if (!key)
    throw new AiConfigError(
      `${LISTENING_VOICE_CATALOG[id].keyName} 가 설정되지 않았습니다.`,
    );
  return LISTENING_VOICE_CATALOG[id].create(key);
}
