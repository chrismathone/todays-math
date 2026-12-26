import { describe, expect, it } from "vitest";

import { addDays, dayTitle, dueLabel, kstNow, weekOf } from "@/lib/home/day";
import { lessonTimesOn } from "@/lib/home/lessonTimes";
import { classHasLessonOn } from "@/lib/tests/lessonDay";

const period = (
  n: number,
  dayOfWeek: string,
  startTime: string,
  endTime: string,
  over: object = {},
) => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  dayOfWeek,
  startTime,
  endTime,
  validFrom: "2026-03-01",
  validTo: null,
  teacherId: null,
  ...over,
});
/** 2026-12-26 은 토요일 */
const SAT = "2026-12-26";

describe("홈 시간표의 날짜", () => {
  it("한 주는 월요일부터 일요일까지다 — 일요일은 그 주의 끝이다", () => {
    const week = [
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
      "2026-12-27",
    ];
    for (const day of week) expect(weekOf(day)).toEqual(week);
    expect(weekOf("2026-12-28")[0]).toBe("2026-12-28");
  });

  it("해를 넘겨 날을 더하고 뺀다", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -7)).toBe("2026-12-25");
  });

  it("날짜와 마감을 우리말로 부른다", () => {
    expect(dayTitle(SAT)).toBe("12월 26일 토요일");
    expect(
      ["2026-12-26", "2026-12-27", "2027-01-02", "2026-12-24"].map((due) =>
        dueLabel(SAT, due),
      ),
    ).toEqual(["오늘 마감", "내일 마감", "7일 남음", "2일 지남"]);
  });

  it("지금은 학원 시각이다 — 자정부터 아침 9시까지도 오늘이다", () => {
    expect(kstNow(new Date("2026-12-25T15:05:59Z"))).toEqual({
      day: "2026-12-26",
      time: "00:05",
    });
  });
});

describe("그날의 수업 시간", () => {
  it("이어진 교시와 짧은 쉬는 시간은 한 수업으로 잇는다", () => {
    const raw = [
      period(2, "sat", "17:15", "18:10"),
      period(1, "sat", "16:20", "17:15"),
      period(3, "sat", "18:20", "19:15"),
    ];
    expect(lessonTimesOn(raw, SAT)).toEqual([{ start: "16:20", end: "19:15" }]);
  });

  it("사이가 길면 따로 선다 · 겹친 교시는 늦은 끝을 쓴다", () => {
    const raw = [
      period(1, "sat", "10:00", "12:00"),
      period(2, "sat", "10:00", "11:00"),
      period(3, "sat", "14:00", "15:00"),
    ];
    expect(lessonTimesOn(raw, SAT)).toEqual([
      { start: "10:00", end: "12:00" },
      { start: "14:00", end: "15:00" },
    ]);
  });

  it("교시를 못 받은 반은 null, 그날 수업이 없는 반은 빈 배열이다", () => {
    expect(lessonTimesOn(null, SAT)).toBeNull();
    expect(lessonTimesOn([{ dayOfWeek: "sat" }], SAT)).toBeNull();
    expect(lessonTimesOn([], SAT)).toEqual([]);
    expect(lessonTimesOn([period(1, "mon", "10:00", "11:00")], SAT)).toEqual(
      [],
    );
  });

  it("수업일의 판정이 자동 출제와 같다 — 요일 · 시작일 · 끝난 날의 경계", () => {
    const cases = [
      [period(1, "sat", "10:00", "11:00")],
      [period(1, "fri", "10:00", "11:00")],
      [period(1, "sat", "10:00", "11:00", { validFrom: SAT })],
      [period(1, "sat", "10:00", "11:00", { validFrom: "2026-12-27" })],
      [period(1, "sat", "10:00", "11:00", { validTo: SAT })],
      [period(1, "sat", "10:00", "11:00", { validTo: "2026-12-25" })],
      [],
      null,
    ];
    const answers = cases.map((raw) => classHasLessonOn(raw, SAT));
    expect(answers).toEqual([
      true,
      false,
      true,
      false,
      true,
      false,
      false,
      null,
    ]);
    expect(
      cases.map((raw) => {
        const times = lessonTimesOn(raw, SAT);
        return times && times.length > 0;
      }),
    ).toEqual(answers);
  });
});
