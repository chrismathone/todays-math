import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LectureWatchTeacherWire } from "@/app/dev/lecture-watch-teacher-wire/LectureWatchTeacherWire";
import LectureWatchTeacherWirePage from "@/app/dev/lecture-watch-teacher-wire/page.dev";
import {
  LESSONS,
  STUDENTS,
  evidenceFor,
  watchStatus,
} from "@/app/dev/lecture-watch-teacher-wire/fixture";

describe("강의 시청 증빙 교사 Wire", () => {
  it("개발 화면의 기본 주소는 원장님이 선택한 C안을 연다", async () => {
    render(
      await LectureWatchTeacherWirePage({ searchParams: Promise.resolve({}) }),
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "차시별 시청 명단" }),
    ).toBeVisible();
  });

  it.each([
    ["a", "반 × 차시 격자"],
    ["b", "학생별 시청 이력"],
    ["c", "차시별 시청 명단"],
    ["d", "진도 계획 달력"],
    ["e", "이번 주 진도에 시청 증빙 붙이기"],
  ] as const)(
    "%s안을 렌더하고 내보내기와 발행 동선을 보여 준다",
    (variant, heading) => {
      render(<LectureWatchTeacherWire variant={variant} />);
      expect(
        screen.getByRole("heading", { level: 1, name: heading }),
      ).toBeVisible();
      expect(screen.getAllByText("해솔 초5 A반")[0]).toBeVisible();
      expect(
        screen.getByRole("button", { name: "CSV 내보내기" }),
      ).toBeVisible();
      expect(
        screen.getByRole("button", { name: "발행 값 미리보기" }),
      ).toBeVisible();
    },
  );

  it("차시 명단에서 미확인량을 거르고 증빙 상세를 연다", () => {
    render(<LectureWatchTeacherWire variant="c" />);
    fireEvent.click(screen.getByRole("button", { name: "미확인 2분 이상" }));
    const list = screen.getByRole("list", { name: "차시별 학생 증빙" });
    expect(within(list).queryByText("김서윤")).not.toBeInTheDocument();
    fireEvent.click(within(list).getByRole("button", { name: "최유나 상세" }));
    const detail = screen.getByRole("region", { name: "선택한 시청 기록" });
    expect(within(detail).getByText("시작")).toBeVisible();
    expect(within(detail).getByText("미확인량")).toBeVisible();
  });

  it("72개 조합에서 자정 경계와 옛 기록, 교체 판본을 구별한다", () => {
    const lesson = LESSONS[4];
    expect(
      STUDENTS.flatMap((student) =>
        LESSONS.map((item) => evidenceFor(student, item)),
      ),
    ).toHaveLength(72);
    const [onTime, , , late, , old, replaced] = STUDENTS.map((student) =>
      evidenceFor(student, lesson),
    );
    expect(watchStatus(onTime)).toBe("기한 내 완료");
    expect(late.current?.completed).toBe(lesson.deadline);
    expect(watchStatus(late)).toBe("기한 밖 완료");
    expect(old.current).toBeNull();
    expect(watchStatus(old)).toBe("옛 기록만");
    expect(replaced.previous?.completed).toBeTruthy();
    expect(watchStatus(replaced)).toBe("교체 후 다시 보기");
  });
});
