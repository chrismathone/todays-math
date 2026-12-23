import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * 학생의 첫 화면은 «수학 학습실» 홈이다(원장님 2026-12-23 «영어듣기처럼 바로 그냥 수학 학습실로 · 탐험/도감은 개발 화면으로
 * 이동하고 연결시키지마»). 로그인 · 첫 비밀번호 · 수학 숨김 · 교재 복귀의 차례는 그대로다.
 */
const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  today: vi.fn(),
  hidden: vi.fn(),
  arcade: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
  usePathname: () => "/learn/lectures",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/learn/studentRequest", () => ({
  getStudentSession: mocks.session,
}));
vi.mock("@/lib/learn/testConsoleServer", () => ({
  learnNow: async () => new Date("2026-12-23T03:00:00Z"),
}));
vi.mock("@/lib/learn/studentMathHidden", () => ({
  getStudentHomeWithoutMath: mocks.hidden,
}));
vi.mock("@/lib/math-arcade/studentArcadeGrade", () => ({
  classHasArcade: mocks.arcade,
}));
vi.mock("@/lib/math-study/studentHome", () => ({
  loadMathStudyToday: mocks.today,
}));
vi.mock("@/components/math-study/MathStudyHome", () => ({
  MathStudyHome: "math-study-home",
}));
vi.mock("@/components/learn/textbook/TextbookReturnLink", () => ({
  TextbookReturnLink: "textbook-return",
}));

import LearnHomePage from "@/app/learn/page";
import { StudentMobileNav } from "@/components/learn/StudentMobileNav";
import { StudentChromeContext } from "@/components/learn/StudentChromeContext";

const open = (query: Record<string, string> = {}) =>
  LearnHomePage({ searchParams: Promise.resolve(query) });
const student = { studentId: "s1", mustChangePassword: false };
const data = { today: "2026-12-23", days: [], late: [] };

beforeEach(() => {
  mocks.session.mockResolvedValue(student);
  mocks.today.mockResolvedValue(data);
  mocks.hidden.mockResolvedValue(null);
  mocks.arcade.mockResolvedValue(true);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("학생의 첫 화면 `/learn`", () => {
  it("수학 학습실 홈을 그린다 — 오늘 과제는 서버에서 읽어 넘긴다", async () => {
    const page = await open();
    const rendered = JSON.stringify(page);
    expect(rendered).toContain("math-study-home");
    expect(rendered).toContain('"freePractice":true');
    expect(rendered).toContain('"today":"2026-12-23"');
    expect(rendered).not.toContain("explorers");
    expect(mocks.today).toHaveBeenCalledWith("s1", expect.any(Date));
  });

  it("도감 주소로 와도 탐험 · 도감을 열지 않는다", async () => {
    const page = await open({ view: "collection" });
    expect(JSON.stringify(page)).toContain("math-study-home");
  });

  it("과제를 못 읽어도 홈은 선다(자료는 null)", async () => {
    mocks.today.mockRejectedValue(new Error("db down"));
    const page = await open();
    expect(JSON.stringify(page)).toContain('"data":null');
  });

  it("학습실 재료가 없는 학년이면 자유 연습 들어가기를 끈다", async () => {
    mocks.arcade.mockResolvedValue(false);
    const page = await open();
    expect(JSON.stringify(page)).toContain('"freePractice":false');
  });

  it("교재에서 넘어왔으면 돌아가기 줄은 그대로다", async () => {
    const page = await open({ fromTextbook: "/learn/textbook/x/concepts/y" });
    expect(JSON.stringify(page)).toContain("textbook-return");
  });

  it("로그인 · 첫 비밀번호 · 수학 숨김이 먼저다", async () => {
    mocks.session.mockResolvedValue(null);
    await expect(open()).rejects.toThrow("REDIRECT /learn/login");
    mocks.session.mockResolvedValue({ ...student, mustChangePassword: true });
    await expect(open()).rejects.toThrow("REDIRECT /learn/password");
    mocks.session.mockResolvedValue(student);
    mocks.hidden.mockResolvedValue("/learn/english-listening");
    await expect(open()).rejects.toThrow("REDIRECT /learn/english-listening");
  });
});

describe("학생 아래 메뉴", () => {
  const tabs = () =>
    screen
      .getAllByRole("link")
      .map((link) => [link.textContent, link.getAttribute("href")]);

  it("기본은 «수학 학습실» 하나 — 탐험 · 도감은 없다", () => {
    render(<StudentMobileNav fading />);
    expect(tabs()).toEqual([["수학 학습실", "/learn"]]);
    expect(screen.queryByRole("link", { name: "탐험" })).toBeNull();
    expect(screen.queryByRole("link", { name: "도감" })).toBeNull();
    expect(screen.queryByRole("link", { name: "강의" })).toBeNull();
    expect(screen.queryByRole("link", { name: "영어 듣기" })).toBeNull();
  });

  it("학습실 안(`/learn/arcade`)에서도 «수학 학습실»이 지금 자리다", () => {
    render(<StudentMobileNav previewPath="/learn/arcade" />);
    expect(screen.getByRole("link", { name: "수학 학습실" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("지점장이 허용한 학생에게만 강의를 표시하고 영어듣기는 표시하지 않는다", () => {
    render(
      <StudentChromeContext.Provider
        value={{ managed: false, preview: false, enabled: ["lectures"] }}
      >
        <StudentMobileNav />
      </StudentChromeContext.Provider>,
    );
    expect(tabs()).toEqual([
      ["수학 학습실", "/learn"],
      ["강의", "/learn/lectures"],
    ]);
    expect(screen.getByRole("link", { name: "강의" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.queryByRole("link", { name: "영어 듣기" })).toBeNull();
  });

  it("영어 듣기 메뉴도 학생별로 별도로 허용하고 해제할 수 있다", () => {
    const view = render(
      <StudentChromeContext.Provider
        value={{
          managed: false,
          preview: false,
          enabled: ["english-listening"],
        }}
      >
        <StudentMobileNav />
      </StudentChromeContext.Provider>,
    );
    expect(tabs()).toEqual([
      ["수학 학습실", "/learn"],
      ["영어 듣기", "/learn/english-listening"],
      ["내 학습", "/learn/english-listening/me"],
    ]);
    view.rerender(
      <StudentChromeContext.Provider
        value={{ managed: false, preview: false, enabled: [] }}
      >
        <StudentMobileNav />
      </StudentChromeContext.Provider>,
    );
    expect(screen.queryByRole("link", { name: "영어 듣기" })).toBeNull();
  });

  it("수학을 숨긴 학생에게는 수학 학습실이 없다", () => {
    render(
      <StudentChromeContext.Provider
        value={{
          managed: false,
          preview: false,
          enabled: ["english-listening"],
          math: false,
        }}
      >
        <StudentMobileNav />
      </StudentChromeContext.Provider>,
    );
    expect(screen.queryByRole("link", { name: "수학 학습실" })).toBeNull();
  });
});
