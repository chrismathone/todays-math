/**
 * 확장 분석 오케스트레이터 — mathlab `agents/orchestrator.ts`.
 *
 * 저장소(분석 읽기 · 확장 읽고 쓰기) · 주변 학교 자료 · AI 전송을 좁은 인자로 받는다 —
 * 시험은 메모리 저장소와 가짜 전송을 꽂는다(운영 DB · 유료 API 없음).
 * 순서(취약점 → 학습 → 예측) · 캐시 · 폴백 기록 · 총평의 v4_* 보존 · 메타 주입 · 주변/연도 토글은 mathlab 그대로.
 * 영어 시험지는 이 갈래에서 다루지 않는다(수학만) — 부르지도 저장하지도 않고 «지원하지 않음»을 돌려준다.
 */
import { describe, expect, it, vi } from "vitest";

import {
  FIXTURE_QUESTIONS,
  FIXTURE_SUMMARY,
  scriptedLlm,
} from "../helpers/examAnalysisFixture";
import {
  runExtendedAnalysis,
  type ExtendedAnalysisStore,
  type StoredExtension,
} from "@/lib/exam-analysis/agents/orchestrator";
import type { NearbyComparisonData } from "@/lib/exam-analysis/nearby-school-data";

const ID = "analysis-1";

function memoryStore(
  opts: {
    subject?: string | null;
    extensions?: Record<string, StoredExtension>;
    missing?: boolean;
  } = {},
) {
  const rows = new Map<string, StoredExtension>(
    Object.entries(opts.extensions ?? {}),
  );
  const saved: Array<{ agentType: string; row: StoredExtension }> = [];
  const store: ExtendedAnalysisStore = {
    loadAnalysis: vi.fn(async (id: string) =>
      opts.missing || id !== ID
        ? null
        : {
            questions: FIXTURE_QUESTIONS,
            summary: FIXTURE_SUMMARY,
            totalQuestions: FIXTURE_QUESTIONS.length,
            totalPoints: 100,
            subject: opts.subject === undefined ? "MATH" : opts.subject,
            examStats: null,
          },
    ),
    findExtension: vi.fn(
      async (_id: string, agentType: string) => rows.get(agentType) ?? null,
    ),
    saveExtension: vi.fn(async (_id: string, agentType: string, row) => {
      rows.set(agentType, {
        result: row.result,
        errorMessage: row.errorMessage,
      });
      saved.push({
        agentType,
        row: { result: row.result, errorMessage: row.errorMessage },
      });
    }),
  };
  return { store, rows, saved };
}

const WEAKNESS = JSON.stringify({
  difficulty_weakness: {
    high: { severity: "high", main_issue: "a" },
    medium: { severity: "medium", main_issue: "b" },
    low: { severity: "low", main_issue: "c" },
  },
  type_weakness: {
    number: { severity: "low", main_issue: "a" },
    change_relation: { severity: "high", main_issue: "b" },
    shape_measure: { severity: "medium", main_issue: "c" },
    data_possibility: { severity: "low", main_issue: "d" },
  },
  topic_weaknesses: [
    {
      topic: "중2 > 함수 > 일차함수",
      severity_score: 0.7,
      recommendation: "r",
    },
  ],
  mistake_patterns: [],
  cognitive_assessment: {
    knowledge: { achieved: 80 },
    comprehension: { achieved: 70 },
    application: { achieved: 60 },
    analysis: { achieved: 50 },
  },
});

describe("runExtendedAnalysis", () => {
  it("취약점 → 학습 → 예측 차례로, 앞 결과를 뒤에 넘기고 판 번호를 붙여 저장한다", async () => {
    const { store, saved } = memoryStore();
    const { llm, complete } = scriptedLlm([
      WEAKNESS,
      new Error("learning 실패"),
      new Error("prediction 실패"),
    ]);
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const out = await runExtendedAnalysis(
      {
        analysisId: ID,
        agentTypes: ["prediction", "learning", "weakness"],
        userId: "u1",
      },
      { llm, store },
    );
    spy.mockRestore();
    expect(out.map((r) => r.agentType)).toEqual([
      "weakness",
      "learning",
      "prediction",
    ]);
    expect(complete).toHaveBeenCalledTimes(3);
    const labels = complete.mock.calls.map(
      (c) => ((c as unknown[])[0] as { label: string }).label,
    );
    expect(labels).toEqual(["weakness", "learning", "prediction"]);
    // 학습 계획 프롬프트에 취약점 결과가 들어간다(같은 실행에서 만든 것)
    const learningPrompt = (
      (complete.mock.calls[1] as unknown[])[0] as {
        user: string;
      }
    ).user;
    expect(learningPrompt).toContain("일차함수");
    expect(saved.map((s) => s.agentType)).toEqual([
      "weakness",
      "learning",
      "prediction",
    ]);
    const weaknessRow = saved[0]!.row;
    expect(weaknessRow.errorMessage).toBeNull();
    expect(
      (weaknessRow.result as { _meta: { promptVersion: string } })._meta
        .promptVersion,
    ).toMatch(/^v/);
    // AI 실패는 규칙 기반 결과와 함께 사유를 남긴다 → 다음 호출이 캐시를 무시한다
    expect(saved[1]!.row.errorMessage).toBe(
      "AI 실패(폴백): AI 응답을 받지 못했습니다",
    );
    expect(out.every((r) => r.status === "completed")).toBe(true);
  });

  it("사유 없는 캐시는 그대로 쓰고 부르지 않는다 · forceRegenerate 면 다시 부른다", async () => {
    const cached = { result: { cached: true }, errorMessage: null };
    const { store } = memoryStore({
      extensions: { weakness: cached },
    });
    const first = scriptedLlm([]);
    const out = await runExtendedAnalysis(
      { analysisId: ID, agentTypes: ["weakness"] },
      { llm: first.llm, store },
    );
    expect(first.complete).not.toHaveBeenCalled();
    expect(out[0]).toMatchObject({
      status: "completed",
      result: { cached: true },
    });

    const second = scriptedLlm([new Error("x")]);
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await runExtendedAnalysis(
      { analysisId: ID, agentTypes: ["weakness"], forceRegenerate: true },
      { llm: second.llm, store },
    );
    spy.mockRestore();
    expect(second.complete).toHaveBeenCalledTimes(1);
  });

  it("AI 응답 원문이 실린 실패 사유는 저장하지도 돌려주지도 않는다 — 아는 문구만, 나머지는 한 줄", async () => {
    const { store, saved } = memoryStore();
    const raw = "비밀 원문 {깨진 JSON";
    const { llm } = scriptedLlm([raw, raw, raw, raw, raw, raw]);
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const out = await runExtendedAnalysis(
      { analysisId: ID, agentTypes: ["commentary"] },
      { llm, store },
    );
    spy.mockRestore();
    warn.mockRestore();
    const row = saved.find((x) => x.agentType === "commentary")!.row;
    expect(row.errorMessage).toBeTruthy();
    expect(row.errorMessage).not.toContain("비밀");
    expect(JSON.stringify(out)).not.toContain("비밀");
  });

  it("폴백 사유가 남은 캐시는 다시 부른다", async () => {
    const { store } = memoryStore({
      extensions: {
        weakness: { result: { old: 1 }, errorMessage: "AI 실패(폴백): x" },
      },
    });
    const { llm, complete } = scriptedLlm([new Error("x")]);
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await runExtendedAnalysis(
      { analysisId: ID, agentTypes: ["weakness"] },
      { llm, store },
    );
    spy.mockRestore();
    expect(complete).toHaveBeenCalledTimes(1);
  });

  it("총평 재분석은 새 결과에 없는 v4_* 를 지우지 않는다", async () => {
    const { store, rows } = memoryStore({
      extensions: {
        commentary: {
          result: { v4_exam_overview: { keep: 1 }, _v4_meta: { m: 1 } },
          errorMessage: null,
        },
      },
    });
    const { llm } = scriptedLlm([new Error("meta"), new Error("v3")]);
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await runExtendedAnalysis(
      {
        analysisId: ID,
        agentTypes: ["commentary"],
        forceRegenerate: true,
        includeNearby: false,
        includeYearCompare: false,
      },
      { llm, store },
    );
    spy.mockRestore();
    warn.mockRestore();
    const after = rows.get("commentary")!.result as Record<string, unknown>;
    expect(after.v4_exam_overview).toEqual({ keep: 1 });
    expect(after._v4_meta).toEqual({ m: 1 });
  });

  it("준비된 메타가 있으면 총평은 메타를 다시 만들지 않는다(V3 한 번만 부른다)", async () => {
    const { store } = memoryStore({
      extensions: {
        metadata: {
          result: { isReady: true, overall_comment: "미리 만든 메타" },
          errorMessage: null,
        },
      },
    });
    const { llm, complete } = scriptedLlm([new Error("v3")]);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await runExtendedAnalysis(
      {
        analysisId: ID,
        agentTypes: ["commentary"],
        includeNearby: false,
        includeYearCompare: false,
      },
      { llm, store },
    );
    warn.mockRestore();
    spy.mockRestore();
    expect(complete).toHaveBeenCalledTimes(1);
    expect(
      ((complete.mock.calls[0] as unknown[])[0] as { label: string }).label,
    ).toBe("v3-extension");
  });

  it("주변 · 연도 토글을 끄면 그 자료를 비워서 넘긴다", async () => {
    const { store } = memoryStore({
      extensions: {
        metadata: {
          result: { isReady: true, overall_comment: "메타" },
          errorMessage: null,
        },
      },
    });
    const nearby = {
      nearbyExams: [{ schoolName: "x" }],
      sameSchoolExams: [{ schoolName: "y" }],
    } as unknown as NearbyComparisonData;
    const findNearby = vi.fn(async () => structuredClone(nearby));
    const { llm, complete } = scriptedLlm([new Error("v3")]);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await runExtendedAnalysis(
      {
        analysisId: ID,
        agentTypes: ["commentary"],
        includeNearby: false,
        includeYearCompare: true,
      },
      { llm, store, findNearby },
    );
    warn.mockRestore();
    spy.mockRestore();
    expect(findNearby).toHaveBeenCalledWith(ID);
    expect(complete).toHaveBeenCalledTimes(1);
    // 둘 다 끄면 주변 자료를 찾지도 않는다
    findNearby.mockClear();
    const again = scriptedLlm([new Error("v3")]);
    const w2 = vi.spyOn(console, "warn").mockImplementation(() => {});
    const e2 = vi.spyOn(console, "error").mockImplementation(() => {});
    await runExtendedAnalysis(
      {
        analysisId: ID,
        agentTypes: ["commentary"],
        forceRegenerate: true,
        includeNearby: false,
        includeYearCompare: false,
      },
      { llm: again.llm, store, findNearby },
    );
    w2.mockRestore();
    e2.mockRestore();
    expect(findNearby).not.toHaveBeenCalled();
  });

  it("영어 시험지는 부르지도 저장하지도 않고 «지원하지 않음»", async () => {
    const { store, saved } = memoryStore({ subject: "ENGLISH" });
    const { llm, complete } = scriptedLlm([]);
    const out = await runExtendedAnalysis(
      { analysisId: ID, agentTypes: ["commentary", "weakness"] },
      { llm, store },
    );
    expect(complete).not.toHaveBeenCalled();
    expect(saved).toEqual([]);
    expect(out).toEqual([
      expect.objectContaining({
        agentType: "commentary",
        status: "failed",
        code: "unsupported_subject",
      }),
      expect.objectContaining({
        agentType: "weakness",
        status: "failed",
        code: "unsupported_subject",
      }),
    ]);
    expect(out[0]!.error).not.toMatch(/english|ENGLISH/);
  });

  it("분석이 없으면 던진다", async () => {
    const { store } = memoryStore({ missing: true });
    await expect(
      runExtendedAnalysis(
        { analysisId: ID, agentTypes: ["weakness"] },
        { llm: scriptedLlm([]).llm, store },
      ),
    ).rejects.toThrow("분석 결과를 찾을 수 없습니다");
  });
});
