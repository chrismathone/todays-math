/**
 * 블로그 글 생성기 — mathlab `article-generator.ts`(+ archetype · modules · prompt-builders · anti-patterns).
 *
 * mathlab 은 스트리밍만 Anthropic SDK 직결이었다. 여기서는 일괄 · 스트리밍 둘 다 좁은 문(ExamAnalysisLlm)을
 * 지난다 — 시험은 가짜 전송을 꽂는다. 조각 차례(blueprint → delta…) · 40자/60ms 묶음 · 파싱은 그대로.
 */
import { describe, expect, it, vi } from "vitest";

import {
  FIXTURE_QUESTIONS,
  FIXTURE_SUMMARY,
  scriptedLlm,
} from "../helpers/examAnalysisFixture";
import {
  ARTICLE_BUDGET,
  generateExamArticle,
  generateExamArticleStream,
  type ArticleGenerationInput,
  type BlueprintInfo,
} from "@/lib/exam-analysis/article-generator";
import { THINKING_HEADROOM_TOKENS } from "@/lib/exam-analysis/shared/commentary-llm";

function input(): ArticleGenerationInput {
  return {
    examPaper: {
      title: "2학기 중간고사",
      schoolName: "가람중",
      grade: "중2",
      category: "MIDTERM",
      unit: null,
      examScope: null,
      subject: "MATH",
    },
    analysis: {
      questions: FIXTURE_QUESTIONS,
      summary:
        FIXTURE_SUMMARY as unknown as ArticleGenerationInput["analysis"]["summary"],
      totalQuestions: FIXTURE_QUESTIONS.length,
      totalPoints: 100,
    },
    commentary: {
      overall_comment: "전체 흐름",
      strength_areas: [],
      improvement_areas: [],
      notable_questions: [],
    },
  };
}

const REPLY = JSON.stringify({
  title: "중2 수학 $\\dfrac{1}{2}$ 시험 분석",
  content:
    "<h2>도입</h2><p>{{CHART:difficulty}}</p><p>함수 단원이 CHANGE_RELATION 중심이었다.</p>",
  tags: ["중2수학", "CHANGE_RELATION"],
  metaDescription: "요약",
});

describe("generateExamArticle(일괄)", () => {
  it("본문 16384 + 생각 여유 · 240초 · temperature 없음 · 파싱은 mathlab 그대로", async () => {
    const { llm, complete } = scriptedLlm([REPLY]);
    const out = await generateExamArticle(input(), llm);
    const sent = (complete.mock.calls[0] as unknown[])[0] as Record<
      string,
      unknown
    >;
    expect(sent.label).toBe("article");
    expect(sent.maxTokens).toBe(
      ARTICLE_BUDGET.maxTokens + THINKING_HEADROOM_TOKENS,
    );
    expect(ARTICLE_BUDGET).toEqual({ maxTokens: 16384, timeoutMs: 240_000 });
    expect(sent.timeoutMs).toBe(240_000);
    expect(sent).not.toHaveProperty("temperature");
    expect(out.content).toContain("{{CHART:difficulty}}");
    // 영문 유형 키(대문자)는 한글로(mathlab stripEnglishEnums — 소문자 키는 거르지 않는다: 원본 그대로)
    expect(out.content).toContain("변화와 관계");
    expect(out.content).not.toContain("CHANGE_RELATION");
    expect(out.tags).toEqual(["중2수학", "변화와 관계"]);
    expect(out.title).not.toContain("dfrac");
    expect(out.archetype).toBeTruthy();
  });
});

describe("generateExamArticleStream", () => {
  it("blueprint 를 먼저, 그다음 글 조각 — 조각을 이으면 받은 글 전체", async () => {
    const { llm, stream } = scriptedLlm([REPLY]);
    const events: string[] = [];
    let blueprint: BlueprintInfo | null = null;
    let joined = "";
    const out = await generateExamArticleStream(input(), llm, {
      onBlueprint: (b) => {
        blueprint = b;
        events.push("blueprint");
      },
      onDelta: (d) => {
        joined += d;
        events.push("delta");
      },
    });
    expect(stream).toHaveBeenCalledTimes(1);
    expect(events[0]).toBe("blueprint");
    expect(events.slice(1).every((e) => e === "delta")).toBe(true);
    expect(events.length).toBeGreaterThan(1);
    expect(joined).toBe(REPLY);
    expect(blueprint).not.toBeNull();
    expect(out.title).toContain("시험 분석");
  });

  it("조각은 40자 단위로 묶어 내보낸다(너무 잦은 전송 방지)", async () => {
    const { llm } = scriptedLlm([REPLY]);
    const sizes: number[] = [];
    await generateExamArticleStream(input(), llm, (d) => sizes.push(d.length));
    // 가짜 전송은 7자씩 보낸다 — 마지막 조각을 빼면 모두 40자 이상으로 묶인다
    expect(sizes.slice(0, -1).every((n) => n >= 40)).toBe(true);
    expect(sizes.reduce((a, b) => a + b, 0)).toBe(REPLY.length);
  });

  it("전송 실패는 벤더 이름 없이 던진다 — 타이머를 남기지 않는다", async () => {
    vi.useFakeTimers();
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const { llm } = scriptedLlm([new Error("anthropic 529")]);
    await expect(
      generateExamArticleStream(input(), llm, () => {}),
    ).rejects.toThrow("AI 응답을 받지 못했습니다");
    expect(vi.getTimerCount()).toBe(0);
    err.mockRestore();
    vi.useRealTimers();
  });
});
