/**
 * ElevenLabs — 읽어 주는 전용 모델. https://elevenlabs.io/docs/api-reference/text-to-speech/convert (2026-12-22 확인)
 *
 * 🔴 옛 기본 목소리(Eric · Sarah · Liam · Jessica …)는 2026-12-31 에 닫힌다. 여기서는 회사가 대체로 적어 둔
 * «Infinity» 목소리만 쓴다(닫는 날이 없다 — help-center «What are Default voices?»).
 */
import type { ListeningSpeaker } from "@/contracts/englishListeningGenerate.contract";
import { pcmFromBytes } from "../pcm";
import {
  ListeningVoiceError,
  retryableStatus,
  type ListeningVoiceVendor,
} from "./types";

/** 값은 1,000자에 $0.08 · $0.04 — https://elevenlabs.io/pricing/api */
const MODELS = {
  elevenlabs: { model: "eleven_v4", usdPerChar: 0.08 / 1000 },
  "elevenlabs-turbo": { model: "eleven_v4_turbo", usdPerChar: 0.04 / 1000 },
} as const;
/**
 * v4 는 빠르기 칸(`voice_settings.speed`)을 안 듣는다(0.77 을 줘도 그대로였다) — 글 앞의 연기 표지로 시킨다.
 * 표지도 글자 값에 든다.
 */
const SLOW_TAG = "[speaking slowly]";
export const ELEVENLABS_LISTENING_VOICES: Readonly<
  Record<ListeningSpeaker, string>
> = {
  M: "l7kNoIfnJKPg7779LI2t", // Eddie - Natural and Helpful
  W: "OZ0L6eISlOejga3XjDFt", // Talia - Warm Soft Guide
  B: "ktkP7Nsj67dw2zcplQYt", // Lawrence - Bright and Informative
  G: "g7LVvkPWALzPxOQbF6OE", // Jade - Upbeat and Natural
  N: "U1cJYS4EdbaHmfR7YzHd", // Minho - Diplomatic, Clear and Steady(한국어)
};

export function createElevenLabsVoice(
  apiKey: string,
  id: keyof typeof MODELS = "elevenlabs",
): ListeningVoiceVendor {
  const { model, usdPerChar } = MODELS[id];
  return {
    id,
    model,
    voices: ELEVENLABS_LISTENING_VOICES,
    // 견줌에서 잼(2026-12-22 — 대화 열 줄)
    wpm: { normal: 207, slow: 168 },
    concurrency: 3,
    estimateUsd: (text) => (text.length + SLOW_TAG.length + 1) * usdPerChar,
    async synthesize({ text, speaker, slow, signal }) {
      const script = slow ? `${SLOW_TAG} ${text}` : text;
      const response = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${ELEVENLABS_LISTENING_VOICES[speaker]}?output_format=pcm_24000`,
        {
          method: "POST",
          headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
          body: JSON.stringify({
            text: script,
            model_id: model,
            language_code: speaker === "N" ? "ko" : "en",
          }),
          signal,
          cache: "no-store",
        },
      );
      if (!response.ok) {
        await response.body?.cancel();
        throw new ListeningVoiceError(
          "ElevenLabs 합성에 실패했습니다.",
          response.status,
          retryableStatus(response.status),
        );
      }
      return {
        pcm: pcmFromBytes(new Uint8Array(await response.arrayBuffer())),
        usd: script.length * usdPerChar,
      };
    },
  };
}
