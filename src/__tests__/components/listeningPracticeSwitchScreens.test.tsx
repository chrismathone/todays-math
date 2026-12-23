/**
 * 듣기평가 연습 전용 스위치(`ENGLISH_LISTENING_PRACTICE` — 값이 없으면 꺼짐)의 화면 둘.
 *  - 교사 «영어 듣기»의 «듣기평가 연습» 탭 — 꺼져 있으면 탭이 없고, 연습 API 를 한 번도 부르지 않는다.
 *  - 학생 «영어듣기»의 «듣기평가 연습» 입구 카드 — 꺼져 있으면 없다. 연습 화면 주소는 404.
 * 스위치는 서버가 읽고(`listeningPracticeEnabled`) 화면에는 참 · 거짓만 내려준다 — 화면 부품의 기본값은 «꺼짐».
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
  // 연습 API 는 답하지 않는다(읽는 중) — 이 시험은 «무엇을 그리나»만 본다
  const fetcher = vi.fn((url: string) =>
    url.includes("/practice")
      ? new Promise<Response>(() => {})
      : Promise.resolve(Response.json({ data: [] })),
  );
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}

describe("교사 — 영어듣기의 첫 화면", () => {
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

  it("practice 이면 숙제 화면 하나다 — 옛 탭 줄 · 옛 자료 요청이 없고 «학생 화면»은 새 창(원장님 2026-12-22)", async () => {
    const fetcher = stubFetch();
    render(<ListeningStudio practice />);
    expect(
      await screen.findByRole("tablist", { name: "듣기평가 연습" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("navigation", { name: "영어듣기 영역" }),
    ).toBeNull();
    for (const gone of ["듣기 자료", "만들기", "과제와 결과", "새 자료 만들기"])
      expect(screen.queryByRole("button", { name: gone })).toBeNull();
    const student = screen.getByRole("link", { name: "학생 화면" });
    expect(student).toHaveAttribute(
      "href",
      "/english/listening/practice/student",
    );
    expect(student).toHaveAttribute("target", "_blank");
    expect(
      fetcher.mock.calls.some(
        ([url]) => String(url) === "/api/english/listening/sets",
      ),
    ).toBe(false);
  });

  it("practice 여도 «내 시험지» · «자료은행»에서 고른 옛 자료는 열리고, 숙제로 돌아간다", async () => {
    const opened = vi.fn();
    const id = "11111111-1111-4111-8111-111111111111";
    // 자료의 속은 이 시험이 보는 것이 아니다 — 읽으러 갔는지 · 숙제로 돌아가는 길이 있는지만 본다
    const fetcher = vi.fn((url: string) =>
      url.includes("/practice")
        ? new Promise<Response>(() => {})
        : Promise.resolve(
            url.endsWith("/sets")
              ? Response.json({ data: [] })
              : Response.json(
                  { error: { code: "NOT_FOUND", message: "없음" } },
                  { status: 404 },
                ),
          ),
    );
    vi.stubGlobal("fetch", fetcher);
    const { rerender } = render(<ListeningStudio practice />);
    await screen.findByRole("tablist", { name: "듣기평가 연습" });
    rerender(
      <ListeningStudio
        practice
        openSetRequest={{ id, version: 1 }}
        onSetOpened={opened}
      />,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "듣기 자료" }),
    ).toBeTruthy();
    await waitFor(() => expect(opened).toHaveBeenCalledWith(1));
    expect(
      fetcher.mock.calls.some(([url]) => String(url).endsWith(`/sets/${id}`)),
    ).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "과제로 돌아가기" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "영어듣기" }),
    ).toBeTruthy();
  });

  it("«학생 화면»의 «선생님»으로 오면(`?listeningArea=practice`) 숙제 화면이 열리고 꼬리는 걷힌다", async () => {
    stubFetch();
    window.history.replaceState(
      null,
      "",
      "/?listeningArea=practice#english-listening",
    );
    render(<ListeningStudio practice />);
    expect(
      await screen.findByRole("tablist", { name: "듣기평가 연습" }),
    ).toBeTruthy();
    expect(window.location.search).toBe("");
    expect(window.location.hash).toBe("#english-listening");
    window.history.replaceState(null, "", "/");
  });

  it("스위치가 꺼졌으면 꼬리가 있어도 연습 탭을 열지 않는다", async () => {
    const fetcher = stubFetch();
    window.history.replaceState(null, "", "/?listeningArea=practice");
    render(<ListeningStudio />);
    await waitFor(() => expect(fetcher).toHaveBeenCalled());
    expect(screen.queryByRole("tablist", { name: "듣기평가 연습" })).toBeNull();
    expect(screen.getByRole("button", { name: "듣기 자료" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    window.history.replaceState(null, "", "/");
  });

  it("꺼져 있으면 연습 화면의 탭 줄이 없다", async () => {
    const fetcher = stubFetch();
    render(<ListeningStudio />);
    await waitFor(() => expect(fetcher).toHaveBeenCalled());
    expect(screen.queryByRole("tablist", { name: "듣기평가 연습" })).toBeNull();
  });
});

/** 학생 첫 화면이 연습 숙제(`GET practice/today`)를 읽었나 — 입구 카드는 걷었다(원장님 2026-12-22 «배정된 것의 한 목록») */
const readsPracticeHomework = (fetcher: ReturnType<typeof vi.fn>) =>
  fetcher.mock.calls.some(([url]) =>
    String(url).startsWith("/api/english/learn/listening/practice/today"),
  );

describe("학생 — 영어듣기 첫 화면의 연습 숙제", () => {
  it("기본(스위치 꺼짐)은 연습 숙제를 읽지 않는다 · 입구 카드도 없다", () => {
    const fetcher = vi.fn(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetcher);
    render(<ListeningAssignments />);
    expect(readsPracticeHomework(fetcher)).toBe(false);
    expect(screen.queryByRole("list", { name: "듣기평가 연습" })).toBeNull();
  });

  it("practice 이면 연습 숙제를 같은 목록에 읽어 싣는다 · 입구 카드는 없다", () => {
    const fetcher = vi.fn(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetcher);
    render(<ListeningAssignments practice />);
    expect(readsPracticeHomework(fetcher)).toBe(true);
    expect(screen.queryByRole("list", { name: "듣기평가 연습" })).toBeNull();
  });
});

describe("학생 페이지 — 서버가 스위치를 읽어 내려준다", () => {
  it.each([
    [undefined, false],
    ["on", true],
    ["ON", false],
  ] as const)("영어듣기 첫 화면: %j → 연습 과제를 읽나 %s", (value, shown) => {
    const fetcher = vi.fn(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetcher);
    vi.stubEnv("ENGLISH_LISTENING_PRACTICE", (value ?? undefined) as never);
    render(StudentListeningPage());
    expect(readsPracticeHomework(fetcher)).toBe(shown);
  });

  it.each([undefined, "", "true"] as const)(
    "연습 화면 주소: %j 이면 404",
    async (value) => {
      vi.stubEnv("ENGLISH_LISTENING_PRACTICE", (value ?? undefined) as never);
      await expect(StudentPracticePage()).rejects.toThrow("NEXT_NOT_FOUND");
    },
  );
});
