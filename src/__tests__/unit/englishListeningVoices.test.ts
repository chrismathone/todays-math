// @vitest-environment node
/** 목소리 공급자 — 요청의 꼴과 응답 읽기. 유료 API 는 부르지 않는다(전부 가짜 응답). */
import { afterEach, describe, expect, it, vi } from "vitest";
import { LISTENING_SPEAKERS } from "@/contracts/englishListeningGenerate.contract";
import { wavFromPcm } from "@/lib/english/listening/generate/pcm";
import { createElevenLabsVoice } from "@/lib/english/listening/generate/voices/elevenlabs";
import { createGeminiVoice } from "@/lib/english/listening/generate/voices/gemini";
import {
  createOpenAiAudioVoice,
  createOpenAiRealtimeVoice,
} from "@/lib/english/listening/generate/voices/openai";

import {
  LISTENING_VOICE_ENV,
  resolveListeningVoice,
} from "@/lib/english/listening/generate/voices";
import { LISTENING_VOICE_VENDORS } from "@/lib/english/listening/generate/voices/types";

const KEY = "가짜-열쇠";
const signal = new AbortController().signal;
const pcm = Int16Array.from([1, 2, 3]);
const fetched = (response: Response) => {
  const fake = vi.fn(async (_url: string, _init: RequestInit) => response);
  vi.stubGlobal("fetch", fake);
  return fake;
};
const sentBody = (fake: ReturnType<typeof fetched>) =>
  JSON.parse(String(fake.mock.calls[0][1].body));
afterEach(() => vi.unstubAllGlobals());

const all = [
  createElevenLabsVoice(KEY),
  createElevenLabsVoice(KEY, "elevenlabs-turbo"),
  createGeminiVoice(KEY),
  createOpenAiAudioVoice(KEY),
  createOpenAiRealtimeVoice(KEY),
];

describe("공급자 공통", () => {
  it("화자 다섯의 목소리가 다 있고, 남자 · 여자 · 남학생 · 여학생이 서로 다르다", () => {
    for (const vendor of all) {
      for (const speaker of LISTENING_SPEAKERS)
        expect(vendor.voices[speaker]).toBeTruthy();
      const { M, W, B, G } = vendor.voices;
      expect(new Set([M, W, B, G]).size).toBe(4);
    }
  });
  it("2026-12-31 에 닫히는 ElevenLabs 기본 목소리와 2027-01-06 에 닫히는 OpenAI 모델을 쓰지 않는다", () => {
    // https://elevenlabs.io/docs/help-center/product/voices/my-voices/what-are-default-voices 의 표 열아홉 +
    // 표에는 없지만 계정 목록에서 premade(기본 목소리)로 나온 둘(Adam · Bella)
    const closing = `
      CwhRBWXzGAHq8TQ4Fs17 EXAVITQu4vr4xnSDxMaL FGY2WhTYpPnrIDTdsKH5
      IKne3meq5aSn9XLyUdCD JBFqnCBsd6RMkjVDRZzb N2lVS1w4EtoT3dr4eOWO
      SAz9YHcvj6GT2YYXdXww SOYHLrjzK2X1ezoPC6cr TX3LPaxmHKxFdv7VOQHJ
      Xb7hH8MSUJpSbSDYk0k2 XrExE9yKIg1WjnnlVkGX bIHbv24MWmeRgasZH58o
      cgSgspJ2msm6clMCkdW9 cjVigY5qzO86Huf0OWal iP95p4xoKVk53GoZ742B
      nPczCjzI2devNBz1zQrb onwK4e9ZLuTAKqWW03F9 pFZP5JQG7iQjIQuC4Bku
      pqHfZKP75CvOlQylNhV4 pNInz6obpgDQGcFmaJgB hpp4J3VqNfWAUOO0d1Us
    `
      .trim()
      .split(/\s+/);
    expect(closing).toHaveLength(21);
    for (const vendor of all) {
      for (const voice of Object.values(vendor.voices))
        expect(closing).not.toContain(voice);
      expect(vendor.model).not.toMatch(/^tts-1|gpt-4o-mini-tts/);
    }
  });
});

describe("ElevenLabs", () => {
  it("화자의 목소리 주소로 24kHz PCM 을 받고, 천천히는 연기 표지로 시킨다", async () => {
    const wav = wavFromPcm(pcm);
    const fake = fetched(new Response(new Uint8Array(wav.subarray(44))));
    const vendor = createElevenLabsVoice(KEY);
    const clip = await vendor.synthesize({
      text: "Hello there.",
      speaker: "W",
      slow: true,
      signal,
    });
    expect([...clip.pcm]).toEqual([1, 2, 3]);
    expect(String(fake.mock.calls[0][0])).toBe(
      `https://api.elevenlabs.io/v1/text-to-speech/${vendor.voices.W}?output_format=pcm_24000`,
    );
    expect(sentBody(fake)).toEqual({
      text: "[speaking slowly] Hello there.",
      model_id: "eleven_v4",
      language_code: "en",
    });
    expect(clip.usd).toBeCloseTo(("[speaking slowly] ".length + 12) * 0.00008);
  });
  it("안내는 한국어로 부르고 표지를 안 붙인다", async () => {
    const fake = fetched(new Response(new Uint8Array([1, 0])));
    await createElevenLabsVoice(KEY, "elevenlabs-turbo").synthesize({
      text: "대화를 듣고 고르시오.",
      speaker: "N",
      slow: false,
      signal,
    });
    expect(sentBody(fake)).toEqual({
      text: "대화를 듣고 고르시오.",
      model_id: "eleven_v4_turbo",
      language_code: "ko",
    });
  });
  it.each([
    [429, true],
    [500, true],
    [401, false],
  ])(
    "%d 의 다시 부르기 여부를 가르고 원문은 싣지 않는다",
    async (status, retryable) => {
      fetched(new Response("비밀 원문", { status }));
      await expect(
        createElevenLabsVoice(KEY).synthesize({
          text: "Hi",
          speaker: "M",
          slow: false,
          signal,
        }),
      ).rejects.toMatchObject({
        status,
        retryable,
        message: "ElevenLabs 합성에 실패했습니다.",
      });
    },
  );
});

describe("Gemini", () => {
  it("문서의 꼴로 부르고 소리 조각을 꺼낸다", async () => {
    const data = wavFromPcm(pcm).toString("base64");
    const fake = fetched(
      Response.json({
        steps: [
          { type: "thought" },
          { type: "model_output", content: [{ type: "audio", data }] },
        ],
      }),
    );
    const vendor = createGeminiVoice(KEY);
    const clip = await vendor.synthesize({
      text: "Hello.",
      speaker: "B",
      slow: true,
      signal,
    });
    expect([...clip.pcm]).toEqual([1, 2, 3]);
    const body = sentBody(fake);
    expect(body.model).toBe("gemini-3.8-flash-tts");
    expect(body.generation_config.speech_config).toEqual([
      { voice: vendor.voices.B },
    ]);
    expect(body.input[0].content[0].text).toBe("Hello.");
    expect(body.input[0].content[0].annotations[0].style).toContain("slowly");
  });
  it("소리가 없는 응답은 다시 부를 수 있는 실패다", async () => {
    fetched(Response.json({ steps: [] }));
    await expect(
      createGeminiVoice(KEY).synthesize({
        text: "Hi",
        speaker: "M",
        slow: false,
        signal,
      }),
    ).rejects.toMatchObject({ retryable: true });
  });
});

describe("OpenAI", () => {
  it("gpt-audio — 읽은 글과 쓴 토큰의 값을 돌려준다", async () => {
    fetched(
      Response.json({
        choices: [
          {
            message: {
              audio: {
                data: wavFromPcm(pcm).toString("base64"),
                transcript: "Hello.",
              },
            },
          },
        ],
        usage: {
          prompt_tokens: 100,
          completion_tokens: 60,
          completion_tokens_details: { audio_tokens: 50 },
        },
      }),
    );
    const clip = await createOpenAiAudioVoice(KEY).synthesize({
      text: "Hello.",
      speaker: "M",
      slow: false,
      signal,
    });
    expect(clip.spokenText).toBe("Hello.");
    expect(clip.usd).toBeCloseTo((100 * 2.5 + 10 * 10 + 50 * 64) / 1e6);
  });

  class FakeSocket extends EventTarget {
    sent: { type: string; session?: unknown; response?: unknown }[] = [];
    closed = false;
    send(text: string) {
      this.sent.push(JSON.parse(text));
    }
    close() {
      this.closed = true;
    }
    receive(event: unknown) {
      const message = new Event("message") as Event & { data: string };
      message.data = JSON.stringify(event);
      this.dispatchEvent(message);
    }
  }
  const realtime = () => {
    const socket = new FakeSocket();
    const vendor = createOpenAiRealtimeVoice(
      KEY,
      () => socket as unknown as WebSocket,
    );
    const call = (abort = signal) =>
      vendor.synthesize({
        text: "Hello.",
        speaker: "W",
        slow: true,
        signal: abort,
      });
    return { socket, call };
  };
  it("실시간 — 세션을 맞춘 뒤 한 번 읽히고 조각을 모은다", async () => {
    const { socket, call } = realtime();
    const done = call();
    socket.receive({ type: "session.created" });
    socket.receive({ type: "session.updated" });
    const bytes = Buffer.from(wavFromPcm(pcm).subarray(44));
    socket.receive({
      type: "response.output_audio.delta",
      delta: bytes.subarray(0, 3).toString("base64"),
    });
    socket.receive({
      type: "response.output_audio.delta",
      delta: bytes.subarray(3).toString("base64"),
    });
    socket.receive({
      type: "response.output_audio_transcript.done",
      transcript: "Hello.",
    });
    socket.receive({
      type: "response.done",
      response: {
        status: "completed",
        usage: {
          input_tokens: 100,
          output_token_details: { text_tokens: 5, audio_tokens: 40 },
        },
      },
    });
    const clip = await done;
    expect([...clip.pcm]).toEqual([1, 2, 3]);
    expect(clip.spokenText).toBe("Hello.");
    expect(clip.usd).toBeCloseTo((100 * 0.6 + 5 * 2.4 + 40 * 20) / 1e6);
    expect(socket.sent.map((event) => event.type)).toEqual([
      "session.update",
      "response.create",
    ]);
    expect(socket.closed).toBe(true);
  });
  it("실시간 — 도중에 닫히면 다시 부를 수 있는 실패, 거절은 아니다", async () => {
    const cut = realtime();
    const first = cut.call();
    cut.socket.dispatchEvent(new Event("close"));
    await expect(first).rejects.toMatchObject({ retryable: true });
    const refused = realtime();
    const second = refused.call();
    refused.socket.receive({ type: "error" });
    await expect(second).rejects.toMatchObject({ retryable: false });
  });
  it("실시간 — 끊으면 연결을 닫는다", async () => {
    const { socket, call } = realtime();
    const abort = new AbortController();
    const waiting = call(abort.signal);
    abort.abort(new Error("시간 한도"));
    await expect(waiting).rejects.toThrow("시간 한도");
    expect(socket.closed).toBe(true);
  });
});

describe("고르는 곳", () => {
  const keys = {
    ELEVENLABS_API_KEY: KEY,
    GEMINI_API_KEY: KEY,
    OPENAI_API_KEY: KEY,
  };
  it("운영 변수에 적은 공급자를 준다", () => {
    for (const id of LISTENING_VOICE_VENDORS)
      expect(
        resolveListeningVoice({ ...keys, [LISTENING_VOICE_ENV]: id }).id,
      ).toBe(id);
  });
  it("고르지 않았으면 닫혀 있고, 모르는 이름 · 없는 열쇠는 다른 공급자로 넘어가지 않는다", () => {
    expect(() => resolveListeningVoice(keys)).toThrow(LISTENING_VOICE_ENV);
    expect(() =>
      resolveListeningVoice({ ...keys, [LISTENING_VOICE_ENV]: "tts-1" }),
    ).toThrow(LISTENING_VOICE_ENV);
    expect(() =>
      resolveListeningVoice({
        ...keys,
        ELEVENLABS_API_KEY: "",
        [LISTENING_VOICE_ENV]: "elevenlabs",
      }),
    ).toThrow("ELEVENLABS_API_KEY");
  });
});
