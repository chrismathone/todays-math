// @vitest-environment node
/**
 * 문제 추출의 고정 지시문 캐시(2026-12-16 — 원장님 «순서대로 전부 진행해. 효과가 있으면 전부»).
 * 문항 인식 지시문은 5만 자 가까이 되고 문항마다 글자 하나 다르지 않다. 그것을 Claude 의 system 자리에 두고
 * cache_control 을 걸면 같은 시험지의 다음 문항부터는 그 몫을 캐시로 읽는다
 * (구독 CLI 로 잰 것: 같은 잘린 그림 20문항 — 인식 결과 같음 · 문항 인식 값 $1.57 → $0.32).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { runModelApi } from "@/lib/studio-ai/api";
import {
  STUDIO_CACHE_TAIL,
  studioCacheSplit,
} from "@/lib/studio-ai/promptCache";
import { buildDevAiPrompt } from "@/lib/dev-ai/tasks";
import {
  buildFigureSpecPrompt,
  FIGURE_DATA_START,
} from "@/lib/dev-ai/figure-prompt";

beforeEach(() => {
  for (const vendor of ["GEMINI", "ANTHROPIC", "OPENAI"])
    vi.stubEnv(`${vendor}_API_KEY`, "synthetic-private-key");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
const signal = () => new AbortController().signal;
const claudeReply = () =>
  Response.json({
    content: [{ type: "text", text: "ok" }],
    stop_reason: "end_turn",
    usage: { input_tokens: 1, output_tokens: 1 },
  });
const sentBody = (fetcher: ReturnType<typeof vi.fn>) =>
  JSON.parse(String(fetcher.mock.calls[0][1].body));

describe("Claude 요청 — 고정 지시문은 캐시가 걸리는 system 자리로", () => {
  it("cachedInstructions 를 system 블록에 cache_control 과 함께 싣고 사용자 글은 그림 뒤에 둔다", async () => {
    const fetcher = vi.fn(async () => claudeReply());
    vi.stubGlobal("fetch", fetcher);
    await runModelApi({
      vendor: "anthropic",
      model: "claude-sonnet-5-5",
      cachedInstructions: "고정 지시문",
      prompt: "이 문항만의 글",
      imageDataUrl: "data:image/png;base64,YWJj",
      signal: signal(),
    });
    const body = sentBody(fetcher);
    expect(body.system).toEqual([
      {
        type: "text",
        text: "고정 지시문",
        cache_control: { type: "ephemeral" },
      },
    ]);
    const content = body.messages[0].content;
    expect(content[0].type).toBe("image");
    expect(content.at(-1)).toEqual({ type: "text", text: "이 문항만의 글" });
    expect(JSON.stringify(body.messages)).not.toContain("고정 지시문");
  });
  it("cachedInstructions 가 없으면 system 을 보내지 않는다(지금과 같은 요청)", async () => {
    const fetcher = vi.fn(async () => claudeReply());
    vi.stubGlobal("fetch", fetcher);
    await runModelApi({
      vendor: "anthropic",
      model: "claude-sonnet-5-5",
      prompt: "글",
      signal: signal(),
    });
    expect(sentBody(fetcher)).not.toHaveProperty("system");
  });
  it("Claude 가 아닌 제공자는 지시문과 글을 이어 한 글로 보낸다", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        candidates: [
          { finishReason: "STOP", content: { parts: [{ text: "ok" }] } },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetcher);
    await runModelApi({
      vendor: "gemini",
      model: "gemini-3.8-flash",
      cachedInstructions: "고정 지시문",
      prompt: "이 문항만의 글",
      signal: signal(),
    });
    const text = JSON.stringify(sentBody(fetcher));
    expect(text).toContain("고정 지시문");
    expect(text.indexOf("고정 지시문")).toBeLessThan(
      text.indexOf("이 문항만의 글"),
    );
  });
});

describe("어느 지시문을 캐시 자리로 보내나", () => {
  const ocr = {
    provider: "codex" as const,
    action: "ocr" as const,
    grade: "고1",
    imageDataUrl: "data:image/png;base64,YWJj",
  };
  it("문항 인식 · 쪽 인식의 본 지시문은 통째로 캐시 자리로", () => {
    for (const request of [
      ocr,
      { ...ocr, action: "page-ocr" as const, sourceName: "시험지.pdf" },
    ]) {
      const main = buildDevAiPrompt(request);
      expect(studioCacheSplit(request, "main", main)).toEqual({
        cachedInstructions: main,
        prompt: STUDIO_CACHE_TAIL,
      });
    }
  });
  it("같은 작업의 보강 지시(긴 지문 · 표 다시 읽기)는 그대로 보낸다", () => {
    expect(studioCacheSplit(ocr, "main", "표만 다시 옮겨라")).toEqual({
      prompt: "표만 다시 옮겨라",
    });
  });
  it("해설은 문항 글이 앞부분에 섞여 있어 그대로 보낸다", () => {
    const request = {
      provider: "codex" as const,
      action: "solution" as const,
      grade: "고1",
      content: "1+1",
    };
    const main = buildDevAiPrompt(request);
    expect(studioCacheSplit(request, "main", main)).toEqual({ prompt: main });
  });
  it("도형 그리기는 엔진 계약까지를 캐시 자리로, 문항 글 · 이전 사양부터는 사용자 글로", () => {
    const request = {
      provider: "codex" as const,
      action: "figure-redraw" as const,
      grade: "고1",
      content: "이 문항만의 본문",
      imageDataUrl: "data:image/png;base64,YWJj",
    };
    const prompt = buildFigureSpecPrompt(request);
    const split = studioCacheSplit(request, "generate", prompt);
    expect(split.cachedInstructions).toContain("ENGINE CONTRACT:");
    expect(split.cachedInstructions).not.toContain("이 문항만의 본문");
    expect(split.prompt.startsWith(FIGURE_DATA_START)).toBe(true);
    expect(`${split.cachedInstructions}\n${split.prompt}`).toBe(prompt);
    // 같은 그림의 다음 바퀴 · 다른 그림도 앞자리는 같다
    expect(
      studioCacheSplit(
        { ...request, content: "다른 문항" },
        "generate",
        buildFigureSpecPrompt({ ...request, content: "다른 문항" }),
      ).cachedInstructions,
    ).toBe(split.cachedInstructions);
  });
  it("도형 검수는 그린 사양이 앞에 있어 그대로 보낸다", () => {
    const request = {
      provider: "codex" as const,
      action: "figure-redraw" as const,
      grade: "고1",
      content: "본문",
      imageDataUrl: "data:image/png;base64,YWJj",
    };
    expect(studioCacheSplit(request, "review", "검수 글")).toEqual({
      prompt: "검수 글",
    });
  });
});
