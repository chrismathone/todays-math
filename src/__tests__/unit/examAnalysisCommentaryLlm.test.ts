/**
 * 기출분석 총평 · 확장 분석 · 블로그 글의 AI 호출 층 — mathlab `shared/commentary-llm.ts` 를 Claude 하나로.
 *
 * mathlab: Gemini → 실패 시 claude-sonnet-5(`thinking: disabled` · temperature 흡수).
 * 여기: Sonnet 5.5 · effort low 하나(검토서 §4). 전송 자체는 바탕(ea-core)의 Claude 공용 전송이 하고,
 * 이 층은 «무엇을 보낼지»만 정해 좁은 문(`ExamAnalysisLlm`)으로 넘긴다 — 시험은 그 문에 가짜를 꽂는다.
 * 실제 AI 를 부르지 않는다(CLAUDE.md 절대 규칙 7).
 */
import { describe, expect, it, vi } from "vitest";

import { CLAUDE_DEFAULT_MODEL } from "@/lib/ai/claudeModels";
import {
  EXAM_ANALYSIS_EFFORT,
  THINKING_HEADROOM_TOKENS,
  generateText,
  streamText,
  type ExamAnalysisLlm,
  type ExamAnalysisLlmRequest,
} from "@/lib/exam-analysis/shared/commentary-llm";

function fakeLlm(
  reply: { text: string; truncated?: boolean; refused?: boolean } | Error,
  deltas: string[] = [],
) {
  const complete = vi.fn(async (_req: ExamAnalysisLlmRequest) => {
    if (reply instanceof Error) throw reply;
    return {
      text: reply.text,
      truncated: reply.truncated ?? false,
      refused: reply.refused,
    };
  });
  const stream = vi.fn(
    async (_req: ExamAnalysisLlmRequest, onText: (d: string) => void) => {
      if (reply instanceof Error) throw reply;
      for (const d of deltas) onText(d);
      return {
        text: reply.text,
        truncated: reply.truncated ?? false,
        refused: reply.refused,
      };
    },
  );
  const llm: ExamAnalysisLlm = { complete, stream };
  return { llm, complete, stream };
}

describe("generateText — 보내는 모양", () => {
  it("Sonnet 5.5 · effort low · 본문 상한 + 생각 여유 · temperature/thinking 없음", async () => {
    const { llm, complete } = fakeLlm({ text: '{"a":1}' });
    await generateText(
      {
        label: "metadata",
        system: "시스템",
        user: "사용자",
        maxTokens: 24576,
        timeoutMs: 200_000,
      },
      llm,
    );
    const sent = complete.mock.calls[0]![0];
    expect(sent.model).toBe(CLAUDE_DEFAULT_MODEL);
    expect(sent.model).toBe("claude-sonnet-5-5");
    expect(sent.effort).toBe("low");
    expect(EXAM_ANALYSIS_EFFORT).toBe("low");
    expect(sent.maxTokens).toBe(24576 + THINKING_HEADROOM_TOKENS);
    expect(sent.timeoutMs).toBe(200_000);
    expect(sent.system).toBe("시스템");
    expect(sent.user).toBe("사용자");
    expect(sent).not.toHaveProperty("temperature");
    expect(sent).not.toHaveProperty("thinking");
    expect(sent.jsonSchema).toBeUndefined();
  });

  it("jsonSchema 를 주면 그대로 넘긴다(구조화 출력)", async () => {
    const { llm, complete } = fakeLlm({ text: "{}" });
    const schema = {
      type: "object",
      properties: {},
      required: [],
      additionalProperties: false,
    };
    await generateText(
      {
        label: "weakness",
        user: "u",
        maxTokens: 4096,
        timeoutMs: 1000,
        jsonSchema: schema,
      },
      llm,
    );
    expect(complete.mock.calls[0]![0].jsonSchema).toBe(schema);
  });

  it("잘림 표시를 돌려준다(호출부가 부분 복구를 한다)", async () => {
    const { llm } = fakeLlm({ text: '{"a":', truncated: true });
    const out = await generateText(
      { label: "v3", user: "u", maxTokens: 10, timeoutMs: 10 },
      llm,
    );
    expect(out).toEqual({ text: '{"a":', truncated: true, refused: false });
  });

  it("거절(refusal) 표시를 그대로 넘긴다(호출부가 관대한 파싱으로 떨어진다)", async () => {
    const { llm } = fakeLlm({
      text: "도울 수 없습니다",
      truncated: false,
      refused: true,
    });
    const out = await generateText(
      { label: "weakness", user: "u", maxTokens: 10, timeoutMs: 10 },
      llm,
    );
    expect(out).toEqual({
      text: "도울 수 없습니다",
      truncated: false,
      refused: true,
    });
  });
});

describe("generateText — 실패는 벤더 이름 없이", () => {
  it("전송 실패 → «AI 응답을 받지 못했습니다»(모델 · 벤더 · 상태 코드를 화면에 내지 않는다)", async () => {
    const { llm } = fakeLlm(new Error("claude http 529: overloaded anthropic"));
    const err = await generateText(
      { label: "v4", user: "u", maxTokens: 10, timeoutMs: 10 },
      llm,
    ).then(
      () => new Error("던지지 않았다"),
      (e: unknown) => e as Error,
    );
    expect(err).toBeInstanceOf(Error);
    expect(err.message).toBe("AI 응답을 받지 못했습니다");
    expect(err.message).not.toMatch(/claude|anthropic|sonnet|529/i);
  });

  it("빈 응답도 같은 실패", async () => {
    const { llm } = fakeLlm({ text: "   " });
    await expect(
      generateText({ label: "x", user: "u", maxTokens: 1, timeoutMs: 1 }, llm),
    ).rejects.toThrow("AI 응답을 받지 못했습니다");
  });

  it("전송이 없으면 설정 문제로 알린다", async () => {
    await expect(
      generateText(
        { label: "x", user: "u", maxTokens: 1, timeoutMs: 1 },
        undefined as unknown as ExamAnalysisLlm,
      ),
    ).rejects.toThrow("총평 생성에 필요한 설정이 없습니다");
  });
});

describe("streamText — 블로그 글 조각", () => {
  it("조각을 온 차례대로 넘기고 전체 글을 돌려준다", async () => {
    const { llm, stream } = fakeLlm({ text: "가나다라" }, ["가나", "다", "라"]);
    const seen: string[] = [];
    const out = await streamText(
      { label: "article", user: "u", maxTokens: 16384, timeoutMs: 240_000 },
      llm,
      (d) => seen.push(d),
    );
    expect(seen).toEqual(["가나", "다", "라"]);
    expect(out.text).toBe("가나다라");
    const sent = stream.mock.calls[0]![0];
    expect(sent.model).toBe("claude-sonnet-5-5");
    expect(sent.effort).toBe("low");
    expect(sent.maxTokens).toBe(16384 + THINKING_HEADROOM_TOKENS);
  });

  it("스트림 실패도 벤더 이름 없이", async () => {
    const { llm } = fakeLlm(new Error("anthropic stream error"));
    await expect(
      streamText(
        { label: "article", user: "u", maxTokens: 1, timeoutMs: 1 },
        llm,
        () => {},
      ),
    ).rejects.toThrow("AI 응답을 받지 못했습니다");
  });
});
