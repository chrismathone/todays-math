/**
 * 작업실 껍데기의 기출분석 ↔ 문제 추출 배선(검토서 §6 A안 · 원장님 2026-12-07 «길의 모양»).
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
    documentId?: string;
    onExamAnalysis?: (files: File[]) => void;
    newDocumentFiles?: () => Promise<File[]>;
    stepRequest?: { id: number; step: string };
  }[],
  exam: [] as {
    initialUpload?: readonly File[];
    onOpenInStudio?: (paperId: string) => void;
  }[],
  loaded: [] as string[],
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
  loadExamPaperStudioFiles: vi.fn(async (paperId: string) => {
    seen.loaded.push(paperId);
    return [new File(["%PDF"], "시험지.pdf", { type: "application/pdf" })];
  }),
}));
vi.mock("@/components/unified/StudioView", () => ({
  default: (props: (typeof seen.studio)[number]) => {
    seen.studio.push(props);
    return (
      <section aria-label="문제 추출 대역">
        <p>자료 {props.documentId ?? "없음"}</p>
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
vi.mock("@/components/exam-analysis/ExamAnalysisView", () => ({
  default: (props: (typeof seen.exam)[number]) => {
    seen.exam.push(props);
    return (
      <section aria-label="기출분석 대역">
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
const both: WorkspaceMenu[] = [
  "home",
  "bank",
  "studio",
  "examAnalysis",
  "export",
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
  view: "studio" | "examAnalysis",
  menus: WorkspaceMenu[],
  user: { isSuperAdmin: boolean; branchId: string | null },
) {
  window.history.replaceState(null, "", `/#${view}`);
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
const lastStudio = () => seen.studio.at(-1)!;
const lastExam = () => seen.exam.at(-1)!;

describe("🔴 두 메뉴가 다 켜지지 않은 계정에는 어느 길도 없다", () => {
  it("«기출분석»이 꺼진 원장 · 강사 — 문제 추출에 길이 없다(연 뒤 2026-12-13)", async () => {
    open("studio", ["home", "bank", "studio", "export"], {
      isSuperAdmin: false,
      branchId: BRANCH,
    });
    await screen.findByLabelText("문제 추출 대역");
    expect(lastStudio().onExamAnalysis).toBeUndefined();
    expect(lastStudio().newDocumentFiles).toBeUndefined();
    expect(screen.queryByRole("button", { name: /기출분석 하기/ })).toBeNull();
  });

  it("«기출분석»이 꺼진 최고관리자 — 문제 추출에 길이 없다", async () => {
    open("studio", ["home", "bank", "studio", "export"], {
      isSuperAdmin: true,
      branchId: BRANCH,
    });
    await screen.findByLabelText("문제 추출 대역");
    expect(lastStudio().onExamAnalysis).toBeUndefined();
  });

  it("«문제 추출»이 꺼진 최고관리자 — 기출분석에 [문제 추출로 열기] 길이 없다", async () => {
    open("examAnalysis", ["home", "examAnalysis", "export"], {
      isSuperAdmin: true,
      branchId: BRANCH,
    });
    await screen.findByLabelText("기출분석 대역");
    expect(lastExam().onOpenInStudio).toBeUndefined();
    expect(lastExam().initialUpload).toBeUndefined();
  });
});

describe("두 메뉴가 다 켜진 계정(열기 전에는 최고관리자)", () => {
  it("[기출분석 하기] — 그 파일을 붙인 «시험지 업로드»로 간다", async () => {
    open("studio", both, { isSuperAdmin: true, branchId: BRANCH });
    fireEvent.click(
      await screen.findByRole("button", { name: "대역: 기출분석 하기" }),
    );
    expect(await screen.findByText("붙은 파일 가.pdf")).toBeVisible();
    expect(window.location.hash).toBe("#examAnalysis");
  });

  it("🔴 지점이 없는 최고관리자도 [기출분석 하기]가 선다 — «지점 없음» 시험지로 올린다(원장님 2026-12-08)", async () => {
    open("studio", both, { isSuperAdmin: true, branchId: null });
    fireEvent.click(
      await screen.findByRole("button", { name: "대역: 기출분석 하기" }),
    );
    expect(await screen.findByText("붙은 파일 가.pdf")).toBeVisible();
    expect(window.location.hash).toBe("#examAnalysis");
  });

  it("[문제 추출로 열기] — 시험지마다 정해진 자료(exam-{시험지 id})로 문제 추출을 연다 · 없으면 원본으로 새로", async () => {
    open("examAnalysis", both, { isSuperAdmin: true, branchId: null });
    fireEvent.click(
      await screen.findByRole("button", { name: "대역: 문제 추출로 열기" }),
    );
    expect(await screen.findByText(`자료 exam-${paperId}`)).toBeVisible();
    expect(window.location.hash).toBe("#studio");
    const studio = lastStudio();
    expect(studio.documentId).toBe(`exam-${paperId}`);
    expect(studio.newDocumentFiles).toBeDefined();
    // 지난 단계 요청을 새 작업실에 넘기지 않는다 — 넘기면 원본을 다 연 뒤 «자료 가져오기»로 되돌아갔다(2026-12-13)
    expect(studio.stepRequest).toBeUndefined();
    const files = await studio.newDocumentFiles!();
    expect(seen.loaded).toEqual([paperId]);
    expect(files.map((f) => f.name)).toEqual(["시험지.pdf"]);
  });

  it("다른 자료는 지금처럼 — 시험지의 자료가 아니면 원본을 가져오지 않는다", async () => {
    open("studio", both, { isSuperAdmin: true, branchId: BRANCH });
    await screen.findByLabelText("문제 추출 대역");
    expect(lastStudio().documentId).toBeUndefined();
    expect(lastStudio().newDocumentFiles).toBeUndefined();
  });

  it("주소로 다시 연 시험지의 자료(`?extraction=exam-…`)도 원본으로 새로 시작할 수 있다", async () => {
    window.history.replaceState(
      null,
      "",
      `/?extraction=exam-${paperId}#studio`,
    );
    render(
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
        allowedMenus={both}
        storageScope="owner-a"
        currentUser={{
          name: "가",
          email: "a@example.test",
          isSuperAdmin: true,
          branchId: BRANCH,
        }}
      />,
    );
    await waitFor(() =>
      expect(lastStudio()?.documentId).toBe(`exam-${paperId}`),
    );
    expect(lastStudio().newDocumentFiles).toBeDefined();
    await act(async () => {});
  });
});
