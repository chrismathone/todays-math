/**
 * «듣기 문항» 화면이 담은 문항을 과제 출제 폼으로 넘기는 길(조정자 2026-12-22) — `PracticeTeacher.openForm({ items, summary })`.
 * 담는 화면(회차 탭)은 다른 작업이 짓는다 — 여기서는 그 자리에 가짜를 세워 갈래만 본다.
 */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const fill = vi.hoisted(() => ({
  items: [
    {
      store: "practice_set" as const,
      setId: "00000000-0000-4000-8000-000000000001",
      version: 1,
      itemId: "00000000-0000-4000-8000-000000000002",
    },
  ],
  summary: "1문항 · 40초",
}));
vi.mock("@/components/english/listening/practice-teacher/RoundsTab", () => ({
  RoundsTab: ({ onUse }: { onUse: (prefill: unknown) => void }) => (
    <button type="button" onClick={() => onUse(fill)}>
      담은 문항으로 출제
    </button>
  ),
}));

import { PracticeTeacher } from "@/components/english/listening/practice-teacher/PracticeTeacher";
import { createLocalTeacherSource } from "@/components/english/listening/practice-teacher/localSource";

describe("openForm({ items, summary })", () => {
  it("폼이 담은 문항으로 열리고, 뒤로 가면 담던 자리로 돌아간다", async () => {
    render(<PracticeTeacher source={createLocalTeacherSource()} />);
    await screen.findByRole("heading", { name: /출제한 과제/ });
    fireEvent.click(screen.getByRole("tab", { name: "회차" }));
    fireEvent.click(screen.getByRole("button", { name: "담은 문항으로 출제" }));
    expect(
      screen.getByRole("button", { name: "담은 문항 1개" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("1문항 · 40초")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "듣기 문항" }));
    expect(
      screen.getByRole("button", { name: "담은 문항으로 출제" }),
    ).toBeInTheDocument();
  });
});
