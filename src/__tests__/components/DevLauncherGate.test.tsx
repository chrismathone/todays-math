/**
 * «개발 화면 바로가기»의 문 — 서버가 계정을 보고 단추를 내릴지 정한다(원장님 2026-12-11).
 *
 * 🔴 다른 계정 · 로그인 안 한 요청에는 **아무것도 내려가지 않는다** — 단추도, `/dev` 주소 목록도.
 *    (화면에서 숨기는 것이 아니라 서버가 안 보낸다.)
 * 🔴 운영에서는 운영 빌드에 든 화면만 — 나머지는 수만 알린다.
 */
import "@testing-library/jest-dom/vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import type { AccountAccess } from "@/contracts/accountAccess.contract";
import { DEV_PAGES } from "@/lib/devLauncher/registry";

let account: AccountAccess | null = null;

vi.mock("@/lib/accountAccess", () => ({
  getAccountAccess: () => Promise.resolve(account),
}));

const { default: DevLauncherGate } =
  await import("@/components/dev-launcher/DevLauncherGate");

const director: AccountAccess = {
  id: "u1",
  name: "원장",
  email: "director@example.com",
  role: "director",
  isAdmin: false,
  isSuperAdmin: false,
  branchId: "b1",
  branchRole: "teacher",
  approvalStatus: "approved",
  menus: ["bank"],
};
const superAdmin: AccountAccess = {
  ...director,
  isAdmin: true,
  isSuperAdmin: true,
  branchRole: "owner",
};

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});
beforeEach(() => {
  account = null;
  window.localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("DevLauncherGate", () => {
  it("🔴 로그인 안 한 요청 — 아무것도 내리지 않는다", async () => {
    account = null;
    expect(await DevLauncherGate()).toBeNull();
  });

  it("🔴 다른 원장 · 지점 관리자 — 아무것도 내리지 않는다", async () => {
    account = director;
    expect(await DevLauncherGate()).toBeNull();
    account = { ...director, isAdmin: true, branchRole: "owner" };
    expect(await DevLauncherGate()).toBeNull();
  });

  it("최고관리자 — 단추가 서고, 개발 서버에서는 화면 전부가 목록에 있다", async () => {
    account = superAdmin;
    render(await DevLauncherGate());
    fireEvent.click(screen.getByRole("button", { name: "개발 화면" }));
    const dialog = screen.getByRole("dialog", { name: "개발 화면 바로가기" });
    expect(within(dialog).getAllByRole("link")).toHaveLength(DEV_PAGES.length);
    expect(dialog).not.toHaveTextContent("개발 서버에서만");
  });

  it("듣기평가 연습 시연 계정 — 운영에서 그 두 화면만 든 목록이 선다(원장님 2026-12-22)", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("LISTENING_DEMO_VIEWER_IDS", "other, u1");
    account = director;
    render(await DevLauncherGate());
    fireEvent.click(screen.getByRole("button", { name: "개발 화면" }));
    const dialog = screen.getByRole("dialog", { name: "개발 화면 바로가기" });
    const links = within(dialog).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href")).sort()).toEqual([
      "/dev/listening-practice",
      "/dev/listening-practice-teacher",
    ]);
    expect(dialog).not.toHaveTextContent("개발 서버에서만");
  });

  it("🔴 시연 목록에 없는 계정 · 검수 교사 — 아무것도 내리지 않는다", async () => {
    vi.stubEnv("LISTENING_DEMO_VIEWER_IDS", "other");
    account = director;
    expect(await DevLauncherGate()).toBeNull();
    vi.stubEnv("LISTENING_DEMO_VIEWER_IDS", "u1");
    account = { ...director, role: "reviewer" };
    expect(await DevLauncherGate()).toBeNull();
  });

  it("🔴 운영 — 운영 빌드에 든 화면만 서고, 나머지는 수만 적는다", async () => {
    vi.stubEnv("NODE_ENV", "production");
    account = superAdmin;
    render(await DevLauncherGate());
    fireEvent.click(screen.getByRole("button", { name: "개발 화면" }));
    const dialog = screen.getByRole("dialog", { name: "개발 화면 바로가기" });
    const shipped = DEV_PAGES.filter((page) => page.prod);
    const links = within(dialog).getAllByRole("link");
    expect(links).toHaveLength(shipped.length);
    expect(links.map((link) => link.getAttribute("href")).sort()).toEqual(
      shipped.map((page) => page.path).sort(),
    );
    expect(dialog).toHaveTextContent(
      `나머지 ${DEV_PAGES.length - shipped.length}개는 개발 서버에서만 열립니다.`,
    );
  });
});
