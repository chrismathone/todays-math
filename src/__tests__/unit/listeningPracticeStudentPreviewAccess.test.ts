// @vitest-environment node
/**
 * 교사의 «학생 화면»(`/english/listening/practice/student` · 원장님 2026-12-22) — 누가 열 수 있나.
 *
 *  - 관문(`accountRouteAllowed`) — 영어듣기 메뉴가 있는 승인된 계정의 GET · HEAD 만. 쓰기 · 메뉴 없음 · 승인 전은 닫힘.
 *    검수 계정은 옛 역할 관문(`routeAccessFor` — 허용 목록)이 닫는다. 학생 세션은 학생 관문이 `/learn` 으로 돌린다.
 *  - 페이지 — 스위치가 꺼졌거나 · 로그인이 없거나 · 승인 전 · 검수 계정 · 연습 교사 판정(`prismaPracticeAccess.teacher`)에서
 *    거절되면 404. 로그인 안 한 화면 요청은 그 앞에서 프록시가 로그인으로 보낸다(`proxy.ts` — 공개 경로가 아니다).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const { session, teacherAccess } = vi.hoisted(() => ({
  session: vi.fn(),
  teacherAccess: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ auth: () => session() }));
vi.mock("@/lib/english/listening/practice/runtime.server", () => ({
  prismaPracticeAccess: { teacher: teacherAccess },
}));
vi.mock(
  "@/components/english/listening/practice-teacher/PracticeStudentPreview",
  () => ({ PracticeStudentPreview: () => null }),
);

import type { AccountAccess } from "@/contracts/accountAccess.contract";
import { accountRouteAllowed } from "@/lib/accountRouteAccess";
import { PracticeError } from "@/lib/english/listening/practice/store";
import { routeAccessFor } from "@/lib/routeAccess";
import { studentGateFor } from "@/lib/studentRouteAccess";
import StudentPreviewPage from "@/app/(main)/english/listening/practice/student/page";

const PATH = "/english/listening/practice/student";
const account = (over: Partial<AccountAccess> = {}): AccountAccess => ({
  id: "u-1",
  name: "원장",
  email: "a@b.c",
  role: "director",
  isAdmin: false,
  isSuperAdmin: false,
  branchId: null,
  branchRole: null,
  approvalStatus: "approved",
  menus: ["english-listening"],
  ...over,
});

beforeEach(() => {
  session.mockReset();
  teacherAccess.mockReset();
  vi.unstubAllEnvs();
  vi.stubEnv("ENGLISH_LISTENING_PRACTICE", "on");
});

describe("관문", () => {
  it("영어듣기 메뉴 · 승인된 계정의 GET · HEAD 만 연다", () => {
    expect(accountRouteAllowed(account(), "GET", PATH)).toBe(true);
    expect(accountRouteAllowed(account(), "HEAD", PATH)).toBe(true);
    for (const method of ["POST", "PUT", "PATCH", "DELETE"])
      expect(accountRouteAllowed(account(), method, PATH)).toBe(false);
    expect(
      accountRouteAllowed(account({ menus: ["english-bank"] }), "GET", PATH),
    ).toBe(false);
    expect(
      accountRouteAllowed(account({ approvalStatus: "pending" }), "GET", PATH),
    ).toBe(false);
    // 비슷한 주소는 열지 않는다
    expect(accountRouteAllowed(account(), "GET", `${PATH}/x`)).toBe(false);
  });

  it("검수 계정 · 학생 세션은 닫힘", () => {
    expect(routeAccessFor("reviewer", "GET", PATH)).toBe("deny");
    expect(studentGateFor(false, "GET", PATH).kind).not.toBe("allow");
  });
});

describe("페이지", () => {
  const user = (over: Record<string, unknown> = {}) => ({
    user: {
      id: "u-1",
      role: "director",
      approvalStatus: "approved",
      ...over,
    },
  });
  const notFound = () =>
    expect(StudentPreviewPage()).rejects.toThrow(
      "NEXT_HTTP_ERROR_FALLBACK;404",
    );

  it("연습 교사면 연다", async () => {
    session.mockResolvedValue(user());
    teacherAccess.mockResolvedValue({});
    await expect(StudentPreviewPage()).resolves.toBeTruthy();
    expect(teacherAccess).toHaveBeenCalledWith("u-1");
  });

  it("로그인 없음 · 승인 전 · 검수 계정은 404 — 교사 판정까지 가지 않는다", async () => {
    for (const s of [
      null,
      user({ approvalStatus: "pending" }),
      user({ role: "reviewer" }),
    ]) {
      session.mockResolvedValue(s);
      await notFound();
    }
    expect(teacherAccess).not.toHaveBeenCalled();
  });

  it("연습 교사 판정이 거절하면(메뉴 없음 · 정지 · 삭제) 404", async () => {
    session.mockResolvedValue(user());
    teacherAccess.mockRejectedValue(
      new PracticeError(403, "FORBIDDEN", "사용 권한이 없습니다."),
    );
    await notFound();
  });

  it("스위치가 꺼졌으면 로그인을 보기 전에 404", async () => {
    vi.stubEnv("ENGLISH_LISTENING_PRACTICE", "");
    session.mockResolvedValue(user());
    await notFound();
    vi.stubEnv("ENGLISH_LISTENING_PRACTICE", "on");
    vi.stubEnv("ENGLISH_LISTENING_ENABLED", "false");
    await notFound();
    expect(session).not.toHaveBeenCalled();
  });
});
