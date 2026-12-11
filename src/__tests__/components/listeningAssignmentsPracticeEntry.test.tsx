/**
 * 학생 «영어듣기» 첫 화면 — 머리 아래 «듣기평가 연습» 입구 한 줄(D-166). 배정 목록을 읽는 동안에도 보인다.
 */
import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/learn/english-listening/practice",
  useSearchParams: () => new URLSearchParams(),
}));

import { ListeningAssignments } from "@/components/learn/english-listening/ListeningAssignments";
import { StudentMobileNav } from "@/components/learn/StudentMobileNav";
import { StudentChromeContext } from "@/components/learn/StudentChromeContext";

afterEach(() => vi.unstubAllGlobals());

describe("영어듣기 첫 화면의 듣기평가 연습 입구", () => {
  it("머리 아래 한 줄 · 이 화면의 카드와 단추 · /learn/english-listening/practice 로", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    // 연습 스위치가 켜진 때(서버가 `practice` 를 내려준다 — 꺼짐은 listeningPracticeSwitchScreens.test.tsx)
    render(<ListeningAssignments practice />);
    const entry = screen.getByRole("list", { name: "듣기평가 연습" });
    expect(
      within(entry).getByRole("heading", { name: "듣기평가 연습" }),
    ).toBeTruthy();
    const link = within(entry).getByRole("link", { name: "열기" });
    expect(link.getAttribute("href")).toBe("/learn/english-listening/practice");
    // 배정 목록(읽는 중)보다 위
    const loading = screen.getByRole("status");
    expect(
      entry.compareDocumentPosition(loading) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

describe("아래 메뉴", () => {
  it("듣기평가 연습 주소에서도 «영어 듣기»가 지금 자리", () => {
    render(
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
    expect(screen.getByRole("link", { name: "영어 듣기" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
