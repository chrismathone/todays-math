/**
 * 기출분석 — Claude 공용 전송(`src/lib/exam-analysis/claudeTransport.ts`).
 *
 * 머지 검토 §4: Sonnet 5.5 · effort low · PDF document 블록 + 그림 여러 장 · 호출마다 시간 제한 ·
 * `temperature` 와 `thinking: disabled` 는 보내지 않는다(둘 다 400). 키는 서버 환경변수 `ANTHROPIC_API_KEY` 만.
 * 실호출 금지 — 전송은 가짜 SSE 로 잰다.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  callClaude,
  ExamClaudeError,
} from "@/lib/exam-analysis/claudeTransport";
import { CLAUDE_DEFAULT_MODEL } from "@/lib/ai/claudeModels";

function sse(events: readonly Record<string, unknown>[]): string {
  return events
    .map((e) => `event: ${String(e.type)}\ndata: ${JSON.stringify(e)}\n\n`)
    .join("");
}

function okStream(
  text: readonly string[],
  opts: { stop?: string; usage?: Record<string, number> } = {},
) {
  return sse([
    {
      type: "message_start",
      message: {
        model: "claude-sonnet-5-5",
        usage: {
          input_tokens: 1200,
          cache_read_input_tokens: 0,
          cache_creation_input_tokens: 0,
          output_tokens: 1,
        },
      },
    },
    {
      type: "content_block_start",
      index: 0,
      content_block: { type: "text", text: "" },
    },
    ...text.map((t) => ({
      type: "content_block_delta",
      index: 0,
      delta: { type: "text_delta", text: t },
    })),
    { type: "content_block_stop", index: 0 },
    {
      type: "message_delta",
      delta: { stop_reason: opts.stop ?? "end_turn" },
      usage: { output_tokens: 3400, ...(opts.usage ?? {}) },
    },
    { type: "message_stop" },
  ]);
}

/** 조각을 여러 번에 나눠 보내는 본문 — 줄 경계가 조각 경계와 어긋나도 읽어야 한다. */
function chunked(body: string, size = 7): ReadableStream<Uint8Array> {
  const bytes = new TextEncoder().encode(body);
  let at = 0;
  return new ReadableStream({
    pull(controller) {
      if (at >= bytes.length) return controller.close();
      controller.enqueue(bytes.subarray(at, at + size));
      at += size;
    },
  });
}

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-test-key");
  fetchMock.mockReset();
});
afterEach(() => {
  vi.unstubAllEnvs();
});

const PDF = { mime: "application/pdf" as const, data: "JVBERi0xLjQK" };
const PNG = { mime: "image/png" as const, data: "iVBORw0KGgoAAAA" };

describe("요청 모양", () => {
  it("PDF 는 document 블록, 그림은 image 블록 — 파일이 먼저, 지시문이 끝에 간다", async () => {
    fetchMock.mockResolvedValue(new Response(okStream(["{}"])));
    await callClaude(
      {
        prompt: "분석하라",
        files: [PDF, PNG],
        maxTokens: 32000,
        timeoutMs: 60_000,
      },
      { fetch: fetchMock },
    );
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://api.anthropic.com/v1/messages");
    const body = JSON.parse(String(init!.body));
    expect(body.model).toBe(CLAUDE_DEFAULT_MODEL);
    expect(body.max_tokens).toBe(32000);
    expect(body.stream).toBe(true);
    expect(body.output_config).toEqual({ effort: "low" });
    const content = body.messages[0].content;
    expect(content).toEqual([
      {
        type: "document",
        source: {
          type: "base64",
          media_type: "application/pdf",
          data: PDF.data,
        },
      },
      {
        type: "image",
        source: { type: "base64", media_type: "image/png", data: PNG.data },
      },
      { type: "text", text: "분석하라" },
    ]);
  });

  it("🔴 temperature · thinking 은 보내지 않는다(Sonnet 5.5 는 둘 다 400)", async () => {
    fetchMock.mockResolvedValue(new Response(okStream(["{}"])));
    await callClaude(
      { prompt: "p", maxTokens: 100, timeoutMs: 1000 },
      { fetch: fetchMock },
    );
    const body = JSON.parse(String(fetchMock.mock.calls[0]![1]!.body));
    expect(body).not.toHaveProperty("temperature");
    expect(body).not.toHaveProperty("thinking");
  });

  it("구조화 출력: jsonSchema 가 있으면 output_config.format 으로 받은 그대로 싣는다", async () => {
    fetchMock.mockResolvedValue(new Response(okStream(["{}"])));
    const schema = {
      type: "object",
      properties: { overall: { type: "string" } },
      required: ["overall"],
      additionalProperties: false,
    };
    await callClaude(
      {
        prompt: "p",
        maxTokens: 100,
        timeoutMs: 1000,
        effort: "medium",
        jsonSchema: schema,
      },
      { fetch: fetchMock },
    );
    const body = JSON.parse(String(fetchMock.mock.calls[0]![1]!.body));
    expect(body.output_config).toEqual({
      effort: "medium",
      format: { type: "json_schema", schema },
    });
  });

  it("구조화 출력: jsonSchema 가 없으면 format 이 없다(본문은 전과 같다)", async () => {
    fetchMock.mockResolvedValue(new Response(okStream(["{}"])));
    await callClaude(
      { prompt: "p", maxTokens: 100, timeoutMs: 1000 },
      { fetch: fetchMock },
    );
    const body = JSON.parse(String(fetchMock.mock.calls[0]![1]!.body));
    expect(body.output_config).toEqual({ effort: "low" });
    expect(body.output_config).not.toHaveProperty("format");
    expect(Object.keys(body)).toEqual([
      "model",
      "max_tokens",
      "output_config",
      "stream",
      "messages",
    ]);
  });

  it("키는 ANTHROPIC_API_KEY 에서만 읽고 헤더로 보낸다", async () => {
    fetchMock.mockResolvedValue(new Response(okStream(["{}"])));
    await callClaude(
      { prompt: "p", maxTokens: 100, timeoutMs: 1000 },
      { fetch: fetchMock },
    );
    const headers = new Headers(fetchMock.mock.calls[0]![1]!.headers);
    expect(headers.get("x-api-key")).toBe("sk-ant-test-key");
    expect(headers.get("anthropic-version")).toBe("2023-06-01");
  });

  it("키가 없으면 부르지 않고 anthropic-key-missing", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    await expect(
      callClaude(
        { prompt: "p", maxTokens: 1, timeoutMs: 1 },
        { fetch: fetchMock },
      ),
    ).rejects.toMatchObject({ code: "anthropic-key-missing" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("모르는 파일 형식은 보내기 전에 거절한다", async () => {
    await expect(
      callClaude(
        {
          prompt: "p",
          files: [{ mime: "text/html" as never, data: "PGh0bWw+" }],
          maxTokens: 1,
          timeoutMs: 1,
        },
        { fetch: fetchMock },
      ),
    ).rejects.toMatchObject({ code: "claude-file-format" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("받기 — 흐름(stream)", () => {
  it("조각을 이어 붙여 답을 만들고, 조각마다 onText 를 부른다", async () => {
    fetchMock.mockResolvedValue(
      new Response(chunked(okStream(['{"a":', "1", "}"]))),
    );
    const seen: string[] = [];
    const result = await callClaude(
      {
        prompt: "p",
        maxTokens: 100,
        timeoutMs: 1000,
        onText: (t) => seen.push(t),
      },
      { fetch: fetchMock },
    );
    expect(result.text).toBe('{"a":1}');
    expect(seen).toEqual(['{"a":', "1", "}"]);
    expect(result.stopReason).toBe("end_turn");
    expect(result.model).toBe("claude-sonnet-5-5");
  });

  it("사용량은 시작의 입력 토큰 + 끝의 출력 토큰, 비용은 Sonnet 5.5 값표($2 / $10)로 나노달러", async () => {
    fetchMock.mockResolvedValue(new Response(okStream(["{}"])));
    const result = await callClaude(
      { prompt: "p", maxTokens: 100, timeoutMs: 1000 },
      { fetch: fetchMock },
    );
    expect(result.usage).toEqual({
      inputTokens: 1200,
      outputTokens: 3400,
      cacheReadInputTokens: 0,
      cacheCreationInputTokens: 0,
    });
    // 1200 × 2,000 + 3400 × 10,000 = 36,400,000 나노달러 = $0.0364
    expect(result.costNanoUsd).toBe(36_400_000);
  });

  it("생각 블록은 답에 넣지 않는다", async () => {
    const body = sse([
      {
        type: "message_start",
        message: { model: "m", usage: { input_tokens: 1 } },
      },
      {
        type: "content_block_start",
        index: 0,
        content_block: { type: "thinking", thinking: "" },
      },
      {
        type: "content_block_delta",
        index: 0,
        delta: { type: "thinking_delta", thinking: "음" },
      },
      { type: "content_block_stop", index: 0 },
      {
        type: "content_block_start",
        index: 1,
        content_block: { type: "text", text: "" },
      },
      {
        type: "content_block_delta",
        index: 1,
        delta: { type: "text_delta", text: "답" },
      },
      {
        type: "message_delta",
        delta: { stop_reason: "end_turn" },
        usage: { output_tokens: 2 },
      },
      { type: "message_stop" },
    ]);
    fetchMock.mockResolvedValue(new Response(body));
    const result = await callClaude(
      { prompt: "p", maxTokens: 10, timeoutMs: 1000 },
      { fetch: fetchMock },
    );
    expect(result.text).toBe("답");
  });

  it("🔴 도구 블록 같은 다른 블록이 오면 남은 글을 답으로 받지 않는다", async () => {
    const body = sse([
      {
        type: "message_start",
        message: { model: "m", usage: { input_tokens: 1 } },
      },
      {
        type: "content_block_start",
        index: 0,
        content_block: { type: "tool_use", id: "t", name: "x", input: {} },
      },
      {
        type: "message_delta",
        delta: { stop_reason: "end_turn" },
        usage: { output_tokens: 2 },
      },
      { type: "message_stop" },
    ]);
    fetchMock.mockResolvedValue(new Response(body));
    await expect(
      callClaude(
        { prompt: "p", maxTokens: 10, timeoutMs: 1000 },
        { fetch: fetchMock },
      ),
    ).rejects.toMatchObject({ code: "claude-unexpected-content" });
  });

  it("🔴 끝난 까닭이 end_turn 이 아니면(max_tokens · refusal) 잘린 답을 돌려주지 않는다", async () => {
    fetchMock.mockResolvedValue(
      new Response(okStream(['{"a":'], { stop: "max_tokens" })),
    );
    const err = await callClaude(
      { prompt: "p", maxTokens: 10, timeoutMs: 1000 },
      { fetch: fetchMock },
    ).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ExamClaudeError);
    expect(err).toMatchObject({
      code: "claude-stop-reason",
      stopReason: "max_tokens",
    });
    // 실패해도 돈은 들었다 — 사용량은 오류에 실린다
    expect((err as ExamClaudeError).usage?.outputTokens).toBe(3400);
  });

  it("흐름 중 error 이벤트는 claude-stream-error 로", async () => {
    const body = sse([
      {
        type: "message_start",
        message: { model: "m", usage: { input_tokens: 1 } },
      },
      {
        type: "error",
        error: { type: "overloaded_error", message: "Overloaded" },
      },
    ]);
    fetchMock.mockResolvedValue(new Response(body));
    await expect(
      callClaude(
        { prompt: "p", maxTokens: 10, timeoutMs: 1000 },
        { fetch: fetchMock },
      ),
    ).rejects.toMatchObject({ code: "claude-stream-error" });
  });

  it("🔴 message_stop 없이 끊긴 흐름은 성공이 아니다", async () => {
    const body = sse([
      {
        type: "message_start",
        message: { model: "m", usage: { input_tokens: 1 } },
      },
      {
        type: "content_block_start",
        index: 0,
        content_block: { type: "text", text: "" },
      },
      {
        type: "content_block_delta",
        index: 0,
        delta: { type: "text_delta", text: "{" },
      },
    ]);
    fetchMock.mockResolvedValue(new Response(body));
    await expect(
      callClaude(
        { prompt: "p", maxTokens: 10, timeoutMs: 1000 },
        { fetch: fetchMock },
      ),
    ).rejects.toMatchObject({ code: "claude-stream-error" });
  });
});

describe("실패", () => {
  it("HTTP 실패는 상태만 싣고 상류 본문(키 · 원문이 섞일 수 있다)은 싣지 않는다", async () => {
    fetchMock.mockResolvedValue(
      new Response('{"error":{"message":"secret sk-ant-xyz"}}', {
        status: 529,
      }),
    );
    const err = (await callClaude(
      { prompt: "p", maxTokens: 10, timeoutMs: 1000 },
      { fetch: fetchMock },
    ).catch((e: unknown) => e)) as ExamClaudeError;
    expect(err.code).toBe("claude-http-failed");
    expect(err.status).toBe(529);
    expect(err.message).not.toContain("sk-ant");
  });

  it("시간 제한을 넘으면 끊고 claude-timeout", async () => {
    vi.useFakeTimers();
    try {
      fetchMock.mockImplementation(
        (_url, init) =>
          new Promise((_resolve, reject) => {
            init!.signal!.addEventListener("abort", () =>
              reject(new DOMException("aborted", "AbortError")),
            );
          }),
      );
      const pending = callClaude(
        { prompt: "p", maxTokens: 10, timeoutMs: 5000 },
        { fetch: fetchMock },
      ).catch((e: unknown) => e);
      await vi.advanceTimersByTimeAsync(5001);
      expect(await pending).toMatchObject({ code: "claude-timeout" });
    } finally {
      vi.useRealTimers();
    }
  });

  it("부르는 쪽이 끊으면(signal) 시간 제한이 아니라 claude-aborted", async () => {
    const controller = new AbortController();
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init!.signal!.addEventListener("abort", () =>
            reject(new DOMException("aborted", "AbortError")),
          );
        }),
    );
    const pending = callClaude(
      {
        prompt: "p",
        maxTokens: 10,
        timeoutMs: 60_000,
        signal: controller.signal,
      },
      { fetch: fetchMock },
    ).catch((e: unknown) => e);
    controller.abort();
    expect(await pending).toMatchObject({ code: "claude-aborted" });
  });
});
