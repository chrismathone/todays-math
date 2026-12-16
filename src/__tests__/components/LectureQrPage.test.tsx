import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  loadLectureQrStudent: vi.fn(),
  loadLectureQrLessons: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/learn/lectureQr.server", () => ({
  loadLectureQrStudent: mocks.loadLectureQrStudent,
  loadLectureQrLessons: mocks.loadLectureQrLessons,
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(url);
  },
}));

import LectureQrPage from "@/app/learn/l/[key]/page";

const params = Promise.resolve({ key: "s-J10101-J10102" });

beforeEach(() => vi.resetAllMocks());

it("교사 계정으로 강의 QR을 열면 안내와 각 차시의 교사 화면 링크를 보여 준다", async () => {
  mocks.auth.mockResolvedValue({ user: { id: "teacher" } });
  render(await LectureQrPage({ params }));

  expect(
    screen.getByText("학생 계정으로 로그인하면 볼 수 있습니다."),
  ).toBeInTheDocument();
  for (const code of ["J10101", "J10102"]) {
    expect(
      screen.getByRole("link", { name: `오늘 개념 · ${code} 차시 열기` }),
    ).toHaveAttribute("href", `/?lecture=${code}#concept`);
  }
  expect(mocks.loadLectureQrStudent).not.toHaveBeenCalled();
  expect(mocks.loadLectureQrLessons).not.toHaveBeenCalled();
});

it.each([null, { user: { name: "교사" } }])(
  "학생도 교사도 확인되지 않은 세션(%j)은 QR 복귀 주소를 유지해 로그인으로 보낸다",
  async (session) => {
    mocks.auth.mockResolvedValue(session);
    await expect(LectureQrPage({ params })).rejects.toThrow(
      "/learn/login?returnTo=%2Flearn%2Fl%2Fs-J10101-J10102",
    );
  },
);
