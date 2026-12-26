import {
  lazy,
  Suspense,
  useEffect,
  useState,
  type ComponentType,
  type ComponentProps,
  type ReactNode,
} from "react";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useWorkspaceAccess } from "@/components/unified/useWorkspaceAccess";
import UnifiedWorkspace from "@/components/unified/UnifiedWorkspace";
import WorksheetEditor from "@/components/unified/WorksheetEditor";
import { WORKSPACE_PRODUCT_ATTRIBUTE } from "@/components/unified/workspaceProductBoot";
import userEvent from "@testing-library/user-event";
import type { EnglishBankMakerSeed } from "@/contracts/englishBank.contract";
import { signOutAction } from "@/app/actions/auth";
import {
  ENGLISH_EXTRACT_EARLY_ACCOUNTS,
  ENGLISH_EXTRACT_OPEN,
  WORKSPACE_MENUS,
  WORKSPACE_OUTPUT_MENUS,
  workspaceMenuProduct,
  type WorkspaceMenu,
} from "@/contracts/accountAccess.contract";
import {
  createWorkspaceDraftStore,
  DRAFT_STORE_KEY,
} from "@/components/unified/draftStore";
import { privateServer } from "../fixtures/privateCloud";
import { englishExtractSample } from "../fixtures/englishExtractSheet";
import type { StudioProblem } from "@/components/unified/types";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  studioMount: vi.fn(),
  bankMount: vi.fn(),
  teachingMount: vi.fn(),
  overviewMount: vi.fn(),
  conceptMount: vi.fn(),
  conceptBlankMount: vi.fn(),
  englishMount: vi.fn(),
  englishSetOpened: vi.fn(),
}));

vi.mock("@/components/exam-practice/ExamPracticeWorkspace", () => ({
  ExamPracticeWorkspace: () => <h1>학교별 내신 대비 화면</h1>,
}));

it("shows exam practice in the shared workroom only with the original access", async () => {
  window.history.replaceState(null, "", "/#exam-practice");
  const { rerender } = render(
    <UnifiedWorkspace
      initialData={initialData}
      allowedMenus={["home", "bank"]}
    />,
  );
  expect(screen.queryByRole("button", { name: "학교별 내신 대비" })).toBeNull();
  rerender(
    <UnifiedWorkspace
      initialData={initialData}
      allowedMenus={["home", "library"]}
      examPracticeAllowed
    />,
  );
  await userEvent.click(
    screen.getByRole("button", { name: "학교별 내신 대비" }),
  );
  expect(
    await screen.findByRole("heading", { name: "학교별 내신 대비 화면" }),
  ).toBeVisible();
  expect(window.location.hash).toBe("#exam-practice");
  expect(screen.queryByRole("link", { name: "오늘의시험" })).toBeNull();
});

describe.each([
  {
    view: "srs" as const,
    heading: "SRS 패널",
    eventName: "course-srs-before-leave",
  },
  {
    view: "textbook" as const,
    heading: "교재 패널",
    eventName: "textbook-before-leave",
  },
])("$view shell transitions", ({ view, heading: panelHeading, eventName }) => {
  it.each(["sidebar", "keyboard", "hashchange", "popstate"])(
    "defers %s until the editor approves and keeps selection while canceled",
    async (method) => {
      window.history.replaceState(
        null,
        "",
        `/?classId=class-1&studentId=student-2#${view}`,
      );
      render(
        <UnifiedWorkspace
          initialData={initialData}
          allowedMenus={["home", view]}
        />,
      );
      await screen.findByRole("heading", { name: panelHeading });
      let dirty = true;
      let proceed: (() => void) | undefined;
      const prevent = (event: Event) => {
        if (!dirty) return;
        event.preventDefault();
        proceed = (event as CustomEvent<{ proceed: () => void }>).detail
          .proceed;
      };
      window.addEventListener(eventName, prevent);
      try {
        if (method === "sidebar")
          fireEvent.click(screen.getByRole("button", { name: "오늘 수업" }));
        else if (method === "keyboard") {
          screen.getByRole("button", { name: "오늘 수업" }).focus();
          await userEvent.setup().keyboard("{Enter}");
        } else
          act(() => {
            window.history.replaceState(null, "", "/?classId=foreign#home");
            window.dispatchEvent(new Event(method));
          });
        expect(proceed).toBeTypeOf("function");
        expect(
          screen.getByRole("heading", { name: panelHeading }),
        ).toBeVisible();
        expect(window.location.hash).toBe(`#${view}`);
        expect(
          new URLSearchParams(window.location.search).get("studentId"),
        ).toBe("student-2");
        dirty = false;
        act(() => proceed!());
        expect(
          await screen.findByRole("heading", { name: "오늘 수업" }),
        ).toBeVisible();
        expect(window.location.hash).toBe("");
      } finally {
        window.removeEventListener(eventName, prevent);
      }
    },
  );
});
vi.mock("@/components/textbook/TextbookStudioView", () => ({
  TextbookStudioView: () => <h2>교재 패널</h2>,
}));
const router = { replace: mocks.replace };
const bankSeed: EnglishBankMakerSeed = {
  requestId: "10000000-0000-4000-8000-000000000021",
  examId: "exam-from-bank",
  path: "cloze",
  passageRef: {
    passageId: "10000000-0000-4000-8000-000000000022",
    textRevision: 1,
    snapshotHash: "a".repeat(64),
  },
  title: "은행 원문",
  text: "Students learn together.",
};
vi.mock("@/components/english/bank/EnglishResourceBank", () => ({
  default: function ResourceBankProbe({
    active,
    onUsePassage,
    onOpenListening,
  }: {
    active?: boolean;
    onUsePassage: (seed: EnglishBankMakerSeed) => void;
    onOpenListening: (id: string) => void;
  }) {
    return (
      <div hidden={!active}>
        <h2>영어 자료은행 패널</h2>
        <button onClick={() => onUsePassage(bankSeed)}>
          은행 지문으로 제작
        </button>
        <button onClick={() => onOpenListening("listening-from-bank")}>
          은행 듣기 열기
        </button>
      </div>
    );
  },
}));
// 오늘 영어 «기출분석»(2026-12-08) — 셸은 뷰를 띄우기만 한다(화면은 따로 시험)
vi.mock("@/components/english/exam-analysis/EnglishExamAnalysisView", () => ({
  default: () => <h2>영어 기출분석 패널</h2>,
}));
vi.mock("@/components/english/listening/ListeningStudio", () => ({
  default: ({
    active,
    openSetRequest,
  }: {
    active?: boolean;
    openSetRequest?: { id: string };
  }) => (
    <div hidden={!active}>
      <h2>듣기 패널</h2>
      <span data-testid="listening-open-set">{openSetRequest?.id}</span>
    </div>
  ),
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("next/dynamic", () => ({
  default: (
    loader: () => Promise<{ default: ComponentType } | ComponentType>,
  ) => {
    // Keep the shell probes stable across both lazy rendering and eager preload paths.
    if (loader.toString().includes("/StudioView")) return StudioProbe;
    if (loader.toString().includes("MathExamBuilder")) {
      return function BankProbe({
        editor,
        canOutput,
        initialStep,
      }: {
        editor: Omit<ComponentProps<typeof WorksheetEditor>, "navigate"> & {
          navigate: (view: "bank" | "studio" | "export") => void;
        };
        canOutput: boolean;
        initialStep?: string;
      }) {
        useEffect(() => {
          mocks.bankMount();
        }, []);
        return (
          <>
            <h2>은행 패널</h2>
            <button onClick={() => editor.navigate("export")}>
              내보내기 우회 검증
            </button>
            <span data-testid="bank-export-access">{String(canOutput)}</span>
            {initialStep === "output" && canOutput && (
              <WorksheetEditor {...editor} />
            )}
          </>
        );
      };
    }
    const Component = lazy(async () => {
      const loaded = await loader();
      return typeof loaded === "function" ? { default: loaded } : loaded;
    });
    return function Dynamic(props: object) {
      return (
        <Suspense fallback={null}>
          <Component {...props} />
        </Suspense>
      );
    };
  },
}));
vi.mock("@/components/unified/useDevAi", () => ({
  DevAiProvider: ({
    children,
    enabled,
  }: {
    children: ReactNode;
    enabled: boolean;
  }) => (
    <div data-testid="ai-provider" data-enabled={enabled}>
      {children}
    </div>
  ),
}));
vi.mock("../../components/exam-builder/MathExamBuilder", () => ({
  default: function BankProbe({
    editor,
    canOutput,
  }: {
    editor: { navigate: (view: "export") => void };
    canOutput: boolean;
  }) {
    useEffect(() => {
      mocks.bankMount();
    }, []);
    return (
      <>
        <h2>은행 패널</h2>
        <button onClick={() => editor.navigate("export")}>
          내보내기 우회 검증
        </button>
        <span data-testid="bank-export-access">{String(canOutput)}</span>
      </>
    );
  },
}));
function StudioProbe({
  canExport,
  documentId,
  onExport,
  onAdd,
  onDocumentChange,
  picked,
  stepRequest,
  restoreRequest,
  onCropIdsChange,
  subject = "math",
}: {
  canExport: boolean;
  documentId?: string;
  onExport: () => void;
  onAdd?: (problems: StudioProblem[]) => void;
  onDocumentChange?: (id?: string) => void;
  picked?: StudioProblem[];
  stepRequest?: { step: string };
  restoreRequest?: { id: number; crops: { id: string }[] };
  onCropIdsChange?: (ids: readonly string[] | null) => void;
  subject?: "math" | "english";
}) {
  const [value, setValue] = useState("");
  useEffect(() => {
    mocks.studioMount();
  }, []);
  return (
    <>
      <h2>자료 패널</h2>
      <input
        aria-label="진행 중인 자료"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <span data-testid="studio-export-access">{String(canExport)}</span>
      <button disabled={!canExport} onClick={onExport}>
        자료 출력 단계 열기
      </button>
      <span data-testid="studio-document-id">{documentId ?? ""}</span>
      <span data-testid={`studio-document-${subject}`}>{documentId ?? ""}</span>
      <span data-testid="studio-subject">{subject}</span>
      <span data-testid={`studio-picked-${subject}`}>
        {picked?.map((problem) => problem.id).join(",") ?? ""}
      </span>
      <span data-testid={`studio-step-${subject}`}>{stepRequest?.step}</span>
      {/* ④ «원본 편집»이 보낸 복원 요청 — «요청 번호:문항 id» */}
      <span data-testid={`studio-restore-${subject}`}>
        {restoreRequest
          ? `${restoreRequest.id}:${restoreRequest.crops.map((crop) => crop.id).join(",")}`
          : ""}
      </span>
      {subject === "english" && (
        <>
          <button onClick={() => onAdd?.(englishExtractSample())}>
            영어 문항 담기
          </button>
          {/* 작업실이 계정에 작업을 저장한 뒤 알리는 것(`onDocumentChange`) */}
          <button onClick={() => onDocumentChange?.("en-new")}>
            영어 작업 저장 알림
          </button>
          {/* 작업실이 지금 작업의 문항을 알리는 것(`onCropIdsChange`) — 견본 넷 가운데 앞의 둘만 이 작업에 있다 */}
          <button onClick={() => onCropIdsChange?.(["sample-3", "sample-4"])}>
            영어 작업 문항 알림
          </button>
        </>
      )}
    </>
  );
}
vi.mock("@/components/unified/StudioView", () => ({ default: StudioProbe }));
vi.mock("@/components/arithmetic/ArithmeticWorkbench", () => ({
  default: function ArithmeticProbe({ canOutput }: { canOutput: boolean }) {
    const [value, setValue] = useState("");
    return (
      <>
        <h2>연산 패널</h2>
        <span data-testid="arithmetic-output-access">{String(canOutput)}</span>
        <input
          aria-label="연산 작업 초안"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </>
    );
  },
}));
vi.mock("@/components/unified/TeachingView", () => ({
  default: function TeachingProbe() {
    useEffect(() => {
      mocks.teachingMount();
    }, []);
    return <h2>수업 패널</h2>;
  },
}));
vi.mock("@/components/unified/ConceptView", () => ({
  default: function ConceptProbe() {
    useEffect(() => {
      mocks.conceptMount();
    }, []);
    return <h2>개념 패널</h2>;
  },
}));
// «개념 백지»(D-150) — 셸이 주는 active 만 보이는 탐침
vi.mock("@/components/concept-blank/ConceptBlankView", () => ({
  default: function ConceptBlankProbe({ active }: { active?: boolean }) {
    useEffect(() => {
      mocks.conceptBlankMount();
    }, []);
    return (
      <>
        <h2>개념 백지 패널</h2>
        <span data-testid="concept-blank-active">{String(active)}</span>
      </>
    );
  },
}));
vi.mock("@/components/math-srs/CourseDashboard", () => ({
  default: () => <h2>SRS 패널</h2>,
}));
// «오늘의 영어» 뷰 셋의 뿌리(D-148) — 셸이 주는 props 만 보이는 탐침
// 영어 홈 «오늘 수업»(#english)은 스튜디오 밖의 제 화면이다 — 학교별 내신 대비 · 만들기 · 보관함만 스튜디오가 맡는다
vi.mock("@/components/english/EnglishToday", () => ({
  default: () => <h2>영어 홈 패널</h2>,
}));
vi.mock("@/components/english/EnglishStudio", () => ({
  default: function EnglishProbe({
    view,
    bankSeed,
    openSetRequest,
    onSetOpened,
    newExamOpen,
    onNewExam,
    onNotice,
    renderLibrary,
    readingTask,
  }: {
    readingTask?: boolean;
    view: string;
    bankSeed?: EnglishBankMakerSeed;
    openSetRequest?: { id: string; version: number };
    onSetOpened: () => void;
    newExamOpen: boolean;
    onNewExam: () => void;
    onNotice: (message: string, tone?: "status" | "alert") => void;
    renderLibrary?: (
      sets: {
        kind: { id: string; label: string };
        rows: [];
        loading: boolean;
        onRefresh: () => void;
      },
      headerActions?: ReactNode,
    ) => ReactNode;
  }) {
    useEffect(() => {
      mocks.englishMount();
    }, []);
    return (
      <>
        <h2>영어 패널</h2>
        <span data-testid="english-view">{view}</span>
        <span data-testid="english-bank-seed">{bankSeed?.requestId ?? ""}</span>
        <span data-testid="english-open-set">{openSetRequest?.id ?? ""}</span>
        <span data-testid="english-new-exam">{String(newExamOpen)}</span>
        {/* 영어 화면 머리의 «새 시험 등록»을 대신한다 — 옆 메뉴에는 그 단추가 없다(원장님 2026-12-07) */}
        <button onClick={onNewExam}>영어 화면 새 시험 등록</button>
        <button
          onClick={() => {
            mocks.englishSetOpened();
            onSetOpened();
          }}
        >
          세트 열림 알림
        </button>
        <button onClick={() => onNotice("영어 알림 줄", "status")}>
          영어 알림
        </button>
        {view === "english-library" &&
          renderLibrary?.(
            {
              kind: { id: "englishSet", label: "AI 제작 세트" },
              rows: [],
              loading: false,
              onRefresh: () => undefined,
            },
            readingTask ? <button>지문 과제</button> : undefined,
          )}
      </>
    );
  },
}));
vi.mock("@/components/unified/TeachingOverview", () => ({
  default: function OverviewProbe() {
    useEffect(() => {
      mocks.overviewMount();
    }, []);
    return <h2>수업 요약</h2>;
  },
}));
vi.mock("@/components/unified/print/WorksheetPrint", () => ({
  WorksheetPrint: () => <p>인쇄 미리보기</p>,
}));

const initialData = {
  problems: [],
  total: 0,
  page: 1,
  pageSize: 20,
  grades: [],
  chapters: [],
};
const user = { name: "김선생", email: "teacher@example.com" };
const fetchMock = vi.fn<typeof fetch>();
const response = (menus: WorkspaceMenu[], extra = {}) =>
  new Response(
    JSON.stringify({
      data: {
        id: "teacher-one",
        ...user,
        role: "director",
        isAdmin: false,
        approvalStatus: "approved",
        menus,
        ...extra,
      },
    }),
    { status: 200 },
  );
/**
 * 새 시험지 창 — 옆 메뉴의 «새 시험지 만들기»는 홈 · «내 시험지»가 없는 계정에만 남는다(2026-10-17).
 * 그런 계정이면 그 단추로, 아니면 «내 시험지»의 «새 시험지»로 연다.
 */
async function openNewSheet() {
  const side = screen.queryByRole("button", { name: "새 시험지 만들기" });
  if (side) return void fireEvent.click(side);
  fireEvent.click(nav().getByRole("button", { name: "내 시험지" }));
  fireEvent.click(
    (await screen.findAllByRole("button", { name: "새 시험지" }))[0]!,
  );
}

function nav() {
  return within(screen.getByRole("navigation", { name: "작업실 메뉴" }));
}
/**
 * 빈 시험지에도 남아 있는 빠른 실행으로 편집 화면을 연다. 옆 메뉴에는 출력 줄이 없고,
 * 담은 문항이 없는 시험지에는 «현재 시험지» 카드도 없다(2026-10-20).
 */
async function openWorksheet() {
  fireEvent.keyDown(window, { key: "k", ctrlKey: true });
  fireEvent.click(
    within(
      await screen.findByRole("dialog", { name: "무엇을 찾으시나요?" }),
    ).getByRole("button", { name: "시험지 · 내보내기" }),
  );
  await screen.findByRole("heading", { name: "시험지 만들기" });
}
function nextCheck() {
  vi.spyOn(Date, "now").mockReturnValue(Date.now() + 2000);
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.setAttribute("open", "");
      },
    },
    close: {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.removeAttribute("open");
      },
    },
  });
  fetchMock
    .mockReset()
    .mockImplementation(async () => new Response(null, { status: 503 }));
  const cloud = privateServer();
  cloud.switchAccount("teacher-one");
  vi.stubGlobal("fetch", (url: RequestInfo | URL, init?: RequestInit) =>
    String(url).startsWith("/api/library/")
      ? cloud.transport(url, init)
      : fetchMock(url, init),
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("per-account workspace menu access", () => {
  it("inherits SRS permission for the knowledge workroom without adding a stored menu permission", () => {
    const { unmount } = render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={["srs"]} />,
    );
    expect(nav().getByRole("button", { name: "지식 작업실" })).toBeVisible();
    unmount();
    render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={["concept"]} />,
    );
    expect(nav().queryByRole("button", { name: "지식 작업실" })).toBeNull();
  });
  it.each(["bank", "studio"] as const)(
    "%s may restore its worksheet without library or export",
    async (source) => {
      const cloud = privateServer();
      cloud.switchAccount("teacher-one");
      cloud.documents.set("teacher-one:source-draft", {
        id: "source-draft",
        kind: "draft",
        title: "소속 메뉴 초안",
        problemCount: 1,
        revision: 1,
        createdAt: "2026-10-19T00:00:00.000Z",
        updatedAt: "2026-10-19T00:00:00.000Z",
        payload: {
          version: 1,
          title: "소속 메뉴 초안",
          problems: [{ id: "p1", content: "1+1" }],
          columns: 1,
          answers: false,
        },
      });
      fetchMock.mockImplementation(async () => response([source]));
      vi.stubGlobal("fetch", (url: RequestInfo | URL, init?: RequestInit) =>
        String(url).startsWith("/api/library/")
          ? cloud.transport(url, init)
          : fetchMock(url, init),
      );
      window.history.replaceState(null, "", "/#export");
      render(
        <UnifiedWorkspace
          initialData={initialData}
          allowedMenus={[source]}
          currentUser={user}
          storageScope="teacher-one"
        />,
      );
      const restore = await screen.findByRole("button", {
        name: "저장한 작업 불러오기",
      });
      expect(restore).toBeEnabled();
      fireEvent.click(restore);
      await waitFor(() => {
        expect(window.location.hash).toBe(
          source === "bank" ? "#bank" : "#export",
        );
        expect(screen.getByDisplayValue("소속 메뉴 초안")).toBeVisible();
      });
      expect(
        cloud.transport.mock.calls.some(([url]) =>
          String(url).endsWith("/source-draft"),
        ),
      ).toBe(true);
    },
  );
  it.each(WORKSPACE_OUTPUT_MENUS)(
    "opens the common output view and presets with %s as the only source",
    async (source) => {
      fetchMock.mockImplementation(async (url) =>
        String(url) === "/api/studio/print-presets"
          ? Response.json({ data: [], meta: { limit: 50 } })
          : response([source]),
      );
      window.history.replaceState(null, "", "/#export");
      render(
        <UnifiedWorkspace
          initialData={initialData}
          allowedMenus={[source]}
          currentUser={user}
          storageScope="teacher-one"
        />,
      );
      expect(
        await screen.findByRole("heading", { name: "시험지 만들기" }),
      ).toBeVisible();
      expect(window.location.hash).toBe("#export");
      expect(
        nav().queryByRole("button", { name: "시험지 · 내보내기" }),
      ).not.toBeInTheDocument();
      await waitFor(() =>
        expect(fetchMock).toHaveBeenCalledWith(
          "/api/studio/print-presets",
          expect.objectContaining({ signal: expect.any(AbortSignal) }),
        ),
      );
      if (["arithmetic", "textbook", "conceptBlank"].includes(source)) {
        expect(screen.queryByLabelText("시험지 작업 파일 가져오기")).toBeNull();
        expect(
          screen.queryByRole("button", { name: "저장한 작업 불러오기" }),
        ).toBeNull();
        expect(
          screen.queryByRole("button", { name: "새 시험지 만들기" }),
        ).toBeNull();
      }
    },
  );

  it("enables extraction output through the studio source alone", async () => {
    render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={["studio"]} />,
    );
    await screen.findByRole("heading", { name: "자료 패널" });
    expect(screen.getByTestId("studio-export-access")).toHaveTextContent(
      "true",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "자료 출력 단계 열기" }),
    );
    expect(
      await screen.findByRole("heading", { name: "시험지 만들기" }),
    ).toBeVisible();
    expect(window.location.hash).toBe("#export");
  });

  it("blocks a direct common output view and preset reads when there are no menus", async () => {
    window.history.replaceState(null, "", "/#export");
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={[]}
        currentUser={user}
        storageScope="teacher-one"
      />,
    );
    expect(
      screen.getByRole("heading", { name: "사용할 수 있는 메뉴가 없습니다" }),
    ).toBeVisible();
    expect(screen.queryByTestId("arithmetic-output-access")).toBeNull();
    expect(screen.queryByLabelText("시험지 작업 파일 가져오기")).toBeNull();
    await waitFor(() => expect(window.location.hash).toBe(""));
    expect(
      fetchMock.mock.calls.some(
        ([url]) => String(url) === "/api/studio/print-presets",
      ),
    ).toBe(false);
  });

  it("opens arithmetic as a separate sidebar view and preserves its draft across bank navigation", async () => {
    window.history.replaceState(null, "", "/#arithmetic");
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["bank", "arithmetic"]}
      />,
    );
    expect(
      await screen.findByRole("heading", { name: "연산 패널" }),
    ).toBeVisible();
    const menu = screen.getByRole("navigation", { name: "작업실 메뉴" });
    expect(
      within(menu).getByRole("button", { name: "연산대장" }),
    ).toHaveAttribute("aria-current", "page");
    fireEvent.change(screen.getByLabelText("연산 작업 초안"), {
      target: { value: "분수 20문항" },
    });
    fireEvent.click(
      within(menu).getByRole("button", { name: "시험지 만들기" }),
    );
    expect(
      await screen.findByRole("heading", { name: "은행 패널" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("group", { name: "시험지 종류" }),
    ).not.toBeInTheDocument();
    fireEvent.click(within(menu).getByRole("button", { name: "연산대장" }));
    expect(screen.getByLabelText("연산 작업 초안")).toHaveValue("분수 20문항");
    expect(window.location.hash).toBe("#arithmetic");
  });

  it("does not expose arithmetic when arithmetic access is absent — even with bank", async () => {
    window.history.replaceState(null, "", "/#arithmetic");
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["home", "bank"]}
      />,
    );
    expect(
      await screen.findByRole("heading", { name: "오늘 수업" }),
    ).toBeVisible();
    const menu = screen.getByRole("navigation", { name: "작업실 메뉴" });
    expect(
      within(menu).getByRole("button", { name: "시험지 만들기" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "연산대장" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "연산 패널" }),
    ).not.toBeInTheDocument();
    expect(window.location.hash).not.toBe("#arithmetic");
  });

  it("exposes arithmetic without bank and makes it the default view (2026-10-16)", async () => {
    window.history.replaceState(null, "", "/");
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["arithmetic"]}
      />,
    );
    expect(
      await screen.findByRole("heading", { name: "연산 패널" }),
    ).toBeVisible();
    const menu = screen.getByRole("navigation", { name: "작업실 메뉴" });
    expect(
      within(menu).getByRole("button", { name: "연산대장" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      within(menu).queryByRole("button", { name: "시험지 만들기" }),
    ).not.toBeInTheDocument();
    expect(mocks.bankMount).not.toHaveBeenCalled();
    expect(screen.getByTestId("arithmetic-output-access")).toHaveTextContent(
      "true",
    );
    expect(
      within(menu).queryByRole("button", { name: "시험지 · 내보내기" }),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(window.location.hash).toBe("#arithmetic"));
  });
  it("opens the standalone English bank without mounting exam-dependent screens", async () => {
    window.history.replaceState(null, "", "/#english-bank");
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["english-bank"]}
      />,
    );
    expect(
      await screen.findByRole("heading", { name: "영어 자료은행 패널" }),
    ).toBeVisible();
    // 만들기 권한이 없어도 자료함은 «문제 제작» 자리에서 연다
    expect(nav().getByRole("button", { name: "문제 제작" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(mocks.englishMount).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "오늘 영어 작업실" }),
    ).toBeVisible();
  });

  it("hands bank selections to the correct existing English panes", async () => {
    window.history.replaceState(null, "", "/#english-bank");
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["english-bank", "english-maker", "english-listening"]}
      />,
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "은행 지문으로 제작" }),
    );
    expect(await screen.findByTestId("english-bank-seed")).toHaveTextContent(
      bankSeed.requestId,
    );
    expect(window.location.hash).toBe("#english-maker");
    // 자료함은 옆 메뉴에 따로 서지 않고, 옛 주소로도 열린다
    expect(nav().queryByRole("button", { name: /자료/ })).toBeNull();
    act(() => {
      window.history.pushState(null, "", "/#english-bank");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(
      screen.getByRole("heading", { name: "영어 자료은행 패널" }),
    ).toBeVisible();
    expect(nav().getByRole("button", { name: "문제 제작" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.queryByRole("heading", { name: "영어 패널" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "은행 듣기 열기" }));
    expect(await screen.findByTestId("listening-open-set")).toHaveTextContent(
      "listening-from-bank",
    );
    expect(window.location.hash).toBe("#english-listening");
  });

  it("does not enqueue a maker seed when bank navigation is cancelled", async () => {
    window.history.replaceState(null, "", "/#english-bank");
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["english-bank", "english-maker"]}
      />,
    );
    const cancel = (event: Event) => event.preventDefault();
    window.addEventListener("english-bank-before-leave", cancel);
    try {
      fireEvent.click(
        await screen.findByRole("button", { name: "은행 지문으로 제작" }),
      );
      expect(window.location.hash).toBe("#english-bank");
      expect(mocks.englishMount).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener("english-bank-before-leave", cancel);
    }
    fireEvent.click(nav().getByRole("button", { name: "문제 제작" }));
    expect(
      await screen.findByTestId("english-bank-seed"),
    ).toBeEmptyDOMElement();
  });
  it("uses the branch library name without a sidebar count and confirms worksheet scope before publishing", async () => {
    const cloud = privateServer();
    cloud.switchAccount("teacher-one");
    cloud.documents.set("teacher-one:saved-draft", {
      id: "saved-draft",
      kind: "draft",
      title: "공유할 시험지",
      problemCount: 1,
      revision: 1,
      visibility: "private",
      sharedBranchId: null,
      createdAt: "2026-10-02T00:00:00Z",
      updatedAt: "2026-10-02T00:00:00Z",
      payload: {
        version: 1,
        title: "공유할 시험지",
        problems: [{ id: "p1", content: "1+1" }],
        columns: 1,
        answers: false,
      },
    });
    const branchId = "30000000-0000-4000-8000-000000000003";
    fetchMock.mockImplementation(async () =>
      response(["export", "library"], { branchId }),
    );
    vi.stubGlobal("fetch", (url: RequestInfo | URL, init?: RequestInit) =>
      String(url).startsWith("/api/library/")
        ? cloud.transport(url, init)
        : fetchMock(url, init),
    );
    window.history.replaceState(null, "", "/#export");
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["export", "library"]}
        currentUser={{ ...user, branchId }}
        storageScope="teacher-one"
      />,
    );
    fireEvent.click(nav().getByRole("button", { name: "우리학원 시험지" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "공유할 시험지 수정" }),
    );
    const save = await screen.findByRole("button", {
      name: "우리학원 시험지에 저장",
    });
    expect(
      nav().getByRole("button", { name: "우리학원 시험지" }).textContent,
    ).toBe("우리학원 시험지보관함");
    fireEvent.click(save);
    expect(
      screen.getByRole("dialog", { name: "우리학원 시험지에 저장" }),
    ).toBeVisible();
    expect(screen.getByRole("radio", { name: "학원에 비공개" })).toBeChecked();
    expect(cloud.documents.get("teacher-one:saved-draft")?.visibility).toBe(
      "private",
    );
    fireEvent.click(screen.getByRole("radio", { name: "학원에 공개" }));
    fireEvent.click(screen.getByRole("button", { name: "저장 확인" }));
    await waitFor(() =>
      expect(cloud.documents.get("teacher-one:saved-draft")?.visibility).toBe(
        "branch",
      ),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.click(save);
    expect(screen.getByRole("radio", { name: "학원에 공개" })).toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "취소" }));
    // A new membership must not carry the old branch's public default forward.
    fetchMock.mockImplementation(async () =>
      response(["export", "library"], {
        branchId: "40000000-0000-4000-8000-000000000004",
      }),
    );
    await act(async () => {
      nextCheck();
      fireEvent.focus(window);
    });
    fireEvent.click(save);
    expect(screen.getByRole("radio", { name: "학원에 비공개" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "학원에 비공개" }));
    fireEvent.click(screen.getByRole("button", { name: "저장 확인" }));
    await waitFor(() =>
      expect(cloud.documents.get("teacher-one:saved-draft")?.visibility).toBe(
        "private",
      ),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fetchMock.mockImplementation(async () =>
      response(["export", "library"], { branchId: null }),
    );
    await act(async () => {
      nextCheck();
      fireEvent.focus(window);
    });
    expect(nav().getByRole("button", { name: "내 시험지" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "내 시험지에 저장" }),
    ).toBeVisible();
    expect(cloud.documents.has("teacher-one:saved-draft")).toBe(true);
  });

  it.each(["home", "teaching", "concept", "srs"] as const)(
    "only warms worksheets from home and never saves on direct %s entry",
    async (tab) => {
      const cloud = privateServer();
      cloud.switchAccount("teacher-one");
      cloud.documents.set("teacher-one:saved-draft", {
        id: "saved-draft",
        kind: "draft",
        title: "기존 시험지",
        problemCount: 1,
        revision: 1,
        createdAt: "2026-09-23T00:00:00.000Z",
        updatedAt: "2026-09-23T00:00:00.000Z",
        payload: {
          version: 1,
          title: "기존 시험지",
          problems: [{ id: "p1", content: "1+1" }],
          columns: 1,
          answers: false,
        },
      });
      const menus = WORKSPACE_MENUS.map((menu) => menu.id);
      fetchMock.mockImplementation(async () => response(menus));
      vi.stubGlobal("fetch", (url: RequestInfo | URL, init?: RequestInit) =>
        String(url).startsWith("/api/library/")
          ? cloud.transport(url, init)
          : fetchMock(url, init),
      );
      window.history.replaceState(null, "", `/#${tab}`);
      const get = vi.spyOn(Storage.prototype, "getItem");
      render(
        <UnifiedWorkspace
          initialData={initialData}
          currentUser={user}
          storageScope="teacher-one"
          allowedMenus={menus}
        />,
      );
      const heading = {
        home: "오늘 수업",
        teaching: "수업 패널",
        concept: "개념 패널",
        srs: "SRS 패널",
      }[tab];
      expect(
        await screen.findByRole("heading", { name: heading }),
      ).toBeInTheDocument();
      expect(fireEvent.keyDown(window, { key: "s", ctrlKey: true })).toBe(true);
      act(() => window.dispatchEvent(new Event("pagehide")));
      if (tab === "home") {
        await waitFor(() =>
          expect(cloud.transport.mock.calls.length > 0).toBe(true),
        );
        expect(
          cloud.transport.mock.calls.every(
            ([, init]) => !init?.method || init.method === "GET",
          ),
        ).toBe(true);
        expect(
          cloud.transport.mock.calls.some(([url]) =>
            String(url).endsWith("/saved-draft"),
          ),
        ).toBe(false);
      } else {
        expect(cloud.transport).not.toHaveBeenCalled();
      }
      expect(
        get.mock.calls.some(([key]) => key.startsWith(DRAFT_STORE_KEY)),
      ).toBe(tab === "home");
      expect(screen.queryByText("계정에 저장됨")).not.toBeInTheDocument();
      expect(
        screen.queryByText(/저장한 시험지를 불러오고/),
      ).not.toBeInTheDocument();

      await openWorksheet();
      fireEvent.click(
        await screen.findByRole("button", { name: "저장한 작업 불러오기" }),
      );
      await waitFor(() => expect(window.location.hash).toBe("#bank"));
      const title = await screen.findByDisplayValue("기존 시험지");
      expect(cloud.transport).toHaveBeenCalled();
      // 상단 줄은 걷었다(2026-10-17) — 저장 상태를 띄울 머리가 없다.
      expect(screen.queryByRole("banner")).toBeNull();
      fireEvent.change(title, { target: { value: "탭 이동 전 시험지" } });
      fireEvent.click(nav().getByRole("button", { name: "오늘 개념" }));
      await waitFor(() =>
        expect(
          cloud.transport.mock.calls.some(([, init]) => init?.method === "PUT"),
        ).toBe(true),
      );
      await act(async () => {});
      cloud.transport.mockClear();
      expect(fireEvent.keyDown(window, { key: "s", ctrlKey: true })).toBe(true);
      act(() => window.dispatchEvent(new Event("pagehide")));
      await act(async () => {});
      expect(cloud.transport).not.toHaveBeenCalled();
      await openWorksheet();
      expect(await screen.findByRole("textbox", { name: "제목" })).toHaveValue(
        "탭 이동 전 시험지",
      );
      expect(cloud.transport).not.toHaveBeenCalled();
    },
  );

  it("starts a new worksheet explicitly from SRS without requiring a prior worksheet visit", async () => {
    const cloud = privateServer();
    cloud.switchAccount("teacher-one");
    const menus: WorkspaceMenu[] = ["srs", "bank"];
    fetchMock.mockImplementation(async () => response(menus));
    vi.stubGlobal("fetch", (url: RequestInfo | URL, init?: RequestInit) =>
      String(url).startsWith("/api/library/")
        ? cloud.transport(url, init)
        : fetchMock(url, init),
    );
    window.history.replaceState(null, "", "/#srs");
    render(
      <UnifiedWorkspace
        initialData={initialData}
        currentUser={user}
        storageScope="teacher-one"
        allowedMenus={menus}
      />,
    );
    await screen.findByRole("heading", { name: "SRS 패널" });
    await openNewSheet();
    const dialog = screen.getByRole("dialog", {
      name: "어디서부터 시작할까요?",
    });
    fireEvent.change(within(dialog).getByRole("textbox"), {
      target: { value: "SRS에서 시작한 시험지" },
    });
    expect(cloud.transport).not.toHaveBeenCalled();
    fireEvent.click(
      within(dialog).getByRole("button", { name: /빈 시험지로 시작하기/ }),
    );
    await waitFor(() => expect(window.location.hash).toBe("#export"));
    await waitFor(() =>
      expect(
        [...cloud.documents.values()].some(
          (document) => document.title === "SRS에서 시작한 시험지",
        ),
      ).toBe(true),
    );
  });

  it("restores a stable extraction query after fresh login and ignores it without studio access", async () => {
    window.history.replaceState(
      null,
      "",
      "/studio?extraction=saved-extraction#studio",
    );
    fetchMock.mockImplementation(async () => response(["library", "studio"]));
    const view = render(
      <UnifiedWorkspace
        initialData={initialData}
        currentUser={user}
        storageScope="teacher-one"
        allowedMenus={["library", "studio"]}
      />,
    );
    expect(await screen.findByTestId("studio-document-id")).toHaveTextContent(
      "saved-extraction",
    );
    view.unmount();
    mocks.studioMount.mockClear();
    fetchMock.mockImplementation(async () => response(["library"]));
    render(
      <UnifiedWorkspace
        initialData={initialData}
        currentUser={user}
        storageScope="teacher-one"
        allowedMenus={["library"]}
      />,
    );
    expect(
      await screen.findByRole("heading", { name: "내 시험지" }),
    ).toBeVisible();
    expect(mocks.studioMount).not.toHaveBeenCalled();
    expect(window.location.hash).toBe("#library");
  });
  it("keeps all development menus and shortcuts when access is omitted", async () => {
    render(<UnifiedWorkspace initialData={initialData} />);
    // 수학 제품의 메뉴만 — 영어 메뉴(D-148)는 브랜드 자리 «고르기 단추»로 넘어간 뒤의 옆 메뉴에 선다.
    // «시험지 · 내보내기»는 옆 메뉴에 줄이 없다(원장님 2026-10-01 — 문제 추출 · 시험지 만들기 · 내 시험지의 끝 단계).
    for (const menu of WORKSPACE_MENUS.filter(
      (item) =>
        workspaceMenuProduct(item.id) === "math" && item.id !== "export",
    ))
      expect(
        nav().getByRole("button", {
          name: menu.id === "bank" ? "시험지 만들기" : menu.label,
        }),
      ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "시험지 만들기" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "오늘 수업" }),
    ).toBeInTheDocument();
    // 홈이 묻는 것은 그날의 수업 하나뿐 — 계정 저장소가 없으면 자료 목록은 묻지 않는다.
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([
      expect.stringMatching(/^\/api\/home\/lessons\?day=\d{4}-\d{2}-\d{2}$/),
    ]);
  });

  it("puts «오늘 개념» right below «수업 · 학생 관리» and mounts it only with the concept menu (D-124 ⑽)", async () => {
    const { unmount } = render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["teaching", "concept"]}
      />,
    );
    expect(
      nav()
        .getAllByRole("button")
        .map((b) => b.getAttribute("aria-label")),
    ).toEqual(["수업 · 학생 관리", "오늘 개념"]);
    fireEvent.click(nav().getByRole("button", { name: "오늘 개념" }));
    expect(
      await screen.findByRole("heading", { name: "개념 패널" }),
    ).toBeVisible();
    expect(window.location.hash).toBe("#concept");
    unmount();

    mocks.conceptMount.mockClear();
    window.history.replaceState(null, "", "/#concept");
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["teaching"]}
      />,
    );
    expect(
      nav().queryByRole("button", { name: "오늘 개념" }),
    ).not.toBeInTheDocument();
    await screen.findByRole("heading", { name: "수업 패널" });
    expect(mocks.conceptMount).not.toHaveBeenCalled();
    expect(window.location.hash).toBe("#teaching");
  });

  it("puts «개념 백지» right below «오늘 개념», keeps it mounted when leaving and needs the conceptBlank menu (D-150)", async () => {
    const { unmount } = render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["teaching", "concept", "conceptBlank", "srs"]}
      />,
    );
    expect(
      nav()
        .getAllByRole("button")
        .map((b) => b.getAttribute("aria-label")),
    ).toEqual([
      "수업 · 학생 관리",
      "오늘 개념",
      "개념 백지",
      "오늘의 기억 · SRS",
      "지식 작업실",
    ]);
    fireEvent.click(nav().getByRole("button", { name: "개념 백지" }));
    expect(
      await screen.findByRole("heading", { name: "개념 백지 패널" }),
    ).toBeVisible();
    expect(window.location.hash).toBe("#conceptBlank");
    expect(screen.getByTestId("concept-blank-active")).toHaveTextContent(
      "true",
    );
    // 다른 메뉴로 가도 고르기를 잃지 않게 숨김으로 남고, 뷰에는 «지금 안 보임»을 알린다
    fireEvent.click(nav().getByRole("button", { name: "오늘 개념" }));
    expect(screen.getByTestId("concept-blank-active")).toHaveTextContent(
      "false",
    );
    expect(mocks.conceptBlankMount).toHaveBeenCalledOnce();
    unmount();

    mocks.conceptBlankMount.mockClear();
    window.history.replaceState(null, "", "/#conceptBlank");
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["teaching", "concept"]}
      />,
    );
    expect(
      nav().queryByRole("button", { name: "개념 백지" }),
    ).not.toBeInTheDocument();
    await screen.findByRole("heading", { name: "수업 패널" });
    expect(mocks.conceptBlankMount).not.toHaveBeenCalled();
    expect(window.location.hash).toBe("#teaching");
  });

  it("hides disabled source controls while retaining library output", () => {
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["home", "library"]}
      />,
    );
    expect(nav().getAllByRole("button")).toHaveLength(2);
    expect(
      screen.queryByRole("region", { name: "시험지 만들기" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "자료 가져오기" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "새 시험지 만들기" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "AI 연결 설정" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("나의 수업 공간")).not.toBeInTheDocument();
    expect(screen.getByTestId("ai-provider")).toHaveAttribute(
      "data-enabled",
      "false",
    );
    // 상단 줄을 걷어 빠른 검색은 단축키로 연다(2026-10-17).
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const dialog = within(screen.getByRole("dialog"));
    expect(
      dialog.queryByRole("textbox", { name: "빠른 문제 검색" }),
    ).not.toBeInTheDocument();
    expect(dialog.getByRole("button", { name: "내 시험지" })).toBeVisible();
    expect(
      dialog.queryByRole("button", { name: "문제은행" }),
    ).not.toBeInTheDocument();
    expect(mocks.bankMount).not.toHaveBeenCalled();
    expect(mocks.studioMount).not.toHaveBeenCalled();
    expect(mocks.teachingMount).not.toHaveBeenCalled();
    expect(mocks.overviewMount).not.toHaveBeenCalled();
  });

  it("rejects direct hash, history and browser-storage attempts and chooses the first allowed menu", async () => {
    window.history.replaceState(null, "", "/#studio");
    localStorage.setItem("today-math-workspace-view", "studio");
    localStorage.setItem(
      "today-math-allowed-menus",
      JSON.stringify(["studio"]),
    );
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["bank", "library"]}
      />,
    );
    expect(
      await screen.findByRole("heading", { name: "은행 패널" }),
    ).toBeVisible();
    expect(window.location.hash).toBe("#bank");
    for (const event of ["popstate", "hashchange"]) {
      act(() => {
        window.history.pushState(null, "", "/#teaching");
        window.dispatchEvent(new Event(event));
      });
      expect(window.location.hash).toBe("#bank");
    }
    expect(screen.getByTestId("bank-export-access")).toHaveTextContent("true");
    fireEvent.click(screen.getByRole("button", { name: "내보내기 우회 검증" }));
    await screen.findByRole("heading", { name: "시험지 만들기" });
    expect(window.location.hash).toBe("#export");
    expect(mocks.studioMount).not.toHaveBeenCalled();
    expect(mocks.teachingMount).not.toHaveBeenCalled();
  });

  it("keeps account settings and sign-out in the sidebar when every menu is disabled", async () => {
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={[]}
        currentUser={user}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "사용할 수 있는 메뉴가 없습니다" }),
    ).toBeVisible();
    expect(nav().queryAllByRole("button")).toHaveLength(0);
    expect(screen.queryByRole("button", { name: "로그아웃" })).toBeNull();
    fireEvent.click(screen.getByLabelText("내정보 메뉴"));
    expect(screen.getByRole("link", { name: "내정보 설정" })).toHaveAttribute(
      "href",
      "/account",
    );
    expect(screen.getByRole("button", { name: "로그아웃" })).toBeVisible();
    fireEvent.submit(
      screen.getByRole("button", { name: "로그아웃" }).closest("form")!,
    );
    await waitFor(() => expect(signOutAction).toHaveBeenCalledOnce());
    expect(screen.getByText(user.email)).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "빠른 검색 열기" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "새 시험지 만들기" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("시험지 작업 파일 가져오기"),
    ).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mocks.bankMount).not.toHaveBeenCalled();
    expect(mocks.overviewMount).not.toHaveBeenCalled();
  });

  it("«시험지 · 내보내기»는 옆 메뉴에 따로 없다 — 문제 추출 · 시험지 만들기 · 내 시험지의 끝 단계(원장님 2026-10-01)", async () => {
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["home", "bank", "studio", "export", "library"]}
        currentUser={user}
      />,
    );
    expect(
      nav().queryByRole("button", { name: "시험지 · 내보내기" }),
    ).not.toBeInTheDocument();
    // 빈 편집 화면도 빠른 실행으로 계속 열 수 있다.
    await openWorksheet();
    // 빈 시험지 화면 — 담는 길 셋이 뜬다
    expect(
      await screen.findByRole("button", { name: /문제은행에서 담기/ }),
    ).toBeVisible();
  });

  it("does not grant output or a sidebar entry from the retired export flag", () => {
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["export"]}
        currentUser={user}
      />,
    );
    expect(
      nav().queryByRole("button", { name: "시험지 · 내보내기" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "사용할 수 있는 메뉴가 없습니다" }),
    ).toBeVisible();
    expect(screen.queryByLabelText("시험지 작업 파일 가져오기")).toBeNull();
    // 상단 줄은 걷었다(2026-10-17) — 겹치는 머리 단추가 없다.
    expect(screen.queryByRole("banner")).toBeNull();
    expect(
      screen.queryByRole("button", { name: /시험지 편집 열기|담은 문제/ }),
    ).toBeNull();
  });

  it("shows the higher management link only for the superadmin", () => {
    const { rerender } = render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={[]}
        currentUser={user}
      />,
    );
    // 관리 링크는 옆 메뉴 아래 «내정보» 메뉴 안이다(2026-10-17 — 상단 줄을 걷으며 옮겼다).
    fireEvent.click(screen.getByLabelText("내정보 메뉴"));
    expect(
      screen.queryByRole("link", { name: "관리" }),
    ).not.toBeInTheDocument();
    rerender(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={[]}
        currentUser={{ ...user, isAdmin: true, isSuperAdmin: true }}
      />,
    );
    expect(screen.getByRole("link", { name: "관리" })).toHaveAttribute(
      "href",
      "/admin",
    );
  });

  it("옆 메뉴의 «새 시험지 만들기»는 홈 · «내 시험지»가 없는 계정에만 남는다 — 상단 줄 · 화면 최대화는 없다(2026-10-17)", () => {
    const sideButton = (container: HTMLElement) =>
      within(container.querySelector("aside")!).queryByRole("button", {
        name: "새 시험지 만들기",
      });
    const { container, rerender } = render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["home", "library", "export"]}
      />,
    );
    expect(sideButton(container)).toBeNull();
    // 화면마다의 머리(`WorkspacePageHeader`)는 본문 안이다 — 셸의 상단 줄이 없다는 뜻이다.
    expect(
      container.querySelector("header:not([data-workspace-page-header])"),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: /화면 최대화/ })).toBeNull();
    rerender(
      <UnifiedWorkspace initialData={initialData} allowedMenus={["bank"]} />,
    );
    expect(sideButton(container)).toBeVisible();
  });

  it("filters new worksheet choices and editor links to permitted destinations", async () => {
    window.history.replaceState(null, "", "/#export");
    render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={["library"]} />,
    );
    // 안 A(2026-09-21) — 큰 제목 대신 같은 띠다. 자료 제작을 못 쓰는 계정이면
    // 앞 세 탭은 아예 서지 않고 제목도 「시험지 구성」이 된다.
    expect(
      await screen.findByRole("heading", { name: "시험지 만들기" }),
    ).toBeVisible();
    expect(
      within(
        screen.getByRole("navigation", { name: "제작 단계 이동" }),
      ).getAllByRole("button"),
    ).toHaveLength(1);
    for (const name of ["원본 가져오기", "문제&도형 잘라내기"])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "문제은행에서 담기" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "자료 가져오기" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "이전 검토 단계" }),
    ).not.toBeInTheDocument();
    await openNewSheet();
    const dialog = within(screen.getByRole("dialog"));
    expect(
      dialog.getByRole("button", { name: /빈 시험지로 시작하기/ }),
    ).toBeVisible();
    expect(
      dialog.queryByRole("button", { name: /문제은행에서 만들기/ }),
    ).not.toBeInTheDocument();
    expect(
      dialog.queryByRole("button", { name: /내 자료로 만들기/ }),
    ).not.toBeInTheDocument();
  });

  it.each(["teaching", "arithmetic"] as const)(
    "ignores a pending worksheet file after draft access is revoked, leaving %s",
    async (remainingMenu) => {
      window.history.replaceState(null, "", "/#export");
      const { rerender } = render(
        <UnifiedWorkspace
          initialData={initialData}
          allowedMenus={["library"]}
        />,
      );
      await screen.findByRole("button", { name: "저장한 작업 불러오기" });
      let finishRead: ((value: string) => void) | undefined;
      const file = new File(["pending"], "worksheet.json", {
        type: "application/json",
      });
      Object.defineProperty(file, "text", {
        value: () =>
          new Promise<string>((resolve) => {
            finishRead = resolve;
          }),
      });
      fireEvent.change(screen.getByLabelText("시험지 작업 파일 가져오기"), {
        target: { files: [file] },
      });
      rerender(
        <UnifiedWorkspace
          initialData={initialData}
          allowedMenus={[remainingMenu]}
        />,
      );
      await act(async () =>
        finishRead!(
          JSON.stringify({
            version: 1,
            title: "권한 없는 가져오기",
            problems: [{ id: "p1", content: "1+1" }],
            columns: 1,
            answers: false,
          }),
        ),
      );
      expect(window.location.hash).toBe(
        remainingMenu === "arithmetic" ? "#export" : "#teaching",
      );
      expect(screen.queryByText("권한 없는 가져오기")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "작업 파일 불러오기" }),
      ).not.toBeInTheDocument();
      expect(localStorage.getItem(DRAFT_STORE_KEY) ?? "").not.toContain(
        "권한 없는 가져오기",
      );
    },
  );

  it("opens saved worksheets for library-only access without granting a source editor", async () => {
    const store = createWorkspaceDraftStore();
    store.hydrate();
    store.importDraft({
      version: 1,
      title: "보관 중인 시험지",
      problems: [{ id: "p1", content: "1+1" }],
      columns: 1,
      answers: false,
    });
    render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={["library"]} />,
    );
    expect(
      await screen.findByText("보관 중인 시험지", { exact: true }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "보관 중인 시험지 편집" }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "보관 중인 시험지 이름 변경" }),
    ).toBeVisible();
    expect(window.location.hash).toBe("#library");
    fireEvent.click(
      screen.getByRole("button", { name: "보관 중인 시험지 편집" }),
    );
    expect(await screen.findByRole("textbox", { name: "제목" })).toHaveValue(
      "보관 중인 시험지",
    );
    expect(window.location.hash).toBe("#export");
    expect(mocks.bankMount).not.toHaveBeenCalled();
    expect(mocks.studioMount).not.toHaveBeenCalled();
  });

  it("창에 돌아올 때 계정 확인 한 건을 나눠 쓰고 다른 계정이면 초안을 다시 열지 않는다", async () => {
    const later = Promise.withResolvers<Response>();
    fetchMock.mockImplementation(() => later.promise);
    const { result } = renderHook(() =>
      useWorkspaceAccess(user, ["home"], "teacher-one"),
    );
    const owner = result.current.confirmOwner();
    expect(
      fetchMock.mock.calls.filter(
        ([url]) => String(url) === "/api/account/access",
      ),
    ).toHaveLength(1);
    await act(async () => {
      later.resolve(response(["home"], { id: "teacher-two" }));
      expect(await owner).toBe(false);
    });
    expect(mocks.replace).toHaveBeenCalledWith("/login");
    expect(result.current.allowedMenus).toEqual([]);
  });
  it("updates access on focus, unmounts revoked panels and retains the current scoped draft", async () => {
    window.history.replaceState(null, "", "/#export");
    const store = createWorkspaceDraftStore(() => ({
      getItem: (key) => localStorage.getItem(`${key}:teacher-one`),
      setItem: (key, value) =>
        localStorage.setItem(`${key}:teacher-one`, value),
    }));
    store.hydrate();
    store.importDraft({
      version: 1,
      title: "초기 시험지",
      problems: [{ id: "p1", content: "1+1" }],
      columns: 1,
      answers: false,
    });
    fetchMock.mockImplementation(async () => response(["export", "studio"]));
    render(
      <UnifiedWorkspace
        initialData={initialData}
        currentUser={user}
        storageScope="teacher-one"
        allowedMenus={["export", "studio"]}
      />,
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "저장한 작업 불러오기" }),
    );
    const title = await screen.findByRole("textbox", { name: "제목" });
    fireEvent.change(title, { target: { value: "권한 변경 중인 시험지" } });
    fireEvent.click(nav().getByRole("button", { name: "문제 추출" }));
    expect(
      await screen.findByRole("heading", { name: "자료 패널" }),
    ).toBeVisible();
    nextCheck();
    fetchMock.mockImplementation(async () =>
      response([], { isAdmin: true, isSuperAdmin: true }),
    );
    fireEvent.focus(window);
    await waitFor(() => expect(nav().queryAllByRole("button")).toHaveLength(0));
    expect(
      screen.getByRole("heading", { name: "사용할 수 있는 메뉴가 없습니다" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("heading", { name: "자료 패널", hidden: true }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("내정보 메뉴"));
    expect(screen.getByRole("link", { name: "관리" })).toHaveAttribute(
      "href",
      "/admin",
    );
    expect(screen.getByTestId("ai-provider")).toHaveAttribute(
      "data-enabled",
      "false",
    );
    nextCheck();
    fetchMock.mockImplementation(async () => response(["library"]));
    fireEvent.focus(window);
    await waitFor(() =>
      expect(nav().getByRole("button", { name: "내 시험지" })).toBeVisible(),
    );
    act(() => {
      window.history.pushState(null, "", "/#export");
      window.dispatchEvent(new Event("hashchange"));
    });
    expect(
      await screen.findByDisplayValue("권한 변경 중인 시험지"),
    ).toBeVisible();
    await waitFor(() =>
      expect(
        localStorage.getItem(`${DRAFT_STORE_KEY}:cloud:teacher-one`),
      ).toContain("권한 변경 중인 시험지"),
    );
  });

  it("checks access every 30 seconds without remounting a still-allowed studio", async () => {
    const interval = vi.spyOn(window, "setInterval");
    const clear = vi.spyOn(window, "clearInterval");
    fetchMock.mockImplementation(async () => response(["studio"]));
    const { unmount } = render(
      <UnifiedWorkspace
        initialData={initialData}
        currentUser={user}
        storageScope="teacher-one"
        allowedMenus={["studio"]}
      />,
    );
    const field = await screen.findByRole("textbox", {
      name: "진행 중인 자료",
    });
    fireEvent.change(field, { target: { value: "검토 중인 크롭" } });
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.filter(
          ([url]) => String(url) === "/api/account/access",
        ),
      ).toHaveLength(1),
    );
    expect(interval).toHaveBeenCalledWith(expect.any(Function), 30_000);
    const accessInterval = interval.mock.calls.findIndex(
      ([, delay]) => delay === 30_000,
    );
    const tick = interval.mock.calls[accessInterval][0];
    const intervalId = interval.mock.results[accessInterval].value;
    nextCheck();
    fetchMock.mockImplementation(async () => response(["studio", "teaching"]));
    act(() => tick(undefined));
    await waitFor(() =>
      expect(
        nav().getByRole("button", { name: "수업 · 학생 관리" }),
      ).toBeInTheDocument(),
    );
    expect(screen.getByDisplayValue("검토 중인 크롭")).toBeVisible();
    expect(mocks.studioMount).toHaveBeenCalledOnce();
    expect(mocks.teachingMount).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/account/access",
      expect.objectContaining({
        cache: "no-store",
        signal: expect.any(AbortSignal),
      }),
    );
    unmount();
    expect(clear).toHaveBeenCalledWith(intervalId);
  });

  it("401 뒤 주기 확인은 멈추고 창에 돌아오면 다시 권한을 받는다", async () => {
    const interval = vi.spyOn(window, "setInterval");
    fetchMock.mockImplementation(
      async () => new Response(null, { status: 401 }),
    );
    render(
      <UnifiedWorkspace
        initialData={initialData}
        currentUser={user}
        allowedMenus={["home"]}
      />,
    );
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/login"));
    expect(nav().queryAllByRole("button")).toHaveLength(0);
    const profile = screen.queryByLabelText("내정보 메뉴");
    if (profile) fireEvent.click(profile);
    expect(screen.queryByText(user.email)).toBeNull();
    expect(screen.queryByText(user.name)).toBeNull();
    const reads = () =>
      fetchMock.mock.calls.filter(
        ([url]) => String(url) === "/api/account/access",
      ).length;
    const before = reads();
    const tick = interval.mock.calls.find(([, delay]) => delay === 30000)![0];
    await act(async () => {
      tick(undefined);
    });
    expect(reads()).toBe(before);
    fetchMock.mockImplementation(async () => response(["home"]));
    await act(async () => {
      fireEvent(document, new Event("visibilitychange"));
      fireEvent.focus(window);
    });
    expect(reads()).toBe(before + 1);
    expect(nav().getByRole("button", { name: "오늘 수업" })).toBeVisible();
  });

  it.each([
    [200, "approved", "/login"],
    [403, undefined, "/approval-pending"],
    [200, "pending", "/approval-pending"],
    [200, "rejected", "/approval-pending"],
  ])(
    "withdraws features and redirects denied access (%s / %s)",
    async (status, approvalStatus, destination) => {
      fetchMock.mockImplementation(async () =>
        status === 200
          ? response(["bank"], {
              approvalStatus,
              id: approvalStatus === "approved" ? "teacher-two" : "teacher-one",
            })
          : new Response(null, { status }),
      );
      render(
        <UnifiedWorkspace
          initialData={initialData}
          currentUser={user}
          storageScope="teacher-one"
          allowedMenus={["home"]}
        />,
      );
      await waitFor(() =>
        expect(mocks.replace).toHaveBeenCalledWith(destination),
      );
      expect(nav().queryAllByRole("button")).toHaveLength(0);
      const profile = screen.queryByLabelText("내정보 메뉴");
      if (profile) fireEvent.click(profile);
      expect(screen.queryByText(user.email)).toBeNull();
      expect(screen.queryByText(user.name)).toBeNull();
      const reads = fetchMock.mock.calls.filter(
        ([url]) => String(url) === "/api/account/access",
      ).length;
      await act(async () => {
        nextCheck();
        fireEvent.focus(window);
      });
      expect(
        fetchMock.mock.calls.filter(
          ([url]) => String(url) === "/api/account/access",
        ),
      ).toHaveLength(reads);
    },
  );
});

/**
 * D-148 — 브랜드 자리 «고르기 단추»(시안 C)와 영어 뷰 셋. 제품은 뷰에서 파생하고(`english*` → 영어) 저장하지 않는다.
 * 수학 순서 시험은 위 묶음 그대로(영어 탭은 **제품별 목록**이라 수학 목록에 끼지 않는다).
 */
describe("제품 전환 — 브랜드 자리 고르기 단추 (D-148)", () => {
  const ALL = WORKSPACE_MENUS.map((menu) => menu.id);
  const MATH_ONLY = ALL.filter((menu) => workspaceMenuProduct(menu) === "math");
  const MATH_SIDEBAR = [
    ...MATH_ONLY.filter((menu) => menu !== "export"),
    "ontology",
  ];
  const brand = () => screen.getByRole("button", { name: /제품 고르기/ });
  // 구분선 기준(원장님 2026-12-07): 위는 두 제품에 다 있는 메뉴, 아래는 그 제품만의 메뉴 — «문제 제작»은 아래 첫 줄
  // «기출분석»(examAnalysis) 권한이 있으면 영어에도 금 위 — 수학과 같은 차례 «문제 추출» 다음 · «내 시험지» 앞(2026-12-08)
  // «학교별 내신 대비»는 두 제품에 다 있다 — 금 위의 마지막(원장님 2026-12-26)
  const ENGLISH_NAV = [
    "오늘 수업",
    "시험지 만들기",
    "기출분석",
    "내 시험지",
    "학교별 내신 대비",
    "문제 제작",
  ];
  // «문제 추출»(studio) 권한이 있으면 영어에도 금 위 공용 차례 «시험지 만들기» 다음에 선다(2026-12-07)
  const ENGLISH_NAV_WITH_STUDIO = [
    "오늘 수업",
    "시험지 만들기",
    "문제 추출",
    "기출분석",
    "내 시험지",
    "학교별 내신 대비",
    "문제 제작",
  ];
  const labels = () =>
    nav()
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label"));
  const groupStarts = () =>
    Array.from(
      document.querySelectorAll('nav [data-nav-group-start="true"]'),
    ).map((item) => item.querySelector("button")?.getAttribute("aria-label"));
  const iconOf = (name: string) =>
    nav().getByRole("button", { name }).querySelector("svg")?.innerHTML;
  const SET_ID = "73000000-0000-4000-8000-000000000001";

  it.each([
    ["english-school", null, "오늘 수업", 2],
    ["english-maker", "english-maker", "문제 제작", 1],
    ["english-library", "english-library", "내 시험지", 2],
  ] as const)(
    "opens only the allowed English menu %s even from a forbidden hash",
    async (menu, view, label, count) => {
      window.history.replaceState(null, "", "/#english");
      render(
        <UnifiedWorkspace initialData={initialData} allowedMenus={[menu]} />,
      );
      if (view)
        expect(await screen.findByTestId("english-view")).toHaveTextContent(
          view,
        );
      else
        expect(
          await screen.findByRole("heading", { name: "영어 홈 패널" }),
        ).toBeVisible();
      const nav = within(
        screen.getByRole("navigation", { name: "작업실 메뉴" }),
      );
      expect(nav.getAllByRole("button")).toHaveLength(count);
      expect(nav.getByRole("button", { name: label })).toHaveAttribute(
        "aria-current",
        "page",
      );
      expect(
        screen.queryByRole("button", { name: "새 시험 등록" }),
      ).not.toBeInTheDocument();
    },
  );

  it("switches products to the first allowed English view", async () => {
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["home", "english-maker"]}
      />,
    );
    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 영어" }));
    expect(await screen.findByTestId("english-view")).toHaveTextContent(
      "english-maker",
    );
    expect(window.location.hash).toBe("#english-maker");
  });
  it("옆 메뉴는 두 제품이 같은 짜임이다 — 위는 공통 메뉴, 금 아래는 그 제품만의 메뉴", async () => {
    render(<UnifiedWorkspace initialData={initialData} allowedMenus={ALL} />);
    expect(labels()).toEqual([
      "오늘 수업",
      "시험지 만들기",
      "문제 추출",
      // 2026-12-07 원장님 — 금 위(영어에도 생길 메뉴), «문제 추출» 바로 다음
      "기출분석",
      "내 시험지",
      "연산대장",
      "교재 제작",
      "수업 · 학생 관리",
      "오늘 개념",
      "개념 백지",
      "오늘의 기억 · SRS",
      "지식 작업실",
    ]);
    // 옆 메뉴 차례 = 관리 화면 체크 칸 차례(WORKSPACE_MENUS) — 내보내기(옆 메뉴 줄 없음) · 지식 작업실(SRS 에 딸림)만 다르다
    expect(labels().filter((name) => name !== "지식 작업실")).toEqual(
      WORKSPACE_MENUS.filter(
        (menu) =>
          workspaceMenuProduct(menu.id) === "math" && menu.id !== "export",
      ).map((menu) => menu.label),
    );
    // 구분선 기준(원장님 2026-12-07 «공용 메뉴는 상단에, 과목별 특색 메뉴는 하단으로»):
    // 수학만의 «연산대장»은 금 아래 첫 줄 — 영어에 짝이 없는 메뉴는 전부 아래 묶음이다
    expect(groupStarts()).toEqual(["연산대장"]);
    const mathIcons = ["오늘 수업", "시험지 만들기", "문제 추출"].map(iconOf);
    const mathFolder = iconOf("내 시험지");

    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 영어" }));
    await screen.findByRole("heading", { name: "영어 홈 패널" });
    // 영어 «문제 추출»은 열기 전(ENGLISH_EXTRACT_OPEN = false)에는 최고관리자만 — 일반 계정의 영어 옆 메뉴에는 없다
    expect(labels()).toEqual([...ENGLISH_NAV, "영어듣기"]);
    // 영어만의 «문제 제작»은 금 아래 첫 줄
    expect(groupStarts()).toEqual(["문제 제작"]);
    // 같은 자리 · 같은 일의 메뉴는 그림도 같다
    expect(["오늘 수업", "시험지 만들기"].map(iconOf)).toEqual(
      mathIcons.slice(0, 2),
    );
    expect(iconOf("내 시험지")).toBe(mathFolder);
    // 한 제품 안에서 같은 그림이 두 번 서지 않는다(접힌 옆 메뉴는 그림만 보인다)
    const english = labels().map((name) => iconOf(name!));
    expect(new Set(english).size).toBe(english.length);
  });

  it("«학교별 내신 대비»는 두 제품에 다 있다 — 금 위 «내 시험지» 다음, 같은 그림 · 주소는 제품마다(2026-12-26)", async () => {
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={ALL}
        examPracticeAllowed
      />,
    );
    const after = () => labels()[labels().indexOf("내 시험지") + 1];
    expect(after()).toBe("학교별 내신 대비");
    expect(groupStarts()).toEqual(["연산대장"]);
    const icon = iconOf("학교별 내신 대비");
    const math = labels().map((name) => iconOf(name!));
    expect(math.filter((item) => item === icon)).toHaveLength(1);
    fireEvent.click(nav().getByRole("button", { name: "학교별 내신 대비" }));
    expect(window.location.hash).toBe("#exam-practice");

    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 영어" }));
    await screen.findByRole("heading", { name: "영어 홈 패널" });
    expect(after()).toBe("학교별 내신 대비");
    expect(iconOf("학교별 내신 대비")).toBe(icon);
    fireEvent.click(nav().getByRole("button", { name: "학교별 내신 대비" }));
    expect(window.location.hash).toBe("#english-prep");
    expect(await screen.findByTestId("english-view")).toHaveTextContent(
      "english-prep",
    );
  });

  it("열기 전(ENGLISH_EXTRACT_OPEN = false) 최고관리자에게는 영어 «문제 추출»이 금 위 공용 차례 «시험지 만들기» 다음에 선다 · 그림은 수학과 같다", async () => {
    expect(ENGLISH_EXTRACT_OPEN).toBe(false);
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={ALL}
        currentUser={{ ...user, isAdmin: true, isSuperAdmin: true }}
      />,
    );
    const mathCrop = iconOf("문제 추출");
    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 영어" }));
    await screen.findByRole("heading", { name: "영어 홈 패널" });
    expect(labels()).toEqual([...ENGLISH_NAV_WITH_STUDIO, "영어듣기"]);
    expect(groupStarts()).toEqual(["문제 제작"]);
    expect(iconOf("문제 추출")).toBe(mathCrop);
  });

  it("먼저 쓰는 계정(ENGLISH_EXTRACT_EARLY_ACCOUNTS)은 최고관리자가 아니어도 영어 «문제 추출»이 선다", async () => {
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["english-library", "english-maker"]}
        currentUser={{ ...user, isAdmin: false, isSuperAdmin: false }}
        storageScope={ENGLISH_EXTRACT_EARLY_ACCOUNTS[0]}
      />,
    );
    await screen.findByRole("heading", { name: "영어 패널" });
    expect(labels()).toContain("문제 추출");
    // 수학 메뉴가 없으니 제품 고르기도 없다 — 오늘 수학은 닫혀 있다(원장님 2026-12-23)
    expect(screen.queryByRole("option", { name: "오늘 수학" })).toBeNull();
    expect(document.documentElement).toHaveAttribute(
      WORKSPACE_PRODUCT_ATTRIBUTE,
      "english",
    );
  });

  it("영어 «기출분석»은 수학과 같은 자리 · 같은 그림 · 같은 메뉴 값(examAnalysis) — 주소는 #english-exam-analysis(2026-12-08)", async () => {
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={ALL}
        currentUser={{ ...user, isAdmin: true, isSuperAdmin: true }}
      />,
    );
    const mathExam = iconOf("기출분석");
    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 영어" }));
    await screen.findByRole("heading", { name: "영어 홈 패널" });
    expect(iconOf("기출분석")).toBe(mathExam);
    fireEvent.click(nav().getByRole("button", { name: "기출분석" }));
    expect(window.location.hash).toBe("#english-exam-analysis");
    expect(nav().getByRole("button", { name: "기출분석" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      await screen.findByRole("heading", { name: "영어 기출분석 패널" }),
    ).toBeVisible();
    // 영어 제품 안이다 — 옆 메뉴는 영어 것
    expect(nav().getByRole("button", { name: "문제 제작" })).toBeVisible();
    // 수학 «기출분석»으로 가면 수학 화면 — 영어판은 숨김으로 남는다
    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 수학" }));
    fireEvent.click(nav().getByRole("button", { name: "기출분석" }));
    expect(window.location.hash).toBe("#examAnalysis");
    expect(
      screen.queryByRole("heading", { name: "영어 기출분석 패널" }),
    ).not.toBeInTheDocument();
  });

  it("#english-exam-analysis 로 바로 들어와도 영어 «기출분석»이 뜬다", async () => {
    window.history.replaceState(null, "", "/#english-exam-analysis");
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={ALL}
        currentUser={{ ...user, isAdmin: true, isSuperAdmin: true }}
      />,
    );
    expect(
      await screen.findByRole("heading", { name: "영어 기출분석 패널" }),
    ).toBeVisible();
    expect(nav().getByRole("button", { name: "기출분석" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("🔴 «기출분석»(examAnalysis) 권한이 없으면 영어 옆 메뉴에 없고 주소로도 못 연다 · 영어 메뉴가 없으면 영어로 들어오지 않는다", async () => {
    window.history.replaceState(null, "", "/#english-exam-analysis");
    const { unmount } = render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={ALL.filter((menu) => menu !== "examAnalysis")}
      />,
    );
    await waitFor(() =>
      expect(window.location.hash).not.toBe("#english-exam-analysis"),
    );
    expect(
      screen.queryByRole("heading", { name: "영어 기출분석 패널" }),
    ).not.toBeInTheDocument();
    expect(nav().queryByRole("button", { name: "기출분석" })).toBeNull();
    unmount();
    // 수학 «기출분석»만 있는 계정 — 같은 메뉴 값이지만 영어 제품이 없으니 수학에 머문다
    window.history.replaceState(null, "", "/#english-exam-analysis");
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["home", "examAnalysis"]}
      />,
    );
    await waitFor(() =>
      expect(window.location.hash).not.toBe("#english-exam-analysis"),
    );
    expect(
      screen.queryByRole("heading", { name: "영어 기출분석 패널" }),
    ).not.toBeInTheDocument();
  });

  it("영어 «문제 추출»은 수학 작업실의 영어판을 따로 띄운다 — 주소 · 제품 · 뒤로가기는 다른 영어 뷰와 같다", async () => {
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={ALL}
        currentUser={{ ...user, isAdmin: true, isSuperAdmin: true }}
      />,
    );
    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 영어" }));
    await screen.findByRole("heading", { name: "영어 홈 패널" });
    fireEvent.click(nav().getByRole("button", { name: "문제 추출" }));
    expect(window.location.hash).toBe("#english-studio");
    expect(nav().getByRole("button", { name: "문제 추출" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(brand()).toHaveAccessibleName("제품 고르기 — 오늘 영어");
    // 영어판 하나만 떴다 — 수학 작업실 · 영어 패널은 보이지 않는다
    expect(
      screen.getAllByTestId("studio-subject").map((item) => item.textContent),
    ).toEqual(["english"]);
    expect(screen.getByTestId("studio-document-id")).toBeEmptyDOMElement();
    // ④ 양식 구성 · 출력은 수학 «문제 추출»과 같은 출력 권한으로 열린다(2026-12-08)
    expect(screen.getByTestId("studio-export-access")).toHaveTextContent(
      "true",
    );
    expect(screen.queryByRole("heading", { name: "영어 패널" })).toBeNull();

    // 수학 «문제 추출»로 가면 수학 작업실이 따로 뜬다 — 영어판은 숨김으로 남는다
    act(() => {
      window.history.pushState(null, "", "/#studio");
      window.dispatchEvent(new Event("popstate"));
    });
    expect(brand()).toHaveAccessibleName("제품 고르기 — 오늘 수학");
    expect(
      screen.getAllByTestId("studio-subject").map((item) => item.textContent),
    ).toEqual(["math", "english"]);
    act(() => {
      window.history.pushState(null, "", "/#english-studio");
      window.dispatchEvent(new Event("popstate"));
    });
    expect(brand()).toHaveAccessibleName("제품 고르기 — 오늘 영어");
    expect(window.location.hash).toBe("#english-studio");
    expect(mocks.studioMount).toHaveBeenCalledTimes(2);
  });

  it("#english-studio 에서 새로고침하면 영어 작업실이 바로 뜬다 — 수학 시험지 초안을 기다리지 않는다(원장님 2026-12-08)", async () => {
    // 수학 화면을 거치지 않고 영어 «문제 추출» 주소로 바로 연다(새로고침과 같다)
    window.history.replaceState(null, "", "/#english-studio");
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={ALL}
        currentUser={{ ...user, isAdmin: true, isSuperAdmin: true }}
      />,
    );
    expect(
      (await screen.findAllByTestId("studio-subject")).map(
        (item) => item.textContent,
      ),
    ).toEqual(["english"]);
    expect(brand()).toHaveAccessibleName("제품 고르기 — 오늘 영어");
    // 탭 제목도 영어 — 뒤늦게 온 metadata 가 덮어도 지킨다(`workspaceTitle.test.ts`)
    expect(document.title).toBe("오늘 영어 · 선생님의 영어 작업실");
  });

  it("영어 «문제 추출» ④ — 담은 목록은 수학 시험지와 따로, 화면은 수학 ④ 그대로, «2 문항 검토»는 영어판 ③ 으로", async () => {
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={ALL}
        currentUser={{ ...user, isAdmin: true, isSuperAdmin: true }}
      />,
    );
    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 영어" }));
    await screen.findByRole("heading", { name: "영어 홈 패널" });
    fireEvent.click(nav().getByRole("button", { name: "문제 추출" }));
    fireEvent.click(screen.getByRole("button", { name: "영어 문항 담기" }));
    expect(screen.getByTestId("studio-picked-english")).toHaveTextContent(
      "sample-3,sample-4,sample-5,sample-19",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "자료 출력 단계 열기" }),
    );
    // 수학 ④ 와 같은 화면 — 영어 작업실은 숨는다(같은 주소)
    expect(
      await screen.findByRole("heading", { name: "시험지 만들기" }),
    ).toBeVisible();
    expect(window.location.hash).toBe("#english-studio");
    expect(screen.queryByRole("heading", { name: "자료 패널" })).toBeNull();
    const steps = within(
      screen.getByRole("navigation", { name: "제작 단계 이동" }),
    );
    expect(
      steps.getByRole("button", { name: /3 양식 구성·출력 4/ }),
    ).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("tab", { name: /문제 순서/ }));
    expect(
      within(screen.getByRole("tabpanel", { name: /문제 순서/ }))
        .getAllByRole("listitem")
        .map((item) => item.querySelector("strong")?.textContent),
    ).toEqual(["1쪽 3번", "1쪽 4번", "1쪽 5번", "2쪽 19번"]);
    expect(
      screen.queryByRole("checkbox", { name: /정답 · 해설지 포함/ }),
    ).toBeNull();

    // «2 문항 검토» — 영어 작업실의 ③ 으로(담은 목록은 그대로)
    fireEvent.click(steps.getByRole("button", { name: /2 문항 검토/ }));
    expect(screen.getByRole("heading", { name: "자료 패널" })).toBeVisible();
    expect(screen.getByTestId("studio-step-english")).toHaveTextContent(
      "review",
    );
    expect(screen.queryByRole("heading", { name: "시험지 만들기" })).toBeNull();
    expect(screen.getByTestId("studio-picked-english")).toHaveTextContent(
      "sample-3,sample-4,sample-5,sample-19",
    );

    // 수학 시험지에는 영어 문항이 없다
    act(() => {
      window.history.pushState(null, "", "/#studio");
      window.dispatchEvent(new Event("popstate"));
    });
    expect(screen.getByTestId("studio-picked-math")).toBeEmptyDOMElement();
  });

  /**
   * 2026-12-08 원장님 승인 «영어 작업도 계정에» — 영어 «내 시험지»에 계정 자료(영어 작업 · 영어 ④ 시험지)가 서고, 열면
   * 영어판 작업실 · 영어 ④ 로 연다(수학 내 시험지의 추출한 자료 · 시험지 열기와 같다). 수학 자료는 영어 목록에 없다.
   */
  describe("영어 작업 · ④ 시험지의 계정 저장", () => {
    function englishCloud() {
      const cloud = privateServer();
      cloud.switchAccount("teacher-one");
      const at = "2026-12-08T00:00:00.000Z";
      cloud.documents.set("teacher-one:en-work", {
        id: "en-work",
        kind: "englishExtraction",
        title: "영진고 영어 추출",
        problemCount: 29,
        revision: 1,
        createdAt: at,
        updatedAt: at,
        payload: { data: { sources: [], crops: [] } },
      });
      cloud.documents.set("teacher-one:en-sheet", {
        id: "en-sheet",
        kind: "englishDraft",
        title: "영어 시험지 한 장",
        problemCount: 4,
        revision: 1,
        createdAt: at,
        updatedAt: at,
        payload: {
          version: 1,
          title: "영어 시험지 한 장",
          problems: englishExtractSample(),
          removed: [],
          columns: 2,
          answers: false,
          workflow: { source: "extraction", step: "output" },
        },
      });
      cloud.documents.set("teacher-one:math-work", {
        id: "math-work",
        kind: "extraction",
        title: "수학 추출",
        problemCount: 3,
        revision: 1,
        createdAt: at,
        updatedAt: at,
        payload: { data: { sources: [], crops: [] } },
      });
      vi.stubGlobal("fetch", (url: RequestInfo | URL, init?: RequestInit) =>
        String(url).startsWith("/api/library/")
          ? cloud.transport(url, init)
          : fetchMock(url, init),
      );
      return cloud;
    }
    const openEnglishLibrary = async () => {
      render(
        <UnifiedWorkspace
          initialData={initialData}
          allowedMenus={ALL}
          currentUser={{ ...user, isAdmin: true, isSuperAdmin: true }}
          storageScope="teacher-one"
        />,
      );
      fireEvent.click(brand());
      fireEvent.click(screen.getByRole("option", { name: "오늘 영어" }));
      await screen.findByRole("heading", { name: "영어 홈 패널" });
      fireEvent.click(nav().getByRole("button", { name: "내 시험지" }));
      return screen.findByRole("region", { name: "내 시험지" });
    };

    it("영어 «내 시험지»는 수학과 같은 머리 · 단추 — [새 시험지]는 영어 «시험지 만들기»로, 작업 파일 불러오기는 없다(2026-12-09)", async () => {
      englishCloud();
      const region = within(await openEnglishLibrary());
      await region.findByRole("button", { name: "영진고 영어 추출 열기" });
      expect(
        region.queryByRole("button", { name: "작업 파일 불러오기" }),
      ).toBeNull();
      // AI 제작 세트는 영어 패널이 넘긴 줄로 같은 목록의 한 종류다
      expect(
        within(region.getByRole("combobox", { name: "자료 종류" }))
          .getAllByRole("option")
          .map((option) => option.textContent),
      ).toContain("AI 제작 세트 (0)");
      fireEvent.click(region.getByRole("button", { name: "새 시험지" }));
      await waitFor(() =>
        expect(window.location.hash).toBe("#english-questions"),
      );
    });

    it("영어 «내 시험지»의 추출한 자료를 열면 영어판 작업실이 그 작업의 «2 문항 검토»로 열린다 — 수학 자료는 없다", async () => {
      englishCloud();
      const region = within(await openEnglishLibrary());
      await region.findByRole("button", { name: "영진고 영어 추출 열기" });
      expect(
        region.queryByRole("button", { name: "수학 추출 열기" }),
      ).toBeNull();
      fireEvent.click(
        region.getByRole("button", { name: "영진고 영어 추출 열기" }),
      );
      await waitFor(() => expect(window.location.hash).toBe("#english-studio"));
      expect(screen.getByTestId("studio-document-english")).toHaveTextContent(
        "en-work",
      );
      expect(screen.getByTestId("studio-step-english")).toHaveTextContent(
        "review",
      );
      expect(
        new URL(window.location.href).searchParams.get("englishExtraction"),
      ).toBe("en-work");
      // 수학 작업의 주소 인수는 건드리지 않는다
      expect(
        new URL(window.location.href).searchParams.get("extraction"),
      ).toBeNull();
    });

    it("영어 «내 시험지»의 시험지를 열면 영어 ④ 가 그 목록으로 뜨고, 아래 줄은 수학 ④ 와 같다", async () => {
      englishCloud();
      const region = within(await openEnglishLibrary());
      fireEvent.click(
        await region.findByRole("button", { name: "영어 시험지 한 장 열기" }),
      );
      expect(
        await screen.findByRole("heading", { name: "시험지 만들기" }),
      ).toBeVisible();
      expect(window.location.hash).toBe("#english-studio");
      expect(screen.getByTestId("studio-picked-english")).toHaveTextContent(
        "sample-3,sample-4,sample-5,sample-19",
      );
      expect(screen.getByDisplayValue("영어 시험지 한 장")).toBeVisible();
      expect(
        screen.getByRole("button", { name: "내 시험지에 저장" }),
      ).toBeEnabled();
      expect(screen.getByText("계정에 저장됨")).toHaveAttribute(
        "role",
        "status",
      );
      // 수학 시험지에는 영어 문항이 없다
      act(() => {
        window.history.pushState(null, "", "/#studio");
        window.dispatchEvent(new Event("popstate"));
      });
      expect(screen.getByTestId("studio-picked-math")).toBeEmptyDOMElement();
    });

    it("영어 ④ «원본 편집» — 수학처럼 영어판 작업실 ③ 의 그 문항으로 간다. 작업에 없는 문항은 꺼진 단추에 까닭(2026-12-08)", async () => {
      englishCloud();
      const region = within(await openEnglishLibrary());
      fireEvent.click(
        await region.findByRole("button", { name: "영어 시험지 한 장 열기" }),
      );
      await screen.findByRole("heading", { name: "시험지 만들기" });
      fireEvent.click(screen.getByRole("tab", { name: /문제 순서/ }));
      const order = within(screen.getByRole("tabpanel", { name: /문제 순서/ }));
      // 작업실이 아직 문항을 알리지 않았다 — «작업에 없다»가 아니라 «불러오는 중»
      expect(
        order.getByRole("button", { name: "1번 원본 편집" }),
      ).toBeDisabled();
      expect(
        order.getByRole("button", { name: "1번 원본 편집" }),
      ).toHaveAttribute("title", "자료를 불러오는 중입니다.");
      // ④ 가 떠 있는 동안 작업실은 숨어 있다 — 숨은 채 문항을 알린다
      fireEvent.click(
        screen.getByRole("button", {
          name: "영어 작업 문항 알림",
          hidden: true,
        }),
      );
      expect(
        order.getByRole("button", { name: "1번 원본 편집" }),
      ).toBeEnabled();
      const missing = order.getByRole("button", { name: "3번 원본 편집" });
      expect(missing).toBeDisabled();
      expect(missing).toHaveAttribute(
        "title",
        "이 문제를 추출한 작업이 열려 있지 않습니다.",
      );
      fireEvent.click(order.getByRole("button", { name: "2번 원본 편집" }));
      // 영어판 작업실로 돌아가 그 문항의 복원 요청을 받는다(③ 으로 가는 것은 작업실이 정한다)
      expect(
        screen.queryByRole("heading", { name: "시험지 만들기" }),
      ).toBeNull();
      expect(window.location.hash).toBe("#english-studio");
      expect(screen.getByTestId("studio-restore-english")).toHaveTextContent(
        "1:sample-4",
      );
      // 다른 작업을 열면 지난 요청을 새 작업에 다시 보내지 않는다
      fireEvent.click(nav().getByRole("button", { name: "내 시험지" }));
      const library = within(
        await screen.findByRole("region", { name: "내 시험지" }),
      );
      fireEvent.click(
        await library.findByRole("button", { name: "영진고 영어 추출 열기" }),
      );
      await waitFor(() =>
        expect(screen.getByTestId("studio-document-english")).toHaveTextContent(
          "en-work",
        ),
      );
      expect(
        screen.getByTestId("studio-restore-english"),
      ).toBeEmptyDOMElement();
    });

    it("수학 ④ «원본 편집»의 복원 요청도 다른 작업을 열면 새 작업에 다시 보내지 않는다(2026-12-08 — 영어판에서 찾은 같은 구멍)", async () => {
      const cloud = privateServer();
      cloud.switchAccount("teacher-one");
      const at = "2026-12-08T00:00:00.000Z";
      cloud.documents.set("teacher-one:math-sheet", {
        id: "math-sheet",
        kind: "draft",
        title: "수학 시험지 한 장",
        problemCount: 1,
        revision: 1,
        createdAt: at,
        updatedAt: at,
        payload: {
          version: 1,
          title: "수학 시험지 한 장",
          problems: [
            {
              id: "crop-old",
              content: "1+1",
              studioCrop: {
                id: "crop-old",
                sourceId: "source-a",
                sourceLabel: "기출.pdf",
                page: 1,
                rect: { x: 0, y: 0, width: 1, height: 1 },
                image: "data:image/png;base64,AA==",
                content: "",
                answer: "",
                solution: "",
                level: "secondary",
                grade: "중2",
                mode: "image",
                added: true,
              },
            },
          ],
          columns: 1,
          answers: false,
        },
      });
      cloud.documents.set("teacher-one:math-work", {
        id: "math-work",
        kind: "extraction",
        title: "수학 추출",
        problemCount: 3,
        revision: 1,
        createdAt: at,
        updatedAt: at,
        payload: { data: { sources: [], crops: [] } },
      });
      vi.stubGlobal("fetch", (url: RequestInfo | URL, init?: RequestInit) =>
        String(url).startsWith("/api/library/")
          ? cloud.transport(url, init)
          : fetchMock(url, init),
      );
      render(
        <UnifiedWorkspace
          initialData={initialData}
          allowedMenus={ALL}
          currentUser={{ ...user, isAdmin: true, isSuperAdmin: true }}
          storageScope="teacher-one"
        />,
      );
      fireEvent.click(nav().getByRole("button", { name: "내 시험지" }));
      fireEvent.click(
        await screen.findByRole("button", { name: "수학 시험지 한 장 열기" }),
      );
      await screen.findByRole("heading", { name: "시험지 만들기" });
      fireEvent.click(screen.getByRole("tab", { name: /문제 순서/ }));
      fireEvent.click(
        within(screen.getByRole("tabpanel", { name: /문제 순서/ })).getByRole(
          "button",
          { name: "1번 원본 편집" },
        ),
      );
      await waitFor(() =>
        expect(screen.getByTestId("studio-restore-math")).toHaveTextContent(
          "1:crop-old",
        ),
      );
      // 다른 추출 작업을 열면 작업실이 새로 선다 — 지난 문항을 그 새 작업에 새 그림 원본으로 다시 넣지 않는다
      fireEvent.click(nav().getByRole("button", { name: "내 시험지" }));
      fireEvent.click(
        await screen.findByRole("button", { name: "수학 추출 열기" }),
      );
      await waitFor(() =>
        expect(screen.getByTestId("studio-document-math")).toHaveTextContent(
          "math-work",
        ),
      );
      expect(screen.getByTestId("studio-restore-math")).toBeEmptyDOMElement();
    });

    it("영어 문항을 담으면 ④ 가 영어 시험지로 계정에 저장되고, 담은 작업 · 주소가 따라간다", async () => {
      const cloud = englishCloud();
      render(
        <UnifiedWorkspace
          initialData={initialData}
          allowedMenus={ALL}
          currentUser={{ ...user, isAdmin: true, isSuperAdmin: true }}
          storageScope="teacher-one"
        />,
      );
      fireEvent.click(brand());
      fireEvent.click(screen.getByRole("option", { name: "오늘 영어" }));
      await screen.findByRole("heading", { name: "영어 홈 패널" });
      fireEvent.click(nav().getByRole("button", { name: "문제 추출" }));
      fireEvent.click(
        screen.getByRole("button", { name: "영어 작업 저장 알림" }),
      );
      expect(
        new URL(window.location.href).searchParams.get("englishExtraction"),
      ).toBe("en-new");
      fireEvent.click(screen.getByRole("button", { name: "영어 문항 담기" }));
      await waitFor(() =>
        expect(
          [...cloud.documents.values()].filter(
            (item) => item.kind === "englishDraft" && item.id !== "en-sheet",
          ),
        ).toHaveLength(1),
      );
      const saved = [...cloud.documents.values()].find(
        (item) => item.kind === "englishDraft" && item.id !== "en-sheet",
      )!;
      expect(saved.problemCount).toBe(4);
      expect(saved.payload.workflow).toEqual({
        source: "extraction",
        step: "output",
        sourceDocumentId: "en-new",
      });
      // 수학 시험지 자료는 생기지 않는다
      expect(
        [...cloud.documents.values()].filter((item) => item.kind === "draft"),
      ).toEqual([]);
    });

    it("주소의 영어 작업(`?englishExtraction=`)으로 다시 열면 그 작업 — 영어판 작업실 권한이 없으면 읽지 않는다", async () => {
      englishCloud();
      window.history.replaceState(
        null,
        "",
        "/?englishExtraction=en-work#english-studio",
      );
      const { unmount } = render(
        <UnifiedWorkspace
          initialData={initialData}
          allowedMenus={ALL}
          currentUser={{ ...user, isAdmin: true, isSuperAdmin: true }}
          storageScope="teacher-one"
        />,
      );
      await waitFor(() =>
        expect(screen.getByTestId("studio-document-english")).toHaveTextContent(
          "en-work",
        ),
      );
      unmount();
      window.history.replaceState(
        null,
        "",
        "/?englishExtraction=en-work#english-library",
      );
      render(
        <UnifiedWorkspace
          initialData={initialData}
          allowedMenus={["english-library"]}
          currentUser={user}
          storageScope="teacher-one"
        />,
      );
      const region = within(
        await screen.findByRole("region", { name: "내 시험지" }),
      );
      // 목록은 보이되 영어판 작업실 권한이 없으면 열지 못한다
      await region.findByText("영진고 영어 추출");
      expect(
        region.queryByRole("button", { name: "영진고 영어 추출 열기" }),
      ).toBeNull();
      expect(screen.queryByTestId("studio-document-english")).toBeNull();
    });
  });

  it.each([
    [undefined, 0],
    [true, 1],
  ] as const)(
    "지문 과제 스위치(%s)가 영어 화면까지 내려가고, 단추는 «내 시험지» 머리에 선다",
    async (readingTask, count) => {
      window.history.replaceState(null, "", "/#english-library");
      render(
        <UnifiedWorkspace
          initialData={initialData}
          allowedMenus={["english-library"]}
          readingTask={readingTask}
        />,
      );
      const region = within(
        await screen.findByRole("region", { name: "내 시험지" }),
      );
      expect(
        region.queryAllByRole("button", { name: "지문 과제" }),
      ).toHaveLength(count);
    },
  );

  it("«문제 추출»(studio) 권한이 없으면 영어 옆 메뉴에 없고, 영어 메뉴가 없는 계정은 #english-studio 로 영어에 들어오지 못한다", async () => {
    window.history.replaceState(null, "", "/#english-studio");
    const { unmount } = render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["english-school", "english-library"]}
      />,
    );
    expect(
      await screen.findByRole("heading", { name: "영어 홈 패널" }),
    ).toBeVisible();
    expect(window.location.hash).toBe("#english");
    expect(nav().queryByRole("button", { name: "문제 추출" })).toBeNull();
    expect(screen.queryByTestId("studio-subject")).toBeNull();
    unmount();

    // 열기 전에는 studio · 영어 메뉴가 다 있어도 최고관리자가 아니면 영어 «문제 추출»에 못 들어온다
    window.history.replaceState(null, "", "/#english-studio");
    const closed = render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={ALL} />,
    );
    await waitFor(() =>
      expect(window.location.hash).not.toBe("#english-studio"),
    );
    expect(
      screen.queryAllByTestId("studio-subject").map((item) => item.textContent),
    ).not.toContain("english");
    closed.unmount();

    // 수학 «문제 추출»만 있는 계정 — 같은 권한이지만 영어 제품이 없으니 수학에 머문다
    mocks.englishMount.mockClear();
    window.history.replaceState(null, "", "/#english-studio");
    render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={["studio"]} />,
    );
    await waitFor(() => expect(window.location.hash).toBe("#studio"));
    expect(
      screen.getAllByTestId("studio-subject").map((item) => item.textContent),
    ).toEqual(["math"]);
    expect(mocks.englishMount).not.toHaveBeenCalled();
  });

  it("금은 아래 묶음의 첫 메뉴에 붙는다 — 공통 메뉴가 하나도 없으면 금도 없다", () => {
    const groupStarts = () =>
      Array.from(
        document.querySelectorAll('nav [data-nav-group-start="true"]'),
      ).map((item) => item.querySelector("button")?.getAttribute("aria-label"));
    const { unmount } = render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["home", "teaching", "concept"]}
      />,
    );
    // «교재 제작»이 꺼진 계정: 금은 다음 메뉴로 내려간다(예전에는 «수업 · 학생 관리»에 박혀 있었다)
    expect(groupStarts()).toEqual(["수업 · 학생 관리"]);
    unmount();
    const second = render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["home", "concept", "srs"]}
      />,
    );
    expect(groupStarts()).toEqual(["오늘 개념"]);
    second.unmount();
    const third = render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["teaching", "concept"]}
      />,
    );
    expect(groupStarts()).toEqual([]);
    third.unmount();
    render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["english-listening", "english-bank"]}
      />,
    );
    expect(groupStarts()).toEqual([]);
  });

  it("does not send a set deep link without library access and removes a revoked view", async () => {
    window.history.replaceState(null, "", `/?set=${SET_ID}#english-library`);
    const { rerender } = render(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["english-library", "english-maker"]}
      />,
    );
    expect(await screen.findByTestId("english-open-set")).toHaveTextContent(
      SET_ID,
    );
    rerender(
      <UnifiedWorkspace
        initialData={initialData}
        allowedMenus={["english-maker"]}
      />,
    );
    await waitFor(() =>
      expect(screen.getByTestId("english-view")).toHaveTextContent(
        "english-maker",
      ),
    );
    expect(screen.getByTestId("english-open-set")).toBeEmptyDOMElement();
    expect(
      within(
        screen.getByRole("navigation", { name: "작업실 메뉴" }),
      ).queryByRole("button", { name: "내 시험지" }),
    ).not.toBeInTheDocument();
  });

  it("제품 목록은 권한 있는 제품만 — 영어 메뉴가 없으면 지금 모습 그대로(▾ 없음 · 목록 없음)", () => {
    const { unmount } = render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={MATH_ONLY} />,
    );
    expect(screen.queryByRole("button", { name: /제품 고르기/ })).toBeNull();
    const plain = screen.getByRole("button", { name: "오늘 수학 홈" });
    expect(plain).not.toHaveAttribute("aria-haspopup");
    fireEvent.click(plain);
    expect(screen.queryByRole("listbox", { name: "제품" })).toBeNull();
    expect(window.location.hash).toBe("");
    unmount();

    render(<UnifiedWorkspace initialData={initialData} allowedMenus={ALL} />);
    const picker = brand();
    expect(picker).toHaveAttribute("aria-haspopup", "listbox");
    expect(picker).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(picker);
    const list = within(screen.getByRole("listbox", { name: "제품" }));
    expect(
      list.getAllByRole("option").map((option) => option.textContent),
    ).toEqual(["오늘 수학", "오늘 영어"]);
    expect(list.getByRole("option", { name: "오늘 수학" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(picker).toHaveAttribute("aria-expanded", "true");
  });

  it("영어 메뉴만 있는 계정은 제품이 하나라 목록이 없고 옆 메뉴가 바로 영어 탭 셋이다", async () => {
    render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={["english"]} />,
    );
    expect(screen.queryByRole("button", { name: /제품 고르기/ })).toBeNull();
    expect(
      screen.getByRole("button", { name: "오늘 영어 작업실" }),
    ).toBeVisible();
    // «기출분석»(examAnalysis) 메뉴가 없는 계정 — 영어 옆 메뉴에도 없다
    expect(
      nav()
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual(ENGLISH_NAV.filter((label) => label !== "기출분석"));
    expect(
      await screen.findByRole("heading", { name: "영어 홈 패널" }),
    ).toBeVisible();
    expect(window.location.hash).toBe("#english");
    // 옆 메뉴 짜임은 수학과 같다 — 브랜드 바로 아래가 메뉴다(원장님 2026-12-07 «새 시험 등록 제거»)
    expect(screen.queryByRole("button", { name: "새 시험 등록" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "새 시험지 만들기" }),
    ).toBeNull();
  });

  it("영어로 넘어가면 허용된 영어 메뉴가 보이고 새 시험 등록은 영어 화면에서 연다 · 수학 메뉴도 유지된다", async () => {
    render(<UnifiedWorkspace initialData={initialData} allowedMenus={ALL} />);
    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 영어" }));
    expect(
      nav()
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual([...ENGLISH_NAV, "영어듣기"]);
    expect(nav().getByRole("button", { name: "오늘 수업" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(window.location.hash).toBe("#english");
    expect(
      await screen.findByRole("heading", { name: "영어 홈 패널" }),
    ).toBeVisible();
    // 홈만 봤을 때는 스튜디오를 싣지 않는다
    expect(mocks.englishMount).not.toHaveBeenCalled();
    // 옆 메뉴는 두 제품이 한 벌이다 — 수학에 없는 캡션 줄은 영어에도 없다(원장님 2026-10-08)
    expect(screen.queryByText("오늘 영어", { selector: "p" })).toBeNull();
    // 옆 메뉴에 «새 시험 등록» 단추가 없다 — 수학과 같은 짜임(원장님 2026-12-07)
    expect(screen.queryByRole("button", { name: "새 시험 등록" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "새 시험지 만들기" }),
    ).toBeNull();
    expect(screen.queryByRole("listbox", { name: "제품" })).toBeNull();
    expect(brand()).toHaveAccessibleName("제품 고르기 — 오늘 영어");
    expect(screen.queryByRole("banner")).toBeNull();

    // 영어 화면의 단추 → 셸 modal «english-exam» 이 영어 뷰에 전해진다(창은 영어 뷰가 그린다)
    fireEvent.click(nav().getByRole("button", { name: "학교별 내신 대비" }));
    expect(window.location.hash).toBe("#english-prep");
    expect(await screen.findByTestId("english-view")).toHaveTextContent(
      "english-prep",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "영어 화면 새 시험 등록" }),
    );
    expect(screen.getByTestId("english-new-exam")).toHaveTextContent("true");
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(nav().getByRole("button", { name: "내 시험지" }));
    expect(window.location.hash).toBe("#english-library");
    expect(screen.getByTestId("english-view")).toHaveTextContent(
      "english-library",
    );
    expect(screen.getByTestId("english-new-exam")).toHaveTextContent("false");

    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 수학" }));
    // «시험지 · 내보내기»는 옆 메뉴에 줄이 없다(원장님 2026-10-01) — 2026-10-16 전에는 메뉴가 아니던 «연산대장» 줄이
    // 그 빈자리를 메워 수가 우연히 맞았다. 이제 연산대장도 메뉴라 내보내기 하나만 뺀다.
    expect(nav().getAllByRole("button")).toHaveLength(MATH_SIDEBAR.length);
    expect(window.location.hash).toBe("");
    expect(brand()).toHaveAccessibleName("제품 고르기 — 오늘 수학");
    // 영어 뷰는 숨김으로 남는다(상태를 잃지 않는다) — 다시 마운트하지 않는다
    expect(mocks.englishMount).toHaveBeenCalledOnce();
    expect(screen.queryByRole("heading", { name: "영어 패널" })).toBeNull();
    expect(
      screen.getByRole("heading", { name: "영어 패널", hidden: true }),
    ).toBeInTheDocument();
  });

  it("고르기 단추는 키보드로 오간다 — ↑↓ Enter Esc · 바깥 클릭 닫힘 · 포커스 되돌림", async () => {
    render(<UnifiedWorkspace initialData={initialData} allowedMenus={ALL} />);
    const picker = brand();
    picker.focus();
    fireEvent.keyDown(picker, { key: "ArrowDown" });
    const list = screen.getByRole("listbox", { name: "제품" });
    const options = within(list).getAllByRole("option");
    expect(options[0]).toHaveFocus();
    fireEvent.keyDown(options[0], { key: "ArrowDown" });
    expect(options[1]).toHaveFocus();
    fireEvent.keyDown(options[1], { key: "ArrowDown" });
    expect(options[0]).toHaveFocus();
    fireEvent.keyDown(options[0], { key: "ArrowUp" });
    expect(options[1]).toHaveFocus();
    fireEvent.keyDown(options[1], { key: "Escape" });
    expect(screen.queryByRole("listbox", { name: "제품" })).toBeNull();
    expect(picker).toHaveFocus();
    expect(window.location.hash).toBe("");

    fireEvent.keyDown(picker, { key: "ArrowDown" });
    fireEvent.keyDown(
      within(screen.getByRole("listbox", { name: "제품" })).getAllByRole(
        "option",
      )[0],
      { key: "ArrowDown" },
    );
    fireEvent.keyDown(document.activeElement!, { key: "Enter" });
    expect(window.location.hash).toBe("#english");
    expect(screen.queryByRole("listbox", { name: "제품" })).toBeNull();
    expect(
      await screen.findByRole("heading", { name: "영어 홈 패널" }),
    ).toBeVisible();

    fireEvent.click(brand());
    expect(screen.getByRole("listbox", { name: "제품" })).toBeVisible();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("listbox", { name: "제품" })).toBeNull();
  });

  it("#english-maker 를 바로 열면 만들기 탭이 켜지고 브레드크럼이 그 이름이다", async () => {
    window.history.replaceState(null, "", "/#english-maker");
    render(<UnifiedWorkspace initialData={initialData} allowedMenus={ALL} />);
    expect(
      await screen.findByRole("heading", { name: "영어 패널" }),
    ).toBeVisible();
    expect(screen.getByTestId("english-view")).toHaveTextContent(
      "english-maker",
    );
    expect(nav().getByRole("button", { name: "문제 제작" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(window.location.hash).toBe("#english-maker");
    // 빠른 검색에는 두 제품이 다 선다
    // 상단 줄을 걷어 빠른 검색은 단축키로 연다(2026-10-17).
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const dialog = within(screen.getByRole("dialog"));
    // 두 제품이 같은 이름을 쓰는 메뉴는 제품을 붙여 가른다(2026-12-08 «내 문제 세트 → 내 시험지 · 수학과 동일»)
    expect(
      dialog.getByRole("button", { name: "내 시험지 · 오늘 영어" }),
    ).toBeVisible();
    expect(
      dialog.getByRole("button", { name: "시험지 만들기 · 오늘 영어" }),
    ).toBeVisible();
    expect(dialog.getByRole("button", { name: "문제 제작" })).toBeVisible();
    fireEvent.click(
      dialog.getByRole("button", { name: "내 시험지 · 오늘 수학" }),
    );
    expect(window.location.hash).toBe("#library");
    // «시험지 · 내보내기»는 옆 메뉴에 줄이 없다(원장님 2026-10-01) — 2026-10-16 전에는 메뉴가 아니던 «연산대장» 줄이
    // 그 빈자리를 메워 수가 우연히 맞았다. 이제 연산대장도 메뉴라 내보내기 하나만 뺀다.
    expect(nav().getAllByRole("button")).toHaveLength(MATH_SIDEBAR.length);
  });

  it("영어 메뉴가 없으면 #english 는 첫 허용 메뉴로 떨어지고 영어 뷰는 마운트되지 않는다", async () => {
    window.history.replaceState(null, "", "/#english-library");
    render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={["library"]} />,
    );
    expect(
      await screen.findByRole("heading", { name: "내 시험지" }),
    ).toBeVisible();
    expect(window.location.hash).toBe("#library");
    expect(mocks.englishMount).not.toHaveBeenCalled();
  });

  it("?set= 딥링크는 영어 뷰에 세트 id 를 넘기고, 열리면 URL 에서 set 을 지운다", async () => {
    window.history.replaceState(null, "", `/?set=${SET_ID}#english`);
    render(<UnifiedWorkspace initialData={initialData} allowedMenus={ALL} />);
    expect(await screen.findByTestId("english-open-set")).toHaveTextContent(
      SET_ID,
    );
    expect(window.location.search).toBe(`?set=${SET_ID}`);
    fireEvent.click(screen.getByRole("button", { name: "세트 열림 알림" }));
    expect(window.location.search).toBe("");
    expect(window.location.hash).toBe("#english-library");
  });

  it("?set= 은 해시가 없어도 영어 뷰를 열고, 모양이 틀리면 넘기지 않는다", async () => {
    window.history.replaceState(null, "", `/?set=${SET_ID}`);
    const { unmount } = render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={ALL} />,
    );
    expect(await screen.findByTestId("english-open-set")).toHaveTextContent(
      SET_ID,
    );
    expect(window.location.hash).toBe("#english-library");
    unmount();
    mocks.englishMount.mockClear();

    window.history.replaceState(null, "", "/?set=not-a-uuid#english-library");
    render(<UnifiedWorkspace initialData={initialData} allowedMenus={ALL} />);
    expect(await screen.findByTestId("english-open-set")).toHaveTextContent("");
  });

  it("영어 권한이 없으면 ?set= 은 무시된다", async () => {
    window.history.replaceState(null, "", `/?set=${SET_ID}#english`);
    render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={MATH_ONLY} />,
    );
    expect(
      await screen.findByRole("heading", { name: "오늘 수업" }),
    ).toBeVisible();
    expect(mocks.englishMount).not.toHaveBeenCalled();
    expect(window.location.hash).toBe("");
  });

  it("접힌 옆 메뉴 — 두 제품이 같은 머리다: 마크(고르기 단추)가 접기 단추 위에 서고 딱지 «수» · «영»이 붙는다", async () => {
    const root = () => document.querySelector("[data-sidebar-collapsed]")!;
    const { unmount } = render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={MATH_ONLY} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "왼쪽 메뉴 접기" }));
    // 제품 하나 계정도 같은 표지 · 같은 딱지 — 접힌 머리의 배치는 제품을 보지 않는다
    expect(root()).toHaveAttribute("data-product", "math");
    expect(screen.getByTestId("product-badge")).toHaveTextContent("수");
    unmount();
    // 접힘은 브라우저 설정으로 남는다 — 다음 렌더가 그것을 되살리지 않게 지운다
    localStorage.removeItem("today-math-sidebar-collapsed");

    render(<UnifiedWorkspace initialData={initialData} allowedMenus={ALL} />);
    fireEvent.click(screen.getByRole("button", { name: "왼쪽 메뉴 접기" }));
    expect(
      screen.getByRole("button", { name: "왼쪽 메뉴 펼치기" }),
    ).toBeVisible();
    expect(root()).toHaveAttribute("data-product", "math");
    const mathBadge = screen.getByTestId("product-badge");
    expect(mathBadge).toHaveTextContent("수");
    expect(mathBadge).toHaveAttribute("aria-hidden", "true");
    // 딱지는 브랜드 단추의 마크 안에 있다 — 수학에서도 접힌 채 마크를 눌러 제품을 바꾼다
    expect(brand().contains(mathBadge)).toBe(true);
    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 영어" }));
    expect(root()).toHaveAttribute("data-product", "english");
    const badge = screen.getByTestId("product-badge");
    expect(badge).toHaveTextContent("Eng"); // 원장님 2026-12-08 «영 -> Eng 로»
    expect(badge).toHaveAttribute("aria-hidden", "true");
    expect(brand().contains(badge)).toBe(true);
    fireEvent.click(brand());
    expect(screen.getByRole("listbox", { name: "제품" })).toBeVisible();
    fireEvent.click(screen.getByRole("option", { name: "오늘 수학" }));
    expect(root()).toHaveAttribute("data-product", "math");
    expect(screen.getByTestId("product-badge")).toHaveTextContent("수");
  });

  it("영어만 있는 계정도 접힘에서 표지와 딱지 «Eng»가 붙는다 (검토 #9)", () => {
    render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={["english"]} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "왼쪽 메뉴 접기" }));
    expect(document.querySelector("[data-sidebar-collapsed]")).toHaveAttribute(
      "data-product",
      "english",
    );
    expect(screen.getByTestId("product-badge")).toHaveTextContent("Eng");
  });

  it("브라우저 탭 제목은 제품을 따른다 — 영어로 바꾸면 «오늘 영어», 수학으로 돌아오면 원래 제목(원장님 2026-12-08)", () => {
    const mathTitle = "오늘 수학 · 선생님의 수학 작업실";
    document.title = mathTitle;
    const { unmount } = render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={ALL} />,
    );
    expect(document.title).toBe(mathTitle);
    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 영어" }));
    expect(document.title).toBe("오늘 영어 · 선생님의 영어 작업실");
    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 수학" }));
    expect(document.title).toBe(mathTitle);
    unmount();

    render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={["english"]} />,
    );
    expect(document.title).toBe("오늘 영어 · 선생님의 영어 작업실");
  });

  it("문서 맨 위 제품 표지는 주소를 읽은 작업실의 제품을 따르고, 떠나면 걷는다(새로고침에 수학이 비치지 않게 — 2026-12-08)", () => {
    const html = document.documentElement;
    // 그리기 전 스크립트가 영어 주소를 보고 단 표지
    html.setAttribute("data-workspace-product", "english");
    const { unmount } = render(
      <UnifiedWorkspace initialData={initialData} allowedMenus={ALL} />,
    );
    // 주소가 비었다 — 작업실은 수학으로 열리고 표지도 수학으로 고친다(가려 둔 틀이 다시 보인다)
    expect(html).toHaveAttribute("data-workspace-product", "math");
    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 영어" }));
    expect(html).toHaveAttribute("data-workspace-product", "english");
    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 수학" }));
    expect(html).toHaveAttribute("data-workspace-product", "math");
    unmount();
    expect(html).not.toHaveAttribute("data-workspace-product");
  });

  it("옆 메뉴에 «AI 작업 연결» 판이 없다 — 수학 · 영어 · 지식 작업실 어디에도(원장님 2026-12-22 «이제 완전 필요없을듯»)", async () => {
    render(<UnifiedWorkspace initialData={initialData} allowedMenus={ALL} />);
    const none = () => {
      expect(screen.queryByText("AI 작업 연결")).toBeNull();
      expect(screen.queryByRole("button", { name: "AI 연결 설정" })).toBeNull();
      expect(
        screen.queryByRole("button", { name: "AI 상태판 펼치기" }),
      ).toBeNull();
    };
    none();
    fireEvent.click(nav().getByRole("button", { name: "지식 작업실" }));
    await waitFor(() => expect(window.location.hash).toBe("#ontology"));
    none();
    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 영어" }));
    await screen.findByRole("heading", { name: "영어 홈 패널" });
    none();
  });

  it("제품 목록에서 Tab 으로 초점이 목록 밖으로 나가면 닫힌다 (검토 #13)", () => {
    render(<UnifiedWorkspace initialData={initialData} allowedMenus={ALL} />);
    fireEvent.click(brand());
    const options = within(
      screen.getByRole("listbox", { name: "제품" }),
    ).getAllByRole("option");
    options[0].focus();
    // 목록 안에서 옮기는 것은 그대로
    fireEvent.focusOut(options[0], { relatedTarget: options[1] });
    expect(screen.getByRole("listbox", { name: "제품" })).toBeVisible();
    // 목록 밖(옆 메뉴의 첫 메뉴)으로 나가면 닫힌다
    fireEvent.focusOut(options[1], {
      relatedTarget: nav().getAllByRole("button")[0]!,
    });
    expect(screen.queryByRole("listbox", { name: "제품" })).toBeNull();
    expect(brand()).toHaveAttribute("aria-expanded", "false");
  });

  it("영어에서는 «현재 시험지» 카드 · 담기 바가 안 뜨고, 영어 뷰의 알림은 셸 알림 줄로 나온다", async () => {
    const store = createWorkspaceDraftStore();
    store.hydrate();
    store.importDraft({
      version: 1,
      title: "수학 시험지",
      problems: [{ id: "p1", content: "1+1" }],
      columns: 1,
      answers: false,
    });
    window.history.replaceState(null, "", "/#export");
    render(<UnifiedWorkspace initialData={initialData} allowedMenus={ALL} />);
    // 새로고침은 빈 시험지로 시작하므로 저장본을 명시적으로 연다.
    fireEvent.click(
      await screen.findByRole("button", { name: "저장한 작업 불러오기" }),
    );
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "제목" })).toHaveValue(
        "수학 시험지",
      ),
    );
    expect(await screen.findByText("현재 시험지")).toBeVisible();
    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 영어" }));
    expect(screen.queryByText("현재 시험지")).toBeNull();
    expect(screen.queryByRole("textbox", { name: "제목" })).toBeNull();
    fireEvent.click(nav().getByRole("button", { name: "학교별 내신 대비" }));
    fireEvent.click(await screen.findByRole("button", { name: "영어 알림" }));
    expect(screen.getByRole("status")).toHaveTextContent("영어 알림 줄");
    fireEvent.click(brand());
    fireEvent.click(screen.getByRole("option", { name: "오늘 수학" }));
    fireEvent.click(nav().getByRole("button", { name: "시험지 만들기" }));
    expect(await screen.findByText("현재 시험지")).toBeVisible();
    expect(screen.getByRole("textbox", { name: "제목" })).toHaveValue(
      "수학 시험지",
    );
  });
});
