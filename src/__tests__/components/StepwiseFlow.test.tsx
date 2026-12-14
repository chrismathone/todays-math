import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StepwiseDemo } from "@/components/stepwise/StepwiseDemo";

/**
 * 단계별 풀이 — 하루 30분 흐름의 진행 표시(원장님 2026-12-07 «h1을 기본으로 하고, 드랍다운에 h3»).
 */
const skip = () => {
  // 연달아 누름 막기(250ms)와 무관한 시연 단추
  fireEvent.click(screen.getByRole("button", { name: "다음 구간으로(시연)" }));
};

const lineInput = () =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "다음 줄을 써요" });

describe("안내 풀이 — 다음 줄 쓰기", () => {
  it("물리 자판으로 두 줄을 쓰고 Enter로 문항을 마쳐요", async () => {
    const user = userEvent.setup();
    render(<StepwiseDemo initialSeed={1} />);
    skip();
    await user.type(lineInput(), "3X=12{Enter}");
    await user.type(lineInput(), "x=4{Enter}");
    expect(
      screen.getByRole("list", { name: "줄마다 쓴 힌트" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /다음 문제/ }),
    ).toBeInTheDocument();
  });

  it("폰은 자판을 항상 펴고 숫자 순서대로 두 줄을 써요", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(pointer: coarse)",
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    try {
      const user = userEvent.setup();
      render(<StepwiseDemo initialSeed={1} />);
      skip();
      expect(lineInput()).toHaveAttribute("inputmode", "none");
      const keys = within(screen.getByRole("group", { name: "수식 자판" }));
      expect(keys.getAllByRole("button").map((key) => key.textContent)).toEqual(
        [
          "1",
          "2",
          "3",
          "x",
          "(",
          ")",
          "4",
          "5",
          "6",
          "+",
          "−",
          "=",
          "7",
          "8",
          "9",
          "0",
          "지우기",
        ],
      );
      for (const answer of ["3x=12", "x=4"]) {
        for (const key of answer)
          await user.click(keys.getByRole("button", { name: key }));
        await user.click(screen.getByRole("button", { name: "줄 넣기" }));
      }
      expect(
        screen.getByRole("button", { name: /다음 문제/ }),
      ).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("조합 중 Enter, isComposing, 키 코드 229는 막고 조합이 끝난 뒤 다듬어요", () => {
    render(<StepwiseDemo initialSeed={1} />);
    skip();
    const field = lineInput();
    fireEvent.compositionStart(field);
    fireEvent.input(field, {
      target: { value: "3ㅌ-6=X+4" },
      isComposing: true,
    });
    expect(field).toHaveValue("3ㅌ-6=X+4");
    expect(fireEvent.keyDown(field, { key: "Enter" })).toBe(false);
    fireEvent.submit(field.form!);
    expect(screen.queryByText("식으로 읽지 못했어요.")).toBeNull();
    fireEvent.compositionEnd(field);
    expect(field).toHaveValue("3x−6=x+4");
    expect(fireEvent.keyDown(field, { key: "Enter", isComposing: true })).toBe(
      false,
    );
    expect(fireEvent.keyDown(field, { key: "Enter", keyCode: 229 })).toBe(
      false,
    );
    expect(fireEvent.keyDown(field, { key: "Enter" })).toBe(true);
  });

  it("곱셈 기호와 x를 다듬고 편집한 자리의 커서를 유지해요", () => {
    render(<StepwiseDemo initialSeed={1} />);
    skip();
    const field = lineInput();
    fireEvent.input(field, { target: { value: "3 * X - 2 × (x)=4" } });
    expect(field).toHaveValue("3x − 2(x)=4");
    field.setSelectionRange(1, 1);
    const user = userEvent.setup();
    return user.keyboard("ㅌ").then(() => {
      expect(field).toHaveValue("3xx − 2(x)=4");
      expect(field.selectionStart).toBe(2);
    });
  });

  it("선생님 보기에 틀린 줄, 힌트, 쌍둥이 결과를 써요", async () => {
    const user = userEvent.setup();
    render(<StepwiseDemo initialSeed={1} />);
    skip();
    await user.type(lineInput(), "3x=24{Enter}");
    for (const level of [1, 2, 3]) {
      await user.click(
        screen.getByRole("button", { name: `힌트 ${level} 열기` }),
      );
    }
    await user.type(lineInput(), "x=4{Enter}");
    expect(screen.getByText("이번엔 힌트 없이 한 번 더")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "아직 모르겠어요" }));
    await user.click(screen.getByRole("button", { name: "선생님 보기" }));
    expect(screen.getByText(/틀린 줄/)).toBeInTheDocument();
    expect(screen.getByText("힌트 · 그 줄")).toBeInTheDocument();
    expect(screen.getByText("쌍둥이 · 멈췄어요")).toBeInTheDocument();
  });
});

describe("진행 표시 — H3 기본(원장님 2026-12-14), 드롭다운으로 H1", () => {
  it("처음에는 왼쪽 판 구석에 «오늘 할 것» — 구간 다섯, 지금은 몸풀기", () => {
    render(<StepwiseDemo initialSeed={7} />);
    expect(screen.getByRole("combobox")).toHaveValue("h3");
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
    // 식 · 활용 토글은 흐름이 둘을 섞으므로 없다
    expect(screen.queryByRole("button", { name: "활용" })).toBeNull();
  });

  it("H1 을 고르면 판 구석 대신 이름표 줄", () => {
    render(<StepwiseDemo initialSeed={7} />);
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "h1" },
    });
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
  });
});

describe("혼자 풀기 · 끝 화면", () => {
  it("혼자 풀기는 첨삭 없이 넷, 그 뒤 «다시», 30분이면 끝 화면에 ○ × 와 «더 풀기»", async () => {
    render(<StepwiseDemo initialSeed={7} />);
    // 구간 이름은 H1 이름표 줄에서 읽는다
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "h1" },
    });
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
