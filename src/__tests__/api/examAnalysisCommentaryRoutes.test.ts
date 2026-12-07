// 메모리 DB · 가짜 Claude · 가짜 그림 렌더 · 가짜 공개 버킷 — 운영 · 공유 DB 와 유료 API 에 닿지 않는다.
/**
 * 총평 · 블로그 · 그림 라우트 아홉(`/api/exam-analysis/[id]/…`, ea-commentary).
 * 지키는 것:
 * - 범위 — 같은 지점만 · 다른 지점은 404 · 영어 시험지는 이 메뉴에 없다(404).
 * - AI 는 바탕 전송(callClaude) 하나 · 든 토큰은 분석 행 `summary.usage` 에 더한다.
 * - 실패 문구에 AI 응답 원문을 싣지 않는다.
 * - 🔴 공개 그림 둘은 로그인 없이 PNG 만 · 없는 것은 모두 같은 404(본문 없음) · 다시 그리기는 로그인한 같은 지점만.
 * - 템플릿 PUT 의 `saveAsTenantDefault: true` 만 400.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AccountAccess } from "@/contracts/accountAccess.contract";
import { ALL_WORKSPACE_MENUS } from "@/contracts/accountAccess.contract";
import { createFakeDb, type FakeTables } from "../helpers/examAnalysisFakeDb";
import {
  FIXTURE_QUESTIONS,
  FIXTURE_SUMMARY,
} from "../helpers/examAnalysisFixture";

vi.mock("server-only", () => ({}));
const h = vi.hoisted(() => ({
  account: null as AccountAccess | null,
  tables: null as unknown as FakeTables,
  db: null as unknown as ReturnType<typeof createFakeDb>,
  callClaude: vi.fn(),
  charts: vi.fn(),
  section: vi.fn(),
  upload: vi.fn(),
  bucketReady: true,
}));
vi.mock("@/contracts/accountAccess.contract", async (load) => ({
  ...(await load<typeof import("@/contracts/accountAccess.contract")>()),
  EXAM_ANALYSIS_OPEN: true,
}));
vi.mock("@/lib/accountAccess", () => ({
  authorizeAccount: vi.fn(async () =>
    h.account
      ? { account: h.account, response: null }
      : {
          account: null,
          response: Response.json(
            {
              error: { code: "UNAUTHORIZED", message: "로그인이 필요합니다." },
            },
            { status: 401 },
          ),
        },
  ),
}));
vi.mock("@/lib/db", () => ({
  get db() {
    return h.db;
  },
}));
vi.mock("@/lib/errorLog/record", () => ({
  recordErrorLog: vi.fn(async () => {}),
}));
vi.mock("@/lib/exam-analysis/claudeTransport", async (load) => ({
  ...(await load<typeof import("@/lib/exam-analysis/claudeTransport")>()),
  callClaude: h.callClaude,
}));
vi.mock("@/lib/exam-analysis/chart-image-generator", async (load) => ({
  ...(await load<typeof import("@/lib/exam-analysis/chart-image-generator")>()),
  generateAllChartImages: h.charts,
}));
vi.mock("@/lib/exam-analysis/section-image-generator", async (load) => ({
  ...(await load<
    typeof import("@/lib/exam-analysis/section-image-generator")
  >()),
  renderSectionImage: h.section,
}));
vi.mock("@/lib/exam-analysis/public-bucket.server", () => ({
  sectionImageBucket: () => (h.bucketReady ? { upload: h.upload } : null),
}));

import * as extended from "@/app/api/exam-analysis/[id]/analyze-extended/route";
import * as metadata from "@/app/api/exam-analysis/[id]/generate-metadata/route";
import * as v4 from "@/app/api/exam-analysis/[id]/generate-v4/route";
import * as article from "@/app/api/exam-analysis/[id]/generate-article/route";
import * as copy from "@/app/api/exam-analysis/[id]/article-copy/route";
import * as template from "@/app/api/exam-analysis/[id]/template/route";
import * as chart from "@/app/api/exam-analysis/[id]/chart/[type]/route";
import * as sectionImage from "@/app/api/exam-analysis/[id]/section-image/[section]/route";
import * as upload from "@/app/api/exam-analysis/[id]/upload-section-image/route";
import { CHART_VERSION } from "@/lib/exam-analysis/chart-image-generator";
import { ExamClaudeError } from "@/lib/exam-analysis/claudeTransport";
import { DEFAULT_TEMPLATE } from "@/lib/exam-analysis/blocks/default-template";
import { SECTION_IMAGE_VERSION } from "@/lib/exam-analysis/section-blocks";

const A = "a0000000-0000-4000-8000-00000000000a";
const B = "b0000000-0000-4000-8000-00000000000b";
const TEACHER = "20000000-0000-4000-8000-000000000002";
const OTHER = "30000000-0000-4000-8000-000000000003";
/** 공개 그림 라우트는 cuid 꼴만 받는다 */
const PA = "caaaaaaaaaaaaaaaaaaaaaaa1";
const PB = "cbbbbbbbbbbbbbbbbbbbbbbb1";
const PENG = "ceeeeeeeeeeeeeeeeeeeeeee1";
const PNEW = "cnnnnnnnnnnnnnnnnnnnnnnn1";
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 7, 7]);

function who(kind: "teacher" | "other"): AccountAccess {
  return {
    id: kind === "teacher" ? TEACHER : OTHER,
    name: kind,
    email: `${kind}@example.test`,
    role: "director",
    isAdmin: false,
    isSuperAdmin: false,
    branchId: kind === "teacher" ? A : B,
    branchRole: "teacher",
    approvalStatus: "approved",
    menus: [...ALL_WORKSPACE_MENUS],
  };
}
const t0 = new Date("2026-12-01T00:00:00Z");
const paper = (over: Record<string, unknown>) => ({
  branchId: A,
  teacherId: TEACHER,
  studentId: null,
  title: "2학기 중간",
  subject: "MATH",
  grade: "중2",
  category: "MIDTERM",
  unit: null,
  examScope: { examYear: 2026, examSemester: 2, examCategory: "MIDTERM" },
  examStats: null,
  schoolName: null,
  schoolId: null,
  examType: "blank",
  fileUrls: "",
  fileType: "pdf",
  status: "COMPLETED",
  analysisStep: 4,
  errorMessage: null,
  createdAt: t0,
  updatedAt: t0,
  ...over,
});
const BASIC_USAGE = {
  model: "claude-sonnet-5-5",
  calls: 1,
  inputTokens: 1000,
  outputTokens: 500,
  cacheReadInputTokens: 0,
  cacheCreationInputTokens: 0,
  costNanoUsd: 7_000_000,
  costUsd: 0.007,
};
const analysisRow = (id: string, examPaperId: string) => ({
  id,
  examPaperId,
  questions: FIXTURE_QUESTIONS,
  summary: { ...FIXTURE_SUMMARY, usage: BASIC_USAGE },
  modelVersion: "claude-sonnet-5-5 / prompt v1.6.0+nr1",
  totalQuestions: FIXTURE_QUESTIONS.length,
  totalPoints: 100,
  analyzedAt: t0,
  analyzedBy: TEACHER,
  createdAt: t0,
});
const ext = (
  analysisId: string,
  agentType: string,
  result: unknown,
  errorMessage: string | null = null,
) => ({
  id: `e-${analysisId}-${agentType}`,
  analysisId,
  agentType,
  result,
  errorMessage,
  createdAt: t0,
});

const reply = (text: string, onText?: (c: string) => void) => {
  onText?.(text);
  return {
    text,
    model: "claude-sonnet-5-5",
    stopReason: "end_turn",
    usage: {
      inputTokens: 100,
      outputTokens: 20,
      cacheReadInputTokens: 0,
      cacheCreationInputTokens: 0,
    },
    costNanoUsd: 400_000,
    elapsedMs: 1,
  };
};
const req = (method: string, path: string, body?: unknown) =>
  new Request(`http://localhost${path}`, {
    method,
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
const ctx = <T extends Record<string, string>>(params: T) => ({
  params: Promise.resolve(params),
});
const usageOf = (analysisId: string) =>
  (
    h.tables.analysis.find((a) => a.id === analysisId)!.summary as {
      usage: typeof BASIC_USAGE;
    }
  ).usage;
const extOf = (analysisId: string, agentType: string) =>
  h.tables.extension.find(
    (e) => e.analysisId === analysisId && e.agentType === agentType,
  );

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  vi.stubEnv("AUTH_URL", "https://app.test");
  h.tables = {
    paper: [
      paper({ id: PA }),
      paper({ id: PB, branchId: B, teacherId: OTHER }),
      paper({ id: PENG, subject: "ENGLISH" }),
      paper({ id: PNEW, status: "PENDING" }),
    ],
    analysis: [
      analysisRow("aA", PA),
      analysisRow("aB", PB),
      analysisRow("aE", PENG),
    ],
    extension: [
      ext("aA", "commentary", {
        overall_comment: "총평 첫 줄",
        blog_headline: "머리글",
        strength_areas: [],
        improvement_areas: [],
        notable_questions: [],
      }),
      ext("aB", "commentary", { overall_comment: "다른 지점" }),
    ],
    correction: [],
    school: [],
    user: [],
    branch: [{ id: A, name: "한빛수학" }],
    articleCopy: [],
  };
  h.db = createFakeDb(h.tables);
  h.account = who("teacher");
  h.callClaude.mockReset();
  h.charts.mockReset();
  h.charts.mockImplementation(async () => ({
    difficulty: PNG.toString("base64"),
    abilityRadar: PNG.toString("base64"),
    topicBar: PNG.toString("base64"),
    discrimination: PNG.toString("base64"),
  }));
  h.section.mockReset();
  h.section.mockImplementation(async () => PNG);
  h.upload.mockReset();
  h.upload.mockImplementation(
    async (id: string, section: string) =>
      `https://x.supabase.co/storage/v1/object/public/exam-analysis-public/naver-sections/${id}/${section}.png?t=10`,
  );
  h.bucketReady = true;
});
afterEach(() => vi.unstubAllEnvs());

describe("범위 — 같은 지점만 · 다른 지점 · 영어는 404 · 로그인 없으면 401", () => {
  const routes = [
    [
      "analyze-extended",
      () =>
        extended.POST(
          req("POST", "/x", { agents: ["weakness"] }),
          ctx({ id: PB }),
        ),
    ],
    [
      "generate-metadata",
      () => metadata.POST(req("POST", "/x"), ctx({ id: PB })),
    ],
    ["generate-v4", () => v4.POST(req("POST", "/x", {}), ctx({ id: PB }))],
    [
      "generate-article POST",
      () => article.POST(req("POST", "/x", {}), ctx({ id: PB })),
    ],
    [
      "generate-article GET",
      () => article.GET(req("GET", "/x"), ctx({ id: PB })),
    ],
    [
      "generate-article PUT",
      () => article.PUT(req("PUT", "/x", { title: "t" }), ctx({ id: PB })),
    ],
    ["article-copy", () => copy.POST(req("POST", "/x"), ctx({ id: PB }))],
    ["template GET", () => template.GET(req("GET", "/x"), ctx({ id: PB }))],
    [
      "template PUT",
      () =>
        template.PUT(
          req("PUT", "/x", { config: DEFAULT_TEMPLATE }),
          ctx({ id: PB }),
        ),
    ],
    [
      "upload-section-image",
      () =>
        upload.POST(
          req("POST", "/x", {
            section: "intro",
            dataUrl: `data:image/png;base64,${PNG.toString("base64")}`,
          }),
          ctx({ id: PB }),
        ),
    ],
  ] as const;

  it.each(routes)(
    "%s — 다른 지점 시험지는 404 · AI 를 부르지 않는다",
    async (_n, call) => {
      const res = await call();
      expect(res.status).toBe(404);
      expect(h.callClaude).not.toHaveBeenCalled();
      expect(h.upload).not.toHaveBeenCalled();
    },
  );

  it.each(routes)("%s — 로그인 없으면 401", async (_n, call) => {
    h.account = null;
    expect((await call()).status).toBe(401);
  });

  it("영어 시험지는 이 메뉴에 없다(404)", async () => {
    const res = await extended.POST(
      req("POST", "/x", { agents: ["weakness"] }),
      ctx({ id: PENG }),
    );
    expect(res.status).toBe(404);
  });
});

describe("analyze-extended", () => {
  it("에이전트를 고르지 않으면 400 · 분석 전이면 400 · 키가 없으면 503", async () => {
    expect(
      (await extended.POST(req("POST", "/x", { agents: [] }), ctx({ id: PA })))
        .status,
    ).toBe(400);
    expect(
      (
        await extended.POST(
          req("POST", "/x", { agents: ["weakness"] }),
          ctx({ id: PNEW }),
        )
      ).status,
    ).toBe(400);
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(
      (
        await extended.POST(
          req("POST", "/x", { agents: ["weakness"] }),
          ctx({ id: PA }),
        )
      ).status,
    ).toBe(503);
    expect(h.callClaude).not.toHaveBeenCalled();
  });

  it("구조화 출력 스키마를 실어 부르고, 결과를 저장하고, 든 토큰을 summary.usage 에 더한다", async () => {
    h.callClaude.mockImplementation(
      async (r: { onText?: (c: string) => void }) =>
        reply(
          JSON.stringify({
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
            topic_weaknesses: [],
            mistake_patterns: [],
            cognitive_assessment: {
              knowledge: { achieved: 80 },
              comprehension: { achieved: 70 },
              application: { achieved: 60 },
              analysis: { achieved: 50 },
            },
          }),
          r.onText,
        ),
    );
    const res = await extended.POST(
      req("POST", "/x", { agents: ["weakness"] }),
      ctx({ id: PA }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data[0]).toMatchObject({
      agentType: "weakness",
      status: "completed",
    });
    const sent = h.callClaude.mock.calls[0]![0] as Record<string, unknown>;
    expect(sent.jsonSchema).toMatchObject({
      type: "object",
      additionalProperties: false,
    });
    expect(sent.effort).toBe("low");
    expect(sent).not.toHaveProperty("temperature");
    expect(extOf("aA", "weakness")).toMatchObject({
      errorMessage: null,
      lastRunBy: TEACHER,
    });
    expect(usageOf("aA")).toMatchObject({
      calls: 2,
      inputTokens: 1100,
      outputTokens: 520,
      costNanoUsd: 7_400_000,
    });
  });

  it("총평이 AI 응답 원문을 담은 사유로 실패해도 그 원문은 저장 · 응답에 없다", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    h.callClaude.mockImplementation(
      async (r: { onText?: (c: string) => void }) =>
        reply("비밀 원문 {깨진", r.onText),
    );
    const res = await extended.POST(
      req("POST", "/x", { agents: ["commentary"], forceRegenerate: true }),
      ctx({ id: PA }),
    );
    spy.mockRestore();
    warn.mockRestore();
    expect(JSON.stringify(await res.json())).not.toContain("비밀");
    expect(String(extOf("aA", "commentary")!.errorMessage)).not.toContain(
      "비밀",
    );
  });
});

describe("generate-metadata · generate-v4", () => {
  it("메타가 준비돼 있으면 부르지 않는다 · 없으면 만들어 저장한다", async () => {
    h.tables.extension.push(ext("aA", "metadata", { isReady: true }));
    const cached = await metadata.POST(req("POST", "/x"), ctx({ id: PA }));
    expect((await cached.json()).data).toEqual({
      isReady: true,
      _cached: true,
    });
    expect(h.callClaude).not.toHaveBeenCalled();

    h.tables.extension = h.tables.extension.filter(
      (e) => e.agentType !== "metadata",
    );
    h.callClaude.mockImplementation(
      async (r: { onText?: (c: string) => void }) =>
        reply(
          JSON.stringify({
            overall_comment: "메타 총평",
            strength_areas: [],
            improvement_areas: [],
            notable_questions: [],
          }),
          r.onText,
        ),
    );
    const res = await metadata.POST(req("POST", "/x"), ctx({ id: PA }));
    expect(res.status).toBe(200);
    expect(extOf("aA", "metadata")!.result).toMatchObject({ isReady: true });
    expect(usageOf("aA").calls).toBe(2);
  });

  it("메타 실패는 500 · 저장된 사유는 사용자 문구", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    h.callClaude.mockRejectedValue(
      new ExamClaudeError("claude-http-failed", { status: 529 }),
    );
    const res = await metadata.POST(req("POST", "/x"), ctx({ id: PA }));
    spy.mockRestore();
    expect(res.status).toBe(500);
    const row = extOf("aA", "metadata")!;
    expect(row.result).toEqual({ isReady: false });
    expect(String(row.errorMessage)).not.toMatch(/claude|529|http/i);
  });

  it("V4 는 기존 총평에 머지 · 학원 이름은 시험지의 지점 · 이미 있으면 force 없이 부르지 않는다", async () => {
    h.callClaude.mockImplementation(
      async (r: { onText?: (c: string) => void }) =>
        reply(
          JSON.stringify({
            v4_exam_overview: { title: "개요" },
            v4_academy_strategy: { headline: "h" },
          }),
          r.onText,
        ),
    );
    const res = await v4.POST(req("POST", "/x", {}), ctx({ id: PA }));
    expect(res.status).toBe(200);
    const saved = extOf("aA", "commentary")!.result as Record<string, unknown>;
    expect(saved.overall_comment).toBe("총평 첫 줄");
    expect(saved.v4_exam_overview).toBeTruthy();
    expect(saved._v4_meta).toBeTruthy();
    expect(
      String((h.callClaude.mock.calls[0]![0] as { prompt: string }).prompt),
    ).toContain("한빛수학");
    h.callClaude.mockClear();
    const again = await v4.POST(req("POST", "/x", {}), ctx({ id: PA }));
    expect((await again.json()).data._cached).toBe(true);
    expect(h.callClaude).not.toHaveBeenCalled();
  });

  it("V4 실패 문구에 AI 응답 원문이 없다", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    h.callClaude.mockImplementation(
      async (r: { onText?: (c: string) => void }) =>
        reply("비밀 원문만 있고 괄호 없음", r.onText),
    );
    const res = await v4.POST(
      req("POST", "/x", { force: true }),
      ctx({ id: PA }),
    );
    spy.mockRestore();
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("비밀");
  });
});

describe("generate-article", () => {
  const ARTICLE = JSON.stringify({
    title: "중2 수학 시험 분석",
    content: "<h2>도입</h2><p>{{CHART:difficulty}}</p>",
    tags: ["중2수학"],
    metaDescription: "요약",
  });
  const events = async (res: Response) =>
    (await res.text())
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l) as Record<string, unknown>);

  it("총평이 없거나 실패해 {} 로 남았으면 400 · AI 를 부르지 않는다", async () => {
    h.tables.extension = h.tables.extension.filter(
      (e) => e.analysisId !== "aA",
    );
    expect(
      (await article.POST(req("POST", "/x", {}), ctx({ id: PA }))).status,
    ).toBe(400);
    h.tables.extension.push(
      ext(
        "aA",
        "commentary",
        {},
        "AI 분석에 실패했습니다. 다시 시도해 주세요.",
      ),
    );
    expect(
      (await article.POST(req("POST", "/x", {}), ctx({ id: PA }))).status,
    ).toBe(400);
    expect(h.callClaude).not.toHaveBeenCalled();
  });

  it("NDJSON 차례 그대로 · 글 속 차트는 공개 주소 · 저장한 글을 GET 이 돌려준다(차트 PNG 캐시는 빼고)", async () => {
    h.callClaude.mockImplementation(
      async (r: { onText?: (c: string) => void }) => {
        for (let i = 0; i < ARTICLE.length; i += 50)
          r.onText?.(ARTICLE.slice(i, i + 50));
        return reply(ARTICLE);
      },
    );
    const res = await article.POST(
      req("POST", "/x", { academyName: " 한빛 " }),
      ctx({ id: PA }),
    );
    expect(res.headers.get("content-type")).toBe("application/x-ndjson");
    const list = await events(res);
    const kinds = list.map((e) =>
      e.type === "progress" ? `progress${e.step}` : e.type,
    );
    expect(kinds.slice(0, 5)).toEqual([
      "progress1",
      "progress1",
      "chart-urls",
      "progress2",
      "blueprint-info",
    ]);
    expect(kinds.slice(-2)).toEqual(["progress3", "result"]);
    expect(kinds.filter((k) => k === "stream").length).toBeGreaterThan(0);
    const result = list.at(-1)!;
    expect(String(result.content)).toContain(
      `https://app.test/api/exam-analysis/${PA}/chart/difficulty?v=v2`,
    );
    expect(result.chartVersion).toBe(CHART_VERSION);
    expect(usageOf("aA").calls).toBe(2);

    const got = await (
      await article.GET(req("GET", "/x"), ctx({ id: PA }))
    ).json();
    expect(got.data.title).toBe("중2 수학 시험 분석");
    expect(got.data).not.toHaveProperty("chartImages");

    const put = await article.PUT(
      req("PUT", "/x", { title: "고친 제목" }),
      ctx({ id: PA }),
    );
    expect(put.status).toBe(200);
    const saved = extOf("aA", "blog-article")!.result as Record<
      string,
      unknown
    >;
    expect(saved.title).toBe("고친 제목");
    expect(saved.chartImages).toBeTruthy();
  });

  it("실패는 error 한 줄 — 원문 없음", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    h.callClaude.mockImplementation(
      async (r: { onText?: (c: string) => void }) =>
        reply("비밀 원문", r.onText),
    );
    const list = await events(
      await article.POST(req("POST", "/x", {}), ctx({ id: PA })),
    );
    spy.mockRestore();
    warn.mockRestore();
    expect(list.at(-1)!.type).toBe("error");
    expect(JSON.stringify(list.at(-1))).not.toContain("비밀");
  });

  it("저장된 글이 없으면 PUT 404 · 고칠 본문이 JSON 이 아니면 400", async () => {
    expect(
      (await article.PUT(req("PUT", "/x", { title: "t" }), ctx({ id: PA })))
        .status,
    ).toBe(404);
    const bad = new Request("http://localhost/x", {
      method: "PUT",
      body: "not json",
    });
    expect((await article.PUT(bad, ctx({ id: PA }))).status).toBe(400);
  });
});

describe("article-copy · template", () => {
  it("복사 기록 한 줄(누가 · 어느 시험지)", async () => {
    expect((await copy.POST(req("POST", "/x"), ctx({ id: PA }))).status).toBe(
      200,
    );
    expect(h.tables.articleCopy).toEqual([
      expect.objectContaining({ examPaperId: PA, userId: TEACHER }),
    ]);
  });

  it("템플릿 — 없으면 코드 기본 · 저장하면 분석본 · saveAsTenantDefault: 없음 · false 통과, true 400", async () => {
    const first = await (
      await template.GET(req("GET", "/x"), ctx({ id: PA }))
    ).json();
    expect(first.data).toEqual({ config: DEFAULT_TEMPLATE, source: "default" });
    const cfg = { ...DEFAULT_TEMPLATE, themeId: "nyt" };
    expect(
      (await template.PUT(req("PUT", "/x", { config: cfg }), ctx({ id: PA })))
        .status,
    ).toBe(200);
    expect(
      (
        await template.PUT(
          req("PUT", "/x", { config: cfg, saveAsTenantDefault: false }),
          ctx({ id: PA }),
        )
      ).status,
    ).toBe(200);
    const denied = await template.PUT(
      req("PUT", "/x", { config: cfg, saveAsTenantDefault: true }),
      ctx({ id: PA }),
    );
    expect(denied.status).toBe(400);
    expect((await denied.json()).error.message).toBe(
      "지점 기본 템플릿 저장은 지원하지 않습니다",
    );
    const after = await (
      await template.GET(req("GET", "/x"), ctx({ id: PA }))
    ).json();
    expect(after.data.source).toBe("analysis");
  });
});

describe("🔴 공개 그림 — 로그인 없이 PNG 만", () => {
  beforeEach(() => {
    h.account = null;
  });
  const empty404 = async (res: Response) => {
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("");
    expect(res.headers.get("content-type")).toBeNull();
  };

  it("차트 — 로그인 없이 PNG · 처음 한 번만 그리고 판과 함께 둔다", async () => {
    const res = await chart.GET(
      req("GET", "/x"),
      ctx({ id: PA, type: "difficulty" }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(Buffer.from(await res.arrayBuffer()).equals(PNG)).toBe(true);
    expect(extOf("aA", "blog-article")!.result).toMatchObject({
      chartVersion: CHART_VERSION,
    });
    await chart.GET(req("GET", "/x"), ctx({ id: PA, type: "topic-bar" }));
    expect(h.charts).toHaveBeenCalledTimes(1);
  });

  it("다른 지점 시험지도 같은 PNG 를 준다(주소를 아는 사람이 보는 것이 쓰임새)", async () => {
    expect(
      (await chart.GET(req("GET", "/x"), ctx({ id: PB, type: "difficulty" })))
        .status,
    ).toBe(200);
  });

  it.each([
    ["모르는 차트", { id: PA, type: "constructor" }],
    ["cuid 가 아닌 id", { id: "pA", type: "difficulty" }],
    ["없는 시험지", { id: "czzzzzzzzzzzzzzzzzzzzzzz1", type: "difficulty" }],
    ["영어 시험지", { id: PENG, type: "difficulty" }],
    ["분석 전 시험지", { id: PNEW, type: "difficulty" }],
  ])("%s — 같은 404 · 본문 없음 · 그리지 않는다", async (_n, params) => {
    await empty404(await chart.GET(req("GET", "/x"), ctx(params)));
    expect(h.charts).not.toHaveBeenCalled();
  });

  it("다시 그리기(?regen=1)는 로그인한 같은 지점 사람만 — 그 밖은 조용히 저장본", async () => {
    await chart.GET(req("GET", "/x"), ctx({ id: PA, type: "difficulty" }));
    await chart.GET(
      req("GET", "/x?regen=1"),
      ctx({ id: PA, type: "difficulty" }),
    );
    h.account = who("other");
    await chart.GET(
      req("GET", "/x?regen=1"),
      ctx({ id: PA, type: "difficulty" }),
    );
    expect(h.charts).toHaveBeenCalledTimes(1);
    h.account = who("teacher");
    await chart.GET(
      req("GET", "/x?regen=1"),
      ctx({ id: PA, type: "difficulty" }),
    );
    expect(h.charts).toHaveBeenCalledTimes(2);
  });

  it("옛 판 캐시는 버리고 다시 그린다", async () => {
    h.tables.extension.push(
      ext("aA", "blog-article", {
        title: "글",
        chartImages: { difficulty: "QQ==" },
        chartVersion: "v1",
      }),
    );
    await chart.GET(req("GET", "/x"), ctx({ id: PA, type: "difficulty" }));
    expect(h.charts).toHaveBeenCalledTimes(1);
    expect(extOf("aA", "blog-article")!.result).toMatchObject({
      title: "글",
      chartVersion: CHART_VERSION,
    });
  });

  it("섹션 — 로그인 없이 PNG · 판과 함께 둔다 · 모르는 섹션 · 없는 시험지는 같은 404", async () => {
    const res = await sectionImage.GET(
      req("GET", "/x"),
      ctx({ id: PA, section: "intro" }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("x-section-version")).toBe(SECTION_IMAGE_VERSION);
    expect(extOf("aA", "section-images")!.result).toMatchObject({
      version: SECTION_IMAGE_VERSION,
    });
    const [, commentary, meta, kpi] = h.section.mock.calls[0]!;
    expect(commentary).toMatchObject({ blog_headline: "머리글" });
    expect(meta).toMatchObject({
      grade: "중2",
      totalQuestions: FIXTURE_QUESTIONS.length,
    });
    expect(kpi).toMatchObject({ essayCount: 2 });
    await sectionImage.GET(req("GET", "/x"), ctx({ id: PA, section: "intro" }));
    expect(h.section).toHaveBeenCalledTimes(1);
    await empty404(
      await sectionImage.GET(
        req("GET", "/x"),
        ctx({ id: PA, section: "outro" }),
      ),
    );
    await empty404(
      await sectionImage.GET(
        req("GET", "/x"),
        ctx({ id: PENG, section: "intro" }),
      ),
    );
    await empty404(
      await sectionImage.GET(
        req("GET", "/x"),
        ctx({ id: "pA", section: "intro" }),
      ),
    );
  });

  it("그림 생성 실패는 500 · 본문 없음(원인은 로그에만)", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    h.charts.mockRejectedValue(new Error("resvg 내부 오류 /src/lib"));
    const res = await chart.GET(
      req("GET", "/x"),
      ctx({ id: PA, type: "difficulty" }),
    );
    spy.mockRestore();
    expect(res.status).toBe(500);
    expect(await res.text()).toBe("");
  });
});

describe("upload-section-image", () => {
  const dataUrl = (b: Buffer) =>
    `data:image/png;base64,${b.toString("base64")}`;

  it("PNG 를 공개 버킷의 naver-sections/{id}/{섹션}.png 로 · 공개 주소를 돌려준다", async () => {
    const res = await upload.POST(
      req("POST", "/x", { section: "../intro", dataUrl: dataUrl(PNG) }),
      ctx({ id: PA }),
    );
    expect(res.status).toBe(200);
    expect(h.upload).toHaveBeenCalledWith(PA, "intro", expect.any(Buffer));
    expect((await res.json()).data.url).toContain(
      `naver-sections/${PA}/intro.png`,
    );
  });

  it("PNG 가 아니거나 섹션이 비면 400 · 저장소가 없으면 503 · 올리기 실패는 502", async () => {
    const html = Buffer.from("<script>");
    expect(
      (
        await upload.POST(
          req("POST", "/x", { section: "intro", dataUrl: dataUrl(html) }),
          ctx({ id: PA }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await upload.POST(
          req("POST", "/x", { section: "", dataUrl: dataUrl(PNG) }),
          ctx({ id: PA }),
        )
      ).status,
    ).toBe(400);
    h.bucketReady = false;
    expect(
      (
        await upload.POST(
          req("POST", "/x", { section: "intro", dataUrl: dataUrl(PNG) }),
          ctx({ id: PA }),
        )
      ).status,
    ).toBe(503);
    h.bucketReady = true;
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    h.upload.mockRejectedValue(new Error("http-500"));
    const res = await upload.POST(
      req("POST", "/x", { section: "intro", dataUrl: dataUrl(PNG) }),
      ctx({ id: PA }),
    );
    spy.mockRestore();
    expect(res.status).toBe(502);
    expect(h.upload).toHaveBeenCalledTimes(1);
  });
});
