/** «듣기 문항»에서 담은 문항이 과제 출제 폼으로 넘어가는 길(2026-12-22) — `PracticeTeacher.openForm({ items, summary })`. */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { PracticeTeacher } from "@/components/english/listening/practice-teacher/PracticeTeacher";
import { createLocalTeacherSource } from "@/components/english/listening/practice-teacher/localSource";

beforeAll(() => {
  for (const name of ["play", "pause", "load"])
    Object.defineProperty(HTMLMediaElement.prototype, name, {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
});

describe("담은 문항으로 과제 출제", () => {
  it("폼이 담은 문항으로 열리고, 뒤로 가면 담은 그대로 돌아간다", async () => {
    render(<PracticeTeacher source={createLocalTeacherSource()} />);
    await screen.findByRole("heading", { name: /출제한 과제/ });
    fireEvent.click(screen.getByRole("tab", { name: "듣기 문항" }));
    fireEvent.click(
      await screen.findByRole("checkbox", { name: /^실제 기출/ }),
    );
    await screen.findByText("문항 240개");
    const list = screen.getByRole("list", { name: "듣기 문항" });
    for (const pick of within(list)
      .getAllByRole("button", { name: / 담기$/ })
      .slice(0, 2))
      fireEvent.click(pick);
    const bar = () => screen.getByRole("region", { name: "담은 문항" });
    const line = /2문항 · (\d+분 )?\d+초/.exec(bar().textContent ?? "")?.[0];
    expect(line).toBeDefined();
    fireEvent.click(within(bar()).getByRole("button", { name: "과제로 출제" }));
    expect(
      screen.getByRole("button", { name: "담은 문항 2개" }),
    ).toHaveAttribute("aria-pressed", "true");
    // 폼에 한 번, 숨어 있는 «듣기 문항»의 담은 줄에 한 번
    expect(screen.getAllByText(line!)).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "듣기 문항" }));
    expect(bar()).toHaveTextContent("담은 문항 2문항");
  });
});
