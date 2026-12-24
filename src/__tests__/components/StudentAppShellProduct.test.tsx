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
    // 영어 홈(2026-12-24)
    ["/learn/english", "오늘 영어", "english"],
    ["/learn/englishx", "오늘 수학", "math"],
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
      /^오늘 수학수학 학습실오늘 영어\d+월 \d+일 \([일월화수목금토]\)·이서준·로그아웃$/,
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

  it("🔴 과목을 섞지 않는다 — 수학 화면에는 수학 칸만, 끝에 «오늘 영어»로 가는 칸 하나(원장님 2026-12-24 «오늘영어/오늘수학 철저히 구분»)", () => {
    open({ enabled: ["lectures", "english-listening"], reading: true });
    expect(tabs()).toEqual(["수학 학습실", "강의", "오늘 영어"]);
    expect(
      screen.getAllByRole("link", { name: "오늘 영어" })[0],
    ).toHaveAttribute("href", "/learn/english");
  });

  it("🔴 영어 화면에는 영어 칸만, 끝에 «오늘 수학»으로 가는 칸 하나", () => {
    nav.pathname = "/learn/english-listening";
    open({ enabled: ["lectures", "english-listening"], reading: true });
    expect(tabs()).toEqual([
      "홈",
      "영어 듣기",
      "지문 풀이",
      "내 학습",
      "오늘 수학",
    ]);
    expect(
      screen.getAllByRole("link", { name: "오늘 수학" })[0],
    ).toHaveAttribute("href", "/learn");
  });

  it("지문 과제가 꺼져 있으면 «오늘 영어»는 영어 듣기로 간다 — 그때는 영어 홈이 없다", () => {
    open();
    expect(tabs()).toEqual(["수학 학습실", "오늘 영어"]);
    expect(
      screen.getAllByRole("link", { name: "오늘 영어" })[0],
    ).toHaveAttribute("href", "/learn/english-listening");
  });

  it("다른 과목이 없는 학생에게는 넘어가는 칸이 없다", () => {
    open({ enabled: ["lectures"] });
    expect(tabs()).toEqual(["수학 학습실", "강의"]);
  });

  it("영어만 하는데 수학 강의가 열린 학생 — 강의는 수학 쪽에 있다", () => {
    nav.pathname = "/learn/english";
    const view = open({
      enabled: ["lectures", "english-listening"],
      math: false,
      reading: true,
    });
    expect(tabs()).toEqual([
      "홈",
      "영어 듣기",
      "지문 풀이",
      "내 학습",
      "오늘 수학",
    ]);
    expect(
      screen.getAllByRole("link", { name: "오늘 수학" })[0],
    ).toHaveAttribute("href", "/learn/lectures");
    view.unmount();
    nav.pathname = "/learn/lectures";
    open({
      enabled: ["lectures", "english-listening"],
      math: false,
      reading: true,
    });
    expect(screen.getByRole("banner")).toHaveAttribute("data-product", "math");
    expect(tabs()).toEqual(["강의", "오늘 영어"]);
  });

  it.each(["/learn", "/learn/arcade", "/learn/fading-x"])(
    "🔴 영어만 하는 학생은 수학 주소(%s)를 거쳐도 «오늘 영어»다 — 넘어가는 사이 파란 «오늘 수학»이 보이지 않게(원장님 2026-12-24)",
    (pathname) => {
      nav.pathname = pathname;
      open({ math: false, reading: true });
      const banner = screen.getByRole("banner");
      expect(banner).toHaveAttribute("data-product", "english");
      expect(banner).not.toHaveTextContent("오늘 수학");
      expect(tabs()).toEqual(["홈", "영어 듣기", "지문 풀이", "내 학습"]);
    },
  );

  it("영어만 하는 학생 — 영어 듣기와 내 학습", () => {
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

describe("영어 메뉴 — 홈 · 영어 듣기 · 지문 풀이 (원장님 2026-12-24 «영어듣기처럼 헤더로 올려. 보기 통일하도록» · «홈을 만들어 전체 과제를 살필 수 있게 … 메뉴화»)", () => {
  const menus = () =>
    screen.getAllByRole("navigation", { name: "학생 학습 메뉴" });
  const current = () =>
    menus().map(
      (menu) => menu.querySelector('[aria-current="page"]')?.textContent,
    );

  it("스위치가 켜져 있으면 홈 · 영어 듣기 · 지문 풀이 · 내 학습 — 윗줄에도 폰의 아래 메뉴에도", () => {
    nav.pathname = "/learn/english";
    open({ math: false, reading: true });
    expect(menus()).toHaveLength(2);
    for (const menu of menus()) {
      expect(
        within(menu)
          .getAllByRole("link")
          .map((link) => link.textContent),
      ).toEqual(["홈", "영어 듣기", "지문 풀이", "내 학습"]);
      expect(within(menu).getByRole("link", { name: "홈" })).toHaveAttribute(
        "href",
        "/learn/english",
      );
      expect(
        within(menu).getByRole("link", { name: "지문 풀이" }),
      ).toHaveAttribute("href", "/learn/english-reading");
    }
  });

  it("스위치가 꺼져 있으면 홈도 지문 풀이도 없다 — 영어 과제는 듣기 하나다", () => {
    nav.pathname = "/learn/english-listening";
    open({ math: false });
    expect(tabs()).toEqual(["영어 듣기", "내 학습"]);
    expect(screen.queryByRole("link", { name: "지문 풀이" })).toBeNull();
    expect(screen.queryByRole("link", { name: "홈" })).toBeNull();
  });

  it("영어 듣기가 닫힌 학생에게는 없다 — 학생 메뉴 값이 같다", () => {
    open({ enabled: [], reading: true });
    expect(tabs()).toEqual(["수학 학습실"]);
  });

  it.each([
    "/learn/english-reading",
    "/learn/english-reading/weekly",
    "/learn/english-reading/0a0a0a0a-0000-4000-8000-000000000001",
  ])("%s — «지금 화면»은 지문 풀이다(영어 듣기가 아니다)", (pathname) => {
    nav.pathname = pathname;
    open({ reading: true });
    expect(current()).toEqual(["지문 풀이", "지문 풀이"]);
  });

  it("영어 홈에서는 홈이 «지금 화면»이다", () => {
    nav.pathname = "/learn/english";
    open({ reading: true });
    expect(current()).toEqual(["홈", "홈"]);
  });

  it("영어 듣기 화면에서는 영어 듣기가 «지금 화면»이다", () => {
    nav.pathname = "/learn/english-listening/practice";
    open({ reading: true });
    expect(current()).toEqual(["영어 듣기", "영어 듣기"]);
  });

  it("수학 학습실에서는 수학 학습실이 «지금 화면»이다", () => {
    open({ reading: true });
    expect(current()).toEqual(["수학 학습실", "수학 학습실"]);
  });
});
