// @vitest-environment node
/**
 * 기출분석 «학교 경향» 라우트 — 바탕(ea-core)에 이은 것:
 * 관문 · 범위는 `examAnalysisActor`, 시험지 · 분석 읽기는 Prisma(메모리 DB), 학교 경향 표의 SQL 은 가짜(SQL 자체는
 * `examAnalysisTrendTableSql.test.ts` 가 PGlite 로 본다), Claude 전송은 가짜(실호출 금지).
 *
 * 🔴 `branch` 는 최고관리자일 때만 읽는다 — 원장 · 강사가 다른 지점 id 를 보내도 자기 지점 시험지로 센다(끝까지 대어 봄).
 */
import { createHash } from "node:crypto";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AccountAccess } from "@/contracts/accountAccess.contract";
import { ALL_WORKSPACE_MENUS } from "@/contracts/accountAccess.contract";
import {
  insightCronResponseSchema,
  schoolTrendListResponseSchema,
  trendBranchesResponseSchema,
  trendDashboardResponseSchema,
  trendInsightResponseSchema,
} from "@/contracts/examAnalysisTrends.contract";
import { dedupeExams } from "@/lib/exam-analysis/examIdentity";
import { insightRowId } from "@/lib/exam-analysis/insightBatch";

import { createFakeDb, type FakeTables } from "../helpers/examAnalysisFakeDb";

vi.mock("server-only", () => ({}));
const h = vi.hoisted(() => ({
  account: null as unknown as AccountAccess,
  tables: null as unknown as FakeTables,
  db: null as unknown as ReturnType<typeof createFakeDb>,
  storage: {
    bucket: "exam-analysis-private",
    createUploadUrl: vi.fn(),
    read: vi.fn(),
    remove: vi.fn(async () => {}),
  },
  callClaude: vi.fn(),
  open: true,
  sql: {
    listSchoolTrendRows: vi.fn(),
    loadInsightRow: vi.fn(),
    listAnalyzedBranches: vi.fn(),
    loadBranchName: vi.fn(),
    listBranchPaperStates: vi.fn(),
    loadInsightMarks: vi.fn(),
    claimInsightBranch: vi.fn(),
    releaseInsightBranch: vi.fn(),
    upsertTrendRow: vi.fn(),
    removeTrendRows: vi.fn(),
    loadInsightRows: vi.fn(),
    loadSchoolRowIds: vi.fn(),
  },
}));
vi.mock("@/contracts/accountAccess.contract", async (load) => {
  const real =
    await load<typeof import("@/contracts/accountAccess.contract")>();
  return {
    ...real,
    get EXAM_ANALYSIS_OPEN() {
      return h.open;
    },
  };
});
vi.mock("@/lib/accountAccess", () => ({
  authorizeAccount: vi.fn(async () => ({ account: h.account, response: null })),
}));
vi.mock("@/lib/db", () => ({
  get db() {
    return h.db;
  },
}));
vi.mock("@/lib/errorLog/record", () => ({
  recordErrorLog: vi.fn(async () => {}),
}));
vi.mock("@/lib/exam-analysis/storage", async (load) => ({
  ...(await load<typeof import("@/lib/exam-analysis/storage")>()),
  examFileStorage: () => h.storage,
}));
vi.mock("@/lib/exam-analysis/claudeTransport", async (load) => ({
  ...(await load<typeof import("@/lib/exam-analysis/claudeTransport")>()),
  callClaude: h.callClaude,
}));
vi.mock("@/lib/exam-analysis/trendTableSql", async (load) => ({
  ...(await load<typeof import("@/lib/exam-analysis/trendTableSql")>()),
  ...h.sql,
}));

import * as list from "@/app/api/exam-analysis/route";
import * as trends from "@/app/api/exam-analysis/trends/route";
import * as branches from "@/app/api/exam-analysis/trends/branches/route";
import * as insights from "@/app/api/exam-analysis/trends/insights/route";
import * as cron from "@/app/api/exam-analysis/trends/insights/cron/route";
import * as enTrends from "@/app/api/exam-analysis/english/trends/route";
import * as enBranches from "@/app/api/exam-analysis/english/trends/branches/route";
import * as enInsights from "@/app/api/exam-analysis/english/trends/insights/route";
import { ExamClaudeError } from "@/lib/exam-analysis/claudeTransport";
import {
  loadTrendPapers,
  loadTrendQuestions,
} from "@/lib/exam-analysis/trendRoutes.server";
import { TREND_INSIGHT_JSON_SCHEMA } from "@/lib/exam-analysis/trendInsight";

const A = "a0000000-0000-4000-8000-00000000000a";
const B = "b0000000-0000-4000-8000-00000000000b";
const H1 = "1".repeat(64);
const users = {
  owner: "10000000-0000-4000-8000-000000000001",
  teacher: "20000000-0000-4000-8000-000000000002",
  other: "30000000-0000-4000-8000-000000000003",
  admin: "40000000-0000-4000-8000-000000000004",
};
function who(kind: "owner" | "teacher" | "other" | "admin"): AccountAccess {
  const superAdmin = kind === "admin";
  return {
    id: users[kind],
    name: kind,
    email: `${kind}@example.test`,
    role: "director",
    isAdmin: kind === "owner" || superAdmin,
    isSuperAdmin: superAdmin,
    branchId: superAdmin ? null : kind === "other" ? B : A,
    branchRole:
      kind === "owner" ? "owner" : kind === "teacher" ? "teacher" : null,
    approvalStatus: "approved",
    menus: [...ALL_WORKSPACE_MENUS],
  };
}

const t0 = new Date("2026-12-01T00:00:00Z");
function paper(over: Record<string, unknown> = {}) {
  return {
    id: "pA",
    branchId: A,
    teacherId: users.teacher,
    studentId: null,
    title: "t",
    subject: "MATH",
    grade: "중1",
    category: null,
    unit: null,
    examScope: {
      topics: [],
      examYear: 2026,
      examSemester: 1,
      examCategory: "MIDTERM",
      fileSha256: [H1],
    },
    examStats: null,
    schoolName: "한빛중",
    schoolId: null,
    examType: "blank",
    fileUrls: "k",
    fileType: "pdf",
    status: "COMPLETED",
    analysisStep: 4,
    errorMessage: null,
    createdAt: t0,
    updatedAt: t0,
    ...over,
  };
}
const q = (n: number) => ({
  question_number: n,
  question_format: "objective",
  difficulty: "3",
  question_type: "algebra",
  points: 5,
  topic: "중1 수학 > 문자와 식 > 일차식",
  confidence: 0.9,
});
const analysisRow = (
  id: string,
  paperId: string,
  n: number,
  createdAt = t0,
) => ({
  id,
  examPaperId: paperId,
  questions: Array.from({ length: n }, (_, i) => q(i + 1)),
  summary: {},
  totalQuestions: n,
  totalPoints: 100,
  analyzedBy: users.teacher,
  createdAt,
});
const GOOD = {
  overallTrend: "요약",
  keyPatterns: ["패턴"],
  difficultyAnalysis: "난이도",
  topicFocus: "단원",
  preparationTips: ["팁"],
};
const USAGE = {
  inputTokens: 1060,
  outputTokens: 790,
  cacheReadInputTokens: 0,
  cacheCreationInputTokens: 0,
};

const get = (path: string, headers: Record<string, string> = {}) =>
  new Request(`http://localhost${path}`, { headers });
const post = (path: string, body: unknown) =>
  new Request(`http://localhost${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  h.tables = {
    paper: [
      paper(),
      paper({
        id: "pA2",
        status: "FAILED",
        createdAt: new Date("2026-11-01T00:00:00Z"),
      }),
      paper({ id: "pB", branchId: B, teacherId: users.other }),
      paper({ id: "pEng", subject: "ENGLISH" }),
    ],
    analysis: [
      analysisRow("aOld", "pA", 9, new Date("2026-11-20T00:00:00Z")),
      analysisRow("aA", "pA", 2),
      analysisRow("aB", "pB", 3),
    ],
    extension: [],
    correction: [],
    school: [],
    user: Object.entries(users).map(([name, id]) => ({ id, name })),
  };
  h.db = createFakeDb(h.tables);
  h.account = who("teacher");
  h.open = true;
  for (const fn of Object.values(h.sql)) fn.mockReset();
  h.sql.listSchoolTrendRows.mockResolvedValue([]);
  h.sql.loadInsightRow.mockResolvedValue(null);
  h.sql.listAnalyzedBranches.mockResolvedValue([
    { id: B, name: "나지점", paperCount: 1 },
    { id: A, name: "가지점", paperCount: 1 },
  ]);
  h.sql.loadBranchName.mockImplementation(async (_db, id: string) =>
    id === A ? "가지점" : id === B ? "나지점" : null,
  );
  h.callClaude.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

const dashboardOf = async (res: Response) =>
  trendDashboardResponseSchema.parse(await res.json()).data;

describe("읽기 — 지점의 수학 시험지 · 가장 최근 분석(Prisma)", () => {
  it("그 지점의 수학 시험지만 · 해시는 exam_scope.fileSha256 · 분석 id 와 문항 수는 가장 최근 분석", async () => {
    const papers = await loadTrendPapers(A);
    expect(papers.map((p) => p.id).sort()).toEqual(["pA", "pA2"]);
    const pA = papers.find((p) => p.id === "pA")!;
    expect(pA).toMatchObject({
      subject: "MATH",
      grade: "중1",
      schoolName: "한빛중",
      status: "COMPLETED",
      latestAnalysisId: "aA",
      questionCount: 2,
      fileHashes: [H1],
    });
    expect(papers.find((p) => p.id === "pA2")?.latestAnalysisId).toBeNull();
  });

  it("문항은 시험지마다 가장 최근 분석의 것", async () => {
    const questions = await loadTrendQuestions(["pA", "pB", "none"]);
    expect((questions.get("pA") as unknown[]).length).toBe(2);
    expect((questions.get("pB") as unknown[]).length).toBe(3);
    expect(questions.has("none")).toBe(false);
    expect((await loadTrendQuestions([])).size).toBe(0);
  });
});

describe("🔴 라우트 — 관문과 지점(바탕의 examAnalysisActor)", () => {
  it("강사 — 자기 지점 시험지로 집계한다", async () => {
    const d = await dashboardOf(
      await trends.GET(get("/api/exam-analysis/trends?mode=dashboard")),
    );
    expect(d.stats).toMatchObject({ totalExams: 1, totalQuestions: 2 });
  });

  it("🔴 원장 · 강사가 다른 지점 `branch` 를 보내도 자기 지점 — 400 도 아니다", async () => {
    for (const kind of ["owner", "teacher"] as const) {
      h.account = who(kind);
      for (const branch of [B, "x"]) {
        const res = await trends.GET(
          get(`/api/exam-analysis/trends?mode=dashboard&branch=${branch}`),
        );
        expect(res.status).toBe(200);
        expect((await dashboardOf(res)).stats.totalQuestions).toBe(2);
      }
    }
    expect(h.sql.listAnalyzedBranches).not.toHaveBeenCalled();
  });

  it("최고관리자 — `branch` 로 고른 지점 · 고르지 않으면 가장 최근에 분석이 끝난 지점", async () => {
    h.account = who("admin");
    const picked = await dashboardOf(
      await trends.GET(
        get(`/api/exam-analysis/trends?mode=dashboard&branch=${A}`),
      ),
    );
    expect(picked.stats.totalQuestions).toBe(2);
    const first = await dashboardOf(
      await trends.GET(get("/api/exam-analysis/trends?mode=dashboard")),
    );
    expect(first.stats.totalQuestions).toBe(3);
  });

  it("닫혀 있으면(열기 전) 원장 · 강사는 404 — 네 라우트 모두", async () => {
    h.open = false;
    h.account = who("owner");
    for (const res of [
      await trends.GET(get("/api/exam-analysis/trends?mode=dashboard")),
      await trends.GET(get("/api/exam-analysis/trends")),
      await insights.GET(get("/api/exam-analysis/trends/insights")),
      await branches.GET(get("/api/exam-analysis/trends/branches")),
    ])
      expect(res.status).toBe(404);
  });

  it("🔴 최고관리자 — `branch=none` 이면 «지점 없음» 시험지로 집계 · 인사이트 칸 · 학교별 목록도 «지점 없음» 줄(원장님 2026-12-08)", async () => {
    h.tables.paper.push(
      paper({ id: "pN", branchId: null, teacherId: users.admin }),
    );
    h.tables.analysis.push(analysisRow("aN", "pN", 5));
    h.account = who("admin");
    const d = await dashboardOf(
      await trends.GET(
        get("/api/exam-analysis/trends?mode=dashboard&branch=none"),
      ),
    );
    expect(d.stats).toMatchObject({ totalExams: 1, totalQuestions: 5 });
    await insights.GET(get("/api/exam-analysis/trends/insights?branch=none"));
    expect(h.sql.loadInsightRow).toHaveBeenCalledWith(
      expect.anything(),
      insightRowId("none", "MATH", { grade: "", schoolKey: null }),
    );
    await trends.GET(get("/api/exam-analysis/trends?branch=none"));
    expect(h.sql.listSchoolTrendRows).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ branchId: "none" }),
    );
    // «지점 없음»을 주소로 다시 열면 고르기 목록에 없어도 지금 자리로 선다
    h.sql.loadBranchName.mockImplementation(async (_db, id: string) =>
      id === "none" ? "지점 없음" : id === A ? "가지점" : null,
    );
    const br = await branches.GET(
      get("/api/exam-analysis/trends/branches?branch=none"),
    );
    expect(
      trendBranchesResponseSchema.parse(await br.json()).data,
    ).toMatchObject({
      canPick: true,
      current: { id: "none", name: "지점 없음" },
    });
  });

  it("🔴 원장 · 강사가 `branch=none` 을 보내도 자기 지점 — «지점 없음» 시험지는 세지 않는다", async () => {
    h.tables.paper.push(
      paper({ id: "pN", branchId: null, teacherId: users.admin }),
    );
    h.tables.analysis.push(analysisRow("aN", "pN", 5));
    for (const kind of ["owner", "teacher"] as const) {
      h.account = who(kind);
      const d = await dashboardOf(
        await trends.GET(
          get("/api/exam-analysis/trends?mode=dashboard&branch=none"),
        ),
      );
      expect(d.stats).toMatchObject({ totalExams: 1, totalQuestions: 2 });
    }
    expect((await loadTrendPapers(A)).map((p) => p.id)).not.toContain("pN");
    expect((await loadTrendPapers("none")).map((p) => p.id)).toEqual(["pN"]);
  });

  it("지점 없는 계정(최고관리자 아님)은 403", async () => {
    h.account = { ...who("teacher"), branchId: null };
    const res = await trends.GET(
      get("/api/exam-analysis/trends?mode=dashboard"),
    );
    expect(res.status).toBe(403);
  });

  it("학교별 목록 · 인사이트 · 지점은 그 지점의 줄을 묻는다", async () => {
    const listed = await trends.GET(get("/api/exam-analysis/trends?grade=중1"));
    expect(
      schoolTrendListResponseSchema.parse(await listed.json()).data,
    ).toEqual([]);
    expect(h.sql.listSchoolTrendRows).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ branchId: A, grade: "중1" }),
    );
    const ins = await insights.GET(get("/api/exam-analysis/trends/insights"));
    expect(trendInsightResponseSchema.parse(await ins.json()).data).toEqual({
      kind: "scope",
      insight: null,
      sampleSize: 0,
      duplicatesSkipped: 0,
      generatedAt: null,
    });
    expect(h.sql.loadInsightRow).toHaveBeenCalledWith(
      expect.anything(),
      insightRowId(A, "MATH", { grade: "", schoolKey: null }),
    );
    const br = await branches.GET(get("/api/exam-analysis/trends/branches"));
    expect(trendBranchesResponseSchema.parse(await br.json()).data).toEqual({
      canPick: false,
      current: { id: A, name: "가지점" },
      options: [],
    });
  });
});

describe("cron — 5분마다(vercel.json) · CRON_SECRET", () => {
  const SECRET = "cron-secret-for-test";
  const auth = { authorization: `Bearer ${SECRET}` };
  const call = (headers: Record<string, string> = auth) =>
    cron.GET(get("/api/exam-analysis/trends/insights/cron", headers));

  beforeEach(() => {
    // 수학 지점만 바뀌었다 — 영어 갈래(같은 cron 이 이어 돈다)는 아래 영어 시험이 따로 준다
    h.sql.listBranchPaperStates.mockImplementation(
      async (_db: unknown, subject: string) =>
        subject === "MATH"
          ? [{ branchId: A, paperCount: 2, lastPaperUpdatedAt: t0 }]
          : [],
    );
    h.sql.loadInsightMarks.mockResolvedValue(new Map());
    h.sql.claimInsightBranch.mockResolvedValue(true);
    h.sql.releaseInsightBranch.mockResolvedValue(undefined);
    h.sql.loadInsightRows.mockResolvedValue([]);
    h.sql.loadSchoolRowIds.mockResolvedValue([]);
    h.sql.upsertTrendRow.mockResolvedValue(undefined);
    h.sql.removeTrendRows.mockResolvedValue(undefined);
  });

  it("시크릿이 없으면 503 · 틀리면 401 — 아무것도 읽지 않는다", async () => {
    expect((await call()).status).toBe(503);
    vi.stubEnv("CRON_SECRET", SECRET);
    expect((await call({ authorization: "Bearer nope" })).status).toBe(401);
    expect((await call({})).status).toBe(401);
    expect(h.sql.listBranchPaperStates).not.toHaveBeenCalled();
  });

  it("바뀐 지점을 돌아 칸마다 저장하고, 공용 Claude 전송(Sonnet 5.5 · low · 구조화 출력)을 부르고, 사용량을 표시 줄에 넘긴다", async () => {
    vi.stubEnv("CRON_SECRET", SECRET);
    h.callClaude.mockResolvedValue({
      text: JSON.stringify(GOOD),
      model: "claude-sonnet-5-5",
      stopReason: "end_turn",
      usage: USAGE,
      costNanoUsd: 10_020_000,
      elapsedMs: 7000,
    });
    const res = await call();
    expect(res.status).toBe(200);
    const body = insightCronResponseSchema.parse(await res.json()).data;
    expect(body.errors).toBe(0);
    expect(body.branches).toEqual([
      expect.objectContaining({ branchId: A, outcome: "done", aiCalls: 1 }),
    ]);
    expect(h.sql.listBranchPaperStates).toHaveBeenCalledWith(
      expect.anything(),
      "MATH",
    );
    const request = h.callClaude.mock.calls[0]![0];
    expect(request).toMatchObject({
      maxTokens: 4096,
      timeoutMs: 60_000,
      effort: "low",
      jsonSchema: TREND_INSIGHT_JSON_SCHEMA,
    });
    expect(request.model).toBeUndefined(); // 기본 = Sonnet 5.5
    expect(request.prompt).toContain("- 범위: 한빛중 중1 시험지 1장");
    // 칸마다 저장(전체 · 학년 · 학교 · 학교×학년) + 학교별 줄
    const saved = h.sql.upsertTrendRow.mock.calls.map((c) => c[1].id);
    expect(saved).toContain(
      insightRowId(A, "MATH", { grade: "", schoolKey: null }),
    );
    expect(saved.some((id: string) => id.startsWith(`school:${A}:`))).toBe(
      true,
    );
    expect(saved.every((id: string) => id.includes(`:${A}:`))).toBe(true);
    const [, released] = h.sql.releaseInsightBranch.mock.calls[0]!;
    expect(released).toMatchObject({
      branchId: A,
      subject: "MATH",
      mark: expect.objectContaining({ paperCount: 2 }),
      usage: expect.objectContaining({
        model: "claude-sonnet-5-5",
        calls: 1,
        inputTokens: 1060,
        outputTokens: 790,
        costNanoUsd: 10_020_000,
      }),
    });
  });

  it("🔴 «지점 없음» 묶음도 한 갈래로 돈다 — 그 시험지만 읽고 줄은 `none` 열쇠로 둔다", async () => {
    vi.stubEnv("CRON_SECRET", SECRET);
    h.tables.paper.push(
      paper({ id: "pN", branchId: null, teacherId: users.admin }),
    );
    h.tables.analysis.push(analysisRow("aN", "pN", 4));
    h.sql.listBranchPaperStates.mockImplementation(
      async (_db: unknown, subject: string) =>
        subject === "MATH"
          ? [{ branchId: "none", paperCount: 1, lastPaperUpdatedAt: t0 }]
          : [],
    );
    h.callClaude.mockResolvedValue({
      text: JSON.stringify(GOOD),
      model: "claude-sonnet-5-5",
      stopReason: "end_turn",
      usage: USAGE,
      costNanoUsd: 10_020_000,
      elapsedMs: 7000,
    });
    const body = insightCronResponseSchema.parse(
      await (await call()).json(),
    ).data;
    expect(body.branches).toEqual([
      expect.objectContaining({ branchId: "none", outcome: "done" }),
    ]);
    expect(h.sql.claimInsightBranch).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ branchId: "none" }),
    );
    const saved = h.sql.upsertTrendRow.mock.calls.map((c) => c[1]);
    expect(saved.length).toBeGreaterThan(0);
    expect(saved.every((row) => row.branchId === "none")).toBe(true);
    expect(
      saved.every((row) => (row.id as string).includes(":none:MATH")),
    ).toBe(true);
    // 학교별 집계가 읽은 시험지는 «지점 없음» 것 하나 — 지점 시험지가 섞이지 않는다
    const school = saved.find((row) =>
      (row.id as string).startsWith("school:"),
    );
    expect(school?.sampleSize).toBe(1);
  });

  it("AI 가 실패하면 규칙 기반 글로 저장하고, 실패한 호출의 토큰도 센다", async () => {
    vi.stubEnv("CRON_SECRET", SECRET);
    h.callClaude.mockRejectedValue(
      new ExamClaudeError("claude-timeout", {
        usage: USAGE,
        costNanoUsd: 10_020_000,
      }),
    );
    const body = insightCronResponseSchema.parse(
      await (await call()).json(),
    ).data;
    expect(body.branches[0]).toMatchObject({ outcome: "done" });
    expect(body.branches[0]!.ruleFallbacks).toBeGreaterThan(0);
    const [, released] = h.sql.releaseInsightBranch.mock.calls[0]!;
    expect(released.usage).toMatchObject({ calls: 1, inputTokens: 1060 });
    expect(released.mark.retry).toBe(true);
  });
});

describe("🔴 영어 학교 경향(오늘 영어 «기출분석» 5단계) — 영어 주소 · 영어 시험지만", () => {
  beforeEach(() => {
    h.tables.analysis.push({
      ...analysisRow("aEng", "pEng", 3),
      questions: [
        { question_number: 1, difficulty: "3", question_type: "Grammar" },
        { question_number: 2, difficulty: "4", question_type: "어휘" },
        { question_number: 3, difficulty: "2", question_type: "reading" },
      ],
    });
  });

  it("영어 대시보드는 영어 시험지만 · 영어 유형으로 센다 — 수학 주소는 영어를 섞지 않는다", async () => {
    const d = await dashboardOf(
      await enTrends.GET(
        get("/api/exam-analysis/english/trends?mode=dashboard"),
      ),
    );
    expect(d.stats).toMatchObject({ totalExams: 1, totalQuestions: 3 });
    expect(
      d.distributions.questionType.map((t) => t.questionType).sort(),
    ).toEqual(["grammar", "reading", "vocabulary"]);
    const math = await dashboardOf(
      await trends.GET(get("/api/exam-analysis/trends?mode=dashboard")),
    );
    expect(math.stats.totalQuestions).toBe(2);
    expect(
      math.distributions.questionType.some((t) => t.questionType === "grammar"),
    ).toBe(false);
  });

  it("학교별 목록 · 인사이트 칸 · 지점 목록은 ENGLISH 로 묻는다", async () => {
    await enTrends.GET(get("/api/exam-analysis/english/trends"));
    expect(h.sql.listSchoolTrendRows).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ branchId: A, subject: "ENGLISH" }),
    );
    await enInsights.GET(get("/api/exam-analysis/english/trends/insights"));
    expect(h.sql.loadInsightRow).toHaveBeenCalledWith(
      expect.anything(),
      insightRowId(A, "ENGLISH", { grade: "", schoolKey: null }),
    );
    h.account = who("admin");
    await enBranches.GET(get("/api/exam-analysis/english/trends/branches"));
    expect(h.sql.listAnalyzedBranches).toHaveBeenCalledWith(
      expect.anything(),
      "ENGLISH",
    );
  });

  it("닫혀 있으면(열기 전) 원장 · 강사는 404 — 영어 세 라우트도", async () => {
    h.open = false;
    h.account = who("owner");
    for (const res of [
      await enTrends.GET(get("/api/exam-analysis/english/trends")),
      await enInsights.GET(get("/api/exam-analysis/english/trends/insights")),
      await enBranches.GET(get("/api/exam-analysis/english/trends/branches")),
    ])
      expect(res.status).toBe(404);
  });

  describe("cron — 영어 갈래", () => {
    const SECRET = "cron-secret-for-test";
    const call = () =>
      cron.GET(
        get("/api/exam-analysis/trends/insights/cron", {
          authorization: `Bearer ${SECRET}`,
        }),
      );
    beforeEach(() => {
      vi.stubEnv("CRON_SECRET", SECRET);
      h.sql.listBranchPaperStates.mockImplementation(
        async (_db: unknown, subject: string) =>
          subject === "ENGLISH"
            ? [{ branchId: A, paperCount: 1, lastPaperUpdatedAt: t0 }]
            : [],
      );
      h.sql.loadInsightMarks.mockResolvedValue(new Map());
      h.sql.claimInsightBranch.mockResolvedValue(true);
      h.sql.releaseInsightBranch.mockResolvedValue(undefined);
      h.sql.loadInsightRows.mockResolvedValue([]);
      h.sql.loadSchoolRowIds.mockResolvedValue([]);
      h.sql.upsertTrendRow.mockResolvedValue(undefined);
      h.sql.removeTrendRows.mockResolvedValue(undefined);
    });

    it("🔴 기본은 AI 를 부르지 않는다 — 규칙 기반 글 · 영어 학교별 줄만 저장 · 표시 줄은 «AI 없음» 판", async () => {
      const body = insightCronResponseSchema.parse(
        await (await call()).json(),
      ).data;
      expect(h.callClaude).not.toHaveBeenCalled();
      expect(body.branches).toEqual([
        expect.objectContaining({
          branchId: A,
          subject: "ENGLISH",
          outcome: "done",
          aiCalls: 0,
        }),
      ]);
      const saved = h.sql.upsertTrendRow.mock.calls.map((c) => c[1]);
      expect(saved.length).toBeGreaterThan(0);
      expect(saved.every((row) => row.subject === "ENGLISH")).toBe(true);
      const school = saved.find((row) =>
        (row.id as string).startsWith("school:"),
      );
      expect(Object.keys(school.trendData.type_distribution).sort()).toEqual([
        "grammar",
        "reading",
        "vocabulary",
      ]);
      const [, released] = h.sql.releaseInsightBranch.mock.calls[0]!;
      expect(released).toMatchObject({
        subject: "ENGLISH",
        usage: null,
        mark: expect.objectContaining({ version: "1:rule", retry: false }),
      });
    });

    it("EXAM_ANALYSIS_ENGLISH_INSIGHT_AI=on 이면 영어도 공용 Claude 전송 · 영어 지시문", async () => {
      vi.stubEnv("EXAM_ANALYSIS_ENGLISH_INSIGHT_AI", "on");
      h.callClaude.mockResolvedValue({
        text: JSON.stringify(GOOD),
        model: "claude-sonnet-5-5",
        stopReason: "end_turn",
        usage: USAGE,
        costNanoUsd: 10_020_000,
        elapsedMs: 7000,
      });
      const body = insightCronResponseSchema.parse(
        await (await call()).json(),
      ).data;
      expect(body.branches[0]).toMatchObject({
        subject: "ENGLISH",
        aiCalls: 1,
      });
      expect(h.callClaude.mock.calls[0]![0].prompt).toContain(
        "한국 영어 시험 분석 전문가",
      );
      const [, released] = h.sql.releaseInsightBranch.mock.calls[0]!;
      expect(released.mark.version).toBe("1");
    });
  });
});

describe("올리기 — 같은 파일을 두 번 올리면 같은 해시 · 같은 시험 한 장", () => {
  it("바탕의 올리기 라우트가 적는 exam_scope.fileSha256 을 학교 경향이 그대로 읽는다(두 벌 없음)", async () => {
    h.tables.paper = [];
    h.tables.analysis = [];
    const bytes = new TextEncoder().encode("%PDF-1.7\n같은 시험지");
    h.storage.read.mockImplementation(async (key: string) => ({
      key,
      bytes,
      mime: "application/pdf",
      sha256: createHash("sha256").update(bytes).digest("hex"),
    }));
    const key = (n: number) =>
      `exam-analysis/${A}/${n}1111111-1111-4111-8111-111111111111.pdf`;
    // 메타(연도 · 학기 · 시험 종류)가 없어 메타 열쇠로는 못 합친다 — 해시로만 이어진다
    for (const [n, schoolName] of [
      [1, "한빛중"],
      [2, "한빛 중학교"],
    ] as const) {
      const res = await list.POST(
        post("/api/exam-analysis", {
          title: `t${n}`,
          grade: "중1",
          schoolName,
          fileKeys: [key(n)],
        }),
      );
      expect(res.status).toBe(201);
    }
    const [a, b] = h.tables.paper;
    expect((a!.examScope as { fileSha256: string[] }).fileSha256).toEqual(
      (b!.examScope as { fileSha256: string[] }).fileSha256,
    );
    // 분석이 끝났다고 치고 학교 경향이 읽는 꼴로
    for (const [i, p] of h.tables.paper.entries()) {
      p.status = "COMPLETED";
      p.createdAt = new Date(t0.getTime() + i * 1000);
      h.tables.analysis.push(analysisRow(`a${i}`, String(p.id), 2));
    }
    const papers = await loadTrendPapers(A);
    expect(papers[0]!.fileHashes).toHaveLength(1);
    const { representatives, duplicateOf } = dedupeExams(papers);
    expect(representatives).toHaveLength(1);
    expect(Object.keys(duplicateOf)).toHaveLength(1);
  });
});
