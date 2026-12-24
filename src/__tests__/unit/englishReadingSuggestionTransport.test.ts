// @vitest-environment node
/**
 * 지문 과제 — 판정 제안의 스위치(환경 변수)와 전송(보강 계획 단계 4 의 배선).
 *
 * 🔴 실제 모델을 부르지 않는다. 전송은 진짜 배관(`runModelApi`)을 지나되 `fetch` 가 언제나 대역이다.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CLAUDE_DEFAULT_MODEL } from "@/lib/ai/claudeModels";
import type { ReadingJudgeRequest } from "@/lib/english/reading/judge/prompt";
import { SUGGESTION_SEND_TIMEOUT_MS } from "@/lib/english/reading/suggestions/calls";
import { suggestionSettings } from "@/lib/english/reading/suggestions/settings";
import { sendReadingSuggestion } from "@/lib/english/reading/suggestions/transport.server";
import {
  createErrorLogNotes,
  runWithErrorLogNotes,
} from "@/lib/errorLog/scope";
import { runModelApi } from "@/lib/studio-ai/api";

/** 다 갖춘 설정 — 단가는 셈이 쉬운 지어낸 수다(운영의 값이 아니다) */
const ON = {
  ENGLISH_READING_SUGGESTION: "on",
  ENGLISH_READING_SUGGESTION_TOKEN_USD: `${CLAUDE_DEFAULT_MODEL}:3:0.125`,
  ANTHROPIC_API_KEY: "key",
};

describe("판정 제안 — 스위치와 상한", () => {
  it("글자 그대로 on 이고 단가 · 키가 있을 때만 켜진다. 상한과 동시 수는 30달러 · 4 가 기본이다", () => {
    expect(suggestionSettings(ON)).toEqual({
      model: CLAUDE_DEFAULT_MODEL,
      effort: "low",
      maxOutputTokens: 4_000,
      tokenNanoUsd: { input: 3_000, output: 125 },
      capNanoUsd: 30_000_000_000,
      maxConcurrent: 4,
    });
    expect(
      suggestionSettings({
        ...ON,
        ENGLISH_READING_SUGGESTION_MONTHLY_USD_CAP: "12.5",
        ENGLISH_READING_SUGGESTION_MAX_CONCURRENT: "2",
      }),
    ).toMatchObject({ capNanoUsd: 12_500_000_000, maxConcurrent: 2 });
    // 상한 0 은 «쓰지 않는다»이지 «상한이 없다»가 아니다
    expect(
      suggestionSettings({
        ...ON,
        ENGLISH_READING_SUGGESTION_MONTHLY_USD_CAP: "0",
      }),
    ).toMatchObject({ capNanoUsd: 0 });
  });

  it.each([undefined, "", "ON", "On", "true", "1", " on", "off"])(
    "스위치가 %j 이면 꺼져 있다",
    (value) => {
      expect(
        suggestionSettings({ ...ON, ENGLISH_READING_SUGGESTION: value }),
      ).toBeNull();
    },
  );

  it.each([undefined, "", "  "])("키가 %j 이면 꺼진 것과 같다", (value) => {
    expect(suggestionSettings({ ...ON, ANTHROPIC_API_KEY: value })).toBeNull();
  });

  it.each([
    undefined,
    "",
    "3:0.125",
    `${CLAUDE_DEFAULT_MODEL}:3`,
    `${CLAUDE_DEFAULT_MODEL}:3:`,
    `${CLAUDE_DEFAULT_MODEL}:0:1`,
    `${CLAUDE_DEFAULT_MODEL}:3:0`,
    `${CLAUDE_DEFAULT_MODEL}:-3:1`,
    `${CLAUDE_DEFAULT_MODEL}:3:NaN`,
    `${CLAUDE_DEFAULT_MODEL}:3:1e3`,
    // 나노달러로 떨어지지 않는 값
    `${CLAUDE_DEFAULT_MODEL}:3:0.1255`,
    `${CLAUDE_DEFAULT_MODEL}:3달러:1`,
    // 다른 모델의 단가 — 코드의 모델이 바뀌면 옛 단가로 세지 않고 꺼진다
    "claude-haiku-5-5:3:1",
  ])("단가를 못 읽으면(%j) 켜지지 않는다", (value) => {
    expect(
      suggestionSettings({
        ...ON,
        ENGLISH_READING_SUGGESTION_TOKEN_USD: value,
      }),
    ).toBeNull();
  });

  it.each(["", " ", "없음", "NaN", "Infinity", "-1", "3e1", "30달러", "1,000"])(
    "월 상한이 %j 이면 기본값으로 돌아가지 않고 켜지지 않는다",
    (value) => {
      expect(
        suggestionSettings({
          ...ON,
          ENGLISH_READING_SUGGESTION_MONTHLY_USD_CAP: value,
        }),
      ).toBeNull();
    },
  );

  it.each(["", "0", "-1", "2.5", "넷", "100", "Infinity"])(
    "동시 수가 %j 이면 켜지지 않는다",
    (value) => {
      expect(
        suggestionSettings({
          ...ON,
          ENGLISH_READING_SUGGESTION_MAX_CONCURRENT: value,
        }),
      ).toBeNull();
    },
  );

  it("개발 서버는 유료 API 스위치(ENGLISH_DEV_AI=api)까지 켜야 한다", () => {
    const dev = { ...ON, NODE_ENV: "development" };
    expect(suggestionSettings(dev)).toBeNull();
    expect(suggestionSettings({ ...dev, ENGLISH_DEV_AI: "cli" })).toBeNull();
    expect(
      suggestionSettings({ ...dev, ENGLISH_DEV_AI: "api" }),
    ).not.toBeNull();
  });
});

const ANSWER = "They wants to protecting it — 학생이 쓴 답";
const request: ReadingJudgeRequest = {
  version: "v",
  system: "규칙",
  prompt: JSON.stringify({ studentAnswer: ANSWER }),
};
const input = {
  request,
  settings: suggestionSettings(ON)!,
  timeoutMs: SUGGESTION_SEND_TIMEOUT_MS,
};
const send = (patch: Partial<typeof input> = {}) =>
  sendReadingSuggestion({ ...input, ...patch }, runModelApi);

const message = (patch: Record<string, unknown> = {}) =>
  Response.json({
    model: CLAUDE_DEFAULT_MODEL,
    stop_reason: "end_turn",
    content: [
      { type: "thinking", thinking: "…" },
      { type: "text", text: "판정" },
    ],
    usage: { input_tokens: 900, output_tokens: 120 },
    ...patch,
  });

describe("판정 제안 — 전송", () => {
  const fetcher = vi.fn<typeof fetch>();
  beforeEach(() => {
    fetcher.mockReset();
    vi.stubGlobal("fetch", fetcher);
    vi.stubEnv("ANTHROPIC_API_KEY", "key");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("예약에 넘긴 글을 그대로, 출력 4,000 · 캐시 없이 한 번 보내고 쓴 토큰을 돌려준다", async () => {
    fetcher.mockResolvedValue(message());
    expect(await send()).toEqual({
      text: "판정",
      tokens: { input: 900, output: 120 },
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe("https://api.anthropic.com/v1/messages");
    const body = String(init!.body);
    expect(JSON.parse(body)).toEqual({
      model: CLAUDE_DEFAULT_MODEL,
      max_tokens: 4_000,
      output_config: { effort: "low" },
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: `${request.system}\n\n${request.prompt}` },
          ],
        },
      ],
    });
    expect(body).not.toContain("cache_control");
  });

  it.each([429, 500, 529])(
    "공급자가 %d 로 거절해도 다시 보내지 않는다 — 예약 하나에 값이 여러 번 들지 않게",
    async (status) => {
      fetcher.mockImplementation(async () => new Response("{}", { status }));
      expect((await send()).text).toBeNull();
      expect(fetcher).toHaveBeenCalledTimes(1);
    },
  );

  it("값 — 거절된 요청(4xx)은 0, 처리됐는지 모르는 실패(5xx · 끊김)는 모름, 잘린 응답은 쓴 만큼", async () => {
    fetcher.mockResolvedValueOnce(new Response("{}", { status: 429 }));
    expect(await send()).toEqual({
      text: null,
      tokens: { input: 0, output: 0 },
    });
    fetcher.mockResolvedValueOnce(new Response("{}", { status: 500 }));
    expect(await send()).toEqual({ text: null, tokens: null });
    fetcher.mockRejectedValueOnce(new TypeError("fetch failed"));
    expect(await send()).toEqual({ text: null, tokens: null });
    fetcher.mockResolvedValueOnce(message({ stop_reason: "max_tokens" }));
    expect(await send()).toEqual({
      text: null,
      tokens: { input: 900, output: 120 },
    });
  });

  it.each([
    ["사용량이 없음", { usage: undefined }],
    ["출력 토큰이 없음", { usage: { input_tokens: 900 } }],
    [
      "캐시에 쓴 토큰이 있음 — 단가가 달라 셈할 수 없다",
      {
        usage: {
          input_tokens: 900,
          output_tokens: 120,
          cache_creation_input_tokens: 50,
        },
      },
    ],
  ])(
    "%s → 글은 받고 토큰은 모름이다(예약액 전부로 센다)",
    async (_name, patch) => {
      fetcher.mockResolvedValue(message(patch));
      expect(await send()).toEqual({ text: "판정", tokens: null });
    },
  );

  it("시간 한도에 닿으면 끊고 돌아온다 — 던지지 않는다", async () => {
    fetcher.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init!.signal!.addEventListener("abort", () =>
            reject(init!.signal!.reason),
          );
        }),
    );
    expect(await send({ timeoutMs: 20 })).toEqual({ text: null, tokens: null });
  });

  it("오류 기록에 학생 답이 남지 않는다 — 공급자가 요청을 되풀이한 거절 · 읽지 못한 응답", async () => {
    const notes = createErrorLogNotes();
    await runWithErrorLogNotes(notes, async () => {
      fetcher.mockResolvedValueOnce(
        new Response(`{"echo":${JSON.stringify(ANSWER)}}`, { status: 400 }),
      );
      await send();
      // JSON 이 아닌 본문 — 파서의 오류 글에 본문 앞머리가 실린다
      fetcher.mockResolvedValueOnce(new Response(ANSWER));
      await send();
      fetcher.mockRejectedValueOnce(new Error(ANSWER));
      await send();
    });
    const kept = JSON.stringify(notes);
    expect(kept).not.toContain("They wants");
    expect(kept).not.toContain("학생이 쓴 답");
    // 까닭은 상태만 남는다
    expect(kept).toContain('"status":400');
  });

  it("키가 없으면 보내지 않는다", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", " ");
    expect(await send()).toEqual({
      text: null,
      tokens: { input: 0, output: 0 },
    });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("시험에서는 배관을 넣어 주지 않으면 키가 있어도 보내지 않는다", async () => {
    expect(await sendReadingSuggestion(input)).toEqual({
      text: null,
      tokens: { input: 0, output: 0 },
    });
    expect(fetcher).not.toHaveBeenCalled();
  });
});
