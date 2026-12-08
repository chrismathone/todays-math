// 메모리 DB · 가짜 Claude — 운영 · 공유 DB 와 유료 API 에 닿지 않는다. 시험지 · 학교 이름은 합성이다.
/**
 * 오늘 영어 «기출분석» 2단계 — 영어 총평 라우트(`/api/exam-analysis/english/[id]/commentary`).
 * 지키는 것: 영어 시험지만(수학 시험지는 404 · 수학 총평 라우트는 영어 시험지를 404) · 같은 표에 영어 꼴로 저장 ·
 * 시험지 한 장 · 목록이 영어 판정으로 «총평» 상태를 보인다 · 진행 중이면 409 · 준비 안 되면 400(AI 안 부름) ·
 * 재분석 때 총평이 «이전 근거» 표시와 함께 새 분석으로 옮겨진다 · 사용량이 분석 행에 쌓인다.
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
}));
vi.mock("@/contracts/accountAccess.contract", async (load) => {
  const real =
    await load<typeof import("@/contracts/accountAccess.contract")>();
  return { ...real, EXAM_ANALYSIS_OPEN: true };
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

import * as englishList from "@/app/api/exam-analysis/english/route";
import * as englishPaper from "@/app/api/exam-analysis/english/[id]/route";
import * as englishAnalyze from "@/app/api/exam-analysis/english/[id]/analyze/route";
import * as englishCommentary from "@/app/api/exam-analysis/english/[id]/commentary/route";
import * as mathExtended from "@/app/api/exam-analysis/[id]/analyze-extended/route";

const A = "a0000000-0000-4000-8000-00000000000a";
const B = "b0000000-0000-4000-8000-00000000000b";
const users = {
  teacher: "20000000-0000-4000-8000-000000000002",
  other: "30000000-0000-4000-8000-000000000003",
};
function who(kind: "teacher" | "other"): AccountAccess {
  return {
    id: users[kind],
    name: kind,
    email: `${kind}@example.test`,
    role: "director",
    isAdmin: false,
    isSuperAdmin: false,
    branchId: kind === "other" ? B : A,
    branchRole: "teacher",
    approvalStatus: "approved",
    menus: [...ALL_WORKSPACE_MENUS],
  };
}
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
      topics: ["Lesson 1"],
      examYear: 2026,
      examSemester: 1,
      examCategory: "MIDTERM",
    },
    examStats: null,
    schoolName: "가람고",
    schoolId: null,
    examType: "blank",
    fileUrls: `exam-analysis/${A}/11111111-1111-4111-8111-111111111111.pdf`,
    fileType: "pdf",
    status: "COMPLETED",
    analysisStep: 4,
    errorMessage: null,
    createdAt: t0,
    updatedAt: t0,
    ...over,
  };
}
const q = (n: string, extra: Record<string, unknown> = {}) => ({
  question_number: n,
  question_format: "objective",
  difficulty: "2",
  question_type: "grammar",
  ability_domain: "accuracy",
  points: 5,
  topic: "고1 영어 > 문법 > 관계대명사",
  ai_comment: "관계대명사를 고르는 문제입니다. 선행사를 먼저 찾으면 됩니다.",
  ...extra,
});
const questions = () => [
  q("1"),
  q("2", {
    question_type: "reading",
    ability_domain: "reasoning",
    topic: "고1 영어 > 독해 > 주제",
  }),
  q("서술형1", {
    question_format: "essay",
    question_type: "writing",
    ability_domain: "expression",
    difficulty: "4",
    difficulty_reason: "조건 세 가지를 지키며 문장을 직접 써야 한다",
    points: 10,
    topic: "고1 영어 > 쓰기 > 조건 영작",
  }),
];
function analysisRow(id: string, paperId: string, qs: unknown[]) {
  return {
    id,
    examPaperId: paperId,
    questions: qs,
    summary: { difficulty_distribution: {}, type_distribution: {} },
    markDetection: null,
    crossValidation: null,
    modelVersion: "claude-sonnet-5-5 / prompt en-v1.5.0",
    totalQuestions: qs.length,
    totalPoints: 20,
    earnedPoints: null,
    analyzedAt: t0,
    analyzedBy: users.teacher,
    createdAt: t0,
  };
}

const report = {
  headline: "어법 판단과 조건에 맞춘 쓰기를 함께 요구한 시험",
  dek: "문장 속 어법을 정확히 판단하고 글의 중심 내용을 찾으며 조건에 맞게 답을 직접 쓰는 힘을 함께 확인했습니다.",
  overview:
    "객관식과 서술형이 함께 나온 시험입니다. 어법 문항은 문장의 짜임을 보고 맞는 형태를 고르는 힘을, 독해 문항은 글의 흐름을 따라 중심 내용을 찾는 힘을 요구합니다. 서술형은 답을 직접 써야 하므로 조건을 끝까지 읽고 지키는 습관이 필요합니다.",
  features: [
    {
      title: "선행사를 찾아 관계대명사를 고르는 문항",
      body: "이 문항은 문장 안에서 선행사를 먼저 찾고 그에 맞는 관계대명사를 고르는 판단을 요구합니다. 선행사를 놓치면 헷갈릴 수 있으니 수식 관계를 표시하며 읽는 연습이 도움이 됩니다.",
      refs: ["1"],
    },
    {
      title: "글의 중심 내용을 찾는 독해 문항",
      body: "이 문항은 글 전체의 흐름을 따라가며 필자가 말하려는 중심 내용을 찾는 힘을 요구합니다. 세부 내용에 머물면 헷갈릴 수 있으니 문단마다 핵심 문장을 표시하며 읽는 연습이 필요합니다.",
      refs: ["2"],
    },
  ],
  representatives: [],
  actions: [],
  difficulty: {
    body: "난도는 대체로 기본 수준으로 판단되었지만 서술형 문항은 조건을 지키며 답을 직접 써야 해서 높은 단계로 판단되었습니다. 조건을 하나씩 확인하는 연습이 필요합니다.",
    refs: ["서술형1"],
  },
  conclusion:
    "이번 시험은 어법과 독해의 기본 판단에 더해 조건에 맞게 답을 쓰는 힘을 확인했습니다. 문장의 짜임을 표시하며 읽고 쓰기 조건을 점검하는 습관을 꾸준히 들이면 다음 학습에 도움이 됩니다.",
};
const claudeReply = (text: string) => ({
  text,
  model: "claude-sonnet-5-5",
  stopReason: "end_turn",
  usage: {
    inputTokens: 3000,
    outputTokens: 1500,
    cacheReadInputTokens: 0,
    cacheCreationInputTokens: 0,
  },
  costNanoUsd: 30_000_000,
  elapsedMs: 10,
});

const req = (method: string, path: string, body?: unknown) =>
  new Request(`http://localhost${path}`, {
    method,
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
const ctx = <T extends Record<string, string>>(params: T) => ({
  params: Promise.resolve(params),
});
const generate = (id = "pE", body?: unknown) =>
  englishCommentary.POST(
    req("POST", `/api/exam-analysis/english/${id}/commentary`, body),
    ctx({ id }),
  );

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  h.tables = {
    paper: [
      paper(),
      paper({ id: "pM", subject: "MATH", title: "가람중 수학" }),
    ],
    analysis: [
      analysisRow("aE", "pE", questions()),
      analysisRow("aM", "pM", [q("1")]),
    ],
    extension: [],
    correction: [],
    school: [],
    user: Object.values(users).map((id) => ({ id, name: id.slice(0, 2) })),
  };
  h.db = createFakeDb(h.tables);
  h.account = who("teacher");
  h.callClaude.mockReset();
  h.storage.read.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

describe("영어 총평 만들기", () => {
  it("공용 Claude 전송으로 만들고 같은 표에 영어 꼴로 저장 · 시험지 한 장과 목록이 «있음»", async () => {
    h.callClaude.mockResolvedValue(claudeReply(JSON.stringify(report)));
    const res = await generate();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data[0]).toMatchObject({
      agentType: "commentary",
      status: "completed",
    });
    expect(h.callClaude).toHaveBeenCalledTimes(1);
    const sent = h.callClaude.mock.calls[0]![0];
    expect(sent.system).toContain("영어 시험을 학부모에게 설명하는 분석가");
    expect(sent.prompt).toContain("## 어려운 문항");
    expect(sent.effort).toBe("low");

    const row = h.tables.extension.find((e) => e.analysisId === "aE")!;
    expect(row).toMatchObject({ agentType: "commentary", errorMessage: null });
    expect(row.result).toMatchObject({
      kind: "english-commentary",
      report: { headline: report.headline },
    });
    // 든 토큰은 분석 행 summary.usage 에
    const summary = h.tables.analysis.find((a) => a.id === "aE")!
      .summary as Record<string, unknown>;
    expect(summary.usage).toBeTruthy();

    const detail = await (
      await englishPaper.GET(
        req("GET", "/api/exam-analysis/english/pE"),
        ctx({ id: "pE" }),
      )
    ).json();
    expect(detail.data.commentary.state).toBe("ready");
    expect(detail.data.commentary.result).toMatchObject({
      kind: "english-commentary",
    });
    const list = await (
      await englishList.GET(req("GET", "/api/exam-analysis/english"))
    ).json();
    expect(list.data[0]).toMatchObject({ id: "pE", commentary: "ready" });
  });

  it("같은 입력으로 다시 누르면 AI 를 부르지 않는다 · 다시 만들기(forceRegenerate)는 부른다", async () => {
    h.callClaude.mockResolvedValue(claudeReply(JSON.stringify(report)));
    await generate();
    await generate();
    expect(h.callClaude).toHaveBeenCalledTimes(1);
    await generate("pE", { forceRegenerate: true });
    expect(h.callClaude).toHaveBeenCalledTimes(2);
  });

  it("🔴 수학 시험지는 404 · 수학 총평 라우트는 영어 시험지를 404 · 다른 지점은 404", async () => {
    expect((await generate("pM")).status).toBe(404);
    const math = await mathExtended.POST(
      req("POST", "/api/exam-analysis/pE/analyze-extended", {
        agents: ["commentary"],
      }),
      ctx({ id: "pE" }),
    );
    expect(math.status).toBe(404);
    h.account = who("other");
    expect((await generate()).status).toBe(404);
    expect(h.callClaude).not.toHaveBeenCalled();
  });

  it("준비 안 됨(배점 합계 ≠ 만점)은 400 · AI 를 부르지 않는다", async () => {
    h.tables.analysis[0]!.totalPoints = 30;
    const res = await generate();
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("COMMENTARY_NOT_READY");
    expect(h.callClaude).not.toHaveBeenCalled();
  });

  it("진행 중(만료 전)이면 409", async () => {
    h.tables.extension.push({
      id: "x1",
      analysisId: "aE",
      agentType: "commentary",
      result: {
        kind: "english-commentary",
        contract: 1,
        run: {
          token: "t",
          startedAt: new Date().toISOString(),
          inputSignature: "s",
        },
      },
      errorMessage: null,
      lastRunBy: users.teacher,
      lastRunAt: new Date(),
      createdAt: new Date(),
    });
    expect((await generate()).status).toBe(409);
    expect(h.callClaude).not.toHaveBeenCalled();
  });

  it("두 번 다 품질 기준을 못 넘으면 실패 기록 · 목록은 «실패»", async () => {
    h.callClaude.mockResolvedValue(claudeReply("총평입니다"));
    const body = await (await generate()).json();
    expect(body.data[0]).toMatchObject({ status: "failed" });
    expect(h.callClaude).toHaveBeenCalledTimes(2);
    const list = await (
      await englishList.GET(req("GET", "/api/exam-analysis/english"))
    ).json();
    expect(list.data[0].commentary).toBe("failed");
  });
});

describe("재분석 — 총평 옮기기", () => {
  it("유효한 총평이 «이전 근거» 표시와 함께 새 분석으로 옮겨진다", async () => {
    h.callClaude.mockResolvedValueOnce(claudeReply(JSON.stringify(report)));
    await generate();
    h.storage.read.mockImplementation(async (key: string) => ({
      key,
      bytes: new TextEncoder().encode("%PDF-1.7\n"),
      mime: "application/pdf",
      sha256: "sha",
    }));
    h.callClaude.mockResolvedValueOnce(
      claudeReply(
        JSON.stringify({
          exam_info: { total_questions: 3, total_points: 20 },
          summary: {},
          questions: questions(),
        }),
      ),
    );
    const res = await englishAnalyze.POST(
      req("POST", "/api/exam-analysis/english/pE/analyze"),
      ctx({ id: "pE" }),
    );
    expect(res.status).toBe(200);
    const fresh = h.tables.analysis.find((a) => a.examPaperId === "pE")!;
    expect(fresh.id).not.toBe("aE");
    const moved = h.tables.extension.find(
      (e) => e.analysisId === fresh.id && e.agentType === "commentary",
    )!;
    expect(moved.result).toMatchObject({
      kind: "english-commentary",
      migratedFrom: { analysisId: "aE" },
      run: null,
    });
  });
});
