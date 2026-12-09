// @vitest-environment node
/**
 * 총평 · 확장 분석 · 블로그 글의 전송 이음 — 좁은 문(ExamAnalysisLlm)을 바탕의 Claude 공용 전송(callClaude)에 잇는다.
 * 실호출 없음: callClaude 자리에 가짜를 꽂는다.
 *
 * 지키는 것(리드 2026-12-07):
 * - 요청의 칸이 그대로 간다(지시문 · 시스템 · 모델 · 상한 · 깊이 · 시간 · 구조화 출력 스키마). temperature 는 없다.
 * - 바탕 전송은 끝난 까닭이 end_turn 이 아니면 던진다 — max_tokens · refusal 이면 받던 글을 모아 «잘림 · 거절»로
 *   돌려준다(호출부가 관대한 파싱으로 떨어진다). 다른 실패는 그대로 던진다.
 * - 든 토큰은 실패한 호출까지 센다 — 분석 행 `summary.usage` 에 더한다.
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  ExamClaudeError,
  type ExamClaudeRequest,
  type ExamClaudeResult,
} from "@/lib/exam-analysis/claudeTransport";
import { createExamAnalysisLlm } from "@/lib/exam-analysis/commentary-llm.server";
import { addUsageToSummary } from "@/lib/exam-analysis/commentary-usage";
import type { ExamAnalysisLlmRequest } from "@/lib/exam-analysis/shared/commentary-llm";

const usage = (i: number, o: number) => ({
  inputTokens: i,
  outputTokens: o,
  cacheReadInputTokens: 0,
  cacheCreationInputTokens: 0,
});

function result(text: string): ExamClaudeResult {
  return {
    text,
    model: "claude-sonnet-5-5",
    stopReason: "end_turn",
    usage: usage(100, 20),
    costNanoUsd: 400_000,
    elapsedMs: 5,
  };
}

const REQ: ExamAnalysisLlmRequest = {
  label: "weakness",
  model: "claude-sonnet-5-5",
  effort: "low",
  system: "시스템",
  user: "지시문",
  maxTokens: 12288,
  timeoutMs: 90_000,
  jsonSchema: Object.freeze({ type: "object" }),
};

describe("createExamAnalysisLlm — 좁은 문 → callClaude", () => {
  it("요청 칸이 그대로 간다 · 글과 사용량을 받는다", async () => {
    const call = vi.fn(
      async (r: ExamClaudeRequest) => (void r, result('{"a":1}')),
    );
    const { llm, calls } = createExamAnalysisLlm(call);
    const out = await llm.complete(REQ);
    expect(out).toEqual({ text: '{"a":1}', truncated: false, refused: false });
    const sent = call.mock.calls[0]![0];
    expect(sent).toMatchObject({
      prompt: "지시문",
      system: "시스템",
      model: "claude-sonnet-5-5",
      maxTokens: 12288,
      effort: "low",
      timeoutMs: 90_000,
      jsonSchema: { type: "object" },
    });
    expect(sent).not.toHaveProperty("temperature");
    expect(calls).toEqual([{ usage: usage(100, 20), costNanoUsd: 400_000 }]);
  });

  it("스키마가 없으면 jsonSchema 칸을 싣지 않는다", async () => {
    const call = vi.fn(async (r: ExamClaudeRequest) => (void r, result("글")));
    const { llm } = createExamAnalysisLlm(call);
    await llm.complete({ ...REQ, jsonSchema: undefined, system: undefined });
    expect(call.mock.calls[0]![0]).not.toHaveProperty("jsonSchema");
    expect(call.mock.calls[0]![0]).not.toHaveProperty("system");
  });

  it("stream 은 글 조각을 흘려보낸다", async () => {
    const call = vi.fn(async (r: ExamClaudeRequest) => {
      r.onText?.("가나");
      r.onText?.("다");
      return result("가나다");
    });
    const { llm } = createExamAnalysisLlm(call);
    const seen: string[] = [];
    const out = await llm.stream(REQ, (d) => seen.push(d));
    expect(seen).toEqual(["가나", "다"]);
    expect(out.text).toBe("가나다");
  });

  it("max_tokens 로 끝나면 받던 글을 «잘림»으로 돌려주고 든 토큰을 센다", async () => {
    const call = vi.fn(async (r: ExamClaudeRequest) => {
      r.onText?.('{"a":');
      throw new ExamClaudeError("claude-stop-reason", {
        stopReason: "max_tokens",
        usage: usage(10, 5),
        costNanoUsd: 70_000,
      });
    });
    const { llm, calls } = createExamAnalysisLlm(call);
    expect(await llm.complete(REQ)).toEqual({
      text: '{"a":',
      truncated: true,
      refused: false,
    });
    expect(calls).toHaveLength(1);
  });

  it("refusal 로 끝나면 «거절»로 돌려준다", async () => {
    const call = vi.fn(async (r: ExamClaudeRequest) => {
      r.onText?.("도울 수 없습니다");
      throw new ExamClaudeError("claude-stop-reason", {
        stopReason: "refusal",
      });
    });
    const { llm } = createExamAnalysisLlm(call);
    expect(await llm.complete(REQ)).toEqual({
      text: "도울 수 없습니다",
      truncated: false,
      refused: true,
    });
  });

  it("다른 실패는 그대로 던지고, 실린 사용량은 센다", async () => {
    const call = vi.fn(async () => {
      throw new ExamClaudeError("claude-http-failed", {
        status: 529,
        usage: usage(3, 0),
        costNanoUsd: 6000,
      });
    });
    const { llm, calls } = createExamAnalysisLlm(call);
    await expect(llm.complete(REQ)).rejects.toBeInstanceOf(ExamClaudeError);
    expect(calls).toEqual([{ usage: usage(3, 0), costNanoUsd: 6000 }]);
    const other = vi.fn(async () => {
      throw new ExamClaudeError("claude-stop-reason", {
        stopReason: "pause_turn",
      });
    });
    await expect(
      createExamAnalysisLlm(other).llm.complete(REQ),
    ).rejects.toThrow("claude-stop-reason");
  });
});

describe("addUsageToSummary — 분석 행 summary.usage 에 더한다", () => {
  const basic = {
    model: "claude-sonnet-5-5",
    calls: 1,
    inputTokens: 1000,
    outputTokens: 500,
    cacheReadInputTokens: 0,
    cacheCreationInputTokens: 0,
    costNanoUsd: 7_000_000,
    costUsd: 0.007,
  };

  it("기본 분석의 사용량에 더한다 — 다른 칸은 그대로", () => {
    const out = addUsageToSummary(
      { difficulty_distribution: { "1": 2 }, usage: basic },
      "claude-sonnet-5-5",
      [
        { usage: usage(100, 20), costNanoUsd: 400_000 },
        { usage: usage(10, 5), costNanoUsd: 70_000 },
      ],
    );
    expect(out.difficulty_distribution).toEqual({ "1": 2 });
    expect(out.usage).toEqual({
      model: "claude-sonnet-5-5",
      calls: 3,
      inputTokens: 1110,
      outputTokens: 525,
      cacheReadInputTokens: 0,
      cacheCreationInputTokens: 0,
      costNanoUsd: 7_470_000,
      costUsd: 0.0075,
    });
  });

  it("사용량이 없으면 새로 · 값을 모르는 호출이 하나라도 있으면 비용은 null", () => {
    const fresh = addUsageToSummary(null, "claude-sonnet-5-5", [
      { usage: usage(1, 1), costNanoUsd: null },
    ]);
    expect(fresh.usage).toMatchObject({
      calls: 1,
      costNanoUsd: null,
      costUsd: null,
    });
    const summed = addUsageToSummary({ usage: basic }, "claude-sonnet-5-5", [
      { usage: usage(1, 1), costNanoUsd: null },
    ]);
    expect(summed.usage).toMatchObject({
      calls: 2,
      inputTokens: 1001,
      costNanoUsd: null,
    });
  });

  it("깨진 옛 사용량은 지어내 더하지 않는다 — 새 호출만 센다", () => {
    const out = addUsageToSummary(
      { usage: { calls: "x" } },
      "claude-sonnet-5-5",
      [{ usage: usage(4, 2), costNanoUsd: 8000 }],
    );
    expect(out.usage).toMatchObject({
      calls: 1,
      inputTokens: 4,
      costNanoUsd: 8000,
    });
  });
});
