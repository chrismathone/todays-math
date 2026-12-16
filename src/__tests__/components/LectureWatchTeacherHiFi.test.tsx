import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import LectureWatchTeacherHiFiPage from "@/app/dev/lecture-watch-teacher-hifi/page.dev";
import { lectureSegments } from "@/app/dev/lecture-watch-teacher-hifi/variants";
import {
  deadlineStatus,
  LESSONS,
  lessonEvidence,
} from "@/app/dev/lecture-watch-teacher-wire/fixture";

describe("강의 시청 증빙 교사 Hi-fi", () => {
  it.each([
    ["1", "상태 칩"],
    ["2", "후속 확인 우선"],
    ["3", "확인량 비교"],
    ["4", "영상 구간"],
    ["5", "시청 이력"],
  ])("%s안에서 차시·명단·내보내기와 발행을 유지한다", async (hifi, name) => {
    render(
      await LectureWatchTeacherHiFiPage({
        searchParams: Promise.resolve({ hifi }),
      }),
    );
    expect(
      screen.getByRole("link", { name: hifi + " " + name }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("heading", { name: "가능성을 수로 표현하기" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "CSV 내보내기" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "발행 값 미리보기" }),
    ).toBeVisible();
    const filters = within(
      screen.getByRole("group", { name: "학생 증빙 상태" }),
    );
    fireEvent.click(filters.getByRole("button", { name: /현재 증빙 없음/ }));
    const list = screen.getByRole("list", { name: "차시별 학생 증빙" });
    expect(within(list).getAllByText("시청 기록 없음")).toHaveLength(2);
    expect(within(list).getByText("옛 기록만")).toBeVisible();
    expect(within(list).getByText("교체 후 다시 보기")).toBeVisible();
    fireEvent.click(filters.getByRole("button", { name: /기한 안 완료/ }));
    expect(within(list).getAllByText("기한 내 완료")).toHaveLength(4);
    fireEvent.click(filters.getByRole("button", { name: /미확인 2분 이상/ }));
    expect(within(list).getByText("최유나")).toBeVisible();
    expect(within(list).queryByText("김서윤")).not.toBeInTheDocument();
    fireEvent.click(within(list).getByRole("button", { name: "최유나 상세" }));
    expect(
      screen.getByRole("region", { name: "최유나 시청 상세" }),
    ).toBeVisible();
  });

  it("기록 없는 판본은 구간을 표시하지 않고 구간 길이가 확인·미확인량과 일치한다", () => {
    for (const row of LESSONS.flatMap(lessonEvidence)) {
      const segments = lectureSegments(row);
      const total = (kind: string) =>
        segments
          .filter((segment) => segment.kind === kind)
          .reduce((length, segment) => length + segment.end - segment.start, 0);
      if (!row.current) {
        expect(segments).toEqual([]);
        continue;
      }
      expect(total("confirmed")).toBe(row.current.covered);
      expect(total("unverified")).toBe(row.current.unverified);
      expect(segments[0]?.start).toBe(0);
      expect(segments.at(-1)?.end).toBe(row.lesson.seconds);
      expect(
        segments.every(
          (segment, index) =>
            segment.end > segment.start &&
            (!index || segment.start === segments[index - 1]?.end),
        ),
      ).toBe(true);
    }
  });

  it("조회 시각 전에 닫힌 기한과 기한 미정 차시를 구별한다", () => {
    const past = lessonEvidence(LESSONS[4]).find(
      ({ student }) => student === "최유나",
    )!;
    const undecided = lessonEvidence(LESSONS[5]).find(
      ({ student }) => student === "최유나",
    )!;
    expect(deadlineStatus(past)).toBe("기한 지남 · 미완료");
    expect(deadlineStatus(undecided)).toBe("기한 미정");
  });
});
