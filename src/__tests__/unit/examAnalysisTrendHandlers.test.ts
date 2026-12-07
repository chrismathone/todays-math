// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import {
  schoolTrendListResponseSchema,
  trendBranchesResponseSchema,
  trendDashboardResponseSchema,
  trendInsightResponseSchema,
} from "@/contracts/examAnalysisTrends.contract";
import type { InsightPaper } from "@/lib/exam-analysis/examIdentity";
import { INSIGHT_PERIOD, insightRowId } from "@/lib/exam-analysis/insightBatch";
import {
  insightMarkRecord,
  insightRowRecord,
} from "@/lib/exam-analysis/insightRecords";
import {
  createTrendHandlers,
  type TrendReadStore,
  type TrendViewer,
} from "@/lib/exam-analysis/trendHandlers";

/**
 * 학교 경향 탭의 읽기 라우트 속 — 권한 · DB 는 인자로(B 걸음에서 ea-core 바탕에 잇는다).
 * 🔴 trends GET 은 `period = 'ai-insight'` 줄을 빼고 · insights GET 은 AI 를 부르지 않는다.
 */

const BR = "11111111-1111-4111-8111-111111111111";
const B3 = "33333333-3333-4333-8333-333333333333";
const B4 = "44444444-4444-4444-8444-444444444444";
/** 분석이 끝난 시험지가 있는 지점 — 가장 최근 것부터 */
let BRANCHES = [
  { id: B4, name: "나지점", paperCount: 2 },
  { id: B3, name: "다지점", paperCount: 1 },
];
const NAMES = new Map([
  [BR, "라지점"],
  [B3, "다지점"],
  [B4, "나지점"],
]);
const T0 = new Date("2026-12-07T05:00:00.000Z");
let seq = 0;
function paper(over: Partial<InsightPaper> = {}): InsightPaper {
  seq += 1;
  return {
    id: `p${seq}`,
    subject: "MATH",
    grade: "중1",
    category: null,
    schoolId: null,
    schoolName: "한빛중",
    examScope: { examYear: 2026, examSemester: 1, examCategory: "MIDTERM" },
    fileHashes: null,
    status: "COMPLETED",
    createdAt: new Date(T0.getTime() + seq * 1000),
    updatedAt: new Date(T0.getTime() + seq * 1000),
    latestAnalysisId: `a${seq}`,
    questionCount: 1,
    ...over,
  };
}
const QS = [
  {
    difficulty: "3",
    question_type: "algebra",
    question_format: "objective",
    points: 5,
    topic: "중1 수학 > 문자와 식 > 일차식",
    confidence: 0.9,
  },
];
const GOOD = {
  overallTrend: "요약",
  keyPatterns: ["패턴"],
  difficultyAnalysis: "난이도",
  topicFocus: "단원",
  preparationTips: ["팁"],
};

function setup(papers: InsightPaper[]) {
  const rows: Array<Record<string, unknown>> = [
    {
      id: "school:x:MATH:중1:한빛중",
      schoolName: "한빛중",
      grade: "중1",
      period: "2026-12",
      sampleSize: 1,
      trendData: { difficulty_distribution: { "3": 1 } },
      trendSummary: {
        difficultyLevel: "중",
        focusAreas: ["중1 수학 > 문자와 식"],
      },
    },
    {
      ...insightRowRecord({
        id: insightRowId(BR, "MATH", { grade: "", schoolKey: null }),
        branchId: BR,
        subject: "MATH",
        grade: "",
        schoolKey: null,
        schoolName: null,
        fingerprint: "f",
        source: "ai",
        aiAttempts: 0,
        sampleSize: 2,
        paperIds: ["p1", "p2"],
        duplicatesSkipped: 1,
        insight: GOOD,
        generatedAt: T0,
      }),
    },
    {
      ...insightMarkRecord(BR, "MATH", {
        version: "1",
        paperCount: 2,
        lastPaperUpdatedAt: null,
        retry: false,
        checkedAt: T0.toISOString(),
        leaseUntil: null,
      }),
    },
  ];
  const store: TrendReadStore = {
    loadPapers: vi.fn(async () => papers),
    loadQuestions: vi.fn(
      async (ids: string[]) =>
        new Map(ids.map((id) => [id, QS] as [string, unknown])),
    ),
    // 일부러 period 를 거르지 않는 가짜 — 라우트가 한 번 더 거르는지 본다
    listSchoolTrendRows: vi.fn(async () => rows as never),
    loadInsightRow: vi.fn(async (id: string) => {
      const row = rows.find((r) => r.id === id);
      return row ? (row as never) : null;
    }),
    listAnalyzedBranches: vi.fn(async () => BRANCHES),
    branchName: vi.fn(async (id: string) => NAMES.get(id) ?? null),
  };
  const resolveViewer = vi.fn<
    (request: Request) => Promise<TrendViewer | Response>
  >(async () => ({ branchId: BR }));
  const handlers = createTrendHandlers({ resolveViewer, store });
  return { store, handlers, resolveViewer };
}

const get = (path: string) => new Request(`http://localhost${path}`);

describe("GET /api/exam-analysis/trends", () => {
  it("mode=dashboard — 대표만 집계하고 사본 수를 붙인다 · 지점의 시험지 전부로 가른 뒤 거른다", async () => {
    const a = paper();
    const copy = paper({ schoolName: "한빛 중학교" });
    const other = paper({ schoolName: "가람고", grade: "고1" });
    const { handlers, store } = setup([a, copy, other]);
    const res = await handlers.getTrends(
      get("/api/exam-analysis/trends?mode=dashboard&grade=%EC%A4%911"),
    );
    expect(res.status).toBe(200);
    const body = trendDashboardResponseSchema.parse(await res.json());
    expect(body.data.stats.totalExams).toBe(1);
    expect(body.data.duplicatesSkipped).toBe(1);
    expect(body.data.distributions.questionType[0]?.questionType).toBe(
      "change_relation",
    );
    expect(store.loadPapers).toHaveBeenCalledWith(BR, "MATH");
    expect(store.loadQuestions).toHaveBeenCalledWith([a.id]);
  });

  it("거르기에 맞는 시험지가 없으면 빈 집계(문항을 읽지 않는다)", async () => {
    const { handlers, store } = setup([paper()]);
    const res = await handlers.getTrends(
      get(
        "/api/exam-analysis/trends?mode=dashboard&schoolName=%EC%97%86%EC%9D%8C",
      ),
    );
    const body = trendDashboardResponseSchema.parse(await res.json());
    expect(body.data.stats.totalExams).toBe(0);
    expect(body.data.duplicatesSkipped).toBe(0);
    expect(store.loadQuestions).not.toHaveBeenCalled();
  });

  it("🔴 학교별 경향 목록 — 인사이트 칸 · 지점 표시 줄(period ai-insight)은 빼고 카드로", async () => {
    const { handlers, store } = setup([]);
    const res = await handlers.getTrends(
      get("/api/exam-analysis/trends?schoolName=%ED%95%9C%EB%B9%9B"),
    );
    const body = schoolTrendListResponseSchema.parse(await res.json());
    expect(body.data.map((c) => c.id)).toEqual(["school:x:MATH:중1:한빛중"]);
    expect(body.data[0]).toMatchObject({
      difficultyLevel: "중",
      focusAreas: ["중1 수학 > 문자와 식"],
    });
    expect(store.listSchoolTrendRows).toHaveBeenCalledWith({
      branchId: BR,
      subject: "MATH",
      schoolName: "한빛",
      excludePeriod: INSIGHT_PERIOD,
    });
  });

  it("🔴 지점 분리 — 다른 지점 사람은 자기 지점만 묻는다(시험지 · 학교별 줄 · 인사이트 칸)", async () => {
    const OTHER = "22222222-2222-4222-8222-222222222222";
    const { handlers, store, resolveViewer } = setup([paper()]);
    resolveViewer.mockResolvedValue({ branchId: OTHER });
    await handlers.getTrends(get("/api/exam-analysis/trends?mode=dashboard"));
    await handlers.getTrends(get("/api/exam-analysis/trends?grade=%EC%A4%911"));
    await handlers.getInsights(get("/api/exam-analysis/trends/insights"));
    expect(vi.mocked(store.loadPapers).mock.calls).toEqual([
      [OTHER, "MATH"],
      [OTHER, "MATH"],
    ]);
    expect(store.listSchoolTrendRows).toHaveBeenCalledWith({
      branchId: OTHER,
      subject: "MATH",
      grade: "중1",
      excludePeriod: INSIGHT_PERIOD,
    });
    expect(store.loadInsightRow).toHaveBeenCalledWith(
      insightRowId(OTHER, "MATH", { grade: "", schoolKey: null }),
    );
    expect(
      vi.mocked(store.loadInsightRow).mock.calls.flat().join(),
    ).not.toContain(BR);
  });

  it("거르기 값이 너무 길면 400 · 권한이 없으면 관문의 응답 그대로", async () => {
    const { handlers } = setup([]);
    const long = encodeURIComponent("가".repeat(101));
    expect(
      (
        await handlers.getTrends(
          get(`/api/exam-analysis/trends?schoolName=${long}`),
        )
      ).status,
    ).toBe(400);
    const denied = createTrendHandlers({
      resolveViewer: async () =>
        Response.json(
          { error: { code: "FORBIDDEN", message: "x" } },
          { status: 403 },
        ),
      store: setup([]).store,
    });
    expect(
      (await denied.getTrends(get("/api/exam-analysis/trends?mode=dashboard")))
        .status,
    ).toBe(403);
    expect(
      (await denied.getInsights(get("/api/exam-analysis/trends/insights")))
        .status,
    ).toBe(403);
  });
});

describe("GET /api/exam-analysis/trends/insights — 저장된 것을 읽기만", () => {
  it("거르기가 가리키는 칸의 글 · 센 장 수 · 사본 수 · 갱신 시각", async () => {
    const { handlers, store } = setup([
      paper(),
      paper({ schoolName: "다온중" }),
    ]);
    const res = await handlers.getInsights(
      get("/api/exam-analysis/trends/insights"),
    );
    const body = trendInsightResponseSchema.parse(await res.json());
    expect(body.data).toEqual({
      kind: "scope",
      insight: GOOD,
      sampleSize: 2,
      duplicatesSkipped: 1,
      generatedAt: T0.toISOString(),
    });
    expect(store.loadInsightRow).toHaveBeenCalledWith(
      insightRowId(BR, "MATH", { grade: "", schoolKey: null }),
    );
    expect(store.loadQuestions).not.toHaveBeenCalled();
  });

  it("학교명 검색에 학교가 여럿이면 manySchools · 하나도 없으면 none", async () => {
    const { handlers } = setup([
      paper({ schoolName: "한빛중" }),
      paper({ schoolName: "한별중" }),
    ]);
    const many = trendInsightResponseSchema.parse(
      await (
        await handlers.getInsights(
          get("/api/exam-analysis/trends/insights?schoolName=%ED%95%9C"),
        )
      ).json(),
    );
    expect(many.data).toEqual({ kind: "manySchools", count: 2 });
    const none = trendInsightResponseSchema.parse(
      await (
        await handlers.getInsights(
          get("/api/exam-analysis/trends/insights?grade=%EA%B3%A03"),
        )
      ).json(),
    );
    expect(none.data).toEqual({ kind: "none" });
  });

  it("칸은 있는데 아직 배치가 안 돌았으면 글 없이 scope", async () => {
    const { handlers } = setup([paper({ grade: "중2" })]);
    const body = trendInsightResponseSchema.parse(
      await (
        await handlers.getInsights(
          get("/api/exam-analysis/trends/insights?grade=%EC%A4%912"),
        )
      ).json(),
    );
    expect(body.data).toEqual({
      kind: "scope",
      insight: null,
      sampleSize: 0,
      duplicatesSkipped: 0,
      generatedAt: null,
    });
  });
});

describe("🔴 최고관리자만 지점을 고른다 — `branch` 는 최고관리자일 때만 읽는다", () => {
  const ALL: TrendViewer = { allBranches: true };
  const keep = BRANCHES;
  const restore = () => {
    BRANCHES = keep;
  };

  it("최고관리자 — 고른 지점의 시험지 · 학교별 줄 · 인사이트 칸", async () => {
    const { handlers, store, resolveViewer } = setup([paper()]);
    resolveViewer.mockResolvedValue(ALL);
    await handlers.getTrends(
      get(`/api/exam-analysis/trends?mode=dashboard&branch=${B3}`),
    );
    await handlers.getTrends(get(`/api/exam-analysis/trends?branch=${B3}`));
    await handlers.getInsights(
      get(`/api/exam-analysis/trends/insights?branch=${B3}`),
    );
    expect(vi.mocked(store.loadPapers).mock.calls).toEqual([
      [B3, "MATH"],
      [B3, "MATH"],
    ]);
    expect(store.listSchoolTrendRows).toHaveBeenCalledWith(
      expect.objectContaining({ branchId: B3 }),
    );
    expect(store.loadInsightRow).toHaveBeenCalledWith(
      insightRowId(B3, "MATH", { grade: "", schoolKey: null }),
    );
  });

  it("최고관리자가 고르지 않았으면 가장 최근에 분석이 끝난 지점", async () => {
    const { handlers, store, resolveViewer } = setup([paper()]);
    resolveViewer.mockResolvedValue(ALL);
    await handlers.getTrends(get("/api/exam-analysis/trends?mode=dashboard"));
    expect(store.loadPapers).toHaveBeenCalledWith(B4, "MATH");
  });

  it("최고관리자 — 분석이 끝난 시험지가 아무 데도 없으면 빈 집계 · 빈 목록 · 인사이트 없음", async () => {
    BRANCHES = [];
    try {
      const { handlers, store, resolveViewer } = setup([paper()]);
      resolveViewer.mockResolvedValue(ALL);
      const dash = trendDashboardResponseSchema.parse(
        await (
          await handlers.getTrends(
            get("/api/exam-analysis/trends?mode=dashboard"),
          )
        ).json(),
      );
      expect(dash.data.stats.totalExams).toBe(0);
      expect(dash.data.duplicatesSkipped).toBe(0);
      const list = schoolTrendListResponseSchema.parse(
        await (
          await handlers.getTrends(get("/api/exam-analysis/trends"))
        ).json(),
      );
      expect(list.data).toEqual([]);
      const ins = trendInsightResponseSchema.parse(
        await (
          await handlers.getInsights(get("/api/exam-analysis/trends/insights"))
        ).json(),
      );
      expect(ins.data).toEqual({ kind: "none" });
      expect(store.loadPapers).not.toHaveBeenCalled();
      expect(store.listSchoolTrendRows).not.toHaveBeenCalled();
    } finally {
      restore();
    }
  });

  it("최고관리자가 보낸 `branch` 가 지점 id 모양이 아니면 400", async () => {
    const { handlers, resolveViewer } = setup([paper()]);
    resolveViewer.mockResolvedValue(ALL);
    const res = await handlers.getTrends(
      get("/api/exam-analysis/trends?mode=dashboard&branch=x"),
    );
    expect(res.status).toBe(400);
  });

  it("🔴 원장 · 강사가 보낸 `branch` 는 무시한다 — 모양이 틀려도 400 이 아니라 자기 지점", async () => {
    const { handlers, store } = setup([paper()]);
    for (const branch of [B3, "x"]) {
      const a = await handlers.getTrends(
        get(`/api/exam-analysis/trends?mode=dashboard&branch=${branch}`),
      );
      const b = await handlers.getTrends(
        get(`/api/exam-analysis/trends?branch=${branch}`),
      );
      const c = await handlers.getInsights(
        get(`/api/exam-analysis/trends/insights?branch=${branch}`),
      );
      const d = await handlers.getBranches(
        get(`/api/exam-analysis/trends/branches?branch=${branch}`),
      );
      expect([a.status, b.status, c.status, d.status]).toEqual([
        200, 200, 200, 200,
      ]);
    }
    expect(
      vi.mocked(store.loadPapers).mock.calls.every(([id]) => id === BR),
    ).toBe(true);
    expect(
      vi
        .mocked(store.listSchoolTrendRows)
        .mock.calls.every(([args]) => args.branchId === BR),
    ).toBe(true);
    expect(
      vi
        .mocked(store.loadInsightRow)
        .mock.calls.every(([id]) => id.startsWith(`insight:${BR}:`)),
    ).toBe(true);
    expect(store.listAnalyzedBranches).not.toHaveBeenCalled();
  });
});

describe("GET /api/exam-analysis/trends/branches — 어느 지점을 보나", () => {
  it("원장 · 강사 — 고르기 없음 · 자기 지점", async () => {
    const { handlers } = setup([]);
    const res = await handlers.getBranches(
      get(`/api/exam-analysis/trends/branches?branch=${B3}`),
    );
    expect(trendBranchesResponseSchema.parse(await res.json()).data).toEqual({
      canPick: false,
      current: { id: BR, name: "라지점" },
      options: [],
    });
  });

  it("최고관리자 — 고를 지점 목록 · 처음 값은 가장 최근에 분석이 끝난 지점 · 주소의 `branch` 로 다시 연다", async () => {
    const { handlers, resolveViewer } = setup([]);
    resolveViewer.mockResolvedValue({ allBranches: true });
    const read = async (q = "") =>
      trendBranchesResponseSchema.parse(
        await (
          await handlers.getBranches(
            get(`/api/exam-analysis/trends/branches${q}`),
          )
        ).json(),
      ).data;
    expect(await read()).toEqual({
      canPick: true,
      current: { id: B4, name: "나지점" },
      options: BRANCHES,
    });
    expect((await read(`?branch=${B3}`)).current).toEqual({
      id: B3,
      name: "다지점",
    });
    // 분석된 시험지가 없어도 있는 지점이면 그 지점(빈 화면)
    expect((await read(`?branch=${BR}`)).current).toEqual({
      id: BR,
      name: "라지점",
    });
    // 없는 지점 · 모양이 틀린 값이면 처음 값
    expect(
      (await read("?branch=55555555-5555-4555-8555-555555555555")).current,
    ).toEqual({ id: B4, name: "나지점" });
    expect((await read("?branch=x")).current).toEqual({
      id: B4,
      name: "나지점",
    });
  });

  it("최고관리자 — 분석된 시험지가 아무 데도 없으면 current 없음", async () => {
    const { handlers, resolveViewer } = setup([]);
    resolveViewer.mockResolvedValue({ allBranches: true });
    const keep = BRANCHES;
    BRANCHES = [];
    try {
      const res = await handlers.getBranches(
        get("/api/exam-analysis/trends/branches"),
      );
      expect(trendBranchesResponseSchema.parse(await res.json()).data).toEqual({
        canPick: true,
        current: null,
        options: [],
      });
    } finally {
      BRANCHES = keep;
    }
  });

  it("관문이 막으면 그 응답 그대로", async () => {
    const { handlers, resolveViewer } = setup([]);
    resolveViewer.mockResolvedValue(new Response(null, { status: 403 }));
    expect(
      (await handlers.getBranches(get("/api/exam-analysis/trends/branches")))
        .status,
    ).toBe(403);
  });
});
