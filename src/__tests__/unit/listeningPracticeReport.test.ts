// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { ItemRecord } from "@/lib/english/listening/practice/flow";
import {
  checkSheet,
  dayMark,
  roundReport,
  type HomeworkItemRecord,
} from "@/lib/english/listening/practice/report";
import type {
  HomeworkPlanSettings,
  PlannedItem,
} from "@/lib/english/listening/practice/homework";

const record = (over: Partial<ItemRecord> = {}): ItemRecord => ({
  done: true,
  firstTryCorrect: true,
  wrongCount: 0,
  sentencePlays: 0,
  translationUsed: false,
  dictationForm: "basic",
  dictationScore: 80,
  dictationPassed: true,
  dictationAttempts: 1,
  elapsedMs: 60_000,
  ...over,
});
const settings: Pick<
  HomeworkPlanSettings,
  "start" | "weekdays" | "startDate" | "endDate" | "itemsPerDay"
> = {
  start: { mode: "round", grade: "middle1", year: 2025, round: 1 },
  weekdays: [1, 3, 5],
  itemsPerDay: 2,
  startDate: "2026-12-07",
  endDate: "2026-12-31",
};
const sequence: PlannedItem[] = Array.from({ length: 20 }, (_, i) => ({
  setId: "s",
  itemId: `i${i + 1}`,
}));
// 12-07 → i1,i2 · 12-09 → i3,i4 · 12-11 → i5,i6
const rec = (
  studentId: string,
  date: string,
  itemId: string,
  over: Partial<ItemRecord> = {},
): HomeworkItemRecord => ({ studentId, date, itemId, record: record(over) });

describe("달력 표시", () => {
  it("○ · △ · X · 오늘 아직 · 앞날은 비움", () => {
    expect(dayMark(2, 2, "2026-12-07", "2026-12-10")).toBe("done");
    expect(dayMark(2, 1, "2026-12-07", "2026-12-10")).toBe("partial");
    expect(dayMark(2, 0, "2026-12-07", "2026-12-10")).toBe("missed");
    expect(dayMark(2, 0, "2026-12-10", "2026-12-10")).toBe("open");
    expect(dayMark(2, 0, "2026-12-11", "2026-12-10")).toBeNull();
  });
});

describe("검사표", () => {
  const sheet = checkSheet({
    settings,
    sequence,
    studentIds: ["a", "b", "c"],
    month: "2026-12",
    today: "2026-12-11",
    records: [
      rec("a", "2026-12-07", "i1"),
      rec("a", "2026-12-07", "i2", {
        firstTryCorrect: false,
        dictationScore: 60,
        dictationPassed: false,
      }),
      rec("a", "2026-12-09", "i3"),
      rec("a", "2026-12-09", "i4"),
      // 계획에 없는 문항의 기록은 세지 않는다
      rec("a", "2026-12-09", "i9"),
      rec("b", "2026-12-07", "i1"),
      // 끝나지 않은 판은 «한 것»이 아니다
      rec("b", "2026-12-09", "i3", { done: false }),
      // 오늘 시작한 날은 센다
      rec("a", "2026-12-11", "i5"),
    ],
  });
  it("숙제 날은 그 달의 요일 · 기간 안", () => {
    expect(sheet.dates.slice(0, 4)).toEqual([
      "2026-12-07",
      "2026-12-09",
      "2026-12-11",
      "2026-12-14",
    ]);
  });
  it("학생마다 ○△X · 수행률 · 합격률 · 평균 · 한 번에 맞힌 수", () => {
    const [a, b, c] = sheet.rows;
    expect(a!.marks).toMatchObject({
      "2026-12-07": "done",
      "2026-12-09": "done",
      "2026-12-11": "partial",
      "2026-12-14": null,
    });
    expect(a).toMatchObject({
      dueDays: 3,
      doneDays: 2,
      partialDays: 1,
      performanceRate: 67,
      itemsPlanned: 6,
      itemsDone: 5,
      firstTryCorrect: 4,
      dictated: 5,
      passed: 4,
      passRate: 80,
      averageScore: 76,
    });
    expect(b!.marks["2026-12-07"]).toBe("partial");
    expect(b!.marks["2026-12-09"]).toBe("missed");
    // 오늘 아직 안 한 날은 수행률을 깎지 않는다
    expect(b!.marks["2026-12-11"]).toBe("open");
    expect(b).toMatchObject({ dueDays: 2, performanceRate: 0 });
    expect(c).toMatchObject({ dueDays: 2, missedDays: 2, passRate: null });
  });
  it("지난 숙제 안 한 학생 · 반 합계", () => {
    expect(sheet.lastDue).toEqual({
      date: "2026-12-09",
      missedStudentIds: ["b", "c"],
    });
    expect(sheet.totals).toEqual({
      students: 3,
      performanceRate: 22,
      passRate: 90,
      averageScore: 78,
    });
  });
});

describe("학생 한 명의 회차 리포트", () => {
  it("문항마다 마지막으로 끝낸 판 · 유형별", () => {
    const report = roundReport(
      {
        items: [
          { itemId: "q2", number: 2, type: "gist" },
          { itemId: "q1", number: 1, type: "reply" },
          { itemId: "q3", number: 3, type: "reply" },
        ],
      },
      [
        {
          itemId: "q1",
          startedAt: "2026-12-01T00:00:00Z",
          record: record({ dictationScore: 50 }),
        },
        {
          itemId: "q1",
          startedAt: "2026-12-02T00:00:00Z",
          record: record({ dictationScore: 90 }),
        },
        {
          itemId: "q1",
          startedAt: "2026-12-03T00:00:00Z",
          record: record({ done: false, dictationScore: null }),
        },
        {
          itemId: "q2",
          startedAt: "2026-12-01T00:00:00Z",
          record: record({ firstTryCorrect: false, wrongCount: 2 }),
        },
      ],
    );
    expect(report.items.map((i) => [i.number, i.runs])).toEqual([
      [1, 3],
      [2, 1],
      [3, 0],
    ]);
    expect(report.items[0]!.record?.dictationScore).toBe(90);
    expect(report).toMatchObject({
      done: 2,
      firstTryCorrect: 1,
      averageScore: 85,
      byType: {
        reply: { total: 2, done: 1, firstTryCorrect: 1 },
        gist: { total: 1, done: 1, firstTryCorrect: 0 },
      },
    });
  });
});
