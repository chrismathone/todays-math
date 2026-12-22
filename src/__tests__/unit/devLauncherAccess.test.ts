/**
 * «개발 화면 바로가기» 단추를 누구에게 보이나 — 승인된 최고관리자 한 사람.
 *
 * 원장님 2026-12-11 «st2000423@gmail.com 으로 오늘 수학에 접속하면 플로팅버튼으로 … /dev/ 에 있는 기능들을».
 * 그 계정이 서비스의 하나뿐인 최고관리자다(`20260923170000_super_admin_role` · 2026-12-11 공유 DB 에서 다시 셈:
 * 최고관리자 1명 = 그 계정). 그래서 코드에 이메일을 적지 않고 `isSuperAdmin` 으로 가른다.
 *
 * 🔴 가장 중요한 시험은 «안 보이는가» 쪽이다 — 다른 원장 · 지점 관리자 · 로그인 안 한 사람.
 * 🔴 단추가 보이는 계정은 관문(`accountRouteAllowed`)도 `/dev` 를 들인다 — 둘이 어긋나면 눌러도 못 들어간다.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AccountAccess } from "@/contracts/accountAccess.contract";
import { accountRouteAllowed } from "@/lib/accountRouteAccess";
import { canUseDevLauncher } from "@/lib/devLauncher/access";
import { devPagesInBuild } from "@/lib/devLauncher/registry";
import { LISTENING_DEMO_DEV_PAGES } from "@/lib/listeningDemoViewer";

const base: AccountAccess = {
  id: "u1",
  name: "원장",
  email: "director@example.com",
  role: "director",
  isAdmin: false,
  isSuperAdmin: false,
  branchId: "b1",
  branchRole: "teacher",
  approvalStatus: "approved",
  menus: ["bank", "studio", "srs"],
};
const superAdmin: AccountAccess = {
  ...base,
  isAdmin: true,
  isSuperAdmin: true,
  branchRole: "owner",
};
const branchAdmin: AccountAccess = {
  ...base,
  isAdmin: true,
  branchRole: "owner",
};
const pendingSuperAdmin: AccountAccess = {
  ...superAdmin,
  approvalStatus: "pending",
};
const reviewerSuperAdmin: AccountAccess = { ...superAdmin, role: "reviewer" };

describe("[개발 화면 바로가기] canUseDevLauncher", () => {
  it("🔴 로그인 안 했으면 안 보인다", () => {
    expect(canUseDevLauncher(null)).toBe(false);
    expect(canUseDevLauncher(undefined)).toBe(false);
  });

  it("🔴 다른 원장 · 강사에게 안 보인다", () => {
    expect(canUseDevLauncher(base)).toBe(false);
  });

  it("🔴 지점 관리자(isAdmin)에게도 안 보인다 — 최고관리자와 다른 권한이다", () => {
    expect(canUseDevLauncher(branchAdmin)).toBe(false);
  });

  it("승인된 최고관리자에게 보인다", () => {
    expect(canUseDevLauncher(superAdmin)).toBe(true);
  });

  it("승인 전 · 검수 계정이면 최고관리자 표지가 있어도 안 보인다", () => {
    expect(canUseDevLauncher(pendingSuperAdmin)).toBe(false);
    expect(canUseDevLauncher(reviewerSuperAdmin)).toBe(false);
  });

  it("`isSuperAdmin` 칸이 없는 옛 꼴은 아니라고 읽는다", () => {
    const { isSuperAdmin: _omitted, ...old } = superAdmin;
    void _omitted;
    expect(canUseDevLauncher(old)).toBe(false);
  });
});

describe("[개발 화면 바로가기] 단추가 보이는 계정과 관문이 /dev 를 들이는 계정이 같다", () => {
  const accounts: [string, AccountAccess][] = [
    ["최고관리자", superAdmin],
    ["다른 원장", base],
    ["지점 관리자", branchAdmin],
    ["승인 전 최고관리자", pendingSuperAdmin],
  ];
  it.each(accounts)("%s", (_name, account) => {
    expect(canUseDevLauncher(account)).toBe(
      accountRouteAllowed(account, "GET", "/dev/stepwise"),
    );
  });
});

/**
 * 듣기평가 연습 시연 계정(`LISTENING_DEMO_VIEWER_IDS` · 원장님 2026-12-14 · 12-22).
 * 2026-12-14 에는 화면 안의 문만 열어, 운영에서 «개발 화면»의 두 줄을 눌러도 관문이 첫 화면으로 돌려보냈다.
 * 🔴 목록에 서는 화면은 관문도 들인다 · 그 밖의 `/dev` 와 쓰기는 그대로 닫힌다.
 */
describe("[개발 화면 바로가기] 듣기평가 연습 시연 계정 — 목록의 두 화면을 관문도 들인다", () => {
  const demo: AccountAccess = { ...base, id: "demo-1", menus: [] };
  beforeEach(() => {
    vi.stubEnv("LISTENING_DEMO_VIEWER_IDS", "other, demo-1");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("목록에 서는 두 화면이 운영 빌드에 있고, 관문이 둘 다 들인다", () => {
    const listed = devPagesInBuild(true)
      .map((page) => page.path)
      .filter((path) =>
        (LISTENING_DEMO_DEV_PAGES as readonly string[]).includes(path),
      );
    expect(listed.sort()).toEqual([...LISTENING_DEMO_DEV_PAGES].sort());
    for (const path of listed)
      expect(accountRouteAllowed(demo, "GET", path)).toBe(true);
  });

  it("학생 화면의 원장 preview 길(세트 · 음원 · 그림)을 읽기로 들인다", () => {
    for (const method of ["GET", "HEAD"])
      expect(
        accountRouteAllowed(
          demo,
          method,
          "/dev/listening-practice/preview/sets/s1/audio/a1",
        ),
      ).toBe(true);
  });

  it("🔴 다른 /dev 화면 · /api/dev · 쓰기 · 이름만 닮은 주소는 닫혀 있다", () => {
    expect(accountRouteAllowed(demo, "GET", "/dev/stepwise")).toBe(false);
    expect(accountRouteAllowed(demo, "GET", "/api/dev/unified/problems")).toBe(
      false,
    );
    expect(accountRouteAllowed(demo, "POST", "/dev/listening-practice")).toBe(
      false,
    );
    expect(
      accountRouteAllowed(demo, "GET", "/dev/listening-practice-other"),
    ).toBe(false);
  });

  it("🔴 목록에 없는 계정 · 목록의 검수 계정 · 승인 전 계정은 들이지 않는다", () => {
    expect(
      accountRouteAllowed(
        { ...demo, id: "u9" },
        "GET",
        "/dev/listening-practice",
      ),
    ).toBe(false);
    expect(
      accountRouteAllowed(
        { ...demo, role: "reviewer" },
        "GET",
        "/dev/listening-practice",
      ),
    ).toBe(false);
    expect(
      accountRouteAllowed(
        { ...demo, approvalStatus: "pending" },
        "GET",
        "/dev/listening-practice-teacher",
      ),
    ).toBe(false);
  });
});
