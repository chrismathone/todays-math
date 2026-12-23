import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ALL_WORKSPACE_MENUS,
  WORKSPACE_OUTPUT_MENUS,
} from "@/contracts/accountAccess.contract";
vi.mock("server-only", () => ({}));

const mocks = vi.hoisted(() => ({ auth: vi.fn(), bootstrap: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
  notFound: () => {
    throw new Error("notFound");
  },
}));
vi.mock("@/lib/unifiedPreview", () => ({
  loadUnifiedBankBootstrap: mocks.bootstrap,
}));
vi.mock("@/components/landing/LandingPage", () => ({
  default: "landing-page",
}));
vi.mock("@/components/unified/UnifiedWorkspace", () => ({
  default: "workspace",
}));

import MainPage from "@/app/(main)/page";
import WorkspacePage from "@/components/unified/WorkspacePage";
import ExamReportPage from "@/app/(main)/exam-reports/[testId]/page";
import LegacyExamPracticePage from "@/app/(main)/exam/practice/page";
import { examPracticeHref } from "@/lib/examStudy/reasoningScope";

/** 작업실 페이지는 그리기 전 스크립트와 작업실을 함께 낸다(2026-12-08 — 새로고침에 수학이 비치지 않게) — 작업실 요소만 꺼낸다 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const workspaceOf = (page: any) =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ([] as any[])
    .concat(page.props.children)
    .find((child) => child?.type === "workspace");

const user = {
  id: "teacher-one",
  name: "김선생",
  email: "teacher@example.com",
  approvalStatus: "approved",
  menus: ALL_WORKSPACE_MENUS,
  isAdmin: false,
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue({ user: { ...user, role: "director" } });
});

describe("public landing and authenticated main entry", () => {
  it("기존 기출 대비 연습 주소에서 차시를 새 작업실 메뉴로 전달한다", async () => {
    const scope = {
      course: "중3" as const,
      lessons: ["7. 통계::대푯값과 산포도"],
    };
    const searchParams = Promise.resolve({
      grade: scope.course,
      lesson: scope.lessons,
    });
    await expect(LegacyExamPracticePage({ searchParams })).rejects.toThrow(
      `redirect:${examPracticeHref(scope)}`,
    );
    const page = await MainPage({ searchParams });
    const workspace = workspaceOf(await WorkspacePage(page.props));
    expect(workspace.props.examPracticeAllowed).toBe(true);
    expect(workspace.props.examPracticeScope).toEqual(scope);

    mocks.auth.mockResolvedValue({ user: { ...user, role: "teacher" } });
    await expect(LegacyExamPracticePage({ searchParams })).rejects.toThrow(
      "redirect:/",
    );
    expect(
      workspaceOf(await WorkspacePage(page.props)).props.examPracticeAllowed,
    ).toBe(false);
  });

  it.each(WORKSPACE_OUTPUT_MENUS)(
    "opens a report from %s access without the retired export flag",
    async (source) => {
      mocks.auth.mockResolvedValue({
        user: { ...user, role: "director", menus: [source] },
      });
      const testId = "00000004-0000-4000-8000-000000000000";
      const page = await ExamReportPage({
        params: Promise.resolve({ testId }),
      });
      expect(page.type).toBe(WorkspacePage);
      expect(page.props.examReportTestId).toBe(testId);
      expect(mocks.bootstrap).not.toHaveBeenCalled();
    },
  );
  it("성적표는 같은 작업실 셸로 열며 문제은행을 미리 읽지 않는다", async () => {
    const testId = "00000004-0000-4000-8000-000000000000";
    const page = await ExamReportPage({ params: Promise.resolve({ testId }) });
    expect(page.type).toBe(WorkspacePage);
    expect(page.props.examReportTestId).toBe(testId);
    const workspace = workspaceOf(
      await WorkspacePage({ user, examReportTestId: testId }),
    );
    expect(workspace.props.examReportTestId).toBe(testId);
    expect(mocks.bootstrap).not.toHaveBeenCalled();
  });
  it("성적표의 원장·출력 메뉴·id 관문은 페이지에서도 닫힌다", async () => {
    const params = Promise.resolve({
      testId: "00000004-0000-4000-8000-000000000000",
    });
    mocks.auth.mockResolvedValue(null);
    await expect(ExamReportPage({ params })).rejects.toThrow("redirect:/login");
    for (const account of [
      { ...user, role: "reviewer" },
      { ...user, role: "director", menus: [] },
      { ...user, role: "director", menus: ["export"] },
      { ...user, role: "director", menus: ["teaching"] },
    ]) {
      mocks.auth.mockResolvedValue({ user: account });
      await expect(ExamReportPage({ params })).rejects.toThrow("notFound");
    }
    mocks.auth.mockResolvedValue({ user: { ...user, role: "director" } });
    await expect(
      ExamReportPage({ params: Promise.resolve({ testId: "bad" }) }),
    ).rejects.toThrow("notFound");
  });
  it("renders the landing without reading question or class data for anonymous visitors", async () => {
    mocks.auth.mockResolvedValue(null);
    const page = await MainPage();
    expect(page.type).toBe("landing-page");
    expect(mocks.bootstrap).not.toHaveBeenCalled();
  });

  it("sends a signed-in teacher to the shared workspace and uses their identity", async () => {
    mocks.auth.mockResolvedValue({ user: { ...user, role: "director" } });
    const page = await MainPage();
    expect(page.type).toBe(WorkspacePage);
    expect(page.props.user).toEqual(expect.objectContaining(user));
  });

  it("retains the established reviewer destination before reading workspace data", async () => {
    mocks.auth.mockResolvedValue({ user: { ...user, role: "reviewer" } });
    await expect(MainPage()).rejects.toThrow("redirect:/review");
    expect(mocks.bootstrap).not.toHaveBeenCalled();
  });

  it("renders each account's shell without starting or awaiting bank bootstrap", async () => {
    // A bank that never finishes must not hold the server entry open.
    mocks.bootstrap.mockImplementation(() => new Promise(() => {}));
    for (const id of ["teacher-one", "teacher-two"]) {
      mocks.auth.mockResolvedValue({ user: { ...user, id, role: "director" } });
      const page = workspaceOf(await WorkspacePage({ user: { ...user, id } }));
      expect(page.props.storageScope).toBe(id);
      expect(page.props.currentUser.id).toBe(id);
      expect(page.key).toBe(id);
      expect(page.props.initialData.problems).toEqual([]);
      expect(page.props.deferBankMetadata).toBe(true);
      expect(page.props.initialData).toMatchObject({
        total: 0,
        grades: [],
        chapters: [],
        page: 1,
        pageSize: 12,
      });
      expect(page.props.initialData.units).toBeUndefined();
    }
    expect(mocks.bootstrap).not.toHaveBeenCalled();
  }, 1000);

  it("지문 과제 스위치(ENGLISH_READING_TASK)는 글자 그대로 on 일 때만 작업실에 내려간다", async () => {
    try {
      for (const [value, on] of [
        ["", false],
        ["true", false],
        ["on", true],
      ] as const) {
        vi.stubEnv("ENGLISH_READING_TASK", value);
        const page = workspaceOf(await WorkspacePage({ user }));
        expect(page.props.readingTask).toBe(on);
      }
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("does not fetch a disabled question bank or redirect a disabled reviewer in a loop", async () => {
    mocks.auth.mockResolvedValue({
      user: { ...user, role: "reviewer", menus: [] },
    });
    const entry = await MainPage();
    expect(entry.type).toBe(WorkspacePage);
    const page = workspaceOf(await WorkspacePage({ user }));
    expect(page.props.allowedMenus).toEqual([]);
    expect(mocks.bootstrap).not.toHaveBeenCalled();
  });

  it("keeps the shell independent of bank failure", async () => {
    mocks.bootstrap.mockRejectedValue(new Error("database unavailable"));
    const page = workspaceOf(await WorkspacePage({ user }));
    expect(page.props.storageScope).toBe(user.id);
    expect(page.props.initialData.problems).toEqual([]);
    expect(page.props.initialData.error).toBeUndefined();
    expect(mocks.bootstrap).not.toHaveBeenCalled();
  });
});
