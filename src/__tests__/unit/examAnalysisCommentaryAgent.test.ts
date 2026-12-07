/**
 * 총평 에이전트 — mathlab `agents/commentary-agent.ts`. 바꾼 것은 AI 를 부르는 자리 셋뿐이다
 * (메타 · V3 · V4 — 전송 주입 · temperature 없음 · 시간 제한). 프롬프트 · 파싱은 그대로.
 * 실제 AI 를 부르지 않는다.
 */
import { describe, expect, it, vi } from "vitest";

import {
  fixtureBasicAnalysis,
  scriptedLlm,
} from "../helpers/examAnalysisFixture";
import {
  COMMENTARY_BUDGET,
  CommentaryAgent,
} from "@/lib/exam-analysis/agents/commentary-agent";
import { THINKING_HEADROOM_TOKENS } from "@/lib/exam-analysis/shared/commentary-llm";

const META_REPLY = JSON.stringify({
  overall_comment: "전체 흐름은 $\\dfrac{1}{2}$ 처럼 기본기를 묻는다.",
  exam_characteristics: ["서술형 비중이 높다"],
  strength_areas: ["수와 연산"],
  improvement_areas: ["도형과 측정"],
  notable_questions: [],
  teaching_recommendations: [],
});

const V3_REPLY = JSON.stringify({
  blog_kicker: "시험 분석",
  blog_headline: "연결을 묻는 시험",
  blog_dek: "부연",
});

const V4_REPLY = JSON.stringify({
  v4_exam_overview: {
    title: "{학원명} 분석",
    grade: "중2",
    school: null,
    range: "일차함수까지",
    total_questions: 6,
    total_points: 100,
    avg_difficulty_label: "보통",
    peak_difficulty: "5",
    one_liner: "한 줄",
  },
});

function sentOf(mock: ReturnType<typeof scriptedLlm>["complete"], i: number) {
  return (mock.mock.calls[i] as unknown[])[0] as {
    label: string;
    maxTokens: number;
    timeoutMs: number;
    system?: string;
    jsonSchema?: unknown;
  };
}

function input(extra: Record<string, unknown> = {}) {
  return { basicAnalysis: fixtureBasicAnalysis(), subject: "MATH", ...extra };
}

describe("CommentaryAgent — 부르는 자리", () => {
  it("메타: 본문 24576 + 생각 여유 · 단독 240초 · 구조화 출력 없음", async () => {
    const { llm, complete } = scriptedLlm([META_REPLY]);
    const agent = new CommentaryAgent(llm);
    const meta = await agent.generateMetadata(input());
    const sent = sentOf(complete, 0);
    expect(sent.label).toBe("metadata");
    expect(sent.maxTokens).toBe(24576 + THINKING_HEADROOM_TOKENS);
    expect(sent.timeoutMs).toBe(COMMENTARY_BUDGET.metadata.timeoutMs);
    expect(sent.timeoutMs).toBe(240_000);
    expect(sent.jsonSchema).toBeUndefined();
    expect(sent).not.toHaveProperty("temperature");
    expect(meta.overall_comment).toContain("\\frac{1}{2}");
    expect(meta.overall_comment).not.toContain("dfrac");
  });

  it("총평: 메타가 없으면 메타(110초) → V3(170초) — 둘을 합쳐도 라우트 300초 안", async () => {
    const { llm, complete } = scriptedLlm([META_REPLY, V3_REPLY]);
    const agent = new CommentaryAgent(llm);
    const out = (await agent.run(input())) as Record<string, unknown>;
    expect(complete).toHaveBeenCalledTimes(2);
    const meta = sentOf(complete, 0);
    const v3 = sentOf(complete, 1);
    expect(meta.label).toBe("metadata");
    expect(meta.timeoutMs).toBe(110_000);
    expect(v3.label).toBe("v3-extension");
    expect(v3.timeoutMs).toBe(170_000);
    expect(v3.maxTokens).toBe(24576 + THINKING_HEADROOM_TOKENS);
    expect(v3.system).toContain("수학");
    expect(meta.timeoutMs + v3.timeoutMs).toBeLessThan(300_000);
    expect(out.blog_headline).toBe("연결을 묻는 시험");
    expect(out.overall_comment).toBeTruthy();
    expect(agent.lastAiFailure).toBeNull();
  });

  it("총평: V3 가 실패해도 메타만으로 낸다(mathlab 그대로)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const { llm } = scriptedLlm([META_REPLY, new Error("v3")]);
    const agent = new CommentaryAgent(llm);
    const out = (await agent.run(input())) as Record<string, unknown>;
    warn.mockRestore();
    err.mockRestore();
    expect(out.overall_comment).toBeTruthy();
    expect(out.blog_headline).toBeUndefined();
    expect(agent.lastAiFailure).toBeNull();
  });

  it("V4: 본문 16384 + 생각 여유 · 240초 · {학원명} 은 학원 이름으로", async () => {
    const { llm, complete } = scriptedLlm([V4_REPLY]);
    const agent = new CommentaryAgent(llm);
    const out = await agent.generateV4Extension(
      input({ academyName: "한빛수학" }),
    );
    const sent = sentOf(complete, 0);
    expect(sent.label).toBe("v4-extension");
    expect(sent.maxTokens).toBe(16384 + THINKING_HEADROOM_TOKENS);
    expect(sent.timeoutMs).toBe(240_000);
    expect(out.v4_exam_overview?.title).toBe("한빛수학 분석");
  });

  it("V4: 학원 이름이 없으면 «우리 학원»", async () => {
    const { llm } = scriptedLlm([V4_REPLY]);
    const out = await new CommentaryAgent(llm).generateV4Extension(input());
    expect(out.v4_exam_overview?.title).toBe("우리 학원 분석");
  });
});
