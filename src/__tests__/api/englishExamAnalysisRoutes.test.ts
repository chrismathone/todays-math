// 메모리 DB · 가짜 저장소 · 가짜 Claude — 운영 · 공유 DB 와 유료 API 에 닿지 않는다. 시험지 · 학교 이름은 합성이다.
/**
 * 오늘 영어 «기출분석»(2026-12-08) 라우트(`/api/exam-analysis/english/**`).
 * 지키는 것: 영어 메뉴는 영어 시험지만 · 수학 메뉴는 수학 시험지만 · 같은 지점끼리 · 최고관리자는 모든 지점 ·
 * 열기 전 최고관리자 밖은 404 · 만들기는 과목을 ENGLISH 로 박는다 · 올리기 판정은 수학과 같은 함수 ·
 * 분석은 영어 지시문(en-v1.6.0)으로 · 영어 칸(핵심 단어 · 근거)을 거른다 · 재분석에도 교사 검토가 남는다 · 교정은 영어 허용값.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AccountAccess } from "@/contracts/accountAccess.contract";
import { ALL_WORKSPACE_MENUS } from "@/contracts/accountAccess.contract";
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
  calibrationSubjects: [] as unknown[],
  open: true,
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
// 보정은 꺼져 있다 — 분석 라우트가 «어느 과목의 보정»을 묻는지만 적는다
vi.mock("@/lib/exam-analysis/calibrationApply.server", () => ({
  examAnalyzeCalibration: vi.fn(async (...args: unknown[]) => {
    h.calibrationSubjects.push(args[2]);
    return undefined;
  }),
}));
vi.mock("@/lib/exam-analysis/claudeTransport", async (load) => ({
  ...(await load<typeof import("@/lib/exam-analysis/claudeTransport")>()),
  callClaude: h.callClaude,
}));

import * as englishList from "@/app/api/exam-analysis/english/route";
import * as englishPaper from "@/app/api/exam-analysis/english/[id]/route";
import * as englishAnalyze from "@/app/api/exam-analysis/english/[id]/analyze/route";
import * as englishQuestion from "@/app/api/exam-analysis/english/[id]/questions/[questionNumber]/route";
import * as mathList from "@/app/api/exam-analysis/route";
import * as mathAnalyze from "@/app/api/exam-analysis/[id]/analyze/route";
import * as mathQuestion from "@/app/api/exam-analysis/[id]/questions/[questionNumber]/route";

const A = "a0000000-0000-4000-8000-00000000000a";
const B = "b0000000-0000-4000-8000-00000000000b";
const users = {
  owner: "10000000-0000-4000-8000-000000000001",
  teacher: "20000000-0000-4000-8000-000000000002",
  other: "30000000-0000-4000-8000-000000000003",
  admin: "40000000-0000-4000-8000-000000000004",
};
function who(
  kind: "owner" | "teacher" | "other" | "admin" | "adminWithBranch",
): AccountAccess {
  const superAdmin = kind === "admin" || kind === "adminWithBranch";
  return {
    id: kind === "adminWithBranch" ? users.admin : users[kind],
    name: kind,
    email: `${kind}@example.test`,
    role: "director",
    isAdmin: kind === "owner" || superAdmin,
    isSuperAdmin: superAdmin,
    branchId: kind === "admin" ? null : kind === "other" ? B : A,
    branchRole:
      kind === "owner" ? "owner" : kind === "teacher" ? "teacher" : null,
    approvalStatus: "approved",
    menus: [...ALL_WORKSPACE_MENUS],
  };
}
const PDF = new TextEncoder().encode("%PDF-1.7\n");
const keyA1 = `exam-analysis/${A}/11111111-1111-4111-8111-111111111111.pdf`;

const t0 = new Date("2026-12-01T00:00:00Z");
function paper(over: Record<string, unknown> = {}) {
  return {
    id: "pE",
    branchId: A,
    teacherId: users.teacher,
    studentId: null,
    title: "가람고 2026 1학기 중간 영어",
    subject: "ENGLISH",
    grade: "고1",
    category: "공통영어1",
    unit: null,
    examScope: {
      topics: [],
      examYear: 2026,
      examSemester: 1,
      examCategory: "MIDTERM",
      fileSha256: ["aa"],
    },
    examStats: null,
    schoolName: null,
    schoolId: null,
    examType: "blank",
    fileUrls: keyA1,
    fileType: "pdf",
    status: "COMPLETED",
    analysisStep: 4,
    errorMessage: null,
    createdAt: t0,
    updatedAt: t0,
    ...over,
  };
}
const q = (n: number | string, extra: Record<string, unknown> = {}) => ({
  question_number: n,
  question_format: "objective",
  difficulty: "2",
  question_type: "grammar",
  ability_domain: "form",
  points: 5,
  topic: "고1 영어 > 문법 > 관계대명사",
  ai_comment: "관계대명사를 고르는 문제입니다. 선행사를 먼저 찾으면 됩니다.",
  confidence: 0.9,
  ...extra,
});
function analysisRow(id: string, paperId: string, questions: unknown[]) {
  return {
    id,
    examPaperId: paperId,
    questions,
    summary: { difficulty_distribution: {}, type_distribution: {} },
    markDetection: null,
    crossValidation: null,
    modelVersion: "claude-sonnet-5-5 / prompt en-v1.5.0",
    totalQuestions: questions.length,
    totalPoints: 100,
    earnedPoints: null,
    analyzedAt: t0,
    analyzedBy: users.teacher,
    createdAt: t0,
  };
}

const req = (method: string, path: string, body?: unknown) =>
  new Request(`http://localhost${path}`, {
    method,
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
const ctx = <T extends Record<string, string>>(params: T) => ({
  params: Promise.resolve(params),
});
const ids = (body: { data: { id: string }[] }) =>
  body.data.map((p) => p.id).sort();

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  h.tables = {
    paper: [
      paper(),
      paper({
        id: "pE2",
        teacherId: users.owner,
        title: "누리고 2025 2학기 기말 영어",
        grade: "고2",
        status: "FAILED",
        createdAt: new Date("2026-11-01T00:00:00Z"),
      }),
      paper({
        id: "pEB",
        branchId: B,
        teacherId: users.other,
        title: "다른 지점 영어 시험지",
      }),
      paper({ id: "pM", subject: "MATH", title: "가람중 수학" }),
    ],
    analysis: [analysisRow("aE", "pE", [q(1), q(2)])],
    extension: [],
    correction: [],
    school: [],
    user: Object.entries(users).map(([name, id]) => ({ id, name })),
  };
  h.db = createFakeDb(h.tables);
  h.account = who("teacher");
  h.open = true;
  h.storage.read.mockReset();
  h.storage.read.mockImplementation(async (key: string) => ({
    key,
    bytes: PDF,
    mime: "application/pdf",
    sha256: `sha-of-${key.slice(-8)}`,
  }));
  h.storage.remove.mockClear();
  h.callClaude.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

describe("범위 — 영어 메뉴는 영어 시험지만", () => {
  it("목록: 강사는 자기 지점의 영어 시험지 전부 · 수학 시험지는 없다", async () => {
    const body = await (
      await englishList.GET(req("GET", "/api/exam-analysis/english"))
    ).json();
    expect(ids(body)).toEqual(["pE", "pE2"]);
    expect(body.data[0]).toMatchObject({ id: "pE", totalQuestions: 2 });
    expect(body.meta).toMatchObject({ total: 2, canUpload: true });
  });

  it("🔴 수학 목록에는 영어 시험지가 없다 · 영어 목록에는 수학 시험지가 없다", async () => {
    const math = await (
      await mathList.GET(req("GET", "/api/exam-analysis"))
    ).json();
    expect(ids(math)).toEqual(["pM"]);
    const en = (
      await englishPaper.GET(
        req("GET", "/api/exam-analysis/english/pM"),
        ctx({ id: "pM" }),
      )
    ).status;
    expect(en).toBe(404);
  });

  it("최고관리자는 모든 지점의 영어 시험지를 본다 · 지점이 없어도 올린다(«지점 없음» — main 1700a99da)", async () => {
    h.account = who("admin");
    const body = await (
      await englishList.GET(req("GET", "/api/exam-analysis/english"))
    ).json();
    expect(ids(body)).toEqual(["pE", "pE2", "pEB"]);
    expect(body.meta.canUpload).toBe(true);
    const other = await englishPaper.GET(
      req("GET", "/api/exam-analysis/english/pEB"),
      ctx({ id: "pEB" }),
    );
    expect(other.status).toBe(200);
  });

  it("🔴 다른 지점 영어 시험지는 읽기 · 고치기 · 지우기 · 분석 · 교정 모두 404", async () => {
    h.account = who("other");
    const calls = [
      englishPaper.GET(
        req("GET", "/api/exam-analysis/english/pE"),
        ctx({ id: "pE" }),
      ),
      englishPaper.PATCH(
        req("PATCH", "/api/exam-analysis/english/pE", { title: "x" }),
        ctx({ id: "pE" }),
      ),
      englishPaper.DELETE(
        req("DELETE", "/api/exam-analysis/english/pE"),
        ctx({ id: "pE" }),
      ),
      englishAnalyze.POST(
        req("POST", "/api/exam-analysis/english/pE/analyze"),
        ctx({ id: "pE" }),
      ),
      englishQuestion.PATCH(
        req("PATCH", "/api/exam-analysis/english/pE/questions/1", {
          analysisId: "aE",
          difficulty: "4",
        }),
        ctx({ id: "pE", questionNumber: "1" }),
      ),
    ];
    for (const res of await Promise.all(calls)) expect(res.status).toBe(404);
    expect(h.tables.paper.find((p) => p.id === "pE")?.title).toBe(
      "가람고 2026 1학기 중간 영어",
    );
    expect(h.callClaude).not.toHaveBeenCalled();
  });

  it("🔴 수학 라우트로 영어 시험지를 분석 · 교정하지 못한다(404)", async () => {
    expect(
      (
        await mathAnalyze.POST(
          req("POST", "/api/exam-analysis/pE/analyze"),
          ctx({ id: "pE" }),
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await mathQuestion.PATCH(
          req("PATCH", "/api/exam-analysis/pE/questions/1", {
            analysisId: "aE",
            difficulty: "4",
          }),
          ctx({ id: "pE", questionNumber: "1" }),
        )
      ).status,
    ).toBe(404);
    expect(h.callClaude).not.toHaveBeenCalled();
  });

  it("🔴 열기 전: 원장 · 강사는 메뉴가 새어 들어와도 영어 라우트가 모두 404", async () => {
    h.open = false;
    for (const kind of ["owner", "teacher"] as const) {
      h.account = { ...who(kind), isSuperAdmin: false };
      const calls = [
        englishList.GET(req("GET", "/api/exam-analysis/english")),
        englishList.POST(req("POST", "/api/exam-analysis/english", {})),
        englishPaper.GET(
          req("GET", "/api/exam-analysis/english/pE"),
          ctx({ id: "pE" }),
        ),
        englishAnalyze.POST(
          req("POST", "/api/exam-analysis/english/pE/analyze"),
          ctx({ id: "pE" }),
        ),
        englishQuestion.PATCH(
          req("PATCH", "/api/exam-analysis/english/pE/questions/1", {}),
          ctx({ id: "pE", questionNumber: "1" }),
        ),
      ];
      for (const res of await Promise.all(calls)) expect(res.status).toBe(404);
    }
    // 최고관리자는 연다
    h.account = who("admin");
    expect(
      (await englishList.GET(req("GET", "/api/exam-analysis/english"))).status,
    ).toBe(200);
  });
});

describe("올리기", () => {
  it("만들기: 과목은 서버가 ENGLISH 로 박는다 · 교과서 · 레슨 출제범위 · 파일 지문", async () => {
    h.account = who("adminWithBranch");
    const res = await englishList.POST(
      req("POST", "/api/exam-analysis/english", {
        title: " 가람고 2026 1학기 기말 영어 ",
        grade: "고1",
        category: "공통영어1",
        textbookId: "high-common1-sample",
        examYear: 2026,
        examSemester: 1,
        examCategory: "FINAL",
        examScope: ["공통영어1 > 샘플 교과서 > Lesson 1"],
        fileKeys: [keyA1],
      }),
    );
    expect(res.status).toBe(201);
    const { id } = (await res.json()).data;
    const row = h.tables.paper.find((p) => p.id === id)!;
    expect(row).toMatchObject({
      branchId: A,
      teacherId: users.admin,
      title: "가람고 2026 1학기 기말 영어",
      subject: "ENGLISH",
      category: "공통영어1",
      examType: "blank",
      fileType: "pdf",
      status: "PENDING",
    });
    expect(row.examScope).toEqual({
      topics: ["공통영어1 > 샘플 교과서 > Lesson 1"],
      examYear: 2026,
      examSemester: 1,
      examCategory: "FINAL",
      textbookId: "high-common1-sample",
      fileSha256: ["sha-of-1111.pdf"],
    });
  });

  it("과목을 보내도 받지 않는다(계약이 막는다)", async () => {
    const res = await englishList.POST(
      req("POST", "/api/exam-analysis/english", {
        title: "t",
        grade: "고1",
        subject: "MATH",
        fileKeys: [keyA1],
      }),
    );
    expect(res.status).toBe(400);
  });

  it("🔴 지점 없는 최고관리자는 «지점 없음» 폴더의 파일로 지점 칸이 빈 영어 시험지를 만든다 · 지점 폴더의 키는 못 쓴다", async () => {
    h.account = who("admin");
    const make = (key: string) =>
      englishList.POST(
        req("POST", "/api/exam-analysis/english", {
          title: "t",
          grade: "고1",
          fileKeys: [key],
        }),
      );
    expect((await make(keyA1)).status).toBe(400);
    const res = await make(
      `exam-analysis/none/44444444-4444-4444-8444-444444444444.pdf`,
    );
    expect(res.status).toBe(201);
    const { id } = (await res.json()).data;
    expect(h.tables.paper.find((p) => p.id === id)).toMatchObject({
      branchId: null,
      subject: "ENGLISH",
      teacherId: users.admin,
    });
  });

  it("🔴 지점 없는 일반 계정은 수학과 같은 판정 · 같은 문장(403)", async () => {
    h.account = { ...who("teacher"), branchId: null };
    const res = await englishList.POST(
      req("POST", "/api/exam-analysis/english", {
        title: "t",
        grade: "고1",
        fileKeys: [keyA1],
      }),
    );
    expect(res.status).toBe(403);
    expect((await res.json()).error.message).toBe(
      "지점에 속한 계정에서 올릴 수 있습니다",
    );
  });

  it("🔴 다른 지점 폴더의 파일은 받지 않는다", async () => {
    const res = await englishList.POST(
      req("POST", "/api/exam-analysis/english", {
        title: "t",
        grade: "고1",
        fileKeys: [
          `exam-analysis/${B}/11111111-1111-4111-8111-111111111111.pdf`,
        ],
      }),
    );
    expect(res.status).toBe(400);
    expect(h.storage.read).not.toHaveBeenCalled();
  });

  it("지우기: 행 · 분석 · 원본 파일", async () => {
    const res = await englishPaper.DELETE(
      req("DELETE", "/api/exam-analysis/english/pE"),
      ctx({ id: "pE" }),
    );
    expect(res.status).toBe(200);
    expect(h.tables.paper.find((p) => p.id === "pE")).toBeUndefined();
    expect(h.storage.remove).toHaveBeenCalledWith([keyA1]);
  });
});

describe("분석 — 영어 판", () => {
  const reply = (questions: unknown[]) => ({
    text: JSON.stringify({
      exam_info: { total_questions: questions.length, total_points: 10 },
      summary: {},
      questions,
    }),
    model: "claude-sonnet-5-5",
    stopReason: "end_turn",
    usage: {
      inputTokens: 1000,
      outputTokens: 200,
      cacheReadInputTokens: 0,
      cacheCreationInputTokens: 0,
    },
    costNanoUsd: 4_000_000,
    elapsedMs: 10,
  });
  const run = (id = "pE") =>
    englishAnalyze.POST(
      req("POST", `/api/exam-analysis/english/${id}/analyze`),
      ctx({ id }),
    );

  it("영어 지시문으로 부르고 · 수학 표기 규칙 문단은 붙이지 않는다 · 기록 판은 en-v1.5.0", async () => {
    h.callClaude.mockResolvedValue(reply([q(1), q(2)]));
    const res = await run();
    expect(res.status).toBe(200);
    const prompt = h.callClaude.mock.calls[0]![0].prompt as string;
    expect(prompt).toContain("영어 시험지 분석 전문가");
    expect(prompt).toContain("english_analysis");
    expect(prompt).not.toContain("수학 시험지 분석 전문가");
    expect(prompt).not.toContain("## 표기 규칙");
    expect(h.tables.analysis).toHaveLength(1);
    expect(h.tables.analysis[0]!.modelVersion).toBe(
      "claude-sonnet-5-5 / prompt en-v1.6.0",
    );
    expect(h.tables.paper.find((p) => p.id === "pE")).toMatchObject({
      status: "COMPLETED",
      subject: "ENGLISH",
    });
  });

  it("영어 칸: 유형 · 능력은 영어 키로 · 핵심 단어 · 구문은 거르고 · 근거는 미확인으로 · 단원은 받은 그대로", async () => {
    h.callClaude.mockResolvedValue(
      reply([
        q(1, {
          question_type: "GRAMMAR",
          ability_domain: "ACCURACY",
          topic: "고1 영어 > 문법 > 관계대명사",
          key_vocab: [
            { word: "however", meaning: "그러나" },
            { word: "빈칸 추론", meaning: "유형" },
            { word: "3번 문항", meaning: null },
          ],
          key_structures: [{ pattern: "too ~ to", meaning: "너무 ~해서" }],
          english_analysis: {
            source: { kind: "textbook", verification: "printed" },
            subtype: "grammar_choice",
            observation: { respondents: 30, incorrect: 12, group: "x" },
          },
        }),
        q(2, { question_type: "reading", ability_domain: "reasoning" }),
      ]),
    );
    await run();
    const [first, second] = h.tables.analysis[0]!.questions as Record<
      string,
      unknown
    >[];
    expect(first).toMatchObject({
      question_type: "grammar",
      // en-v1.5.0 의 옛 능력 키는 영어 다섯으로 읽는다(accuracy → form)
      ability_domain: "form",
      topic: "고1 영어 > 문법 > 관계대명사",
      key_vocab: [{ word: "however", meaning: "그러나" }],
      key_structures: [{ pattern: "too ~ to", meaning: "너무 ~해서" }],
    });
    const evidence = first!.english_analysis as Record<string, unknown>;
    // AI 는 실제 응답 통계 · 원문 대조를 지어내지 못한다
    expect(evidence.observation).toBeNull();
    expect(evidence.transformation).toBe("unknown");
    expect(second).not.toHaveProperty("key_vocab");
    expect(second!.english_analysis).toBeTruthy();
    const summary = h.tables.analysis[0]!.summary as Record<
      string,
      Record<string, number>
    >;
    expect(summary.type_distribution).toMatchObject({
      grammar: 1,
      reading: 1,
    });
  });

  it("🔴 재분석: 선생님이 고친 칸 · 난도 «교사 판단» · 근거 검토가 남는다", async () => {
    h.tables.analysis[0]!.questions = [
      q(1, {
        difficulty: "4",
        ai_difficulty: "2",
        difficulty_reviewed: { reviewed_at: "2026-12-02", reviewed_by: "u" },
        manually_edited: true,
      }),
      q(2, {
        english_analysis: {
          version: 1,
          source: {
            kind: "textbook",
            title: "교과서",
            location: "L1",
            evidence: "시험지 머리말",
            verification: "printed",
          },
        },
        english_analysis_review: {
          reviewed_at: "2026-12-02",
          reviewed_by: "u",
        },
      }),
    ];
    h.callClaude.mockResolvedValue(
      reply([q(1, { difficulty: "3" }), q(2, { english_analysis: {} })]),
    );
    expect((await run()).status).toBe(200);
    const [first, second] = h.tables.analysis[0]!.questions as Record<
      string,
      unknown
    >[];
    expect(first).toMatchObject({
      difficulty: "4",
      difficulty_reviewed: { reviewed_at: "2026-12-02" },
    });
    expect(second).toMatchObject({
      english_analysis_review: { reviewed_at: "2026-12-02" },
      english_analysis: { source: { title: "교과서" } },
    });
  });

  it("🔴 영어 분석은 영어 보정을 묻는다 · 수학 분석은 수학 보정(과목별 — 계획 §6.4)", async () => {
    h.calibrationSubjects = [];
    h.callClaude.mockResolvedValue(reply([q(1), q(2)]));
    await run();
    expect(h.calibrationSubjects).toEqual(["ENGLISH"]);
    h.calibrationSubjects = [];
    await mathAnalyze.POST(
      req("POST", "/api/exam-analysis/pM/analyze"),
      ctx({ id: "pM" }),
    );
    expect(h.calibrationSubjects).toEqual(["MATH"]);
  });

  it("🔴 영어 분석 라우트로 수학 시험지를 분석하지 못한다(404)", async () => {
    expect((await run("pM")).status).toBe(404);
    expect(h.callClaude).not.toHaveBeenCalled();
  });
});

describe("문항 교정 — 영어 허용값", () => {
  const patch = (n: string, body: Record<string, unknown>) =>
    englishQuestion.PATCH(
      req("PATCH", `/api/exam-analysis/english/pE/questions/${n}`, body),
      ctx({ id: "pE", questionNumber: n }),
    );

  it("영어 유형 · 능력을 고친다 · 분포는 영어 키로 다시 센다 · 교정 기록", async () => {
    const res = await patch("1", {
      analysisId: "aE",
      question_type: "vocabulary",
      ability_domain: "main_idea",
    });
    expect(res.status).toBe(200);
    const first = (
      h.tables.analysis[0]!.questions as Record<string, unknown>[]
    )[0]!;
    expect(first).toMatchObject({
      question_type: "vocabulary",
      ai_question_type: "grammar",
      ability_domain: "main_idea",
      manually_edited: true,
    });
    const summary = h.tables.analysis[0]!.summary as Record<
      string,
      Record<string, number>
    >;
    expect(summary.type_distribution).toMatchObject({
      grammar: 1,
      vocabulary: 1,
    });
    expect(h.tables.correction.map((c) => c.field)).toEqual([
      "question_type",
      "ability_domain",
    ]);
  });

  it("난이도를 고치면 «교사 판단» 표지를 단다", async () => {
    expect(
      (await patch("1", { analysisId: "aE", difficulty: "4" })).status,
    ).toBe(200);
    const first = (
      h.tables.analysis[0]!.questions as Record<string, unknown>[]
    )[0]!;
    expect(first).toMatchObject({
      difficulty: "4",
      ai_difficulty: "2",
      difficulty_reviewed: { reviewed_by: users.teacher },
    });
  });

  it("🔴 수학 칸은 400 · 그 사이 재분석이면 409", async () => {
    expect(
      (await patch("1", { analysisId: "aE", question_type: "number" })).status,
    ).toBe(400);
    expect(
      (await patch("1", { analysisId: "aE", ability_domain: "calculation" }))
        .status,
    ).toBe(400);
    // en-v1.5.0 의 옛 넷은 고칠 값이 아니다(읽을 때만 새 키로)
    expect(
      (await patch("1", { analysisId: "aE", ability_domain: "accuracy" }))
        .status,
    ).toBe(400);
    expect(
      (await patch("1", { analysisId: "old", difficulty: "4" })).status,
    ).toBe(409);
    expect(h.tables.correction).toHaveLength(0);
  });
});

describe("문항 근거 저장 — english_analysis(계획 §6.4 · 4단계 앞당김)", () => {
  const patch = (n: string, body: Record<string, unknown>) =>
    englishQuestion.PATCH(
      req("PATCH", `/api/exam-analysis/english/pE/questions/${n}`, body),
      ctx({ id: "pE", questionNumber: n }),
    );
  const empty = () => ({
    version: 1,
    source: {
      kind: "unknown",
      title: null,
      location: null,
      evidence: null,
      verification: "unverified",
    },
    transformation: "unknown",
    transformation_evidence: null,
    passage_id: null,
    subtype: null,
    skills: [],
    thinking: null,
    distractors: null,
    writing_conditions: [],
    accepted_answers: null,
    scoring_criteria: null,
    scoring_source: null,
    achievement_standards: [],
    standards_source: null,
    next_practice: null,
    subquestions: [],
    observation: null,
  });
  const first = () =>
    (h.tables.analysis[0]!.questions as Record<string, unknown>[])[0]!;

  it("🔴 선생님이 출처를 고치면 «교사 확인» · 검토 표지(재분석 때 보존)", async () => {
    h.tables.analysis[0]!.questions = [
      q(1, {
        english_analysis: {
          ...empty(),
          source: {
            kind: "textbook",
            title: null,
            location: null,
            evidence: "출제 레슨 소재와 맞음",
            verification: "estimated",
          },
        },
      }),
      q(2),
    ];
    const res = await patch("1", {
      analysisId: "aE",
      english_analysis: {
        ...empty(),
        subtype: "purpose_mood",
        source: {
          kind: "workbook",
          title: "부교재 3과",
          location: null,
          evidence: "출제 레슨 소재와 맞음",
          // 화면이 옛 상태를 그대로 보내도 서버가 «교사 확인»으로 바꾼다
          verification: "estimated",
        },
      },
    });
    expect(res.status).toBe(200);
    expect(first()).toMatchObject({
      english_analysis: {
        subtype: "purpose_mood",
        source: {
          kind: "workbook",
          title: "부교재 3과",
          verification: "teacher_verified",
        },
      },
      english_analysis_review: { reviewed_by: users.teacher },
    });
  });

  it("출처를 그대로 두면 확인 상태도 그대로(AI 추정은 AI 추정)", async () => {
    const estimated = {
      ...empty(),
      source: {
        kind: "external",
        title: null,
        location: null,
        evidence: "범위 밖 글",
        verification: "estimated",
      },
    };
    h.tables.analysis[0]!.questions = [
      q(1, { english_analysis: estimated }),
      q(2),
    ];
    const res = await patch("1", {
      analysisId: "aE",
      english_analysis: { ...estimated, next_practice: "연결어 찾기" },
    });
    expect(res.status).toBe(200);
    expect(first()).toMatchObject({
      english_analysis: {
        next_practice: "연결어 찾기",
        source: { verification: "estimated" },
      },
    });
  });

  it("검증에 걸리면 400 · 소문항 배점 합계가 어긋나면 400 · 저장하지 않는다", async () => {
    expect(
      (
        await patch("1", {
          analysisId: "aE",
          english_analysis: { ...empty(), scoring_criteria: "부분점수" },
        })
      ).status,
    ).toBe(400);
    const res = await patch("1", {
      analysisId: "aE",
      english_analysis: {
        ...empty(),
        subquestions: [
          { label: "(1)", points: 2, conditions: [], scoring_criteria: null },
          { label: "(2)", points: 2, conditions: [], scoring_criteria: null },
        ],
      },
    });
    expect(res.status).toBe(400);
    expect((await res.json()).error.message).toBe(
      "소문항 배점 합계가 문항 배점과 일치해야 합니다",
    );
    expect(first()).not.toHaveProperty("english_analysis_review");
  });

  it("🔴 계약이 허용하는 가장 긴 근거 기록도 본문 상한에 걸리지 않는다", async () => {
    const line = "가".repeat(200);
    const note = "나".repeat(500);
    const full = {
      ...empty(),
      source: {
        kind: "workbook",
        title: line,
        location: line,
        evidence: note,
        verification: "teacher_verified",
      },
      transformation_evidence: null,
      skills: Array.from({ length: 8 }, (_, i) => `${i}${line}`.slice(0, 200)),
      distractors: note,
      writing_conditions: Array.from({ length: 12 }, (_, i) =>
        `${i}${line}`.slice(0, 200),
      ),
      accepted_answers: note,
      scoring_criteria: note,
      scoring_source: note,
      achievement_standards: Array.from({ length: 8 }, (_, i) =>
        `${i}${line}`.slice(0, 200),
      ),
      standards_source: note,
      next_practice: note,
      subquestions: Array.from({ length: 20 }, (_, i) => ({
        label: `(${i + 1})`,
        points: null,
        conditions: Array.from({ length: 12 }, (_, k) =>
          `${k}${line}`.slice(0, 200),
        ),
        scoring_criteria: note,
      })),
    };
    const res = await patch("1", { analysisId: "aE", english_analysis: full });
    expect(res.status).toBe(200);
  });

  it("🔴 수학 교정 라우트는 english_analysis 를 받지 않는다(400)", async () => {
    h.tables.analysis.push(analysisRow("aM", "pM", [q(1)]));
    const res = await mathQuestion.PATCH(
      req("PATCH", "/api/exam-analysis/pM/questions/1", {
        analysisId: "aM",
        english_analysis: empty(),
      }),
      ctx({ id: "pM", questionNumber: "1" }),
    );
    expect(res.status).toBe(400);
  });
});
