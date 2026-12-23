// @vitest-environment node
import { practiceHomeworkStartSchema } from "@/contracts/listeningPracticeHttp.contract";
import { describe, expect, it } from "vitest";
import {
  addDays,
  daysBetween,
  HOMEWORK_LATE_DAYS,
  homeworkDates,
  homeworkDayIndex,
  homeworkSequence,
  isoWeekday,
  monthRange,
  previousMonth,
  planForDate,
  type CatalogSetSummary,
  type HomeworkPlanSettings,
} from "@/lib/english/listening/practice/homework";

const set = (
  setId: string,
  grade: CatalogSetSummary["grade"],
  year: number,
  round: 1 | 2,
  kind: CatalogSetSummary["kind"] = "original",
  types = ["reply", "gist", "reply", "number"],
): CatalogSetSummary => ({
  setId,
  grade,
  year,
  round,
  kind,
  // 일부러 번호를 뒤섞어 둔다 — 차례는 번호로 정한다
  items: types
    .map((type, i) => ({ itemId: `${setId}-${i + 1}`, number: i + 1, type }))
    .reverse(),
});
// 일부러 사다리 차례를 뒤섞어 둔다
const catalog = [
  set("m2-2025-2", "middle2", 2025, 2),
  set("m1-2026-1", "middle1", 2026, 1),
  set("m2-2025-1", "middle2", 2025, 1),
  set("m2-2025-1-low", "middle2", 2025, 1, "low"),
  set("m1-2025-2", "middle1", 2025, 2),
];
const settings = (
  over: Partial<HomeworkPlanSettings> = {},
): HomeworkPlanSettings => ({
  start: { mode: "round", grade: "middle1", year: 2026, round: 1 },
  kind: "original",
  weekdays: [1, 3, 5],
  itemsPerDay: 3,
  startDate: "2026-12-07",
  endDate: "2026-12-31",
  dictationScope: "all",
  dictationForm: "basic",
  passMark: 70,
  retryBelowPass: false,
  afterRounds: "nextGrade",
  ...over,
});

// 중1 의 실제 둘 · 하 둘 · 상 하나(중은 아직 없다) · 중2 실제 하나 — 일부러 뒤섞어 둔다
const ladder = [
  set("m2-2025-1", "middle2", 2025, 1),
  set("m1-2026-2", "middle1", 2026, 2),
  set("m1-2025-1-high", "middle1", 2025, 1, "high"),
  set("m1-2026-1", "middle1", 2026, 1),
  set("m1-2025-2-low", "middle1", 2025, 2, "low"),
  set("m1-2025-1-low", "middle1", 2025, 1, "low"),
  set("m1-2025-1", "middle1", 2025, 1),
  set("m2-2025-1-low", "middle2", 2025, 1, "low"),
];
const setsOf = (s: Partial<HomeworkPlanSettings>) => [
  ...new Set(homeworkSequence(settings(s), ladder).map((x) => x.setId)),
];

describe("숙제 차례 — 네 회차를 다 돌면(원장님 2026-12-11)", () => {
  it("기본은 같은 학년 변형으로 한 단계씩 — 실제 → 하 → 중 → 상, 없는 단계는 건너뛰고 상 다음에 멈춘다", () => {
    const start = {
      mode: "round",
      grade: "middle1",
      year: 2026,
      round: 1,
    } as const;
    expect(setsOf({ start, afterRounds: undefined } as never)).toEqual([
      "m1-2026-1",
      "m1-2026-2",
      "m1-2025-1-low",
      "m1-2025-2-low",
      "m1-2025-1-high",
    ]);
    expect(setsOf({ start, afterRounds: "nextLevel" })).toEqual(
      setsOf({ start, afterRounds: undefined } as never),
    );
    // 변형에서 시작하면 그 위 단계부터 — 중2 는 안 든다
    expect(
      setsOf({
        start: { mode: "round", grade: "middle1", year: 2025, round: 2 },
        kind: "low",
        afterRounds: "nextLevel",
      }),
    ).toEqual(["m1-2025-2-low", "m1-2025-1-high"]);
  });
  it("설정으로 바꾼다 — 다음 학년(같은 난이도) · 멈춤", () => {
    const start = {
      mode: "round",
      grade: "middle1",
      year: 2026,
      round: 1,
    } as const;
    expect(setsOf({ start, afterRounds: "nextGrade" })).toEqual([
      "m1-2026-1",
      "m1-2026-2",
      "m2-2025-1",
    ]);
    expect(setsOf({ start, afterRounds: "stop" })).toEqual([
      "m1-2026-1",
      "m1-2026-2",
    ]);
  });
});

describe("숙제 차례", () => {
  it("다음 학년으로 — 회차를 고르면 거기서부터 위로 · 학년 → 해 → 회차 · 같은 난이도만", () => {
    const seq = homeworkSequence(settings(), catalog);
    expect([...new Set(seq.map((s) => s.setId))]).toEqual([
      "m1-2026-1",
      "m2-2025-1",
      "m2-2025-2",
    ]);
    expect(seq.slice(0, 4).map((s) => s.itemId)).toEqual([
      "m1-2026-1-1",
      "m1-2026-1-2",
      "m1-2026-1-3",
      "m1-2026-1-4",
    ]);
  });
  it("난이도 «하»는 하 세트만", () => {
    const seq = homeworkSequence(
      settings({
        kind: "low",
        start: { mode: "round", grade: "middle1", year: 2025, round: 1 },
      }),
      catalog,
    );
    expect(new Set(seq.map((s) => s.setId))).toEqual(
      new Set(["m2-2025-1-low"]),
    );
  });
  it("유형을 고르면 그 유형만 — 고른 학년 안에서", () => {
    const seq = homeworkSequence(
      settings({ start: { mode: "type", type: "reply", grades: ["middle2"] } }),
      catalog,
    );
    expect(seq.map((s) => s.itemId)).toEqual([
      "m2-2025-1-1",
      "m2-2025-1-3",
      "m2-2025-2-1",
      "m2-2025-2-3",
    ]);
  });
  it("유형을 여럿 고르면 그 유형들만, 회차 · 번호 차례로(원장님 2026-12-23)", () => {
    const every = homeworkSequence(
      settings({
        start: {
          mode: "round",
          grade: "middle2",
          year: 2025,
          round: 1,
        },
        afterRounds: "stop",
      }),
      catalog,
    );
    const of = (types: string[]) =>
      homeworkSequence(
        settings({
          start: { mode: "type", type: types[0]!, types, grades: ["middle2"] },
        }),
        catalog,
      );
    const typeOf = new Map(
      catalog.flatMap((x) => x.items.map((i) => [i.itemId, i.type] as const)),
    );
    const all = [...new Set(every.map((x) => typeOf.get(x.itemId)!))];
    expect(all.length).toBeGreaterThan(1);
    const two = of(all.slice(0, 2));
    expect(two).toEqual(
      every.filter((x) => all.slice(0, 2).includes(typeOf.get(x.itemId)!)),
    );
    expect(two.length).toBeGreaterThan(of(all.slice(0, 1)).length);
  });
  it("계약 — 하나면 `types` 없이 · 둘 이상만 · `type` 이 그 안에 있어야", () => {
    const start = (extra: object) =>
      practiceHomeworkStartSchema.safeParse({
        mode: "type",
        type: "reply",
        grades: ["middle2"],
        ...extra,
      }).success;
    expect(start({})).toBe(true);
    expect(start({ types: ["reply", "purpose"] })).toBe(true);
    expect(start({ types: ["reply"] })).toBe(false);
    expect(start({ types: ["reply", "reply"] })).toBe(false);
    expect(start({ types: ["purpose", "detail"] })).toBe(false);
  });
});

describe("늦은 숙제 — 기한 뒤 7일까지(원장님 2026-12-11)", () => {
  it("날짜 셈 — 달 · 해를 넘는다", () => {
    expect(HOMEWORK_LATE_DAYS).toBe(7);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -7)).toBe("2027-02-22");
    expect(daysBetween("2026-12-28", "2027-01-04")).toBe(7);
    expect(daysBetween("2027-01-04", "2026-12-28")).toBe(-7);
  });
});

describe("숙제 날 · 그날 할 문항", () => {
  it("요일 — ISO(월 = 1)", () => {
    expect(isoWeekday("2026-12-07")).toBe(1);
    expect(isoWeekday("2026-12-13")).toBe(7);
  });
  it("기간 밖 · 요일 밖은 숙제 날이 아니다", () => {
    const s = settings();
    expect(homeworkDayIndex(s, "2026-12-06")).toBeNull();
    expect(homeworkDayIndex(s, "2027-01-01")).toBeNull();
    expect(homeworkDayIndex(s, "2026-12-08")).toBeNull();
    expect(
      ["2026-12-07", "2026-12-09", "2026-12-11", "2026-12-14"].map((d) =>
        homeworkDayIndex(s, d),
      ),
    ).toEqual([0, 1, 2, 3]);
  });
  it("하루 문항 수만큼 차례로 — 밀린 날은 넘기지 않는다", () => {
    const s = settings();
    const seq = homeworkSequence(s, catalog);
    expect(planForDate(s, seq, "2026-12-07").map((p) => p.itemId)).toEqual([
      "m1-2026-1-1",
      "m1-2026-1-2",
      "m1-2026-1-3",
    ]);
    expect(planForDate(s, seq, "2026-12-09").map((p) => p.itemId)).toEqual([
      "m1-2026-1-4",
      "m2-2025-1-1",
      "m2-2025-1-2",
    ]);
    expect(planForDate(s, seq, "2026-12-08")).toEqual([]);
  });
  it("같은 날 · 같은 설정이면 언제나 같은 문항", () => {
    const s = settings();
    const a = planForDate(s, homeworkSequence(s, catalog), "2026-12-11");
    const b = planForDate(
      s,
      homeworkSequence(s, [...catalog].reverse()),
      "2026-12-11",
    );
    expect(a).toEqual(b);
  });
  it("회차 모드는 사다리 끝에서 멈춘다 — 숙제 날 목록에서도 빠진다", () => {
    const s = settings();
    const seq = homeworkSequence(s, catalog); // 12문항 → 과제 날 넷
    expect(planForDate(s, seq, "2026-12-14")).toHaveLength(3);
    expect(planForDate(s, seq, "2026-12-16")).toEqual([]);
    expect(homeworkDates(s, seq, "2026-12-01", "2026-12-31")).toEqual([
      "2026-12-07",
      "2026-12-09",
      "2026-12-11",
      "2026-12-14",
    ]);
  });
  it("유형 모드는 처음으로 돈다 — 하루 몫이 차례보다 길면 차례 길이만큼", () => {
    const s = settings({
      itemsPerDay: 3,
      start: { mode: "type", type: "reply", grades: ["middle2"] },
    });
    const seq = homeworkSequence(s, catalog); // reply 넷
    expect(planForDate(s, seq, "2026-12-09").map((p) => p.itemId)).toEqual([
      "m2-2025-2-3",
      "m2-2025-1-1",
      "m2-2025-1-3",
    ]);
    const wide = settings({
      itemsPerDay: 20,
      start: { mode: "type", type: "reply", grades: ["middle2"] },
    });
    expect(planForDate(wide, seq, "2026-12-07")).toHaveLength(4);
  });
  it("달의 첫날 · 끝날", () => {
    expect(monthRange("2026-02")).toEqual({
      from: "2026-02-01",
      to: "2026-02-28",
    });
    expect(monthRange("2026-12")).toEqual({
      from: "2026-12-01",
      to: "2026-12-31",
    });
  });
  it("지난달 — 1월이면 전해 12월", () => {
    expect(previousMonth("2027-03")).toBe("2027-02");
    expect(previousMonth("2027-01")).toBe("2026-12");
    expect(previousMonth("2026-10")).toBe("2026-09");
  });
});
