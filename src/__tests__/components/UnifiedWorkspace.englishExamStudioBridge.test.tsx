/**
 * 오늘 영어 — 작업실 껍데기의 영어 «기출분석» ↔ 영어 «문제 추출» 배선(계획 문서 §4 6단계 · 2026-12-08).
 * 수학 다리(`UnifiedWorkspace.examStudioBridge.test.tsx`)와 같은 규칙이다.
 * 🔴 두 길은 계정의 실제 메뉴(개인 ∩ 지점)에 «문제 추출»과 «기출분석»이 둘 다 켜졌을 때만 선다 — 기출분석을 열기 전
 * (`EXAM_ANALYSIS_OPEN = false`)에는 최고관리자만. 메뉴를 모르는 두 화면은 껍데기가 길을 넘길 때만 단추를 세운다.
 * 두 화면은 대역이다(넘겨받은 것만 본다) — 화면 안의 단추는 각 화면의 시험이 본다.
 * 운영 · 공유 DB 와 유료 API 에 닿지 않는다(내 시험지 서버는 메모리 대역).
 */
import { lazy, Suspense, type ComponentType, type ReactNode } from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { WorkspaceMenu } from "@/contracts/accountAccess.contract";
import UnifiedWorkspace from "@/components/unified/UnifiedWorkspace";
import { privateServer } from "../fixtures/privateCloud";

const seen = vi.hoisted(() => ({
  studio: [] as {
    subject?: string;
    documentId?: string;
    onExamAnalysis?: (files: File[]) => void;
    newDocumentFiles?: () => Promise<File[]>;
  }[],
  exam: [] as {
    initialUpload?: readonly File[];
    onOpenInStudio?: (paperId: string) => void;
  }[],
  loaded: [] as { paperId: string; api?: string }[],
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("next/dynamic", () => ({
  default: (loader: () => Promise<{ default: ComponentType }>) => {
    const Component = lazy(loader);
    return function DeferredView(props: object) {
      return (
        <Suspense fallback={null}>
          <Component {...props} />
        </Suspense>
      );
    };
  },
}));
vi.mock("@/app/actions/auth", () => ({ signOutAction: vi.fn() }));
vi.mock("@/components/unified/useDevAi", () => ({
  DevAiProvider: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/components/unified/DevAiStatusPanel", () => ({
  default: () => null,
}));
vi.mock("@/components/fading/teacher/SrsWorkspaceView", () => ({
  SrsWorkspaceView: () => null,
}));
vi.mock("@/components/exam-analysis/studioBridgeClient", () => ({
  loadExamPaperStudioFiles: vi.fn(
    async (paperId: string, _fetch?: unknown, api?: string) => {
      seen.loaded.push({ paperId, api });
      return [new File(["%PDF"], "시험지.pdf", { type: "application/pdf" })];
    },
  ),
}));
vi.mock("@/components/unified/StudioView", () => ({
  default: (props: (typeof seen.studio)[number]) => {
    seen.studio.push(props);
    return (
      <section aria-label={`${props.subject ?? "math"} 문제 추출 대역`}>
        <p>
          {props.subject ?? "math"} 자료 {props.documentId ?? "없음"}
        </p>
        {props.onExamAnalysis && (
          <button
            type="button"
            onClick={() =>
              props.onExamAnalysis!([
                new File(["%PDF"], "가.pdf", { type: "application/pdf" }),
              ])
            }
          >
            대역: 기출분석 하기
          </button>
        )}
      </section>
    );
  },
}));
vi.mock("@/components/english/exam-analysis/EnglishExamAnalysisView", () => ({
  default: (props: (typeof seen.exam)[number]) => {
    seen.exam.push(props);
    return (
      <section aria-label="영어 기출분석 대역">
        <p>
          붙은 파일{" "}
          {props.initialUpload?.map((f) => f.name).join(",") ?? "없음"}
        </p>
        {props.onOpenInStudio && (
          <button type="button" onClick={() => props.onOpenInStudio!(paperId)}>
            대역: 문제 추출로 열기
          </button>
        )}
      </section>
    );
  },
}));

const paperId = "cmb1x2y3z0000abcd1234efgh";
const BRANCH = "a0000000-0000-4000-8000-00000000000a";
const ENGLISH_API = "/api/exam-analysis/english";
/** 영어 메뉴가 하나는 있어야 영어 제품 — «문제 추출»(studio) · «기출분석»(examAnalysis)은 수학과 같은 메뉴 값 */
const both: WorkspaceMenu[] = [
  "home",
  "bank",
  "studio",
  "examAnalysis",
  "export",
  "english-school",
];

beforeEach(() => {
  localStorage.clear();
  seen.studio = [];
  seen.exam = [];
  seen.loaded = [];
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  const cloud = privateServer();
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (url, init) =>
      String(url).startsWith("/api/library/")
        ? cloud.transport(url, init)
        : new Response(null, { status: 503 }),
    ),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function open(
  view: "english-studio" | "english-exam-analysis",
  menus: WorkspaceMenu[],
  user: { isSuperAdmin: boolean; branchId: string | null },
  search = "",
) {
  window.history.replaceState(null, "", `/${search}#${view}`);
  return render(
    <UnifiedWorkspace
      initialData={{
        problems: [],
        total: 0,
        page: 1,
        pageSize: 12,
        grades: [],
        chapters: [],
      }}
      deferBankMetadata
      allowedMenus={menus}
      storageScope="owner-a"
      currentUser={{
        name: "가",
        email: "a@example.test",
        isAdmin: user.isSuperAdmin,
        ...user,
      }}
    />,
  );
}
const englishStudio = () =>
  seen.studio.filter((props) => props.subject === "english").at(-1)!;
const lastExam = () => seen.exam.at(-1)!;

describe("🔴 두 메뉴가 다 켜지지 않은 계정에는 어느 길도 없다", () => {
  it("«기출분석»이 꺼진 최고관리자 — 영어 문제 추출에 [기출분석 하기] 길이 없다", async () => {
    open(
      "english-studio",
      both.filter((menu) => menu !== "examAnalysis"),
      { isSuperAdmin: true, branchId: BRANCH },
    );
    await screen.findByLabelText("english 문제 추출 대역");
    expect(englishStudio().onExamAnalysis).toBeUndefined();
    expect(englishStudio().newDocumentFiles).toBeUndefined();
  });

  it("«문제 추출»이 꺼진 최고관리자 — 영어 기출분석에 [문제 추출로 열기] 길이 없다", async () => {
    open(
      "english-exam-analysis",
      both.filter((menu) => menu !== "studio"),
      { isSuperAdmin: true, branchId: BRANCH },
    );
    await screen.findByLabelText("영어 기출분석 대역");
    expect(lastExam().onOpenInStudio).toBeUndefined();
    expect(lastExam().initialUpload).toBeUndefined();
  });
});

describe("두 메뉴가 다 켜진 계정(열기 전에는 최고관리자)", () => {
  it("영어 [기출분석 하기] — 그 파일을 붙인 영어 «시험지 업로드»로 간다(수학 기출분석이 아니다)", async () => {
    open("english-studio", both, { isSuperAdmin: true, branchId: BRANCH });
    fireEvent.click(
      await screen.findByRole("button", { name: "대역: 기출분석 하기" }),
    );
    expect(await screen.findByText("붙은 파일 가.pdf")).toBeVisible();
    expect(window.location.hash).toBe("#english-exam-analysis");
  });

  it("🔴 지점이 없는 최고관리자도 선다 — «지점 없음» 시험지로 올린다", async () => {
    open("english-studio", both, { isSuperAdmin: true, branchId: null });
    expect(
      await screen.findByRole("button", { name: "대역: 기출분석 하기" }),
    ).toBeInTheDocument();
  });

  it("영어 [문제 추출로 열기] — 시험지마다 정해진 자료(exam-{시험지 id})로 영어 문제 추출을 연다 · 원본은 영어 주소에서", async () => {
    open("english-exam-analysis", both, {
      isSuperAdmin: true,
      branchId: null,
    });
    fireEvent.click(
      await screen.findByRole("button", { name: "대역: 문제 추출로 열기" }),
    );
    expect(
      await screen.findByText(`english 자료 exam-${paperId}`),
    ).toBeVisible();
    expect(window.location.hash).toBe("#english-studio");
    expect(
      new URL(window.location.href).searchParams.get("englishExtraction"),
    ).toBe(`exam-${paperId}`);
    const studio = englishStudio();
    expect(studio.newDocumentFiles).toBeDefined();
    const files = await studio.newDocumentFiles!();
    expect(seen.loaded).toEqual([{ paperId, api: ENGLISH_API }]);
    expect(files.map((f) => f.name)).toEqual(["시험지.pdf"]);
  });

  it("다른 영어 작업은 지금처럼 — 시험지의 자료가 아니면 원본을 가져오지 않는다", async () => {
    open("english-studio", both, { isSuperAdmin: true, branchId: BRANCH });
    await screen.findByLabelText("english 문제 추출 대역");
    expect(englishStudio().newDocumentFiles).toBeUndefined();
  });

  it("주소로 다시 연 영어 시험지의 자료(`?englishExtraction=exam-…`)도 원본으로 새로 시작할 수 있다", async () => {
    open(
      "english-studio",
      both,
      { isSuperAdmin: true, branchId: BRANCH },
      `?englishExtraction=exam-${paperId}`,
    );
    await waitFor(() =>
      expect(englishStudio()?.documentId).toBe(`exam-${paperId}`),
    );
    expect(englishStudio().newDocumentFiles).toBeDefined();
    await act(async () => {});
  });
});
