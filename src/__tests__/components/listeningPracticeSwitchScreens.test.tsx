/**
 * 듣기평가 연습 전용 스위치(`ENGLISH_LISTENING_PRACTICE` — 값이 없으면 꺼짐)의 화면 둘.
 *  - 교사 «영어 듣기»의 «듣기평가 연습» 탭 — 꺼져 있으면 탭이 없고, 연습 API 를 한 번도 부르지 않는다.
 *  - 학생 «영어듣기»의 «듣기평가 연습» 입구 카드 — 꺼져 있으면 없다. 연습 화면 주소는 404.
 * 스위치는 서버가 읽고(`listeningPracticeEnabled`) 화면에는 참 · 거짓만 내려준다 — 화면 부품의 기본값은 «꺼짐».
 */
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/learn/english-listening",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("@/lib/learn/studentRequest", () => ({
  getStudentSession: async () => null,
}));

import ListeningStudio from "@/components/english/listening/ListeningStudio";
import { ListeningAssignments } from "@/components/learn/english-listening/ListeningAssignments";
import StudentListeningPage from "@/app/learn/english-listening/page";
import StudentPracticePage from "@/app/learn/english-listening/practice/page";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function stubFetch() {
  const fetcher = vi.fn(async (url: string) =>
    Response.json(url.includes("/practice") ? [] : { data: [] }),
  );
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}

describe("교사 — «듣기평가 연습» 탭", () => {
  it("기본(스위치 꺼짐)은 탭이 없고 연습 API 를 부르지 않는다", async () => {
    const fetcher = stubFetch();
    render(<ListeningStudio />);
    await waitFor(() => expect(fetcher).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: "듣기 자료" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "듣기평가 연습" })).toBeNull();
    expect(
      fetcher.mock.calls.some(([url]) => String(url).includes("/practice")),
    ).toBe(false);
  });

  it("practice 이면 탭이 있다", async () => {
    stubFetch();
    render(<ListeningStudio practice />);
    expect(
      await screen.findByRole("button", { name: "듣기평가 연습" }),
    ).toBeTruthy();
  });
});

describe("학생 — «듣기평가 연습» 입구 카드", () => {
  it("기본(스위치 꺼짐)은 카드가 없다", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    render(<ListeningAssignments />);
    expect(screen.queryByRole("list", { name: "듣기평가 연습" })).toBeNull();
  });

  it("practice 이면 카드가 있다", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    render(<ListeningAssignments practice />);
    expect(screen.getByRole("list", { name: "듣기평가 연습" })).toBeTruthy();
  });
});

describe("학생 페이지 — 서버가 스위치를 읽어 내려준다", () => {
  it.each([
    [undefined, false],
    ["on", true],
    ["ON", false],
  ] as const)("영어듣기 첫 화면: %j → 카드 %s", (value, shown) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    vi.stubEnv("ENGLISH_LISTENING_PRACTICE", (value ?? undefined) as never);
    render(StudentListeningPage());
    expect(!!screen.queryByRole("list", { name: "듣기평가 연습" })).toBe(shown);
  });

  it.each([undefined, "", "true"] as const)(
    "연습 화면 주소: %j 이면 404",
    async (value) => {
      vi.stubEnv("ENGLISH_LISTENING_PRACTICE", (value ?? undefined) as never);
      await expect(StudentPracticePage()).rejects.toThrow("NEXT_NOT_FOUND");
    },
  );
});
