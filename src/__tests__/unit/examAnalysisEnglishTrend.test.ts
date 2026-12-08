// @vitest-environment node
/**
 * 오늘 영어 «기출분석»의 학교 경향(계획 문서 §4 5단계) — 수학 학교 경향의 속을 과목으로 넓힌 것.
 * 🔴 영어 시험지는 영어 축(유형 6)으로 접는다 — 수학 네 영역(«변화와 관계»)으로 새지 않는다.
 * 🔴 영어 인사이트는 기본이 AI 없음(규칙 기반 글만) — 값이 드는 호출은 원장님이 켤 때만.
 */
import { describe, expect, it, vi } from "vitest";

import type { InsightPaper } from "@/lib/exam-analysis/examIdentity";
import {
  INSIGHT_VERSION,
  insightRowId,
  planInsightRefresh,
  runInsightBatch,
  type StoredInsightRow,
} from "@/lib/exam-analysis/insightBatch";
import { insightBranchDue } from "@/lib/exam-analysis/insightCron";
import { buildSchoolTrendRows } from "@/lib/exam-analysis/schoolTrendAggregate";
import { buildTrendDashboard } from "@/lib/exam-analysis/trendDashboard";
import {
  createTrendHandlers,
  type TrendReadStore,
} from "@/lib/exam-analysis/trendHandlers";
import {
  buildInsightPrompt,
  insightInputOf,
  ruleBasedInsight,
} from "@/lib/exam-analysis/trendInsight";
import {
  trendQuestionType,
  trendTypeLabel,
} from "@/lib/exam-analysis/trendKeys";

const T0 = new Date("2026-12-07T05:00:00.000Z");
const LATER = new Date(T0.getTime() + 60 * 60 * 1000);
let seq = 0;
function paper(over: Partial<InsightPaper> = {}): InsightPaper {
  seq += 1;
  return {
    id: `p${seq}`,
    subject: "ENGLISH",
    grade: "고1",
    category: null,
    schoolId: null,
    schoolName: "한빛고",
    examScope: { examYear: 2026, examSemester: 1, examCategory: "MIDTERM" },
    fileHashes: null,
    status: "COMPLETED",
    createdAt: new Date(T0.getTime() + seq * 1000),
    updatedAt: new Date(T0.getTime() + seq * 1000),
    latestAnalysisId: `a${seq}`,
    questionCount: 4,
    ...over,
  };
}

const EN_QS = [
  {
    difficulty: "4",
    question_type: "Grammar",
    question_format: "objective",
    points: 4,
    topic: "공통영어1 > Lesson 1",
  },
  { difficulty: "3", question_type: "문법", question_format: "objective" },
  { difficulty: "2", question_type: "reading_inference", points: 3 },
  { difficulty: "5", question_type: "", question_format: "essay" },
];

describe("trendQuestionType — 과목마다 그 과목의 축으로 접는다", () => {
  it("수학은 그대로(네 영역 · 빈 값은 수와 연산)", () => {
    expect(trendQuestionType("algebra")).toBe("change_relation");
    expect(trendQuestionType("")).toBe("number");
  });

  it("🔴 영어는 영어 유형으로 — 표기가 달라도 한 키 · 빈 값 · 모르는 값은 독해", () => {
    expect(trendQuestionType("Grammar", "ENGLISH")).toBe("grammar");
    expect(trendQuestionType("문법", "ENGLISH")).toBe("grammar");
    expect(trendQuestionType("reading_inference", "ENGLISH")).toBe("reading");
    expect(trendQuestionType("듣기", "ENGLISH")).toBe("listening");
    expect(trendQuestionType("", "ENGLISH")).toBe("reading");
    expect(trendQuestionType("algebra", "ENGLISH")).toBe("reading");
  });

  it("라벨도 과목대로", () => {
    expect(trendTypeLabel("grammar", "ENGLISH")).toBe("어법");
    expect(trendTypeLabel("change_relation")).toBe("변화와 관계");
  });
});

describe("buildTrendDashboard — 영어", () => {
  it("유형 분포는 영어 키 · «주요 문항 유형» 칸은 영어 라벨", () => {
    const d = buildTrendDashboard([EN_QS], "ENGLISH");
    expect(
      Object.fromEntries(
        d.distributions.questionType.map((t) => [t.questionType, t.count]),
      ),
    ).toEqual({ grammar: 2, reading: 2 });
    const card = d.featureCards.find((c) => c.key === "dominantType");
    expect(card?.value).toBe("어법");
    // 수학 네 영역 키가 섞이지 않는다
    expect(
      d.distributions.questionType.some((t) => t.questionType === "number"),
    ).toBe(false);
  });
});

describe("buildSchoolTrendRows — 영어", () => {
  it("유형 분포가 영어 키 · 줄 id 에 ENGLISH", () => {
    const p = paper();
    const [row] = buildSchoolTrendRows({
      branchId: "br",
      subject: "ENGLISH",
      period: "2026-12",
      papers: [{ paper: p, questions: EN_QS }],
    });
    expect(row?.id).toContain(":ENGLISH:");
    expect(row?.trendData.type_distribution).toEqual({
      grammar: 2,
      reading: 2,
    });
  });
});

describe("인사이트 글 — 영어", () => {
  const input = insightInputOf(buildTrendDashboard([EN_QS], "ENGLISH"));

  it("지시문은 영어 시험 · 영어 유형 라벨", () => {
    const prompt = buildInsightPrompt(
      input,
      "한빛고 고1 시험지 1장",
      "ENGLISH",
    );
    expect(prompt).toContain("한국 영어 시험 분석 전문가");
    expect(prompt).toContain("어법: 2문항");
    expect(prompt).not.toContain("수학");
  });

  it("수학 지시문은 그대로", () => {
    const math = insightInputOf(
      buildTrendDashboard([[{ question_type: "algebra" }]]),
    );
    expect(buildInsightPrompt(math, "r")).toContain(
      "한국 수학 시험 분석 전문가",
    );
  });

  it("규칙 기반 글도 영어 라벨", () => {
    const rule = ruleBasedInsight(input, "ENGLISH");
    expect(rule.keyPatterns[0]).toContain("어법 유형");
  });
});

describe("🔴 AI 없이 도는 배치(영어 기본)", () => {
  function deps(stored: StoredInsightRow[] = []) {
    const saved: Array<{ id: string; source: string; aiAttempts: number }> = [];
    const fallback = vi.fn((ids: string[]) => `rule:${ids.join(",")}`);
    return {
      saved,
      fallback,
      deps: {
        branchId: "br",
        subject: "ENGLISH",
        loadPapers: async () => [paper()],
        loadRows: async () => stored,
        fallback,
        save: async (w: { id: string; source: string; aiAttempts: number }) => {
          saved.push(w);
        },
        remove: async () => {},
        now: () => LATER,
      },
    };
  }

  it("generate 가 없으면 규칙 기반 글로 저장한다 — AI 호출 0 · 다시 해 볼 칸 없음", async () => {
    const f = deps();
    const result = await runInsightBatch(f.deps);
    expect(result).toMatchObject({
      status: "ready",
      aiCalls: 0,
      ruleFallbacks: 0,
      retryPending: false,
    });
    expect(f.saved.length).toBeGreaterThan(0);
    expect(
      f.saved.every((s) => s.source === "rule" && s.aiAttempts === 0),
    ).toBe(true);
  });

  it("AI 를 끈 동안 규칙 글 칸은 다시 만들지 않고, 켜면 AI 로 다시 만든다", () => {
    const p = paper();
    const first = planInsightRefresh({
      branchId: "br",
      subject: "ENGLISH",
      papers: [p],
      stored: [],
      now: LATER,
    });
    const stored: StoredInsightRow[] = first.jobs.flatMap((job) =>
      job.scopes.map((s) => ({
        id: s.rowId,
        fingerprint: job.fingerprint,
        source: "rule" as const,
        aiAttempts: 0,
      })),
    );
    const off = planInsightRefresh({
      branchId: "br",
      subject: "ENGLISH",
      papers: [p],
      stored,
      now: LATER,
      aiEnabled: false,
    });
    expect(off.jobs).toHaveLength(0);
    const on = planInsightRefresh({
      branchId: "br",
      subject: "ENGLISH",
      papers: [p],
      stored,
      now: LATER,
    });
    expect(on.jobs.length).toBeGreaterThan(0);
  });

  it("표시 줄의 판이 다르면 다시 돈다 — AI 를 켜면 지점이 다시 «바뀐 것»이 된다", () => {
    const state = { branchId: "br", paperCount: 1, lastPaperUpdatedAt: T0 };
    const mark = {
      version: `${INSIGHT_VERSION}:rule`,
      paperCount: 1,
      lastPaperUpdatedAt: T0.toISOString(),
      retry: false,
      checkedAt: T0.toISOString(),
      leaseUntil: null,
    };
    expect(insightBranchDue(state, mark, `${INSIGHT_VERSION}:rule`)).toBe(
      false,
    );
    expect(insightBranchDue(state, mark)).toBe(true);
  });
});

describe("createTrendHandlers — 과목 ENGLISH", () => {
  it("🔴 시험지 · 지점 목록 · 인사이트 칸을 모두 ENGLISH 로 묻는다", async () => {
    const BR = "11111111-1111-4111-8111-111111111111";
    const p = paper();
    const store: TrendReadStore = {
      loadPapers: vi.fn(async () => [p]),
      loadQuestions: vi.fn(async () => new Map([[p.id, EN_QS as unknown]])),
      listSchoolTrendRows: vi.fn(async () => []),
      loadInsightRow: vi.fn(async () => null),
      listAnalyzedBranches: vi.fn(async () => [
        { id: BR, name: "가지점", paperCount: 1 },
      ]),
      branchName: vi.fn(async () => "가지점"),
    };
    const handlers = createTrendHandlers({
      resolveViewer: async () => ({ allBranches: true }),
      store,
      subject: "ENGLISH",
    });
    const res = await handlers.getTrends(
      new Request("http://localhost/x?mode=dashboard"),
    );
    const body = (await res.json()) as {
      data: { distributions: { questionType: { questionType: string }[] } };
    };
    expect(
      body.data.distributions.questionType.map((t) => t.questionType),
    ).toEqual(["grammar", "reading"]);
    expect(store.listAnalyzedBranches).toHaveBeenCalledWith("ENGLISH");
    expect(store.loadPapers).toHaveBeenCalledWith(BR, "ENGLISH");

    await handlers.getTrends(new Request("http://localhost/x"));
    expect(store.listSchoolTrendRows).toHaveBeenCalledWith(
      expect.objectContaining({ subject: "ENGLISH" }),
    );
    await handlers.getInsights(new Request("http://localhost/x"));
    expect(store.loadInsightRow).toHaveBeenCalledWith(
      insightRowId(BR, "ENGLISH", { grade: "", schoolKey: null }),
    );
  });
});
