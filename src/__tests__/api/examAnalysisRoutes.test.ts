// 메모리 DB · 가짜 저장소 · 가짜 Claude — 운영 · 공유 DB 와 유료 API 에 닿지 않는다.
/**
 * 기출분석 라우트(`/api/exam-analysis/**`) — 권한 범위 · 올리기 · 분석 · 교정.
 * 지키는 것: 같은 지점끼리는 서로 보고 고친다 · 다른 지점은 404 · 지점 없는 계정은 올리지 못한다(403 문장) ·
 * 열기 전 최고관리자 밖은 404 · 재분석 실패는 옛 분석을 지우지 않는다 · 선생님 교정은 재분석 뒤에도 남는다.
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
    createUploadUrl: vi.fn(
      async (key: string) => `https://x.supabase.co/upload/${key}?token=t`,
    ),
    read: vi.fn(),
    remove: vi.fn(async () => {}),
  },
  callClaude: vi.fn(),
  /** 메뉴를 연 뒤의 동작을 본다(지점 사람의 범위) — «열기 전» 시험만 false */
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
vi.mock("@/lib/exam-analysis/claudeTransport", async (load) => ({
  ...(await load<typeof import("@/lib/exam-analysis/claudeTransport")>()),
  callClaude: h.callClaude,
}));

import * as list from "@/app/api/exam-analysis/route";
import * as uploadUrls from "@/app/api/exam-analysis/signed-upload-urls/route";
import * as paperRoute from "@/app/api/exam-analysis/[id]/route";
import * as analyze from "@/app/api/exam-analysis/[id]/analyze/route";
import * as results from "@/app/api/exam-analysis/[id]/results/route";
import * as question from "@/app/api/exam-analysis/[id]/questions/[questionNumber]/route";
import * as schoolSearch from "@/app/api/exam-analysis/school-search/route";
import * as nearby from "@/app/api/exam-analysis/nearby-count/route";
import * as paperFiles from "@/app/api/exam-analysis/[id]/files/route";
import * as sectionImage from "@/app/api/exam-analysis/[id]/upload-section-image/route";
import { ExamClaudeError } from "@/lib/exam-analysis/claudeTransport";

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
const keyA2 = `exam-analysis/${A}/22222222-2222-4222-8222-222222222222.png`;

const t0 = new Date("2026-12-01T00:00:00Z");
function paper(over: Record<string, unknown> = {}) {
  return {
    id: "pA",
    branchId: A,
    teacherId: users.teacher,
    studentId: null,
    title: "가람중 2026 1학기 중간",
    subject: "MATH",
    grade: "중1",
    category: null,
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
  question_type: "number",
  ability_domain: "calculation",
  points: 5,
  topic: "중1 수학 > 소인수분해 > 소인수분해",
  ai_comment: "소인수분해한다.",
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
    modelVersion: "old",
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

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  h.tables = {
    paper: [
      paper(),
      paper({
        id: "pA2",
        teacherId: users.owner,
        title: "누리중 2025 2학기 기말",
        grade: "중2",
        status: "FAILED",
        createdAt: new Date("2026-11-01T00:00:00Z"),
      }),
      paper({
        id: "pB",
        branchId: B,
        teacherId: users.other,
        title: "다른 지점 시험지",
      }),
      paper({ id: "pEng", subject: "ENGLISH", title: "영어 시험지" }),
    ],
    analysis: [analysisRow("aA", "pA", [q(1), q(2)])],
    extension: [
      {
        id: "e1",
        analysisId: "aA",
        agentType: "commentary",
        result: { overall_comment: "총평 첫 줄" },
        errorMessage: null,
        createdAt: t0,
      },
      {
        id: "e2",
        analysisId: "aA",
        agentType: "template",
        result: { theme: "blue" },
        errorMessage: null,
        createdAt: t0,
      },
    ],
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

describe("범위 — 같은 지점끼리 · 다른 지점은 없다", () => {
  it("목록: 강사는 자기 지점의 수학 시험지 전부(다른 사람이 올린 것도)", async () => {
    const res = await list.GET(req("GET", "/api/exam-analysis"));
    const body = await res.json();
    expect(body.data.map((p: { id: string }) => p.id)).toEqual(["pA", "pA2"]);
    expect(body.data[0]).toMatchObject({
      commentary: "ready",
      totalQuestions: 2,
      teacher: { name: "teacher" },
    });
    expect(body.meta).toMatchObject({ total: 2, canUpload: true });
    expect(
      body.meta.owners.map((o: { name: string }) => o.name).sort(),
    ).toEqual(["owner", "teacher"]);
  });

  it("목록 거르기: 학년 · 분석 상태 · 총평 · 만든 사람 · 찾기", async () => {
    const get = async (qs: string) =>
      (
        await (await list.GET(req("GET", `/api/exam-analysis?${qs}`))).json()
      ).data.map((p: { id: string }) => p.id);
    expect(await get("grade=중2")).toEqual(["pA2"]);
    expect(await get("status=FAILED")).toEqual(["pA2"]);
    expect(await get("commentary=ready")).toEqual(["pA"]);
    expect(await get("commentary=none")).toEqual(["pA2"]);
    expect(await get(`teacherId=${users.owner}`)).toEqual(["pA2"]);
    expect(await get("q=누리")).toEqual(["pA2"]);
  });

  it("최고관리자는 모든 지점 · 지점이 없어도 올릴 수 있다(원장님 2026-12-08)", async () => {
    h.account = who("admin");
    const body = await (
      await list.GET(req("GET", "/api/exam-analysis"))
    ).json();
    expect(body.data.map((p: { id: string }) => p.id).sort()).toEqual([
      "pA",
      "pA2",
      "pB",
    ]);
    expect(body.meta.canUpload).toBe(true);
  });

  it("지점 없는 일반 계정 — 빈 목록 · 올리기 불가로 알린다", async () => {
    h.account = { ...who("teacher"), branchId: null, branchRole: null };
    const body = await (
      await list.GET(req("GET", "/api/exam-analysis"))
    ).json();
    expect(body.data).toEqual([]);
    expect(body.meta.canUpload).toBe(false);
  });

  it("🔴 다른 지점 시험지는 읽기 · 고치기 · 지우기 · 분석 · 교정 모두 404", async () => {
    h.account = who("other");
    expect(
      (
        await paperRoute.GET(
          req("GET", "/api/exam-analysis/pA"),
          ctx({ id: "pA" }),
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await paperRoute.PATCH(
          req("PATCH", "/api/exam-analysis/pA", { title: "x" }),
          ctx({ id: "pA" }),
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await paperRoute.DELETE(
          req("DELETE", "/api/exam-analysis/pA"),
          ctx({ id: "pA" }),
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await analyze.POST(
          req("POST", "/api/exam-analysis/pA/analyze"),
          ctx({ id: "pA" }),
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await results.GET(
          req("GET", "/api/exam-analysis/pA/results"),
          ctx({ id: "pA" }),
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await question.PATCH(
          req("PATCH", "/api/exam-analysis/pA/questions/1", {
            analysisId: "aA",
            difficulty: "4",
          }),
          ctx({ id: "pA", questionNumber: "1" }),
        )
      ).status,
    ).toBe(404);
    expect(h.tables.paper.find((p) => p.id === "pA")?.title).toBe(
      "가람중 2026 1학기 중간",
    );
    expect(h.tables.analysis).toHaveLength(1);
  });

  it("영어 시험지는 이 메뉴에 없다", async () => {
    expect(
      (
        await paperRoute.GET(
          req("GET", "/api/exam-analysis/pEng"),
          ctx({ id: "pEng" }),
        )
      ).status,
    ).toBe(404);
  });

  it("🔴 열기 전: 원장 · 강사는 메뉴가 새어 들어와도 모든 라우트가 404", async () => {
    h.open = false;
    for (const kind of ["owner", "teacher"] as const) {
      h.account = { ...who(kind), isSuperAdmin: false };
      // 세션 메뉴에 examAnalysis 가 있어도 — 판정은 메뉴에만 맡기지 않는다
      const calls = [
        list.GET(req("GET", "/api/exam-analysis")),
        list.POST(req("POST", "/api/exam-analysis", {})),
        uploadUrls.POST(
          req("POST", "/api/exam-analysis/signed-upload-urls", {}),
        ),
        paperRoute.GET(req("GET", "/api/exam-analysis/pA"), ctx({ id: "pA" })),
        analyze.POST(
          req("POST", "/api/exam-analysis/pA/analyze"),
          ctx({ id: "pA" }),
        ),
        schoolSearch.GET(req("GET", "/api/exam-analysis/school-search?q=가람")),
        nearby.GET(
          req("GET", "/api/exam-analysis/nearby-count?examPaperId=pA"),
        ),
      ];
      for (const res of await Promise.all(calls)) expect(res.status).toBe(404);
    }
  });
});

describe("올리기", () => {
  beforeEach(() => {
    h.account = { ...who("adminWithBranch") };
  });

  it("서명 주소: 키는 서버가 짓는다 — 이 지점 폴더 · 파일 이름은 쓰지 않는다", async () => {
    const res = await uploadUrls.POST(
      req("POST", "/api/exam-analysis/signed-upload-urls", {
        files: [
          { name: "../../가람중.pdf", type: "application/pdf", size: 1000 },
        ],
      }),
    );
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data[0].key).toMatch(
      new RegExp(`^exam-analysis/${A}/[0-9a-f-]{36}\\.pdf$`),
    );
    expect(body.data[0].key).not.toContain("가람");
  });

  it("서명 주소: 한 파일 20MB · 한 시험지 23MB · 허용 형식만", async () => {
    const post = (files: unknown[]) =>
      uploadUrls.POST(
        req("POST", "/api/exam-analysis/signed-upload-urls", { files }),
      );
    expect(
      (
        await post([
          { name: "a.pdf", type: "application/pdf", size: 21 * 1024 * 1024 },
        ])
      ).status,
    ).toBe(400);
    expect(
      (
        await post([
          { name: "a.pdf", type: "application/pdf", size: 12 * 1024 * 1024 },
          { name: "b.pdf", type: "application/pdf", size: 12 * 1024 * 1024 },
        ])
      ).status,
    ).toBe(400);
    expect(
      (await post([{ name: "a.heic", type: "image/heic", size: 10 }])).status,
    ).toBe(400);
  });

  it("🔴 지점 없는 최고관리자 — 서명 주소는 «지점 없음» 폴더 · 시험지는 지점 칸이 빈 채로(원장님 2026-12-08)", async () => {
    h.account = who("admin");
    const urls = await uploadUrls.POST(
      req("POST", "/api/exam-analysis/signed-upload-urls", {
        files: [{ name: "a.pdf", type: "application/pdf", size: 10 }],
      }),
    );
    expect(urls.status).toBe(200);
    const key = (await urls.json()).data[0].key as string;
    expect(key).toMatch(/^exam-analysis\/none\/[0-9a-f-]{36}\.pdf$/);
    const res = await list.POST(
      req("POST", "/api/exam-analysis", {
        title: "가람중 2026 2학기 기말",
        grade: "중2",
        fileKeys: [key],
      }),
    );
    expect(res.status).toBe(201);
    const { id } = (await res.json()).data;
    expect(h.tables.paper.find((p) => p.id === id)).toMatchObject({
      branchId: null,
      teacherId: users.admin,
      status: "PENDING",
    });
  });

  it("🔴 지점 없는 최고관리자도 지점 폴더의 키 · 지점 사람도 «지점 없음» 폴더의 키는 못 쓴다", async () => {
    h.account = who("admin");
    const noneKey = `exam-analysis/none/33333333-3333-4333-8333-333333333333.pdf`;
    const make = (fileKeys: string[]) =>
      list.POST(
        req("POST", "/api/exam-analysis", {
          title: "t",
          grade: "중1",
          fileKeys,
        }),
      );
    expect((await make([keyA1])).status).toBe(400);
    h.account = who("teacher");
    expect((await make([noneKey])).status).toBe(400);
    expect(h.storage.read).not.toHaveBeenCalled();
  });

  it("🔴 지점 없는 일반 계정은 403 — 문장 그대로", async () => {
    h.account = { ...who("teacher"), branchId: null, branchRole: null };
    for (const res of [
      await uploadUrls.POST(
        req("POST", "/api/exam-analysis/signed-upload-urls", {
          files: [{ name: "a.pdf", type: "application/pdf", size: 10 }],
        }),
      ),
      await list.POST(
        req("POST", "/api/exam-analysis", {
          title: "t",
          grade: "중1",
          fileKeys: [keyA1],
        }),
      ),
    ]) {
      expect(res.status).toBe(403);
      expect((await res.json()).error.message).toBe(
        "지점에 속한 계정에서 올릴 수 있습니다",
      );
    }
  });

  it("만들기: 서버가 다시 읽어 sha256 을 exam_scope.fileSha256 에 — 첫 파일 형식이 fileType", async () => {
    const res = await list.POST(
      req("POST", "/api/exam-analysis", {
        title: " 가람중 2026 1학기 기말 ",
        grade: "중1",
        schoolName: "가람중",
        examYear: 2026,
        examSemester: 1,
        examCategory: "FINAL",
        examScope: ["소인수분해"],
        fileKeys: [keyA1, keyA2],
      }),
    );
    expect(res.status).toBe(201);
    const { id } = (await res.json()).data;
    const row = h.tables.paper.find((p) => p.id === id)!;
    expect(row).toMatchObject({
      branchId: A,
      teacherId: users.admin,
      title: "가람중 2026 1학기 기말",
      subject: "MATH",
      examType: "blank",
      fileUrls: `${keyA1},${keyA2}`,
      fileType: "pdf",
      status: "PENDING",
    });
    expect(row.examScope).toEqual({
      topics: ["소인수분해"],
      examYear: 2026,
      examSemester: 1,
      examCategory: "FINAL",
      fileSha256: ["sha-of-1111.pdf", "sha-of-2222.png"],
    });
  });

  it("🔴 다른 지점 폴더 · 옛 키 · 같은 키 두 번은 받지 않는다", async () => {
    for (const fileKeys of [
      [`exam-analysis/${B}/11111111-1111-4111-8111-111111111111.pdf`],
      ["exam-analysis/1733900000000-ab12cd.pdf"],
      [keyA1, keyA1],
    ]) {
      const res = await list.POST(
        req("POST", "/api/exam-analysis", {
          title: "t",
          grade: "중1",
          fileKeys,
        }),
      );
      expect(res.status).toBe(400);
    }
    expect(h.storage.read).not.toHaveBeenCalled();
  });

  it("올렸다던 파일이 없거나 형식이 아니면 만들지 않는다", async () => {
    h.storage.read.mockRejectedValueOnce(new Error("http-404"));
    const before = h.tables.paper.length;
    const res = await list.POST(
      req("POST", "/api/exam-analysis", {
        title: "t",
        grade: "중1",
        fileKeys: [keyA1],
      }),
    );
    expect(res.status).toBe(400);
    expect(h.tables.paper).toHaveLength(before);
  });
});

describe("시험지 — 학교 공지 지표 · 지우기", () => {
  it("총평 — 저장된 결과 전체를 실어 준다(총평지가 그린다) · 없거나 실패면 null(ea-commentary)", async () => {
    h.account = who("teacher");
    const read = async () =>
      (
        await (
          await paperRoute.GET(
            req("GET", "/api/exam-analysis/pA"),
            ctx({ id: "pA" }),
          )
        ).json()
      ).data.commentary;
    expect(await read()).toEqual({
      state: "ready",
      overallComment: "총평 첫 줄",
      result: { overall_comment: "총평 첫 줄" },
    });
    h.tables.extension[0]!.errorMessage = "실패";
    expect(await read()).toEqual({
      state: "failed",
      overallComment: null,
      result: null,
    });
    h.tables.extension.splice(0, 1);
    expect(await read()).toEqual({
      state: "none",
      overallComment: null,
      result: null,
    });
  });

  it("🔴 지표의 입력자 · 시각은 서버가 찍는다(보낸 값은 버린다)", async () => {
    const res = await paperRoute.PATCH(
      req("PATCH", "/api/exam-analysis/pA", {
        examStats: {
          subjectAverage: 73.4,
          examinees: 188,
          enteredBy: "사칭",
          achievement: { A: 20 },
        },
      }),
      ctx({ id: "pA" }),
    );
    expect(res.status).toBe(200);
    const stored = h.tables.paper.find((p) => p.id === "pA")!
      .examStats as Record<string, unknown>;
    expect(stored.subjectAverage).toBe(73.4);
    expect(stored.enteredBy).toBe("teacher");
    expect(typeof stored.enteredAt).toBe("string");
    const detail = (await res.json()).data;
    expect(detail.examStats.subjectAverage).toBe(73.4);
  });

  it("지표를 비우면 칸이 null", async () => {
    await paperRoute.PATCH(
      req("PATCH", "/api/exam-analysis/pA", {
        examStats: { subjectAverage: 70 },
      }),
      ctx({ id: "pA" }),
    );
    await paperRoute.PATCH(
      req("PATCH", "/api/exam-analysis/pA", { examStats: null }),
      ctx({ id: "pA" }),
    );
    expect(h.tables.paper.find((p) => p.id === "pA")!.examStats).toBeNull();
  });

  it("시험 범위를 고쳐도 파일 지문은 남는다 · 과목은 못 바꾼다", async () => {
    await paperRoute.PATCH(
      req("PATCH", "/api/exam-analysis/pA", {
        examScope: { topics: ["정수"], examYear: 2025 },
        subject: "ENGLISH",
      }),
      ctx({ id: "pA" }),
    );
    const row = h.tables.paper.find((p) => p.id === "pA")!;
    expect(row.examScope).toMatchObject({
      topics: ["정수"],
      examYear: 2025,
      fileSha256: ["aa"],
    });
    expect(row.subject).toBe("MATH");
  });

  it("지우기: 행 · 분석 · 원본 파일", async () => {
    const res = await paperRoute.DELETE(
      req("DELETE", "/api/exam-analysis/pA"),
      ctx({ id: "pA" }),
    );
    expect(res.status).toBe(200);
    expect(h.tables.paper.some((p) => p.id === "pA")).toBe(false);
    expect(h.tables.analysis).toHaveLength(0);
    expect(h.storage.remove).toHaveBeenCalledWith([keyA1]);
  });

  it("🔴 분석 중이면 409 — 지우지 않는다(분석 행이 사라진 시험지에 결과가 붙지 않게 · ea-polish)", async () => {
    h.tables.paper[0]!.status = "ANALYZING";
    h.tables.paper[0]!.updatedAt = new Date();
    const res = await paperRoute.DELETE(
      req("DELETE", "/api/exam-analysis/pA"),
      ctx({ id: "pA" }),
    );
    expect(res.status).toBe(409);
    expect((await res.json()).error.message).toBe(
      "분석 중인 시험지는 지울 수 없습니다. 끝난 뒤 지워 주세요.",
    );
    expect(h.tables.paper.some((p) => p.id === "pA")).toBe(true);
    expect(h.storage.remove).not.toHaveBeenCalled();
  });

  it("시간 제한을 넘겨 갇힌 분석(목록이 실패로 돌리는 것)은 지울 수 있다", async () => {
    h.tables.paper[0]!.status = "ANALYZING";
    h.tables.paper[0]!.updatedAt = new Date(Date.now() - 7 * 60_000);
    const res = await paperRoute.DELETE(
      req("DELETE", "/api/exam-analysis/pA"),
      ctx({ id: "pA" }),
    );
    expect(res.status).toBe(200);
    expect(h.tables.paper.some((p) => p.id === "pA")).toBe(false);
  });

  it("원본 파일 지우기가 실패해도 시험지는 지워진다(mathlab 과 같다)", async () => {
    h.storage.remove.mockRejectedValueOnce(new Error("storage down"));
    const res = await paperRoute.DELETE(
      req("DELETE", "/api/exam-analysis/pA"),
      ctx({ id: "pA" }),
    );
    expect(res.status).toBe(200);
    expect(h.tables.paper.some((p) => p.id === "pA")).toBe(false);
  });
});

describe("분석", () => {
  const full = (questions: unknown[], info: Record<string, unknown> = {}) =>
    JSON.stringify({
      exam_info: {
        total_questions: questions.length,
        total_points: 10,
        ...info,
      },
      summary: {},
      questions,
    });
  const reply = (text: string) => ({
    text,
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
  const run = () =>
    analyze.POST(
      req("POST", "/api/exam-analysis/pA/analyze"),
      ctx({ id: "pA" }),
    );

  it("새 분석을 만들고 옛 것을 지운다 — 템플릿은 옮기고 총평 본문은 옮기지 않는다 · 사용량은 summary.usage", async () => {
    h.callClaude.mockResolvedValue(reply(full([q(1), q(2)])));
    const res = await run();
    expect(res.status).toBe(200);
    const { analysisId } = (await res.json()).data;
    expect(h.tables.analysis.map((a) => a.id)).toEqual([analysisId]);
    const fresh = h.tables.analysis[0]!;
    expect(fresh.modelVersion).toMatch(/^claude-sonnet-5-5 \/ prompt v/);
    expect((fresh.summary as Record<string, unknown>).usage).toMatchObject({
      calls: 1,
      inputTokens: 1000,
      outputTokens: 200,
      costNanoUsd: 4_000_000,
    });
    expect(h.tables.extension.map((e) => e.agentType)).toEqual(["template"]);
    expect(h.tables.extension[0]!.analysisId).toBe(analysisId);
    expect(h.tables.paper[0]).toMatchObject({
      status: "COMPLETED",
      analysisStep: 4,
    });
    // Claude 에는 파일이 PDF 문서로 간다
    expect(h.callClaude.mock.calls[0]![0].files).toEqual([
      { mime: "application/pdf", data: Buffer.from(PDF).toString("base64") },
    ]);
  });

  it("🔴 선생님 교정은 재분석 뒤에도 남는다(새 AI 값은 ai_<field>)", async () => {
    h.tables.analysis[0]!.questions = [
      q(1, { difficulty: "4", ai_difficulty: "2", manually_edited: true }),
      q(2),
    ];
    h.callClaude.mockResolvedValue(
      reply(full([q(1, { difficulty: "3" }), q(2)])),
    );
    await run();
    const first = (
      h.tables.analysis[0]!.questions as Record<string, unknown>[]
    )[0]!;
    expect(first).toMatchObject({
      difficulty: "4",
      ai_difficulty: "3",
      manually_edited: true,
    });
  });

  it("🔴 재분석이 실패하면 옛 분석 · 총평을 그대로 두고 시험지도 전 상태로", async () => {
    h.callClaude.mockRejectedValue(new ExamClaudeError("claude-timeout"));
    const res = await run();
    expect(res.status).toBe(502);
    expect((await res.json()).error.message).toBe(
      "분석 시간이 초과되었습니다. 다시 시도해 주세요. 기존 분석 결과는 그대로 남아 있습니다.",
    );
    expect(h.tables.analysis.map((a) => a.id)).toEqual(["aA"]);
    expect(h.tables.extension).toHaveLength(2);
    expect(h.tables.paper[0]).toMatchObject({
      status: "COMPLETED",
      analysisStep: 4,
      errorMessage: null,
    });
  });

  it("처음 분석이 실패하면 FAILED · 문장에 모델 이름이 없다", async () => {
    h.tables.analysis = [];
    h.tables.extension = [];
    h.callClaude.mockRejectedValue(
      new ExamClaudeError("claude-http-failed", { status: 529 }),
    );
    const res = await run();
    const message = (await res.json()).error.message as string;
    expect(message).toBe(
      "분석 요청이 몰려 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    );
    expect(message).not.toMatch(/claude|anthropic|529/i);
    expect(h.tables.paper[0]).toMatchObject({
      status: "FAILED",
      errorMessage: message,
    });
  });

  it("🔴 이미 돌고 있으면 409 — 아무것도 바꾸지 않고 Claude 도 부르지 않는다", async () => {
    h.tables.paper[0]!.status = "ANALYZING";
    h.tables.paper[0]!.updatedAt = new Date();
    const res = await run();
    expect(res.status).toBe(409);
    expect(h.callClaude).not.toHaveBeenCalled();
    expect(h.tables.analysis.map((a) => a.id)).toEqual(["aA"]);
  });

  it("오래 멈춘 «분석 중»은 다시 잡는다", async () => {
    h.tables.paper[0]!.status = "ANALYZING";
    h.tables.paper[0]!.updatedAt = new Date(Date.now() - 60 * 60_000);
    h.callClaude.mockResolvedValue(reply(full([q(1), q(2)])));
    expect((await run()).status).toBe(200);
  });

  it("키가 없으면 상태를 바꾸지 않고 503", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect((await run()).status).toBe(503);
    expect(h.tables.paper[0]!.status).toBe("COMPLETED");
  });

  it("파일 칸을 못 읽으면 400 — 분석을 시작하지 않는다", async () => {
    h.tables.paper[0]!.fileUrls = "https://evil.example/x.pdf";
    expect((await run()).status).toBe(400);
    expect(h.tables.paper[0]!.status).toBe("COMPLETED");
  });

  it("mathlab 공개 주소로 저장된 복사본도 키로 읽는다", async () => {
    h.tables.paper[0]!.fileUrls =
      "https://abcdefghijklmnopqrst.supabase.co/storage/v1/object/public/uploads/exam-analysis/1733900000000-ab12cd.pdf";
    h.callClaude.mockResolvedValue(reply(full([q(1)])));
    expect((await run()).status).toBe(200);
    expect(h.storage.read).toHaveBeenCalledWith(
      "exam-analysis/1733900000000-ab12cd.pdf",
    );
  });
});

describe("문항 교정", () => {
  const patch = (n: string, body: Record<string, unknown>) =>
    question.PATCH(
      req("PATCH", `/api/exam-analysis/pA/questions/${n}`, body),
      ctx({ id: "pA", questionNumber: n }),
    );

  it("처음 고칠 때 AI 원본을 ai_<field> 에 · 두 번째에는 그대로 · 분포를 다시 센다 · 교정 기록에 지점", async () => {
    expect(
      (await patch("1", { analysisId: "aA", difficulty: "4" })).status,
    ).toBe(200);
    expect(
      (await patch("1", { analysisId: "aA", difficulty: "5" })).status,
    ).toBe(200);
    const first = (
      h.tables.analysis[0]!.questions as Record<string, unknown>[]
    )[0]!;
    expect(first).toMatchObject({
      difficulty: "5",
      ai_difficulty: "2",
      manually_edited: true,
    });
    const summary = h.tables.analysis[0]!.summary as Record<
      string,
      Record<string, number>
    >;
    expect(summary.difficulty_distribution).toMatchObject({ "2": 1, "5": 1 });
    expect(h.tables.correction).toHaveLength(2);
    expect(h.tables.correction[1]).toMatchObject({
      examPaperId: "pA",
      branchId: A,
      questionNumber: "1",
      field: "difficulty",
      aiValue: "2",
      fromValue: "4",
      toValue: "5",
      userId: users.teacher,
    });
  });

  it("같은 지점 원장도 고친다", async () => {
    h.account = who("owner");
    expect(
      (
        await patch("2", {
          analysisId: "aA",
          topic: "중1 수학 > 정수와 유리수 > 정수",
        })
      ).status,
    ).toBe(200);
  });

  it("🔴 그 사이 재분석됐으면 409 · 없는 문항 404 · 수학 칸 밖은 400", async () => {
    expect(
      (await patch("1", { analysisId: "old", difficulty: "4" })).status,
    ).toBe(409);
    expect(
      (await patch("9", { analysisId: "aA", difficulty: "4" })).status,
    ).toBe(404);
    expect(
      (await patch("1", { analysisId: "aA", question_type: "grammar" })).status,
    ).toBe(400);
    expect(h.tables.correction).toHaveLength(0);
  });

  it("서술형 번호(한글)도 찾는다", async () => {
    h.tables.analysis[0]!.questions = [q(1), q("서술형1")];
    expect(
      (
        await patch(encodeURIComponent("서술형1"), {
          analysisId: "aA",
          points: 7,
        })
      ).status,
    ).toBe(200);
  });
});

describe("학교 · 비교 수", () => {
  beforeEach(() => {
    h.tables.school = [
      {
        id: "s1",
        name: "가람중학교",
        schoolType: "middle",
        regionName: "서울",
        city: "서울",
        district: "가구",
        nearbyGroupId: null,
      },
      {
        id: "s2",
        name: "누리중학교",
        schoolType: "middle",
        regionName: "서울",
        city: "서울",
        district: "가구",
        nearbyGroupId: null,
      },
    ];
  });

  it("학교 찾기: «가람중» → 가람 · 중학교", async () => {
    const body = await (
      await schoolSearch.GET(
        req("GET", "/api/exam-analysis/school-search?q=가람중"),
      )
    ).json();
    expect(body.data.map((s: { name: string }) => s.name)).toEqual([
      "가람중학교",
    ]);
  });

  it("주변 학교 수는 보이는 범위 안의 시험지만 센다", async () => {
    h.tables.paper.push(
      paper({ id: "near", schoolId: "s2", title: "누리중 2026 1학기 중간" }),
      paper({
        id: "nearB",
        branchId: B,
        schoolId: "s2",
        title: "누리중 2026 1학기 중간",
      }),
    );
    h.tables.paper[0]!.schoolId = "s1";
    const body = await (
      await nearby.GET(
        req(
          "GET",
          "/api/exam-analysis/nearby-count?schoolId=s1&grade=중1&examPaperId=pA",
        ),
      )
    ).json();
    expect(body.data).toMatchObject({
      nearbyCount: 1,
      nearbySchools: ["누리중학교"],
    });
  });
});

describe("🔴 «지점 없음» 시험지 — 최고관리자만 본다(원장님 2026-12-08)", () => {
  const keyNone = `exam-analysis/none/44444444-4444-4444-8444-444444444444.pdf`;
  beforeEach(() => {
    h.tables.paper.push(
      paper({
        id: "pN",
        branchId: null,
        teacherId: users.admin,
        title: "지점 없는 시험지",
        fileUrls: keyNone,
      }),
    );
    h.tables.analysis.push(analysisRow("aN", "pN", [q(1)]));
  });

  it("지점 사람(원장 · 강사 · 다른 지점)은 목록 · 상세 · 고치기 · 지우기 · 분석 · 결과 · 교정 · 원본 · PNG 모두 못 본다", async () => {
    for (const kind of ["owner", "teacher", "other"] as const) {
      h.account = who(kind);
      const listed = await (
        await list.GET(req("GET", "/api/exam-analysis?q=지점 없는"))
      ).json();
      expect(listed.data).toEqual([]);
      const statuses = [
        await paperRoute.GET(
          req("GET", "/api/exam-analysis/pN"),
          ctx({ id: "pN" }),
        ),
        await paperRoute.PATCH(
          req("PATCH", "/api/exam-analysis/pN", { title: "x" }),
          ctx({ id: "pN" }),
        ),
        await paperRoute.DELETE(
          req("DELETE", "/api/exam-analysis/pN"),
          ctx({ id: "pN" }),
        ),
        await analyze.POST(
          req("POST", "/api/exam-analysis/pN/analyze"),
          ctx({ id: "pN" }),
        ),
        await results.GET(
          req("GET", "/api/exam-analysis/pN/results"),
          ctx({ id: "pN" }),
        ),
        await question.PATCH(
          req("PATCH", "/api/exam-analysis/pN/questions/1", {
            analysisId: "aN",
            difficulty: "4",
          }),
          ctx({ id: "pN", questionNumber: "1" }),
        ),
        await paperFiles.GET(
          req("GET", "/api/exam-analysis/pN/files"),
          ctx({ id: "pN" }),
        ),
        await sectionImage.POST(
          req("POST", "/api/exam-analysis/pN/upload-section-image", {
            section: "s1",
            dataUrl: "data:image/png;base64,iVBORw0KGgo=",
          }),
          ctx({ id: "pN" }),
        ),
      ].map((res) => res.status);
      expect(statuses, kind).toEqual([404, 404, 404, 404, 404, 404, 404, 404]);
    }
    const row = h.tables.paper.find((p) => p.id === "pN")!;
    expect(row.title).toBe("지점 없는 시험지");
    expect(h.tables.analysis.some((a) => a.id === "aN")).toBe(true);
    expect(h.storage.remove).not.toHaveBeenCalled();
  });

  it("최고관리자는 목록 · 상세에서 보고, 교정하면 교정 기록의 지점도 빈 칸", async () => {
    h.account = who("admin");
    const listed = await (
      await list.GET(req("GET", "/api/exam-analysis?q=지점 없는"))
    ).json();
    expect(listed.data.map((p: { id: string }) => p.id)).toEqual(["pN"]);
    expect(
      (
        await paperRoute.GET(
          req("GET", "/api/exam-analysis/pN"),
          ctx({ id: "pN" }),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await question.PATCH(
          req("PATCH", "/api/exam-analysis/pN/questions/1", {
            analysisId: "aN",
            difficulty: "4",
          }),
          ctx({ id: "pN", questionNumber: "1" }),
        )
      ).status,
    ).toBe(200);
    expect(h.tables.correction.at(-1)).toMatchObject({
      examPaperId: "pN",
      branchId: null,
    });
    const del = await paperRoute.DELETE(
      req("DELETE", "/api/exam-analysis/pN"),
      ctx({ id: "pN" }),
    );
    expect(del.status).toBe(200);
    expect(h.tables.paper.some((p) => p.id === "pN")).toBe(false);
    expect(h.storage.remove).toHaveBeenCalledWith([keyNone]);
  });

  it("🔴 최고관리자는 남의 지점 시험지도 고치고 교정하고 지운다", async () => {
    h.account = who("admin");
    expect(
      (
        await paperRoute.PATCH(
          req("PATCH", "/api/exam-analysis/pA", { title: "관리자가 고침" }),
          ctx({ id: "pA" }),
        )
      ).status,
    ).toBe(200);
    expect(h.tables.paper.find((p) => p.id === "pA")).toMatchObject({
      title: "관리자가 고침",
      branchId: A,
    });
    expect(
      (
        await question.PATCH(
          req("PATCH", "/api/exam-analysis/pA/questions/1", {
            analysisId: "aA",
            difficulty: "4",
          }),
          ctx({ id: "pA", questionNumber: "1" }),
        )
      ).status,
    ).toBe(200);
    // 교정 기록의 지점은 시험지의 것 — 고친 사람(지점 없음)이 아니다
    expect(h.tables.correction.at(-1)).toMatchObject({
      examPaperId: "pA",
      branchId: A,
      userId: users.admin,
    });
    expect(
      (
        await paperRoute.DELETE(
          req("DELETE", "/api/exam-analysis/pB"),
          ctx({ id: "pB" }),
        )
      ).status,
    ).toBe(200);
    expect(h.tables.paper.some((p) => p.id === "pB")).toBe(false);
  });
});
