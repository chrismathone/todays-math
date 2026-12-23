/**
 * 학생 «영어듣기» 첫 화면 — «듣기평가 연습» 입구 한 줄(D-166)은 2026-12-22 에 걷었다(배정된 것의 한 목록 · 원장님
 * «선생님의 배정화면과 학생의 듣기 화면을 완전하게 연동»). 아래 메뉴의 지금 자리는 그대로다.
 */
import { render, screen } from "@testing-library/react";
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
  it("입구 카드는 걷었다 — 연습 숙제는 배정 목록에 같이 선다(원장님 2026-12-22 · listeningAssignmentsHomework.test.tsx)", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    // 연습 스위치가 켜진 때(서버가 `practice` 를 내려준다 — 꺼짐은 listeningPracticeSwitchScreens.test.tsx)
    render(<ListeningAssignments practice />);
    expect(screen.queryByRole("list", { name: "듣기평가 연습" })).toBeNull();
    expect(screen.queryByRole("link", { name: "열기" })).toBeNull();
    expect(screen.getByRole("status")).toBeTruthy();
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
