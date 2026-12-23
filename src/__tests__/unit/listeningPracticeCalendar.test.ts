// @vitest-environment node
/**
 * 학생 달력의 셈(원장님 2026-12-23 «미래에 숙제가 있다는 사실, 과거에 내가 뭐했다는 사실»). 날 표지는 검사표와 같은
 * `homeworkDays` 에서 온다 — 여기서는 달력이 덧붙이는 것(앞날 · 늦게 다 함 · 하다 만 실전 · 거둔 과제 · 지금 풀 수 있나)만 본다.
 */
import { describe, expect, it } from "vitest";
import type { ItemRecord } from "@/lib/english/listening/practice/flow";
import {
  calendarEntries,
  upcomingDays,
  type CalendarHomework,
} from "@/lib/english/listening/practice/calendar";
import type { HomeworkItemRecord } from "@/lib/english/listening/practice/report";
import type { PlannedItem } from "@/lib/english/listening/practice/homework";

const record = (over: Partial<ItemRecord> = {}): ItemRecord => ({
  done: true,
  firstTryCorrect: true,
  wrongCount: 0,
  sentencePlays: 0,
  heardCounts: [0, 0, 0],
  translationUsed: false,
  dictationForm: "basic",
  dictationScore: 80,
  dictationPassed: true,
  dictationFirstScore: 80,
  dictationFirstPassed: true,
  dictationAttempts: 1,
  elapsedMs: 60_000,
  ...over,
});
const rec = (
  date: string,
  itemId: string,
  over: Partial<ItemRecord> = {},
  late = false,
  studentId = "a",
): HomeworkItemRecord => ({
  studentId,
  date,
  itemId,
  record: record(over),
  late,
});

// 월 · 수 · 금, 하루 둘. 12-07 i1,i2 · 12-09 i3,i4 · 12-11 i5,i6 · 12-14 i7,i8 · 12-16 i9,i10 · 12-18 i11,i12 …
const sequence: PlannedItem[] = Array.from({ length: 20 }, (_, i) => ({
  setId: i < 10 ? "s1" : "s2",
  itemId: `i${i + 1}`,
}));
const settings: CalendarHomework["settings"] = {
  start: { mode: "round", grade: "middle1", year: 2025, round: 1 },
  weekdays: [1, 3, 5],
  itemsPerDay: 2,
  startDate: "2026-12-07",
  endDate: "2026-12-31",
  dictationScope: "all",
  passMark: 70,
};
const homework = (over: Partial<CalendarHomework> = {}): CalendarHomework => ({
  homeworkId: "h1",
  mode: "steps",
  settings,
  sequence,
  cancelledDate: null,
  records: [],
  exams: [],
  ...over,
});
const month = { studentId: "a", from: "2026-12-01", to: "2026-12-31" };

describe("calendarEntries — 그 달의 과제 날", () => {
  it("지난 날 · 오늘 · 앞날의 상태와 한 번에 맞힌 수", () => {
    const days = calendarEntries({
      ...month,
      today: "2026-12-14",
      homeworks: [
        homework({
          records: [
            rec("2026-12-07", "i1"),
            rec("2026-12-07", "i2", { firstTryCorrect: false }),
            // 12-09 는 하나만 · 12-11 은 늦게 다 했다
            rec("2026-12-09", "i3"),
            rec("2026-12-11", "i5", {}, true),
            rec("2026-12-11", "i6", {}, true),
            // 다른 학생의 기록은 섞이지 않는다
            rec("2026-12-14", "i7", {}, false, "b"),
          ],
        }),
      ],
    });
    const state = Object.fromEntries(
      days.map((d) => [d.date, d.homeworks[0]!.state]),
    );
    expect(state).toEqual({
      "2026-12-07": "done",
      "2026-12-09": "partial",
      "2026-12-11": "late",
      "2026-12-14": "open",
      "2026-12-16": "upcoming",
      "2026-12-18": "upcoming",
      "2026-12-21": "upcoming",
      "2026-12-23": "upcoming",
      "2026-12-25": "upcoming",
      "2026-12-28": "upcoming",
      // 12-30 부터 차례(20문항)가 끝나 과제 날이 아니다
    });
    expect(days[0]!.homeworks[0]).toMatchObject({
      homeworkId: "h1",
      planned: 2,
      done: 2,
      firstTryCorrect: 1,
      score: null,
      canDo: false,
      setIds: ["s1"],
    });
    // 끝낸 것이 없으면 한 번에 맞힌 수는 null
    expect(days.find((d) => d.date === "2026-12-14")!.homeworks[0]).toMatchObject(
      { done: 0, firstTryCorrect: null, canDo: true },
    );
  });

  it("지금 풀 수 있나 — 오늘 몫 · 받는 기한(7일) 안의 지난 몫만, 다 한 날과 앞날은 아니다", () => {
    const days = calendarEntries({
      ...month,
      today: "2026-12-16",
      homeworks: [homework({ records: [rec("2026-12-14", "i7"), rec("2026-12-14", "i8")] })],
    });
    const canDo = Object.fromEntries(
      days.map((d) => [d.date, d.homeworks[0]!.canDo]),
    );
    expect(canDo).toMatchObject({
      "2026-12-07": false, // 9일 전 — 기한 밖
      "2026-12-09": true, // 7일 전 — 기한 끝날
      "2026-12-11": true,
      "2026-12-14": false, // 다 했다
      "2026-12-16": true, // 오늘
      "2026-12-18": false, // 앞날
    });
  });

  it("자료가 둘에 걸친 날은 푸는 차례대로 둘 다", () => {
    const days = calendarEntries({
      ...month,
      today: "2026-12-01",
      homeworks: [
        homework({
          settings: { ...settings, itemsPerDay: 3 },
        }),
      ],
    });
    // 넷째 날 12-14 는 i10, i11, i12
    expect(days.find((d) => d.date === "2026-12-14")!.homeworks[0]!.setIds).toEqual(
      ["s1", "s2"],
    );
  });

  it("거둔 과제는 한 것이 있는 날만 · 거둔 날부터는 없다", () => {
    const days = calendarEntries({
      ...month,
      today: "2026-12-16",
      homeworks: [
        homework({
          cancelledDate: "2026-12-14",
          records: [rec("2026-12-09", "i3")],
        }),
      ],
    });
    expect(days.map((d) => [d.date, d.homeworks[0]!.state, d.homeworks[0]!.canDo])).toEqual([
      ["2026-12-09", "partial", false],
    ]);
  });

  it("«실전처럼» — 하다 만 판은 partial · 끝낸 판은 점수", () => {
    const exam = (date: string, finished: boolean, score: number | null) => ({
      date,
      finished,
      score,
      correct: null,
      total: 2,
      passed: null,
    });
    const days = calendarEntries({
      ...month,
      today: "2026-12-09",
      homeworks: [
        homework({
          mode: "exam",
          records: [rec("2026-12-07", "i1"), rec("2026-12-07", "i2")],
          exams: [exam("2026-12-07", true, 90), exam("2026-12-09", false, null)],
        }),
      ],
    });
    expect(days.slice(0, 2).map((d) => d.homeworks[0])).toMatchObject([
      { state: "done", score: 90, mode: "exam" },
      { state: "partial", score: null, canDo: true },
    ]);
  });

  it("같은 날 과제 둘은 한 날에 모인다 · 날짜 차례", () => {
    const days = calendarEntries({
      ...month,
      today: "2026-12-01",
      homeworks: [
        homework({ homeworkId: "h2", settings: { ...settings, weekdays: [2] } }),
        homework(),
      ],
    });
    const dates = days.map((d) => d.date);
    expect(dates).toEqual([...dates].sort());
    expect(days.find((d) => d.date === "2026-12-08")!.homeworks.map((h) => h.homeworkId)).toEqual(["h2"]);
    expect(days.find((d) => d.date === "2026-12-07")!.homeworks.map((h) => h.homeworkId)).toEqual(["h1"]);
  });
});

describe("upcomingDays — 내일부터 가까운 과제 날 셋", () => {
  const hw = { id: "h1", mode: "steps" as const, settings, sequence };
  it("오늘은 빼고 셋까지 · 날마다 몫", () => {
    expect(upcomingDays([hw], "2026-12-14", 60)).toEqual([
      {
        date: "2026-12-16",
        homeworks: [
          expect.objectContaining({ homeworkId: "h1", planned: 2, state: "upcoming", canDo: false, setIds: ["s1"] }),
        ],
      },
      { date: "2026-12-18", homeworks: [expect.objectContaining({ setIds: ["s2"] })] },
      { date: "2026-12-21", homeworks: [expect.any(Object)] },
    ]);
  });
  it("찾는 날 수를 넘거나 차례가 끝나면 그만", () => {
    expect(upcomingDays([hw], "2026-12-14", 1)).toEqual([]);
    expect(upcomingDays([hw], "2026-12-25", 60).map((d) => d.date)).toEqual([
      "2026-12-28",
    ]);
  });
});
