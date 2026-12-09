import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within, act } from "@testing-library/react";
import { StepwiseDemo } from "@/components/stepwise/StepwiseDemo";

/**
 * 단계별 풀이 — 하루 30분 흐름의 진행 표시(원장님 2026-12-07 «h1을 기본으로 하고, 드랍다운에 h3»).
 */
const skip = () => {
  // 연달아 누름 막기(250ms)와 무관한 시연 단추
  fireEvent.click(screen.getByRole("button", { name: "다음 구간으로(시연)" }));
};

describe("진행 표시 — H1 기본, 드롭다운으로 H3", () => {
  it("처음에는 H1 이름표 줄 — 구간 다섯, 지금은 몸풀기", () => {
    render(<StepwiseDemo initialSeed={7} />);
    expect(screen.getByRole("combobox")).toHaveValue("h1");
    const row = screen.getByRole("list", { name: "오늘의 차례" });
    expect(
      within(row)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["몸풀기", "핵심", "섞어 오르기", "혼자 풀기", "다시"]);
    expect(within(row).getByText("몸풀기").closest("li")).toHaveAttribute(
      "aria-current",
      "step",
    );
    expect(screen.queryByLabelText("오늘 할 것")).toBeNull();
    // 식 · 활용 토글은 흐름이 둘을 섞으므로 없다
    expect(screen.queryByRole("button", { name: "활용" })).toBeNull();
  });

  it("H3 를 고르면 이름표 줄 대신 왼쪽 판 구석에 «오늘 할 것»", () => {
    render(<StepwiseDemo initialSeed={7} />);
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "h3" },
    });
    expect(screen.queryByRole("list", { name: "오늘의 차례" })).toBeNull();
    const corner = screen.getByLabelText("오늘 할 것");
    expect(
      within(corner).getByText("몸풀기").closest("[aria-current]"),
    ).not.toBeNull();
    skip();
    expect(
      within(screen.getByLabelText("오늘 할 것"))
        .getByText("핵심")
        .closest("[aria-current]"),
    ).not.toBeNull();
  });
});

describe("혼자 풀기 · 끝 화면", () => {
  it("혼자 풀기는 첨삭 없이 넷, 그 뒤 «다시», 30분이면 끝 화면에 ○ × 와 «더 풀기»", async () => {
    render(<StepwiseDemo initialSeed={7} />);
    skip(); // 핵심
    skip(); // 섞어 오르기
    skip(); // 혼자 풀기
    const panel = () => screen.getByRole("region", { name: "지금 물음" });
    for (let n = 1; n <= 4; n++) {
      expect(within(panel()).getByText(`${n} / 4`)).toBeInTheDocument();
      expect(
        within(panel()).queryByRole("button", { name: "아직 모르겠어요" }),
      ).toBeNull();
      // 연달아 누름 막기(250ms)를 넘긴다
      await act(() => new Promise((r) => setTimeout(r, 260)));
      fireEvent.click(
        within(panel())
          .getAllByRole("button")
          .find((b) => b.hasAttribute("data-answer-control"))!,
      );
    }
    expect(
      within(screen.getByRole("list", { name: "오늘의 차례" }))
        .getByText("다시")
        .closest("li"),
    ).toHaveAttribute("aria-current", "step");
    skip(); // 30분
    expect(screen.getByText("오늘은 여기까지")).toBeInTheDocument();
    expect(
      within(screen.getByRole("list", { name: "혼자 풀기 결과" })).getAllByRole(
        "listitem",
      ),
    ).toHaveLength(4);
    // 걸린 시간은 학생에게 보이지 않는다
    expect(screen.queryByText(/분/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /더 풀기/ }));
    expect(
      within(screen.getByRole("list", { name: "오늘의 차례" }))
        .getByText("섞어 오르기")
        .closest("li"),
    ).toHaveAttribute("aria-current", "step");
  });
});
