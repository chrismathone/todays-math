// @vitest-environment node
// 가짜 DB · 가짜 저장소 — 운영 · 공유 DB 와 유료 API 에 닿지 않는다.
/**
 * 관리 콘솔 «기출분석 관리» 라우트(`/api/admin/exam-analysis/**`)와 강사 화면의 «피드백 남기기»
 * (`POST /api/exam-analysis/feedback`).
 * 지키는 것: 관리 콘솔 라우트는 최고관리자만(관리 콘솔 관문) · 피드백 남기기는 기출분석 메뉴 관문(열기 전 404 ·
 * 다른 지점 시험지 404) · 원본 문구 · 패턴 학습은 만들기와 «처리됨»을 한 번에 · 업로드 정리는 분석 중인 것을 건너뛴다.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AccountAccess } from "@/contracts/accountAccess.contract";
import { ALL_WORKSPACE_MENUS } from "@/contracts/accountAccess.contract";

vi.mock("server-only", () => ({}));
type Fn = ReturnType<typeof vi.fn>;
type Models = Record<string, Record<string, Fn>>;
const h = vi.hoisted(() => ({
  account: null as unknown as AccountAccess,
  db: {} as Record<string, unknown>,
  storage: { remove: vi.fn(async () => {}) },
  open: true,
  authCalls: [] as unknown[][],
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
  // 실제 `authorizeAccount` 의 두 깃발(관리자 · 최고관리자)만 흉내 낸다
  authorizeAccount: vi.fn(async (...args: [Request?, boolean?, boolean?]) => {
    h.authCalls.push(args);
    const [, adminOnly, superOnly] = args;
    const fail = (message: string) => ({
      account: null,
      response: Response.json(
        { error: { code: "FORBIDDEN", message } },
        { status: 403 },
      ),
    });
    if (adminOnly && !h.account.isAdmin) return fail("관리자만");
    if (superOnly && !h.account.isSuperAdmin) return fail("최고관리자만");
    return { account: h.account, response: null };
  }),
}));
vi.mock("@/lib/db", () => ({
  db: new Proxy({}, { get: (_t, k) => Reflect.get(h.db, k) }),
}));
vi.mock("@/lib/errorLog/record", () => ({
  recordErrorLog: vi.fn(async () => {}),
}));
vi.mock("@/lib/exam-analysis/storage", async (load) => ({
  ...(await load<typeof import("@/lib/exam-analysis/storage")>()),
  examFileStorage: () => h.storage,
}));

import * as feedbackAdmin from "@/app/api/admin/exam-analysis/feedback/route";
import * as refs from "@/app/api/admin/exam-analysis/question-references/route";
import * as ref from "@/app/api/admin/exam-analysis/question-references/[refId]/route";
import * as patterns from "@/app/api/admin/exam-analysis/learned-patterns/route";
import * as pattern from "@/app/api/admin/exam-analysis/learned-patterns/[id]/route";
import * as templates from "@/app/api/admin/exam-analysis/templates/route";
import * as template from "@/app/api/admin/exam-analysis/templates/[templateId]/route";
import * as calStats from "@/app/api/admin/exam-analysis/calibration/stats/route";
import * as recompute from "@/app/api/admin/exam-analysis/calibration/recompute/route";
import * as usage from "@/app/api/admin/exam-analysis/teacher-usage/route";
import * as usageLog from "@/app/api/admin/exam-analysis/teacher-usage/[teacherId]/log/route";
import * as uploads from "@/app/api/admin/exam-analysis/exam-uploads/route";
import * as schools from "@/app/api/admin/exam-analysis/schools/route";
import * as evolution from "@/app/api/admin/exam-analysis/evolution/route";
import * as feedbackPost from "@/app/api/exam-analysis/feedback/route";

const A = "a0000000-0000-4000-8000-00000000000a";
const B = "b0000000-0000-4000-8000-00000000000b";
const ADMIN = "40000000-0000-4000-8000-000000000004";
const TEACHER = "20000000-0000-4000-8000-000000000002";
const t0 = new Date("2026-12-01T00:00:00Z");

function who(kind: "admin" | "owner" | "teacher"): AccountAccess {
  return {
    id: kind === "admin" ? ADMIN : TEACHER,
    name: kind,
    email: `${kind}@example.test`,
    role: "director",
    isAdmin: kind !== "teacher",
    isSuperAdmin: kind === "admin",
    branchId: kind === "admin" ? null : A,
    branchRole:
      kind === "owner" ? "owner" : kind === "teacher" ? "teacher" : null,
    approvalStatus: "approved",
    menus: [...ALL_WORKSPACE_MENUS],
  };
}

/** 모델마다 빈 vi.fn — 시험이 필요한 것만 채운다 */
function fakeDb(): Models & { $transaction: Fn } {
  const names = [
    "mathlabExamFeedback",
    "mathlabExamQuestionReference",
    "mathlabLearnedPattern",
    "mathlabExamPromptTemplate",
    "mathlabExamAnalysis",
    "mathlabExamAnalysisExtension",
    "mathlabArticleCopyEvent",
    "mathlabExamPaper",
    "mathlabMetadataCalibration",
    "mathlabMetadataCorrectionLog",
    "mathlabSchool",
    "user",
    "branch",
  ];
  const ops = [
    "findMany",
    "findFirst",
    "findUnique",
    "count",
    "groupBy",
    "create",
    "update",
    "updateMany",
    "upsert",
    "delete",
    "deleteMany",
  ];
  const models: Models = {};
  for (const n of names) {
    models[n] = {};
    for (const op of ops)
      models[n][op] = vi.fn(async () =>
        op === "findMany" || op === "groupBy"
          ? []
          : op === "count"
            ? 0
            : op === "deleteMany" || op === "updateMany"
              ? { count: 0 }
              : null,
      );
  }
  const $transaction = vi.fn(async (arg: unknown) =>
    Array.isArray(arg)
      ? Promise.all(arg)
      : (arg as (tx: unknown) => unknown)(models),
  );
  return Object.assign(models, { $transaction });
}
let db: ReturnType<typeof fakeDb>;

const req = (method: string, path: string, body?: unknown) =>
  new Request(`http://localhost${path}`, {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
const params = <T extends Record<string, string>>(p: T) => ({
  params: Promise.resolve(p),
});
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 응답 JSON 을 시험에서 깊이 읽는다
type Body = Record<string, any>;
async function json(res: Response) {
  return { status: res.status, body: (await res.json()) as Body };
}

beforeEach(() => {
  db = fakeDb();
  h.db = db as unknown as Record<string, unknown>;
  h.account = who("admin");
  h.open = true;
  h.authCalls = [];
  h.storage.remove.mockClear();
});

describe("관리 콘솔 라우트의 문 — 최고관리자만", () => {
  const calls: [string, () => Promise<Response>][] = [
    ["feedback GET", () => feedbackAdmin.GET(req("GET", "/x"))],
    ["references GET", () => refs.GET(req("GET", "/x"))],
    ["references POST", () => refs.POST(req("POST", "/x", {}))],
    [
      "reference PATCH",
      () => ref.PATCH(req("PATCH", "/x", {}), params({ refId: "r" })),
    ],
    [
      "reference DELETE",
      () => ref.DELETE(req("DELETE", "/x"), params({ refId: "r" })),
    ],
    ["patterns GET", () => patterns.GET(req("GET", "/x"))],
    ["patterns POST", () => patterns.POST(req("POST", "/x?action=analyze"))],
    [
      "pattern PATCH",
      () => pattern.PATCH(req("PATCH", "/x", {}), params({ id: "p" })),
    ],
    [
      "pattern DELETE",
      () => pattern.DELETE(req("DELETE", "/x"), params({ id: "p" })),
    ],
    ["templates GET", () => templates.GET(req("GET", "/x"))],
    ["templates POST", () => templates.POST(req("POST", "/x", {}))],
    [
      "template PATCH",
      () => template.PATCH(req("PATCH", "/x", {}), params({ templateId: "t" })),
    ],
    [
      "template DELETE",
      () => template.DELETE(req("DELETE", "/x"), params({ templateId: "t" })),
    ],
    ["calibration stats", () => calStats.GET(req("GET", "/x"))],
    ["calibration recompute", () => recompute.POST(req("POST", "/x"))],
    ["teacher usage", () => usage.GET(req("GET", `/x?branchId=${A}`))],
    [
      "teacher log",
      () => usageLog.GET(req("GET", "/x"), params({ teacherId: TEACHER })),
    ],
    ["uploads GET", () => uploads.GET(req("GET", "/x"))],
    [
      "uploads DELETE",
      () => uploads.DELETE(req("DELETE", "/x", { ids: ["p"] })),
    ],
    ["schools GET", () => schools.GET(req("GET", "/x"))],
    ["schools POST", () => schools.POST(req("POST", "/x", {}))],
    ["evolution GET", () => evolution.GET(req("GET", "/x"))],
  ];

  it.each(calls)(
    "%s — 지점 원장은 403 · DB 를 읽지 않는다",
    async (_name, call) => {
      h.account = who("owner");
      const res = await call();
      expect(res.status).toBe(403);
      expect(h.authCalls.at(-1)?.slice(1)).toEqual([true, true]);
      for (const model of Object.values(db))
        if (typeof model === "object")
          for (const op of Object.values(model))
            expect(op).not.toHaveBeenCalled();
    },
  );
});

describe("피드백 — 남기기(강사 화면 · 기출분석 메뉴 관문)", () => {
  const paper = { id: "pA", branchId: A, fileUrls: "", status: "COMPLETED" };
  beforeEach(() => {
    h.account = who("teacher");
    db.mathlabExamPaper.findFirst.mockImplementation(
      async (args: { where: { id: string; branchId?: string } }) =>
        args.where.id === "pA" && args.where.branchId === A ? paper : null,
    );
    db.mathlabExamFeedback.create.mockImplementation(
      async (args: { data: unknown }) => ({
        id: "f1",
        ...(args.data as object),
      }),
    );
  });
  const post = (body: unknown) =>
    feedbackPost.POST(req("POST", "/api/exam-analysis/feedback", body));

  it("같은 지점 시험지 — 201 · 지점은 시험지의 것 · 남긴 사람 · 대기", async () => {
    const { status, body } = await json(
      await post({
        examPaperId: "pA",
        questionNumber: "7",
        feedbackType: "wrong_difficulty",
        comment: "난이도가 높다",
      }),
    );
    expect(status).toBe(201);
    expect(body.data).toMatchObject({
      branchId: A,
      examPaperId: "pA",
      questionNumber: 7,
      feedbackType: "wrong_difficulty",
      teacherId: TEACHER,
      status: "pending",
    });
    // 관리 콘솔 관문이 아니다 — 깃발 없이 부른다
    expect(h.authCalls.at(-1)?.slice(1)).toEqual([]);
  });

  it("다른 지점 · 없는 시험지는 404 — 피드백을 만들지 않는다", async () => {
    const res = await post({ examPaperId: "pB", feedbackType: "other" });
    expect(res.status).toBe(404);
    expect(db.mathlabExamFeedback.create).not.toHaveBeenCalled();
  });

  it("원본 문구 — 시험지 ID · 유형 · 분석이 그 시험지의 것이 아니면", async () => {
    expect(
      (await json(await post({ feedbackType: "other" }))).body.error.message,
    ).toBe("시험지 ID는 필수입니다");
    expect(
      (await json(await post({ examPaperId: "pA", feedbackType: "nope" }))).body
        .error.message,
    ).toBe(
      "피드백 유형은 wrong_topic, wrong_difficulty, wrong_recognition, other 중 하나여야 합니다",
    );
    const res = await json(
      await post({
        examPaperId: "pA",
        analysisId: "aX",
        feedbackType: "other",
      }),
    );
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe(
      "시험지의 분석 결과를 찾을 수 없습니다",
    );
  });

  it("🔴 영어 시험지에도 남긴다 — 수학 · 영어 시험지만 찾는다(오늘 영어 «기출분석» 문항 피드백)", async () => {
    db.mathlabExamPaper.findFirst.mockImplementation(
      async (args: {
        where: { id: string; branchId?: string; subject?: unknown };
      }) =>
        args.where.id === "pE" &&
        args.where.branchId === A &&
        JSON.stringify(args.where.subject).includes("ENGLISH")
          ? { ...paper, id: "pE" }
          : null,
    );
    const res = await post({ examPaperId: "pE", feedbackType: "other" });
    expect(res.status).toBe(201);
  });

  it("메뉴를 열기 전에는 최고관리자 밖 404", async () => {
    h.open = false;
    const res = await post({ examPaperId: "pA", feedbackType: "other" });
    expect(res.status).toBe(404);
    expect(db.mathlabExamPaper.findFirst).not.toHaveBeenCalled();
  });

  it("🔴 «지점 없음» 시험지 — 지점 없는 최고관리자가 남기면 피드백의 지점도 빈 칸(원장님 2026-12-08)", async () => {
    h.account = who("admin");
    const none = { ...paper, id: "pN", branchId: null };
    db.mathlabExamPaper.findFirst.mockImplementation(
      async (args: { where: { id: string; branchId?: string } }) =>
        args.where.id === "pN" && !("branchId" in args.where) ? none : null,
    );
    const { status, body } = await json(
      await post({ examPaperId: "pN", feedbackType: "other" }),
    );
    expect(status).toBe(201);
    expect(body.data).toMatchObject({
      branchId: null,
      examPaperId: "pN",
      teacherId: ADMIN,
    });
  });
});

describe("피드백 목록 · 참조 문항", () => {
  it("피드백 목록 — 모든 지점 · 거르기 · 쪽", async () => {
    db.mathlabExamFeedback.count.mockResolvedValue(41);
    const { body } = await json(
      await feedbackAdmin.GET(req("GET", "/x?status=pending&limit=20&page=2")),
    );
    expect(db.mathlabExamFeedback.findMany).toHaveBeenCalledWith({
      where: { status: "pending" },
      orderBy: { createdAt: "desc" },
      skip: 20,
      take: 20,
    });
    expect(body.meta).toEqual({ page: 2, limit: 20, total: 41, totalPages: 3 });
  });

  it("참조 문항 — 통계 · 목록에 시험지 제목(문제은행 원문 칸은 없다)", async () => {
    db.mathlabExamQuestionReference.count.mockResolvedValue(3);
    const stats = await json(await refs.GET(req("GET", "/x?mode=stats")));
    expect(stats.body.data).toEqual({
      total: 3,
      pending: 3,
      approved: 3,
      rejected: 3,
    });

    db.mathlabExamQuestionReference.findMany.mockResolvedValue([
      {
        id: "r1",
        examPaperId: "p1",
        questionNumber: 3,
        topicHierarchy: null,
        confidence: 0.5,
        content: "c",
        difficulty: "2",
        questionType: "number",
        grade: "중1",
        reviewStatus: "pending",
        reviewNote: null,
        createdAt: t0,
      },
    ]);
    db.mathlabExamPaper.findMany.mockResolvedValue([{ id: "p1", title: "T" }]);
    const list = await json(
      await refs.GET(req("GET", "/x?reviewStatus=pending&limit=50")),
    );
    expect(list.body.data[0]).toMatchObject({ id: "r1", examPaperTitle: "T" });
    expect(list.body.data[0]).not.toHaveProperty("bankQuestion");
  });

  it("검토 — 없으면 404 · 상태 문구 · 검토자와 시각", async () => {
    const missing = await json(
      await ref.PATCH(
        req("PATCH", "/x", { reviewStatus: "approved" }),
        params({ refId: "r9" }),
      ),
    );
    expect(missing).toMatchObject({
      status: 404,
      body: { error: { message: "참조 문제를 찾을 수 없습니다" } },
    });
    db.mathlabExamQuestionReference.findUnique.mockResolvedValue({ id: "r1" });
    const bad = await json(
      await ref.PATCH(
        req("PATCH", "/x", { reviewStatus: "pending" }),
        params({ refId: "r1" }),
      ),
    );
    expect(bad.body.error.message).toBe(
      "검토 상태는 승인(approved) 또는 반려(rejected)만 허용됩니다",
    );
    await ref.PATCH(
      req("PATCH", "/x", { reviewStatus: "rejected", reviewNote: "중복" }),
      params({ refId: "r1" }),
    );
    expect(db.mathlabExamQuestionReference.update).toHaveBeenCalledWith({
      where: { id: "r1" },
      data: expect.objectContaining({
        reviewStatus: "rejected",
        reviewedBy: ADMIN,
        reviewNote: "중복",
        reviewedAt: expect.any(Date),
      }),
    });
  });
});

describe("패턴 학습 · 템플릿", () => {
  it("action 없이는 400 · 대기 피드백을 세어 패턴을 만들고 읽은 것을 «처리됨»으로 — 한 트랜잭션", async () => {
    const noAction = await json(await patterns.POST(req("POST", "/x")));
    expect(noAction.body.error.message).toBe(
      "action=analyze 파라미터가 필요합니다",
    );

    db.mathlabExamFeedback.findMany.mockResolvedValue([
      { id: "f1", feedbackType: "wrong_topic" },
      { id: "f2", feedbackType: "wrong_topic" },
      { id: "f3", feedbackType: "wrong_topic" },
      { id: "f4", feedbackType: "other" },
    ]);
    const { body } = await json(
      await patterns.POST(req("POST", "/x?action=analyze")),
    );
    expect(body.data).toEqual({
      patternsCreated: 1,
      feedbacksProcessed: 4,
      patterns: ["topic_review"],
    });
    expect(db.$transaction).toHaveBeenCalledTimes(1);
    expect(db.mathlabLearnedPattern.create).toHaveBeenCalledTimes(1);
    expect(db.mathlabExamFeedback.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["f1", "f2", "f3", "f4"] }, status: "pending" },
      data: { status: "processed", processedAt: expect.any(Date) },
    });
  });

  it("대기 피드백이 없으면 원본 문구 · 아무것도 쓰지 않는다", async () => {
    const { body } = await json(
      await patterns.POST(req("POST", "/x?action=analyze")),
    );
    expect(body.data.message).toBe("처리할 피드백이 없습니다");
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("패턴 고치기 — 신뢰도 범위 문구", async () => {
    db.mathlabLearnedPattern.findUnique.mockResolvedValue({ id: "p1" });
    const bad = await json(
      await pattern.PATCH(
        req("PATCH", "/x", { confidence: 2 }),
        params({ id: "p1" }),
      ),
    );
    expect(bad.body.error.message).toBe("신뢰도는 0~1 사이 숫자여야 합니다");
  });

  it("템플릿 새 판 — 마지막 판 + 1 · 기본으로 두면 다른 기본을 내린다 · 만든 사람", async () => {
    db.mathlabExamPromptTemplate.findFirst.mockResolvedValue({ version: 4 });
    db.mathlabExamPromptTemplate.create.mockImplementation(
      async (a: { data: unknown }) => a.data,
    );
    const { status, body } = await json(
      await templates.POST(
        req("POST", "/x", {
          subject: "MATH",
          agentType: "commentary",
          name: "총평",
          template: "본문",
          isDefault: true,
        }),
      ),
    );
    expect(status).toBe(201);
    expect(body.data).toMatchObject({
      version: 5,
      isDefault: true,
      createdBy: ADMIN,
    });
    expect(db.mathlabExamPromptTemplate.updateMany).toHaveBeenCalledWith({
      where: { subject: "MATH", agentType: "commentary", isDefault: true },
      data: { isDefault: false },
    });
    const missing = await json(
      await templates.POST(req("POST", "/x", { subject: "MATH" })),
    );
    expect(missing.body.error.message).toBe(
      "필수 항목을 입력하세요 (과목, 에이전트 유형, 이름, 템플릿 내용)",
    );
  });
});

describe("난이도 보정", () => {
  const analysis = (paper: string) => ({
    examPaperId: paper,
    examPaper: { grade: "중1" },
    questions: Array.from({ length: 5 }, () => ({
      question_type: "number",
      ai_difficulty: "2",
      difficulty: "3",
    })),
  });

  it("통계 — 분석본 최신 2,000줄 · 학년을 같이", async () => {
    db.mathlabExamAnalysis.findMany.mockResolvedValue([analysis("p1")]);
    const { body } = await json(await calStats.GET(req("GET", "/x")));
    expect(db.mathlabExamAnalysis.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 2000, orderBy: { createdAt: "desc" } }),
    );
    expect(body.data).toMatchObject({
      totalCorrections: 5,
      totalAnalyzedQuestions: 5,
    });
  });

  it("다시 계산 — 필드 다섯을 과목 + 필드 열쇠로 넣거나 고친다", async () => {
    db.mathlabExamAnalysis.findMany.mockResolvedValue([analysis("p1")]);
    const { body } = await json(await recompute.POST(req("POST", "/x")));
    const keys = db.mathlabMetadataCalibration.upsert.mock.calls.map(
      (call) =>
        (call[0] as { where: { subject_field: unknown } }).where.subject_field,
    );
    expect(keys).toEqual(
      ["difficulty", "points", "topic", "question_type", "ability_domain"].map(
        (field) => ({ subject: "MATH", field }),
      ),
    );
    expect(body.data).toMatchObject({
      appliedBuckets: 1,
      difficultyGlobalBias: 1,
    });
  });
});

describe("강사 사용 현황", () => {
  it("지점을 안 고르면 400 · 고른 지점의 강사만", async () => {
    expect((await usage.GET(req("GET", "/x"))).status).toBe(400);
    db.user.findMany.mockResolvedValue([
      {
        id: TEACHER,
        email: "t@example.test",
        name: "강사",
        createdAt: t0,
        updatedAt: t0,
      },
    ]);
    db.mathlabExamAnalysis.groupBy.mockResolvedValue([
      { analyzedBy: TEACHER, _count: { _all: 3 }, _max: { analyzedAt: t0 } },
    ]);
    const { body } = await json(
      await usage.GET(req("GET", `/x?branchId=${B}`)),
    );
    expect(db.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { branchId: B, branchRole: "teacher", deletedAt: null },
      }),
    );
    expect(body.data[0]).toMatchObject({
      username: "t@example.test",
      stats: { analyzeCount: 3, totalActions: 3 },
    });
  });

  it("활동 로그 — 없는 사람 404 · 넷을 합쳐 최신부터", async () => {
    const missing = await usageLog.GET(
      req("GET", "/x"),
      params({ teacherId: TEACHER }),
    );
    expect(missing.status).toBe(404);
    db.user.findFirst.mockResolvedValue({
      id: TEACHER,
      email: "t@example.test",
      name: "강사",
    });
    db.mathlabArticleCopyEvent.findMany.mockResolvedValue([
      { copiedAt: t0, examPaper: { id: "p", title: "T", schoolName: null } },
    ]);
    const { body } = await json(
      await usageLog.GET(req("GET", "/x"), params({ teacherId: TEACHER })),
    );
    expect(body.data.teacher).toEqual({
      id: TEACHER,
      username: "t@example.test",
      name: "강사",
    });
    expect(body.data.events).toEqual([
      {
        type: "copy",
        timestamp: t0.toISOString(),
        examPaper: { id: "p", title: "T", schoolName: null },
      },
    ]);
  });
});

describe("업로드 정리", () => {
  it("목록 — 지점 이름을 붙이고 원본 파일 주소는 읽지도 내보내지도 않는다", async () => {
    db.mathlabExamPaper.findMany.mockResolvedValue([
      {
        id: "p1",
        title: "T",
        schoolName: null,
        grade: "중1",
        subject: "MATH",
        status: "COMPLETED",
        createdAt: t0,
        branchId: A,
        teacher: null,
        school: null,
        analyses: [],
      },
    ]);
    db.branch.findMany.mockResolvedValue([{ id: A, name: "지점 A" }]);
    const { body } = await json(await uploads.GET(req("GET", "/x?limit=1000")));
    expect(body.data[0]).toMatchObject({ branchName: "지점 A" });
    expect(body.branches).toEqual([{ id: A, name: "지점 A" }]);
    const select = db.mathlabExamPaper.findMany.mock.calls[0][0].select;
    expect(select).not.toHaveProperty("fileUrls");
  });

  it("🔴 «지점 없음» 시험지 — 지점 이름 자리에 «지점 없음» · 지점 칸은 null · `branchId=none` 으로 거른다", async () => {
    db.mathlabExamPaper.findMany.mockResolvedValue([
      {
        id: "pN",
        title: "T",
        schoolName: null,
        grade: "중1",
        subject: "MATH",
        status: "PENDING",
        createdAt: t0,
        branchId: null,
        teacher: null,
        school: null,
        analyses: [],
      },
    ]);
    db.branch.findMany.mockResolvedValue([{ id: A, name: "지점 A" }]);
    const { body } = await json(await uploads.GET(req("GET", "/x?limit=1000")));
    expect(body.data[0]).toMatchObject({
      branchId: null,
      branchName: "지점 없음",
    });
    await uploads.GET(req("GET", "/x?branchId=none"));
    expect(db.mathlabExamPaper.findMany.mock.calls[1][0].where).toEqual({
      branchId: null,
    });
  });

  it("지우기 — 분석 중인 것은 건너뛰고, 지운 시험지의 파일만 지운다", async () => {
    const key = `exam-analysis/${A}/11111111-1111-4111-8111-111111111111.pdf`;
    db.mathlabExamPaper.findMany.mockResolvedValue([
      { id: "p1", fileUrls: key },
    ]);
    db.mathlabExamPaper.deleteMany.mockResolvedValue({ count: 1 });
    const { body } = await json(
      await uploads.DELETE(req("DELETE", "/x", { ids: ["p1", "p2"] })),
    );
    expect(db.mathlabExamPaper.findMany).toHaveBeenCalledWith({
      where: { id: { in: ["p1", "p2"] }, status: { not: "ANALYZING" } },
      select: { id: true, fileUrls: true },
    });
    expect(h.storage.remove).toHaveBeenCalledWith([key]);
    expect(body.data).toEqual({ deleted: 1, skipped: 1 });
    const empty = await json(
      await uploads.DELETE(req("DELETE", "/x", { ids: [] })),
    );
    expect(empty.body.error.message).toBe("삭제할 항목을 선택하세요");
  });

  it("읽은 뒤 분석이 시작돼 안 지워진 시험지의 파일은 남긴다", async () => {
    const k = (n: number) =>
      `exam-analysis/${A}/${n}1111111-1111-4111-8111-111111111111.pdf`;
    db.mathlabExamPaper.findMany
      .mockResolvedValueOnce([
        { id: "p1", fileUrls: k(1) },
        { id: "p2", fileUrls: k(2) },
      ])
      .mockResolvedValueOnce([{ id: "p2" }]);
    db.mathlabExamPaper.deleteMany.mockResolvedValue({ count: 1 });
    await uploads.DELETE(req("DELETE", "/x", { ids: ["p1", "p2"] }));
    expect(h.storage.remove).toHaveBeenCalledWith([k(1)]);
  });
});

describe("학교 관리", () => {
  it("묶음 저장 — 중심 학교 id 가 묶음 id · 중심 학교도 넣는다", async () => {
    db.mathlabSchool.count.mockResolvedValue(3);
    const { body } = await json(
      await schools.POST(
        req("POST", "/x", {
          action: "saveGroup",
          schoolId: "s0",
          schoolIds: ["s1", "s2"],
        }),
      ),
    );
    expect(db.mathlabSchool.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ["s1", "s2", "s0"] } },
      data: { nearbyGroupId: "s0" },
    });
    expect(body.data).toEqual({ groupId: "s0", count: 3 });
    const bad = await json(
      await schools.POST(req("POST", "/x", { action: "x" })),
    );
    expect(bad.body.error.message).toBe("유효하지 않은 요청입니다");
  });

  it("주변 학교 — 묶음이 있으면 묶음(단계 0) · GPS 가 없으면 원본 문구", async () => {
    db.mathlabSchool.findUnique.mockResolvedValueOnce({
      id: "s0",
      name: "중심",
      latitude: null,
      longitude: null,
      schoolType: "middle",
      regionCode: "D10",
      district: "가",
      nearbyGroupId: null,
    });
    const noGps = await json(await schools.GET(req("GET", "/x?nearbyId=s0")));
    expect(noGps.body).toMatchObject({
      data: [],
      message: "GPS 좌표 정보가 없습니다",
    });

    db.mathlabSchool.findUnique.mockResolvedValueOnce({
      id: "s0",
      name: "중심",
      latitude: 35.8,
      longitude: 128.6,
      schoolType: "middle",
      regionCode: "D10",
      district: "가",
      nearbyGroupId: "s0",
    });
    db.mathlabSchool.findMany.mockResolvedValueOnce([
      {
        id: "s1",
        name: "이웃",
        schoolType: "middle",
        latitude: 35.8,
        longitude: 128.6,
        district: "가",
        address: null,
        foundationType: null,
        highSchoolType: null,
      },
    ]);
    const group = await json(await schools.GET(req("GET", "/x?nearbyId=s0")));
    expect(group.body).toMatchObject({
      stage: 0,
      groupId: "s0",
      sameDistrictCount: 1,
      data: [{ id: "s1", distance: 0, examLabels: [] }],
    });
  });
});

describe("분석 품질 지표", () => {
  it("네 층의 원본 응답 모양", async () => {
    db.mathlabExamAnalysis.count.mockResolvedValue(2);
    const { body } = await json(await evolution.GET(req("GET", "/x")));
    expect(Object.keys(body.data).sort()).toEqual(
      [
        "categoricalFields",
        "collected",
        "correctionLog",
        "generatedAt",
        "generative",
        "numericFields",
        "recentCorrections",
        "scale",
      ].sort(),
    );
    expect(body.data.scale).toMatchObject({ analyses: 2, totalQuestions: 0 });
    expect(db.mathlabExamAnalysis.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 3000 }),
    );
  });
});
