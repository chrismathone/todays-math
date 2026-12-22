/**
 * Google Gemini TTS — 읽어 주는 전용 모델. https://aistudio.google.com/docs/speech-generation (2026-12-22 확인)
 * 🔴 이 기계에는 열쇠가 없어 **실제로 불러 보지 못했다** — 요청 · 응답 꼴은 문서대로 썼다. 운영에는 `GEMINI_API_KEY` 가 있다.
 */
import type { ListeningSpeaker } from "@/contracts/englishListeningGenerate.contract";
import { pcmFromWav } from "../pcm";
import {
  ListeningVoiceError,
  SPOKEN_CHARS_PER_SECOND,
  retryableStatus,
  type ListeningVoiceVendor,
} from "./types";

export const GEMINI_LISTENING_MODEL = "gemini-3.8-flash-tts";
/** 소리 1초 = 25토큰 · 백만 토큰에 $18(2027-01-01 부터의 값 — 그전은 $9). 글 입력은 백만에 $1. */
const AUDIO_TOKENS_PER_SECOND = 25;
const USD_PER_AUDIO_TOKEN = 18 / 1_000_000;
export const GEMINI_LISTENING_VOICES: Readonly<
  Record<ListeningSpeaker, string>
> = { M: "Iapetus", W: "Kore", B: "Puck", G: "Leda", N: "Charon" };
const STYLE: Readonly<Record<ListeningSpeaker, string>> = {
  M: "Clear General American English, natural and slightly careful",
  W: "Clear General American English, natural and slightly careful",
  B: "Clear General American English, a friendly teenage student",
  G: "Clear General American English, a friendly teenage student",
  N: "Clear standard Korean, calm exam announcer",
};

/** 응답에서 소리만 꺼낸다 — `steps[](model_output).content[](audio).data`(base64 WAV). */
export function geminiAudio(value: unknown): Uint8Array | null {
  const steps = (value as { steps?: unknown })?.steps;
  if (!Array.isArray(steps)) return null;
  for (const step of steps) {
    if (step?.type !== "model_output" || !Array.isArray(step.content)) continue;
    for (const part of step.content)
      if (part?.type === "audio" && typeof part.data === "string" && part.data)
        return Buffer.from(part.data, "base64");
  }
  return null;
}

export function createGeminiVoice(apiKey: string): ListeningVoiceVendor {
  const usd = (seconds: number) =>
    seconds * AUDIO_TOKENS_PER_SECOND * USD_PER_AUDIO_TOKEN;
  return {
    id: "gemini",
    model: GEMINI_LISTENING_MODEL,
    voices: GEMINI_LISTENING_VOICES,
    // 못 쟀다(어림)
    wpm: { normal: 180, slow: 150 },
    concurrency: 3,
    estimateUsd: (text) => usd(text.length / SPOKEN_CHARS_PER_SECOND),
    async synthesize({ text, speaker, slow, signal }) {
      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        {
          method: "POST",
          headers: {
            "x-goog-api-key": apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: GEMINI_LISTENING_MODEL,
            input: [
              {
                type: "user_input",
                content: [
                  {
                    type: "text",
                    text,
                    annotations: [
                      {
                        type: "speech_metadata",
                        style: `${STYLE[speaker]}${slow ? ", slowly and evenly for learners" : ""}`,
                      },
                    ],
                  },
                ],
              },
            ],
            response_format: { type: "audio" },
            generation_config: {
              speech_config: [{ voice: GEMINI_LISTENING_VOICES[speaker] }],
            },
          }),
          signal,
          cache: "no-store",
        },
      );
      if (!response.ok) {
        await response.body?.cancel();
        throw new ListeningVoiceError(
          "Gemini 합성에 실패했습니다.",
          response.status,
          retryableStatus(response.status),
        );
      }
      const audio = geminiAudio(await response.json());
      if (!audio)
        throw new ListeningVoiceError(
          "Gemini 가 소리를 돌려주지 않았습니다.",
          null,
          true,
        );
      const pcm = pcmFromWav(audio);
      return { pcm, usd: usd(pcm.length / 24_000) };
    },
  };
}
