/**
 * OpenAI — 읽어 주는 전용 모델(`tts-1` · `gpt-4o-mini-tts`)은 2027-01-06 에 닫히고 대체로 적힌 것은 대화형 모델이다
 * (https://developers.openai.com/api/docs/deprecations — 2026-12-22 확인). 그래서 대화형 모델에 «그대로 읽어라»고 시킨다.
 * 🔴 대화형이라 글을 바꿔 읽을 수 있다 — 모델이 돌려준 «읽은 글»을 `spokenText` 로 넘기고 부르는 쪽이 원고와 견준다.
 *
 *  · `openai-realtime` — `gpt-realtime-2.1-mini`. WebSocket 으로만 부른다(문장마다 연결 하나 — 한 연결에서 목소리를 못 바꾼다).
 *  · `openai-audio` — `gpt-audio-1.5`. 보통 요청(Chat Completions)으로 부른다. 소리 값이 세 배쯤이다.
 */
import type { ListeningSpeaker } from "@/contracts/englishListeningGenerate.contract";
import { pcmFromBytes, pcmFromWav } from "../pcm";
import {
  ListeningVoiceError,
  SPOKEN_CHARS_PER_SECOND,
  readAloudInstructions,
  retryableStatus,
  type ListeningVoiceVendor,
} from "./types";

export const OPENAI_REALTIME_LISTENING_MODEL = "gpt-realtime-2.1-mini";
export const OPENAI_AUDIO_LISTENING_MODEL = "gpt-audio-1.5";
export const OPENAI_LISTENING_VOICES: Readonly<
  Record<ListeningSpeaker, string>
> = { M: "cedar", W: "marin", B: "echo", G: "shimmer", N: "marin" };

/** 백만 토큰 값(달러) — https://developers.openai.com/api/docs/pricing */
const REALTIME_PRICE = { textIn: 0.6, textOut: 2.4, audioOut: 20 };
const AUDIO_PRICE = { textIn: 2.5, textOut: 10, audioOut: 64 };
/** 소리 출력 1초 = 20토큰(50ms 마다 하나) — 어림에만 쓴다. */
const AUDIO_TOKENS_PER_SECOND = 20;
/** 읽기 지시 · 원고의 글 토큰 어림. */
const TEXT_IN_TOKENS = 130;

interface TokenCounts {
  textIn: number;
  textOut: number;
  audioOut: number;
}
const priceOf = (price: typeof REALTIME_PRICE, tokens: TokenCounts) =>
  (tokens.textIn * price.textIn +
    tokens.textOut * price.textOut +
    tokens.audioOut * price.audioOut) /
  1_000_000;
const estimate = (price: typeof REALTIME_PRICE) => (text: string) =>
  priceOf(price, {
    textIn: TEXT_IN_TOKENS,
    textOut: text.length / 4,
    audioOut: (text.length / SPOKEN_CHARS_PER_SECOND) * AUDIO_TOKENS_PER_SECOND,
  });
const count = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;

export function createOpenAiAudioVoice(apiKey: string): ListeningVoiceVendor {
  return {
    id: "openai-audio",
    model: OPENAI_AUDIO_LISTENING_MODEL,
    voices: OPENAI_LISTENING_VOICES,
    // 못 쟀다(어림)
    wpm: { normal: 180, slow: 150 },
    concurrency: 3,
    estimateUsd: estimate(AUDIO_PRICE),
    async synthesize({ text, speaker, slow, signal }) {
      const response = await fetch(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: OPENAI_AUDIO_LISTENING_MODEL,
            modalities: ["text", "audio"],
            audio: { voice: OPENAI_LISTENING_VOICES[speaker], format: "wav" },
            messages: [
              {
                role: "system",
                content: readAloudInstructions(speaker, slow),
              },
              { role: "user", content: text },
            ],
            store: false,
          }),
          signal,
          cache: "no-store",
        },
      );
      if (!response.ok) {
        await response.body?.cancel();
        throw new ListeningVoiceError(
          "OpenAI 합성에 실패했습니다.",
          response.status,
          retryableStatus(response.status),
        );
      }
      const body = (await response.json()) as {
        choices?: {
          message?: { audio?: { data?: string; transcript?: string } };
        }[];
        usage?: {
          prompt_tokens?: number;
          completion_tokens?: number;
          completion_tokens_details?: { audio_tokens?: number };
        };
      };
      const audio = body.choices?.[0]?.message?.audio;
      if (!audio?.data)
        throw new ListeningVoiceError(
          "OpenAI 가 소리를 돌려주지 않았습니다.",
          null,
          true,
        );
      const audioOut = count(
        body.usage?.completion_tokens_details?.audio_tokens,
      );
      return {
        pcm: pcmFromWav(Buffer.from(audio.data, "base64")),
        spokenText: audio.transcript ?? "",
        usd: priceOf(AUDIO_PRICE, {
          textIn: count(body.usage?.prompt_tokens),
          textOut: Math.max(0, count(body.usage?.completion_tokens) - audioOut),
          audioOut,
        }),
      };
    },
  };
}

/** 시험이 가짜 소켓을 넣는 자리 — 운영은 Node 의 `WebSocket`(머리말을 받는다). */
export type RealtimeSocketFactory = (
  url: string,
  headers: Record<string, string>,
) => WebSocket;
const nodeSocket: RealtimeSocketFactory = (url, headers) =>
  new (
    WebSocket as unknown as new (
      url: string,
      options: { headers: Record<string, string> },
    ) => WebSocket
  )(url, { headers });

export function createOpenAiRealtimeVoice(
  apiKey: string,
  openSocket: RealtimeSocketFactory = nodeSocket,
): ListeningVoiceVendor {
  return {
    id: "openai-realtime",
    model: OPENAI_REALTIME_LISTENING_MODEL,
    voices: OPENAI_LISTENING_VOICES,
    // 못 쟀다(어림)
    wpm: { normal: 180, slow: 150 },
    concurrency: 3,
    estimateUsd: estimate(REALTIME_PRICE),
    synthesize: ({ text, speaker, slow, signal }) =>
      new Promise((resolve, reject) => {
        signal.throwIfAborted();
        const socket = openSocket(
          `wss://api.openai.com/v1/realtime?model=${OPENAI_REALTIME_LISTENING_MODEL}`,
          { Authorization: `Bearer ${apiKey}` },
        );
        const chunks: Buffer[] = [];
        let spokenText = "";
        let settled = false;
        const finish = (act: () => void) => {
          if (settled) return;
          settled = true;
          signal.removeEventListener("abort", onAbort);
          try {
            socket.close();
          } catch {
            // 이미 닫힌 연결
          }
          act();
        };
        const fail = (message: string, retryable: boolean) =>
          finish(() =>
            reject(new ListeningVoiceError(message, null, retryable)),
          );
        const onAbort = () => finish(() => reject(signal.reason));
        signal.addEventListener("abort", onAbort, { once: true });
        const send = (event: unknown) => socket.send(JSON.stringify(event));
        socket.addEventListener("error", () =>
          fail("OpenAI 실시간 연결에 실패했습니다.", true),
        );
        socket.addEventListener("close", () =>
          fail("OpenAI 실시간 연결이 도중에 닫혔습니다.", true),
        );
        socket.addEventListener("message", ({ data }) => {
          let event: {
            type?: string;
            delta?: string;
            transcript?: string;
            response?: {
              status?: string;
              usage?: {
                input_tokens?: number;
                output_token_details?: {
                  text_tokens?: number;
                  audio_tokens?: number;
                };
              };
            };
          };
          try {
            event = JSON.parse(String(data));
          } catch {
            return;
          }
          if (event.type === "session.created")
            send({
              type: "session.update",
              session: {
                type: "realtime",
                output_modalities: ["audio"],
                instructions: readAloudInstructions(speaker, slow),
                reasoning: { effort: "minimal" },
                audio: {
                  output: {
                    format: { type: "audio/pcm", rate: 24_000 },
                    voice: OPENAI_LISTENING_VOICES[speaker],
                  },
                },
              },
            });
          else if (event.type === "session.updated")
            send({
              type: "response.create",
              response: {
                conversation: "none",
                output_modalities: ["audio"],
                instructions: readAloudInstructions(speaker, slow),
                input: [
                  {
                    type: "message",
                    role: "user",
                    content: [{ type: "input_text", text }],
                  },
                ],
              },
            });
          else if (event.type === "response.output_audio.delta")
            chunks.push(Buffer.from(event.delta ?? "", "base64"));
          else if (event.type === "response.output_audio_transcript.done")
            spokenText = `${spokenText} ${event.transcript ?? ""}`.trim();
          else if (event.type === "error")
            fail("OpenAI 실시간 요청이 거절되었습니다.", false);
          else if (event.type === "response.done") {
            if (event.response?.status !== "completed" || !chunks.length)
              return fail("OpenAI 실시간 합성이 끝나지 않았습니다.", true);
            const usage = event.response.usage;
            const pcm = pcmFromBytes(Buffer.concat(chunks));
            finish(() =>
              resolve({
                pcm,
                spokenText,
                usd: priceOf(REALTIME_PRICE, {
                  textIn: count(usage?.input_tokens),
                  textOut: count(usage?.output_token_details?.text_tokens),
                  audioOut: count(usage?.output_token_details?.audio_tokens),
                }),
              }),
            );
          }
        });
      }),
  };
}
