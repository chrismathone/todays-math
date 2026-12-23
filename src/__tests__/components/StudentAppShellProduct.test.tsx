/**
 * 학생 윗줄의 과목 이름 · 색과 «영어만 하는 학생»의 메뉴 (원장님 2026-12-22
 * «영어 듣기 선택했는데 상단에 오늘 수학으로 나옴» · «상단 색상을 수학이냐 영어냐 따라서 구분 · 이름하고» ·
 * «시연학생에게 영어 듣기만 열어놓을것»).
 */
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ pathname: "/learn" }));
vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

import { StudentAppShell } from "@/components/learn/StudentAppShell";

beforeEach(() => {
  nav.pathname = "/learn";
});

const open = (props: Partial<Parameters<typeof StudentAppShell>[0]> = {}) =>
  render(
    <StudentAppShell
      student={{ name: "이서준" }}
      enabled={["english-listening"]}
      {...props}
    >
      <p>본문</p>
    </StudentAppShell>,
  );
const tabs = () =>
  within(screen.getAllByRole("navigation", { name: "학생 학습 메뉴" })[0]!)
    .getAllByRole("link")
    .map((link) => link.textContent);

describe("윗줄의 과목", () => {
  it.each([
    ["/learn", "오늘 수학", "math"],
    ["/learn/lectures", "오늘 수학", "math"],
    ["/learn/english-listening", "오늘 영어", "english"],
    ["/learn/english-listening/practice", "오늘 영어", "english"],
    ["/learn/english-listeningx", "오늘 수학", "math"],
    // 지문 과제(2026-12-23)도 오늘 영어다 — 학생 메뉴 값이 영어듣기와 같다
    ["/learn/english-reading", "오늘 영어", "english"],
    [
      "/learn/english-reading/0a0a0a0a-0000-4000-8000-000000000001",
      "오늘 영어",
      "english",
    ],
    ["/learn/english-readingx", "오늘 수학", "math"],
  ])("%s → %s", (pathname, name, product) => {
    nav.pathname = pathname;
    open();
    const banner = screen.getByRole("banner");
    expect(within(banner).getByText(name)).toBeInTheDocument();
    expect(banner).toHaveAttribute("data-product", product);
    for (const menu of screen.getAllByRole("navigation"))
      expect(menu).toHaveAttribute("data-product", product);
  });

  it("미리보기는 보여 주는 주소의 과목을 따른다", () => {
    nav.pathname = "/dev/listening-practice";
    open({ preview: true, previewPath: "/learn/english-listening/practice" });
    expect(screen.getByRole("banner")).toHaveTextContent("오늘 영어");
  });
});

describe("메뉴", () => {
  it("윗줄 안에 선다 — 과목 이름 · 메뉴 · 학생 이름 (원장님 2026-12-22 «상단에 학생 메뉴»)", () => {
    open();
    const banner = screen.getByRole("banner");
    // 오늘 날짜도 윗줄에(원장님 2026-12-23 «날짜도 헤더에»)
    expect(banner).toHaveTextContent(
      /^오늘 수학수학 학습실영어 듣기내 학습\d+월 \d+일 \([일월화수목금토]\)·이서준·로그아웃$/,
    );
    // 폰의 아래 메뉴는 윗줄 밖에 그대로
    expect(
      screen
        .getAllByRole("navigation", { name: "학생 학습 메뉴" })
        .filter((menu) => !banner.contains(menu)),
    ).toHaveLength(1);
  });

  it("메뉴를 숨긴 미리보기는 윗줄에도 없다", () => {
    open({ preview: true, hideNav: true });
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("보통 학생 — 수학 학습실이 먼저다(탐험 · 도감은 2026-12-23 걷음)", () => {
    open();
    expect(tabs()).toEqual(["수학 학습실", "영어 듣기", "내 학습"]);
  });

  it("영어만 하는 학생 — 영어 듣기 하나", () => {
    nav.pathname = "/learn/english-listening";
    open({ math: false });
    expect(tabs()).toEqual(["영어 듣기", "내 학습"]);
  });

  it("내 학습 — 영어 듣기와 따로 «지금 화면»이 된다(원장님 2026-12-23 «내 학습 란»)", () => {
    nav.pathname = "/learn/english-listening/me";
    open({ math: false });
    const [menu] = screen.getAllByRole("navigation", {
      name: "학생 학습 메뉴",
    });
    expect(menu!.querySelector('[aria-current="page"]')?.textContent).toBe(
      "내 학습",
    );
  });
});
