// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: {} }));
import {
  pickStudentChapter,
  studentArcadeChapters,
} from "@/lib/math-arcade/studentArcade";
import { arcadeChapterOfUnit } from "@/lib/math-arcade/boardCards";
import { isArcadeChapter } from "@/lib/math-arcade/pool";
import { arcadeTodayOf } from "@/lib/math-arcade/today";
import { createExplorerState } from "@/lib/math-explorers/engine";
import { definitionUnits } from "@/lib/math-explorers/definition-cards";
import { emptySrsState } from "@/lib/math-srs/serverState";

const now = new Date("2026-12-23T03:00:00Z");
const stateAt = (courseGrade: number) => {
  const explorers = createExplorerState("s1", courseGrade);
  explorers.profile.definitions = {
    courseGrade,
    runs: 0,
    cards: {},
    history: [],
  };
  return { ...emptySrsState(), explorers };
};

describe("학생의 오락실", () => {
  it("오늘 할 일을 마쳤거나 할 것이 없는 날에만 열린다", () => {
    expect(
      (["todo", "in-progress", "done", "short", "empty"] as const).map(
        arcadeTodayOf,
      ),
    ).toEqual(["pending", "pending", "done", "done", "nothing"]);
  });

  it("중등 탐험 단원은 전부 오락실의 대단원에 이어진다", () => {
    const middle = definitionUnits.filter((unit) => unit.grade >= 7);
    expect(middle.length).toBeGreaterThan(20);
    for (const unit of middle) {
      const chapter = arcadeChapterOfUnit(unit.id);
      expect(chapter, unit.id).not.toBeNull();
      expect(isArcadeChapter(chapter!), unit.id).toBe(true);
    }
  });

  it("중1 부터 제 학년까지의 단원을 고를 수 있다 — 반 학년이 탐험 학년보다 먼저다", () => {
    const grades = (state: ReturnType<typeof emptySrsState>, own: string) =>
      studentArcadeChapters(state, "s1", own, now).map((each) => each.grade);
    // 탐험을 시작하지 않은 중학생 — 탐험 학년은 초3 이지만 반 학년으로 연다
    expect(grades(emptySrsState(), "중2")).toEqual(["중1", "중2"]);
    expect(grades(stateAt(5), "중3")).toEqual(["중1", "중2", "중3"]);
    expect(grades(stateAt(8), "고1")).toEqual(["중1", "중2"]);
    for (const own of ["초6", "고1", ""])
      expect(grades(emptySrsState(), own)).toEqual([]);
  });

  it("고른 것 → 배우는 단원 → 지난번 → 제 학년 첫 단원, 고를 수 없는 것은 건너뛴다", () => {
    const chapters = studentArcadeChapters(emptySrsState(), "s1", "중2", now);
    const first = pickStudentChapter(chapters, []);
    expect(first).toMatch(/^중2::1\./);
    expect(
      pickStudentChapter(chapters, [undefined, null, "중2::4. 함수"]),
    ).toBe("중2::4. 함수");
    expect(pickStudentChapter(chapters, ["중3::5. 삼각비", "엉뚱한 글"])).toBe(
      first,
    );
    expect(pickStudentChapter([], ["중2::4. 함수"])).toBeNull();
  });
});
