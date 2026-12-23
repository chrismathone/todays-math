// 수학 학습실 과제의 날짜 셈 — 과제 날 · 몇 번째 날 · 그날 단원 · 그날 몫의 진행.
import { describe, expect, it } from "vitest";
import {
  addDays,
  chapterOfDay,
  dayProgress,
  homeworkDates,
  homeworkDayOf,
  isoWeekday,
} from "@/lib/math-study/plan";

describe("isoWeekday · addDays", () => {
  it("월 = 1 … 일 = 7 (2026-12-21 은 월요일)", () => {
    expect(isoWeekday("2026-12-21")).toBe(1);
    expect(isoWeekday("2026-12-26")).toBe(6);
    expect(isoWeekday("2026-12-27")).toBe(7);
  });
  it("달 · 해를 넘어 더하고 뺀다", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });
});

describe("homeworkDates · homeworkDayOf", () => {
  const plan = {
    startDate: "2026-12-21",
    endDate: "2027-01-03",
    settings: { weekdays: [1, 3, 5] },
  };
  it("기간 양 끝을 넣고 요일이 맞는 날만 차례로", () => {
    expect(
      homeworkDates({ ...plan, weekdays: plan.settings.weekdays }),
    ).toEqual([
      "2026-12-21",
      "2026-12-23",
      "2026-12-25",
      "2026-12-28",
      "2026-12-30",
      "2027-01-01",
    ]);
  });
  it("과제 날이면 몇 번째인지 · 아니면 null", () => {
    expect(homeworkDayOf(plan, "2026-12-21")).toEqual({ day: 1, days: 6 });
    expect(homeworkDayOf(plan, "2027-01-01")).toEqual({ day: 6, days: 6 });
    expect(homeworkDayOf(plan, "2026-12-22")).toBeNull();
    expect(homeworkDayOf(plan, "2027-01-04")).toBeNull();
  });
  it("요일이 하나도 안 걸리는 짧은 기간은 빈 목록", () => {
    expect(
      homeworkDates({
        startDate: "2026-12-22",
        endDate: "2026-12-22",
        weekdays: [1],
      }),
    ).toEqual([]);
  });
});

describe("chapterOfDay", () => {
  it("단원을 차례로 돈다", () => {
    const settings = { chapterKeys: ["a", "b", "c"] };
    expect([1, 2, 3, 4, 5].map((day) => chapterOfDay(settings, day))).toEqual([
      "a",
      "b",
      "c",
      "a",
      "b",
    ]);
  });
});

describe("dayProgress", () => {
  const settings = { games: ["truth", "board"] as const, roundsPerGame: 2 };
  it("게임 차례대로 세고 · 넘친 판은 need 에서 멈춘다 · 과제 밖 게임은 안 센다", () => {
    expect(
      dayProgress({ ...settings, games: [...settings.games] }, [
        "board",
        "truth",
        "truth",
        "truth",
        "drill",
      ]),
    ).toEqual({
      games: [
        { game: "truth", done: 2, need: 2 },
        { game: "board", done: 1, need: 2 },
      ],
      complete: false,
    });
  });
  it("게임마다 need 를 채우면 끝", () => {
    expect(
      dayProgress({ ...settings, games: [...settings.games] }, [
        "truth",
        "board",
        "board",
        "truth",
      ]).complete,
    ).toBe(true);
  });
});
