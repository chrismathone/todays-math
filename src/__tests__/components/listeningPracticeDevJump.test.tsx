/**
 * 듣기평가 연습 시연(`/dev/listening-practice`) — `?fake=1` 로 열었으면 «문항 바로 열기» · «목록»이 지어낸 세트를 지킨다
 * (검토 S11 — 떨어뜨리면 실제 세트로 바뀌어 원 대본이 사진에 찍힌다).
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dev/listening-practice",
  useSearchParams: () => new URLSearchParams(),
}));

import { ListeningPracticeDevClient } from "@/app/dev/listening-practice/DevClient";

const props = {
  sets: [],
  labels: {},
  grade: "middle2" as const,
  originNote: "",
  skipped: [],
  startSetId: null,
  startNo: null,
};

describe("시연 바로 열기 · 목록(검토 S11)", () => {
  it("fake=1 이면 바로 열기 양식에 숨은 칸 · 목록 주소에 fake=1", () => {
    const { container } = render(
      <ListeningPracticeDevClient {...props} fake />,
    );
    const hidden = container.querySelector<HTMLInputElement>(
      'form input[type="hidden"][name="fake"]',
    );
    expect(hidden?.value).toBe("1");
    expect(
      screen.getByRole("link", { name: "목록" }).getAttribute("href"),
    ).toBe("/dev/listening-practice?grade=middle2&fake=1");
  });

  it("fake 가 아니면 숨은 칸 없음 · 목록은 학년만", () => {
    const { container } = render(<ListeningPracticeDevClient {...props} />);
    expect(container.querySelector('input[name="fake"]')).toBeNull();
    expect(
      screen.getByRole("link", { name: "목록" }).getAttribute("href"),
    ).toBe("/dev/listening-practice?grade=middle2");
  });
});
