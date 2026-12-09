// 메모리 DB · 가짜 저장소 — 운영 · 공유 DB 와 Supabase 에 닿지 않는다.
/**
 * `GET /api/exam-analysis/[id]/files` — 기출분석 시험지의 [문제 추출로 열기]가 원본을 가져올 서명된 읽기 주소
 * (검토서 §6 A안 · 원장님 2026-12-07). 원본은 비공개 버킷에 있다.
 * 지키는 것: 보이는 범위(`findScopedPaper`) 안의 시험지만 · 다른 지점은 404 · «문제 추출» 메뉴가 없으면 주지 않는다 ·
 * 열기 전 최고관리자 밖은 404 · 원본을 못 읽으면 조용히 빼지 않고 알린다 · 주소는 저장된 차례 그대로.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AccountAccess } from "@/contracts/accountAccess.contract";
import { ALL_WORKSPACE_MENUS } from "@/contracts/accountAccess.contract";
import { createFakeDb, type FakeTables } from "../helpers/examAnalysisFakeDb";

vi.mock("server-only", () => ({}));
const h = vi.hoisted(() => ({
  account: null as unknown as AccountAccess,
  db: null as unknown,
  storage: {
    bucket: "exam-analysis-private",
    createUploadUrl: vi.fn(),
    createReadUrl: vi.fn(
      async (key: string) =>
        `https://abcdefghijklmnopqrst.supabase.co/storage/v1/object/sign/exam-analysis-private/${key}?token=t`,
    ),
    read: vi.fn(),
    remove: vi.fn(),
  },
  noStorage: false,
  noted: [] as unknown[],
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
vi.mock("@/lib/errorLog/scope", async (load) => ({
  ...(await load<typeof import("@/lib/errorLog/scope")>()),
  noteErrorLog: (note: unknown) => h.noted.push(note),
}));
vi.mock("@/lib/exam-analysis/storage", async (load) => ({
  ...(await load<typeof import("@/lib/exam-analysis/storage")>()),
  examFileStorage: () => (h.noStorage ? null : h.storage),
}));

import { GET } from "@/app/api/exam-analysis/[id]/files/route";
import { GET as englishGET } from "@/app/api/exam-analysis/english/[id]/files/route";

const A = "a0000000-0000-4000-8000-00000000000a";
const B = "b0000000-0000-4000-8000-00000000000b";
const keyA1 = `exam-analysis/${A}/11111111-1111-4111-8111-111111111111.pdf`;
const keyA2 = `exam-analysis/${A}/22222222-2222-4222-8222-222222222222.png`;
const oldKey = "exam-analysis/1712000000000-abc123.jpg";

function who(
  kind: "teacher" | "other" | "admin",
  menus: AccountAccess["menus"] = [...ALL_WORKSPACE_MENUS],
): AccountAccess {
  return {
    id: `${kind}-id`,
    name: kind,
    email: `${kind}@example.test`,
    role: "director",
    isAdmin: kind === "admin",
    isSuperAdmin: kind === "admin",
    branchId: kind === "admin" ? null : kind === "other" ? B : A,
    branchRole: kind === "admin" ? null : "teacher",
    approvalStatus: "approved",
    menus,
  };
}
const t0 = new Date("2026-12-01T00:00:00Z");
function paper(over: Record<string, unknown> = {}) {
  return {
    id: "pA",
    branchId: A,
    teacherId: "teacher-id",
    studentId: null,
    title: "가람중 2026 1학기 중간",
    subject: "MATH",
    grade: "중1",
    category: null,
    unit: null,
    examScope: null,
    examStats: null,
    schoolName: null,
    schoolId: null,
    examType: "blank",
    fileUrls: `${keyA1},${keyA2}`,
    fileType: "pdf",
    status: "COMPLETED",
    analysisStep: 4,
    errorMessage: null,
    createdAt: t0,
    updatedAt: t0,
    ...over,
  };
}
const get = (id: string) =>
  GET(new Request(`http://localhost/api/exam-analysis/${id}/files`), {
    params: Promise.resolve({ id }),
  });

beforeEach(() => {
  const tables: FakeTables = {
    paper: [
      paper(),
      paper({ id: "pOld", fileUrls: oldKey, status: "FAILED" }),
      paper({ id: "pRun", status: "ANALYZING" }),
      paper({ id: "pBad", fileUrls: `${keyA1},not a key` }),
      paper({ id: "pNone", fileUrls: "" }),
      paper({ id: "pB", branchId: B, title: "다른 지점 시험지" }),
      paper({ id: "pEng", subject: "ENGLISH", title: "영어 시험지" }),
    ],
    analysis: [],
    extension: [],
    correction: [],
    school: [],
    user: [],
  };
  h.db = createFakeDb(tables);
  h.account = who("teacher");
  h.open = true;
  h.noStorage = false;
  h.noted = [];
  h.storage.createReadUrl.mockClear();
});

describe("원본 읽기 주소 — 보이는 범위 안에서만", () => {
  it("같은 지점 강사: 제목 · 저장된 차례 그대로의 읽기 주소 · 확장자를 아는 이름", async () => {
    const res = await get("pA");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.json();
    expect(body.data.title).toBe("가람중 2026 1학기 중간");
    expect(body.data.files).toEqual([
      {
        url: expect.stringContaining(
          `/object/sign/exam-analysis-private/${keyA1}?token=`,
        ),
        name: "11111111-1111-4111-8111-111111111111.pdf",
      },
      {
        url: expect.stringContaining(
          `/object/sign/exam-analysis-private/${keyA2}?token=`,
        ),
        name: "22222222-2222-4222-8222-222222222222.png",
      },
    ]);
    expect(h.storage.createReadUrl.mock.calls.map((c) => c[0])).toEqual([
      keyA1,
      keyA2,
    ]);
    // 지점 폴더(키 전체)는 화면에 내지 않는다
    expect(
      JSON.stringify(body.data.files.map((f: { name: string }) => f.name)),
    ).not.toContain(A);
  });

  it("분석 상태와 상관없다 — 실패 · 분석 중인 시험지도, mathlab 꼴 옛 키도", async () => {
    expect((await get("pOld")).status).toBe(200);
    expect((await get("pRun")).status).toBe(200);
    expect(h.storage.createReadUrl).toHaveBeenCalledWith(oldKey);
  });

  it("🔴 다른 지점 · 영어 · 없는 시험지는 404 — 주소를 하나도 내지 않는다", async () => {
    for (const id of ["pB", "pEng", "nope"]) {
      const res = await get(id);
      expect(res.status).toBe(404);
    }
    h.account = who("other");
    expect((await get("pA")).status).toBe(404);
    expect(h.storage.createReadUrl).not.toHaveBeenCalled();
  });

  it("🔴 «문제 추출» 메뉴가 없는 계정에는 주지 않는다 — 두 메뉴가 다 켜졌을 때만의 길", async () => {
    h.account = who(
      "teacher",
      ALL_WORKSPACE_MENUS.filter((menu) => menu !== "studio"),
    );
    const res = await get("pA");
    expect(res.status).toBe(403);
    expect(h.storage.createReadUrl).not.toHaveBeenCalled();
  });

  it("🔴 열기 전에는 강사도 404 · 최고관리자는 모든 지점의 시험지를", async () => {
    h.open = false;
    expect((await get("pA")).status).toBe(404);
    h.account = who("admin");
    expect((await get("pB")).status).toBe(200);
  });

  it("원본 칸을 못 읽거나 비었으면 404 — 조용히 한 장을 빼지 않는다", async () => {
    for (const id of ["pBad", "pNone"]) {
      const res = await get(id);
      expect(res.status).toBe(404);
      expect((await res.json()).error.message).toBe(
        "시험지 원본을 찾을 수 없습니다.",
      );
    }
    expect(h.storage.createReadUrl).not.toHaveBeenCalled();
  });

  it("저장소가 없거나 주소를 못 만들면 503 · 까닭은 기록에", async () => {
    h.noStorage = true;
    expect((await get("pA")).status).toBe(503);
    h.noStorage = false;
    h.storage.createReadUrl.mockRejectedValueOnce(new Error("sign"));
    const res = await get("pA");
    expect(res.status).toBe(503);
    expect((await res.json()).error.message).toBe(
      "원본을 불러올 주소를 만들지 못했습니다. 잠시 뒤 다시 해 주세요.",
    );
    expect(h.noted).toEqual([
      expect.objectContaining({ action: "exam-analysis-read-url" }),
    ]);
  });
});

describe("영어 — `GET /api/exam-analysis/english/[id]/files`(오늘 영어 기출분석 → 영어 문제 추출 · 계획 문서 §4 6단계)", () => {
  const getEnglish = (id: string) =>
    englishGET(
      new Request(`http://localhost/api/exam-analysis/english/${id}/files`),
      { params: Promise.resolve({ id }) },
    );

  it("영어 시험지의 원본 주소 — 🔴 수학 시험지는 영어 주소로 404 · 영어 시험지는 수학 주소로 404", async () => {
    h.account = who("admin");
    const res = await getEnglish("pEng");
    expect(res.status).toBe(200);
    expect((await res.json()).data.title).toBe("영어 시험지");
    expect((await getEnglish("pA")).status).toBe(404);
    expect((await get("pEng")).status).toBe(404);
  });

  it("🔴 영어 «문제 추출»을 못 쓰는 계정에는 주지 않는다(열기 전 최고관리자 밖 · 영어 메뉴 없음 · studio 없음)", async () => {
    // 기출분석이 열려 있어도 영어 문제 추출이 닫혀 있으면(ENGLISH_EXTRACT_OPEN = false) 강사는 403
    expect((await getEnglish("pEng")).status).toBe(403);
    h.account = who(
      "admin",
      ALL_WORKSPACE_MENUS.filter((menu) => !menu.startsWith("english")),
    );
    expect((await getEnglish("pEng")).status).toBe(403);
    h.account = who(
      "admin",
      ALL_WORKSPACE_MENUS.filter((menu) => menu !== "studio"),
    );
    expect((await getEnglish("pEng")).status).toBe(403);
    expect(h.storage.createReadUrl).not.toHaveBeenCalled();
  });
});
