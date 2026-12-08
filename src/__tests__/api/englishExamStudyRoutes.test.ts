// 메모리 DB · 가짜 Claude — 운영 · 공유 DB 와 유료 API 에 닿지 않는다. 시험지 · 학교 이름은 합성이다.
/**
 * 오늘 영어 «기출분석» 3단계 — 학습 대책의 단어 · 구문 정리 라우트(`/api/exam-analysis/english/[id]/study`).
 * 지키는 것: 영어 시험지만(수학 · 다른 지점은 404) · 공용 Claude 전송으로 시험지 한 벌을 한 번 · 같은 표
 * (`mathlab_exam_analysis_extension`, agentType `english-study`)에 저장 · 같은 입력이면 다시 부르지 않는다(판 번호) ·
 * 다시 정리(forceRegenerate)는 부른다 · AI 실패면 문항 분석분으로 돌려주되 실패 표시를 남긴다 · 사용량이 분석 행에 쌓인다 ·
 * GET 은 저장분만 읽는다(AI 없음).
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

import * as study from "@/app/api/exam-analysis/english/[id]/study/route";
import { ExamClaudeError } from "@/lib/exam-analysis/claudeTransport";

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
    examScope: null,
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
  question_type: "reading",
  ability_domain: "detail",
  points: 5,
  topic: "고1 영어 > 독해 > 빈칸 추론 (단어·구)",
  ai_comment: "빈칸 앞뒤 단서를 찾는 문제입니다.",
  key_vocab: [{ word: "decline", meaning: "줄다" }],
  ...extra,
});
function analysisRow(id: string, paperId: string, qs: unknown[]) {
  return {
    id,
    examPaperId: paperId,
    questions: qs,
    summary: {},
    markDetection: null,
    crossValidation: null,
    modelVersion: "claude-sonnet-5-5 / prompt en-v1.6.0",
    totalQuestions: qs.length,
    totalPoints: 10,
    earnedPoints: null,
    analyzedAt: t0,
    analyzedBy: users.teacher,
    createdAt: t0,
  };
}
const usage = {
  inputTokens: 2000,
  outputTokens: 800,
  cacheReadInputTokens: 0,
  cacheCreationInputTokens: 0,
};
const aiPack = {
  vocab: [
    {
      word: "decrease",
      meaning: "줄다",
      count: 2,
      trap: true,
      questions: ["1"],
      original: "decline",
    },
  ],
  structures: [
    { pattern: "so ~ that", meaning: "너무 ~해서", count: 1, questions: ["2"] },
  ],
};
const reply = (text: string) => ({
  text,
  model: "claude-sonnet-5-5",
  stopReason: "end_turn",
  usage,
  costNanoUsd: 20_000_000,
  elapsedMs: 10,
});

const req = (method: string, path: string, body?: unknown) =>
  new Request(`http://localhost${path}`, {
    method,
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const post = (id = "pE", body: unknown = {}) =>
  study.POST(
    req("POST", `/api/exam-analysis/english/${id}/study`, body),
    ctx(id),
  );
const get = (id = "pE") =>
  study.GET(req("GET", `/api/exam-analysis/english/${id}/study`), ctx(id));
const row = () =>
  h.tables.extension.find(
    (e) => e.analysisId === "aE" && e.agentType === "english-study",
  );

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  h.tables = {
    paper: [
      paper(),
      paper({ id: "pM", subject: "MATH", title: "가람중 수학" }),
    ],
    analysis: [
      analysisRow("aE", "pE", [q("1"), q("2")]),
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
  h.storage.read.mockImplementation(async (key: string) => ({
    key,
    bytes: new TextEncoder().encode("%PDF-1.7\n"),
    mime: "application/pdf",
    sha256: "sha",
  }));
});
afterEach(() => vi.unstubAllEnvs());

describe("영어 학습 대책 — 단어 · 구문 정리", () => {
  it("시험지 한 벌을 공용 Claude 전송으로 한 번 · 영어 꼴로 저장 · 사용량은 분석 행에", async () => {
    h.callClaude.mockResolvedValue(reply(JSON.stringify(aiPack)));
    const res = await post();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toMatchObject({ source: "exam", version: "es-v1.2.0" });
    expect(body.data.vocab[0]).toMatchObject({
      word: "decrease",
      original: "decline",
      questions: ["1"],
    });
    expect(h.callClaude).toHaveBeenCalledTimes(1);
    const sent = h.callClaude.mock.calls[0]![0];
    expect(sent.files).toHaveLength(1);
    expect(sent.files[0].mime).toBe("application/pdf");
    expect(sent.effort).toBe("low");
    expect(row()).toMatchObject({
      errorMessage: null,
      lastRunBy: users.teacher,
    });
    const summary = h.tables.analysis.find((a) => a.id === "aE")!
      .summary as Record<string, unknown>;
    expect(summary.usage).toMatchObject({ calls: 1 });

    // GET 은 저장분만 — AI 를 부르지 않는다
    const g = await (await get()).json();
    expect(g.data).toMatchObject({
      analysisId: "aE",
      current: true,
      incomplete: false,
    });
    expect(g.data.pack.vocab[0].word).toBe("decrease");
    expect(h.callClaude).toHaveBeenCalledTimes(1);
  });

  it("같은 입력으로 다시 누르면 부르지 않는다 · 다시 정리(forceRegenerate)는 부른다", async () => {
    h.callClaude.mockResolvedValue(reply(JSON.stringify(aiPack)));
    await post();
    await post();
    expect(h.callClaude).toHaveBeenCalledTimes(1);
    await post("pE", { forceRegenerate: true });
    expect(h.callClaude).toHaveBeenCalledTimes(2);
  });

  it("옛 판으로 저장된 팩은 캐시로 쓰지 않는다", async () => {
    h.tables.extension.push({
      id: "x1",
      analysisId: "aE",
      agentType: "english-study",
      result: { ...aiPack, source: "exam", version: "es-v1.1.0" },
      errorMessage: null,
      lastRunBy: users.teacher,
      lastRunAt: t0,
      createdAt: t0,
    });
    h.callClaude.mockResolvedValue(reply(JSON.stringify(aiPack)));
    await post();
    expect(h.callClaude).toHaveBeenCalledTimes(1);
    expect((row()!.result as { version: string }).version).toBe("es-v1.2.0");
  });

  it("AI 가 실패하면 문항 분석분을 돌려주고 실패 표시를 남긴다(다음 요청에 다시) · 든 토큰도 쌓는다", async () => {
    h.callClaude.mockRejectedValue(
      new ExamClaudeError("claude-stop-reason", {
        stopReason: "max_tokens",
        usage,
        costNanoUsd: 5,
      }),
    );
    const body = await (await post()).json();
    expect(body.data).toMatchObject({ source: "questions" });
    expect(body.data.vocab[0]).toMatchObject({
      word: "decline",
      questions: ["1", "2"],
    });
    expect(row()!.errorMessage).toBeTruthy();
    expect(row()!.errorMessage).not.toContain("claude");
    const summary = h.tables.analysis.find((a) => a.id === "aE")!
      .summary as Record<string, unknown>;
    expect(summary.usage).toMatchObject({ calls: 1 });
    // 실패 표시가 있으니 다음 요청은 다시 부른다
    h.callClaude.mockResolvedValue(reply(JSON.stringify(aiPack)));
    await post();
    expect(h.callClaude).toHaveBeenCalledTimes(2);
  });

  it("🔴 수학 시험지 · 다른 지점은 404 · AI 를 부르지 않는다", async () => {
    expect((await post("pM")).status).toBe(404);
    expect((await get("pM")).status).toBe(404);
    h.account = who("other");
    expect((await post()).status).toBe(404);
    expect(h.callClaude).not.toHaveBeenCalled();
  });

  it("분석이 없으면 400 · 시험지 파일이 없으면 문항 분석분을 저장(실패 아님)", async () => {
    h.tables.analysis = h.tables.analysis.filter((a) => a.id !== "aE");
    expect((await post()).status).toBe(400);
    h.tables.analysis.push(analysisRow("aE", "pE", [q("1")]));
    h.tables.paper[0]!.fileUrls = "";
    const body = await (await post()).json();
    expect(body.data.source).toBe("questions");
    expect(row()!.errorMessage).toBeNull();
    expect(h.callClaude).not.toHaveBeenCalled();
  });
});
