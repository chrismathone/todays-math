import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StudentArcade } from "@/components/math-arcade/StudentArcade";
import { browserArcadeStore } from "@/lib/math-arcade/records";
import { JOURNEY_THEMES } from "@/lib/math-explorers/journeyThemes";
import type { ArcadePool } from "@/lib/math-arcade/types";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const pool = (chapterTitle: string): ArcadePool => ({
  grade: "중1",
  chapterKey: "중1::1. 소인수분해",
  chapterTitle,
  truth: [
    {
      id: "1",
      label: "소수",
      statement: "2는 소수예요",
      answer: true,
      why: "",
    },
  ],
  cloze: [],
});
const view = (today: "done" | "pending", title = "소인수분해") => (
  <StudentArcade
    studentId="s1"
    chapters={[
      {
        grade: "중1",
        chapters: ["1. 소인수분해", "3. 방정식"].map((raw) => ({
          key: `중1::${raw}`,
          grade: "중1",
          title: raw.slice(3),
          raw,
        })),
      },
    ]}
    pool={pool(title)}
    boardCards={[]}
    theme={JOURNEY_THEMES.classic}
    guide={null}
    today={today}
    seed={1}
  />
);
beforeEach(() => {
  localStorage.clear();
  // jsdom 에는 모달 창의 열기 · 닫기가 없다
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
  router.push.mockClear();
});

describe("학생의 오락실 화면", () => {
  it("공부를 마치기 전에는 목록만 보이고 시작할 수 없다", () => {
    render(view("pending"));
    expect(screen.getByRole("status")).toHaveTextContent(
      "오늘 학습을 마치면 열려요",
    );
    expect(screen.queryByRole("button", { name: /시작$/ })).toBeNull();
  });

  it("«학습 홈»은 학생 홈으로 간다", () => {
    render(view("done"));
    fireEvent.click(screen.getByRole("button", { name: /학습 홈/ }));
    expect(router.push).toHaveBeenCalledWith("/learn");
  });

  it("창에 돌아와 재료가 새로 와도 놀던 재료를 지킨다", () => {
    const { rerender } = render(view("done"));
    rerender(view("done", "바뀐 단원"));
    expect(screen.getByText(/소인수분해/)).toBeInTheDocument();
    expect(screen.queryByText(/바뀐 단원/)).toBeNull();
  });

  it("단원을 바꾸면 그 단원의 주소로 간다", () => {
    render(view("done"));
    fireEvent.click(screen.getByRole("button", { name: "단원 바꾸기" }));
    expect(
      screen.getByRole("button", { name: "소인수분해", hidden: true }),
    ).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(
      screen.getByRole("button", { name: "방정식", hidden: true }),
    );
    expect(router.replace).toHaveBeenCalledWith(
      `/learn/arcade?${new URLSearchParams({ chapter: "중1::3. 방정식" })}`,
    );
  });

  it("브라우저의 기록은 학생마다 따로다", () => {
    browserArcadeStore("s1")!.setItem("k", "1");
    expect(browserArcadeStore("s1")!.getItem("k")).toBe("1");
    expect(browserArcadeStore("s2")!.getItem("k")).toBeNull();
    expect(browserArcadeStore()!.getItem("k")).toBeNull();
  });
});
