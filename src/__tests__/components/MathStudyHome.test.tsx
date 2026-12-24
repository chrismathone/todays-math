import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MathStudyHome } from "@/components/math-study/MathStudyHome";
import type { MathStudyDay } from "@/contracts/mathStudyHomework.contract";

/** 학생 첫 화면 «수학 학습실» — 오늘 과제 · 밀린 과제 · 자유 연습(원장님 2026-12-23). */
const HW = "11111111-1111-4111-8111-111111111111";
const day = (over: Partial<MathStudyDay> = {}): MathStudyDay => ({
  homeworkId: HW,
  date: "2026-12-23",
  day: 3,
  days: 12,
  chapterKey: "중1::1. 소인수분해",
  chapterTitle: "소인수분해",
  grade: "중1",
  games: [
    { game: "truth", done: 1, need: 2 },
    { game: "chosung", done: 0, need: 2 },
  ],
  complete: false,
  ...over,
});

describe("수학 학습실 학생 홈", () => {
  it("오늘 과제 — 단원 · n일차 · 게임마다 진행 · «이어 하기»는 그 몫의 학습실로", () => {
    render(
      <MathStudyHome
        data={{ today: "2026-12-23", days: [day()], late: [] }}
        freePractice
      />,
    );
    const today = screen.getByRole("region", { name: "오늘 과제" });
    expect(today).toHaveTextContent("중1 · 소인수분해");
    expect(today).toHaveTextContent("3일차 / 12일");
    expect(today).toHaveTextContent("참·거짓 가리기");
    expect(today).toHaveTextContent("1 / 2판");
    expect(today).toHaveTextContent("초성 빈칸");
    expect(today).toHaveTextContent("0 / 2판");
    expect(
      within(today).getByRole("link", { name: "이어 하기" }),
    ).toHaveAttribute("href", `/learn/arcade?homework=${HW}&date=2026-12-23`);
  });

  it("아직 한 판도 안 했으면 «시작»", () => {
    render(
      <MathStudyHome
        data={{
          today: "2026-12-23",
          days: [
            day({
              games: [{ game: "truth", done: 0, need: 1 }],
            }),
          ],
          late: [],
        }}
        freePractice
      />,
    );
    expect(screen.getByRole("link", { name: "시작" })).toBeInTheDocument();
  });

  it("끝낸 몫은 «완료» — 시작 단추가 없다", () => {
    render(
      <MathStudyHome
        data={{
          today: "2026-12-23",
          days: [
            day({
              complete: true,
              games: [{ game: "truth", done: 2, need: 2 }],
            }),
          ],
          late: [],
        }}
        freePractice
      />,
    );
    const today = screen.getByRole("region", { name: "오늘 과제" });
    expect(today).toHaveTextContent("완료");
    expect(within(today).queryByRole("link")).toBeNull();
  });

  it("밀린 과제는 있을 때만 — 그날 몫의 주소로", () => {
    const { rerender } = render(
      <MathStudyHome
        data={{ today: "2026-12-23", days: [day()], late: [] }}
        freePractice
      />,
    );
    expect(screen.queryByRole("region", { name: "밀린 과제" })).toBeNull();
    rerender(
      <MathStudyHome
        data={{
          today: "2026-12-23",
          days: [],
          late: [day({ date: "2026-12-21", day: 2 })],
        }}
        freePractice
      />,
    );
    const late = screen.getByRole("region", { name: "밀린 과제" });
    expect(late).toHaveTextContent("중1 · 소인수분해");
    expect(
      within(late).getByRole("link", { name: "이어 하기" }),
    ).toHaveAttribute("href", `/learn/arcade?homework=${HW}&date=2026-12-21`);
  });

  it("배정이 없으면 «배정된 과제가 없습니다» — 자유 연습은 잠금 없이 열려 있다", () => {
    render(
      <MathStudyHome
        data={{ today: "2026-12-23", days: [], late: [] }}
        freePractice
      />,
    );
    expect(screen.getByText("배정된 과제가 없습니다.")).toBeInTheDocument();
    const free = screen.getByRole("region", { name: "자유 연습" });
    expect(
      within(free).getByRole("link", { name: "학습실 들어가기" }),
    ).toHaveAttribute("href", "/learn/arcade");
    expect(free).not.toHaveTextContent("오늘 학습을 마치면");
  });

  it("학습실 재료가 없는 학년이면 자유 연습은 들어가기 없이 안내만", () => {
    render(
      <MathStudyHome
        data={{ today: "2026-12-23", days: [], late: [] }}
        freePractice={false}
      />,
    );
    const free = screen.getByRole("region", { name: "자유 연습" });
    expect(within(free).queryByRole("link")).toBeNull();
  });

  it("과제를 못 읽어도 화면은 서고 자유 연습은 남는다", () => {
    render(<MathStudyHome data={null} freePractice />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "과제를 불러오지 못했습니다.",
    );
    expect(
      screen.getByRole("link", { name: "학습실 들어가기" }),
    ).toBeInTheDocument();
  });

  it("탐험 · 도감으로 가는 길이 없다", () => {
    render(
      <MathStudyHome
        data={{ today: "2026-12-23", days: [day()], late: [] }}
        freePractice
      />,
    );
    for (const link of screen.getAllByRole("link"))
      expect(link.getAttribute("href")).not.toMatch(
        /collection|fading|explorer/,
      );
    expect(document.body).not.toHaveTextContent(/탐험|도감/);
  });
});
