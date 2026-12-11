// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { ItemRecord } from "@/lib/english/listening/practice/flow";
import {
  checkSheet,
  dayMark,
  homeworkDays,
  roundReport,
  studentReport,
  summarizeDays,
  type HomeworkItemRecord,
  examAttempts,
  firstAnswers,
  rejudgeFirstAnswer,
} from "@/lib/english/listening/practice/report";
import {
  advanceExam,
  settleExam,
  startExam,
} from "@/lib/english/listening/practice/exam";
import type {
  HomeworkPlanSettings,
  PlannedItem,
} from "@/lib/english/listening/practice/homework";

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
const settings: Pick<
  HomeworkPlanSettings,
  | "start"
  | "weekdays"
  | "startDate"
  | "endDate"
  | "itemsPerDay"
  | "dictationScope"
  | "passMark"
> = {
  start: { mode: "round", grade: "middle1", year: 2025, round: 1 },
  weekdays: [1, 3, 5],
  itemsPerDay: 2,
  startDate: "2026-12-07",
  endDate: "2026-12-31",
  dictationScope: "all",
  passMark: 70,
};
const sequence: PlannedItem[] = Array.from({ length: 20 }, (_, i) => ({
  setId: i < 10 ? "s1" : "s2",
  itemId: `i${i + 1}`,
}));
// 12-07 → i1,i2 · 12-09 → i3,i4 · 12-11 → i5,i6
const rec = (
  studentId: string,
  date: string,
  itemId: string,
  over: Partial<ItemRecord> = {},
  late = false,
): HomeworkItemRecord => ({
  studentId,
  date,
  itemId,
  record: record(over),
  late,
});
const RECORDS: HomeworkItemRecord[] = [
  rec("a", "2026-12-07", "i1"),
  // 처음 60(미달) → 다시 해서 80 — 그날은 «다시 해서 합격»
  rec("a", "2026-12-07", "i2", {
    firstTryCorrect: false,
    dictationFirstScore: 60,
    dictationFirstPassed: false,
    dictationAttempts: 2,
  }),
  rec("a", "2026-12-09", "i3"),
  rec("a", "2026-12-09", "i4"),
  // 계획에 없는 문항의 기록은 세지 않는다
  rec("a", "2026-12-09", "i9"),
  // 오늘(12-11) 한 것은 칸에는 찍히되 셈에는 안 든다
  rec("a", "2026-12-11", "i5"),
  rec("b", "2026-12-07", "i1"),
  // 끝나지 않은 판은 «한 것»이 아니다
  rec("b", "2026-12-09", "i3", { done: false }),
  // 늦게 다 했다
  rec("d", "2026-12-07", "i1", {}, true),
  rec("d", "2026-12-07", "i2"),
];

describe("달력 표시", () => {
  it("○ · △ · X · 오늘 아직 · 앞날은 비움", () => {
    expect(dayMark(2, 2, "2026-12-07", "2026-12-10")).toBe("done");
    expect(dayMark(2, 1, "2026-12-07", "2026-12-10")).toBe("partial");
    expect(dayMark(2, 0, "2026-12-07", "2026-12-10")).toBe("missed");
    expect(dayMark(2, 0, "2026-12-10", "2026-12-10")).toBe("open");
    expect(dayMark(2, 0, "2026-12-11", "2026-12-10")).toBeNull();
  });
});

describe("검사표 — Wire A(원장님 2026-12-11)", () => {
  const sheet = checkSheet({
    settings,
    sequence,
    studentIds: ["a", "b", "c", "d"],
    month: "2026-12",
    today: "2026-12-11",
    records: RECORDS,
  });
  const [a, b, c, d] = sheet.rows;
  it("숙제 날은 그 달의 요일 · 기간 안", () => {
    expect(sheet.dates.slice(0, 4)).toEqual([
      "2026-12-07",
      "2026-12-09",
      "2026-12-11",
      "2026-12-14",
    ]);
    expect(sheet).toMatchObject({ from: "2026-12-01", to: "2026-12-31" });
  });
  it("○ · △ · X · 오늘 아직 · 늦음 표시", () => {
    expect(a!.marks).toMatchObject({
      "2026-12-07": "done",
      "2026-12-09": "done",
      "2026-12-11": "partial",
      "2026-12-14": null,
    });
    expect(b!.marks).toMatchObject({
      "2026-12-07": "partial",
      "2026-12-09": "missed",
      "2026-12-11": "open",
    });
    expect(d!.marks["2026-12-07"]).toBe("done");
    expect(d!.late).toMatchObject({ "2026-12-07": true, "2026-12-09": false });
    expect(a!.late["2026-12-07"]).toBe(false);
  });
  it("수행률 = ○ 날 ÷ 숙제 날(오늘은 빼고) · 합격률 = 날 점수가 합격선 이상인 날 ÷ 받아쓰기 한 날(원장님 규칙) · 한 번에 = 처음 고른 답이 맞은 문항 ÷ 푼 문항", () => {
    expect(a).toMatchObject({
      dueDays: 2,
      doneDays: 2,
      partialDays: 0,
      missedDays: 0,
      lateDays: 0,
      performanceRate: 100,
      itemsPlanned: 4,
      itemsDone: 4,
      firstTryCorrect: 3,
      firstTryRate: 75,
      dictated: 4,
      dictationDays: 2,
      // 12-07 은 처음 80 · 60 → 날 점수 70 ≥ 70 — 문항 하나가 미달이어도 날은 첫 번에 합격(날 단위 · 리드 결정)
      passFirstDays: 2,
      passRetryDays: 0,
      passRate: 100,
      // 평균은 날 점수(70 · 80)의 평균
      averageScore: 75,
    });
    expect(b).toMatchObject({
      dueDays: 2,
      partialDays: 1,
      missedDays: 1,
      performanceRate: 0,
      itemsDone: 1,
      firstTryRate: 100,
      // 일부 한 날(12-07)도 받아쓰기를 했으면 받아쓰기 한 날 · 안 한 날(12-09)은 분모에서 빠진다
      dictationDays: 1,
      passFirstDays: 1,
      passRate: 100,
    });
    expect(c).toMatchObject({
      dueDays: 2,
      missedDays: 2,
      itemsDone: 0,
      firstTryRate: null,
      // 받아쓰기 한 날이 없다 — 0 % 가 아니라 없음
      dictationDays: 0,
      passRate: null,
      averageScore: null,
    });
    expect(d).toMatchObject({
      dueDays: 2,
      doneDays: 1,
      lateDays: 1,
      performanceRate: 50,
      passFirstDays: 1,
      dictationDays: 1,
      passRate: 100,
    });
  });
  it("지난 숙제 안 한 학생 · 반 합계", () => {
    expect(sheet.lastDue).toEqual({
      date: "2026-12-09",
      missedStudentIds: ["b", "c", "d"],
    });
    expect(sheet.totals).toEqual({
      students: 4,
      performanceRate: 38,
      // 받아쓰기 한 날이 없는 학생(c)은 반 합계에서 빠진다
      passRate: 100,
      firstTryRate: 92,
      averageScore: 78,
    });
  });
  it("받아쓰기 없음이면 합격률은 없다(대신 «한 번에 맞힘»)", () => {
    const none = checkSheet({
      settings: { ...settings, dictationScope: "none" },
      sequence,
      studentIds: ["a"],
      month: "2026-12",
      today: "2026-12-11",
      records: RECORDS,
    });
    expect(none.rows[0]).toMatchObject({
      dictationDays: 0,
      passFirstDays: 0,
      passRate: null,
      firstTryRate: 75,
    });
    expect(none.totals.passRate).toBeNull();
  });
  it("미달이어도 넘긴 문항(«넘김»)이 있는 날은 합격이 아니다", () => {
    const failed = checkSheet({
      settings,
      sequence,
      studentIds: ["a"],
      month: "2026-12",
      today: "2026-12-11",
      records: [
        rec("a", "2026-12-07", "i1"),
        rec("a", "2026-12-07", "i2", {
          dictationScore: 40,
          dictationPassed: false,
          dictationFirstScore: 40,
          dictationFirstPassed: false,
        }),
      ],
    });
    expect(failed.rows[0]).toMatchObject({
      doneDays: 1,
      passFirstDays: 0,
      passRetryDays: 0,
    });
  });
  it("취소한 날부터는 숙제 날이 아니다", () => {
    const cancelled = checkSheet({
      settings,
      sequence,
      studentIds: ["a"],
      month: "2026-12",
      today: "2026-12-21",
      cancelledDate: "2026-12-09",
      records: RECORDS,
    });
    expect(cancelled.dates).toEqual(["2026-12-07"]);
    expect(cancelled.rows[0]).toMatchObject({ dueDays: 1, doneDays: 1 });
  });
});

describe("학생 리포트(A4) — 검사표와 같은 날 셈에서", () => {
  const items = new Map(
    sequence.map((p, i) => [
      p.itemId,
      { setId: p.setId, number: (i % 10) + 1, type: i % 2 ? "number" : "gist" },
    ]),
  );
  const report = studentReport({
    studentId: "a",
    from: "2026-12-01",
    to: "2026-12-31",
    today: "2026-12-11",
    items,
    homeworks: [
      {
        homeworkId: "hw",
        settings,
        sequence,
        cancelledDate: null,
        // 다시 들은 문장 — 2번(i2) 첫 문장 넷 · 3번(i3) 둘째 문장 셋
        records: RECORDS.map((r) =>
          r.studentId === "a" && r.itemId === "i2"
            ? {
                ...r,
                record: {
                  ...r.record,
                  sentencePlays: 5,
                  heardCounts: [4, 0, 1],
                },
              }
            : r.studentId === "a" && r.itemId === "i3"
              ? {
                  ...r,
                  record: {
                    ...r.record,
                    sentencePlays: 4,
                    heardCounts: [0, 3, 1],
                  },
                }
              : r,
        ),
      },
    ],
  });
  it("숙제 칸 넷은 검사표의 그 학생 줄과 같다", () => {
    const row = checkSheet({
      settings,
      sequence,
      studentIds: ["a"],
      month: "2026-12",
      today: "2026-12-11",
      records: RECORDS,
    }).rows[0]!;
    // 검사표 줄에서 학생 칸 · 달력을 뺀 나머지가 리포트의 숙제 칸
    const summary = Object.fromEntries(
      Object.entries(row).filter(
        ([k]) => !["studentId", "marks", "late"].includes(k),
      ),
    );
    expect(report.homework).toEqual(summary);
    expect(
      summarizeDays(
        homeworkDays({
          settings,
          sequence,
          studentId: "a",
          records: RECORDS,
          from: "2026-12-01",
          to: "2026-12-31",
          today: "2026-12-11",
        }),
      ),
    ).toEqual(summary);
  });
  it("숙제 날마다 · 회차별 · 유형별 · 가장 많이 다시 들은 문장", () => {
    // 날은 오늘(12-11)까지 — 오늘은 셈에 안 든다(counted: false · 회차별 · 유형별에도 없다)
    expect(
      report.days.map((d) => [d.date, d.mark, d.dictationScore, d.counted]),
    ).toEqual([
      ["2026-12-07", "done", 70, true],
      ["2026-12-09", "done", 80, true],
      ["2026-12-11", "partial", 80, false],
    ]);
    expect(report.rounds).toEqual([
      {
        setId: "s1",
        done: 4,
        firstTryCorrect: 3,
        sentencePlays: 9,
        averageScore: 75,
      },
    ]);
    expect(report.byType).toEqual({
      gist: { done: 2, firstTryCorrect: 2 },
      number: { done: 2, firstTryCorrect: 1 },
    });
    expect(report.replayed.slice(0, 2)).toEqual([
      // 판 번호는 기록이 안 주면 1 — 서비스가 그 판의 문장 글을 읽는다
      {
        itemId: "i2",
        date: "2026-12-07",
        sentence: 0,
        plays: 4,
        setVersion: 1,
      },
      {
        itemId: "i3",
        date: "2026-12-09",
        sentence: 1,
        plays: 3,
        setVersion: 1,
      },
    ]);
    expect(report.replayed.length).toBeLessThanOrEqual(5);
  });
});

describe("학생 한 명의 회차 리포트", () => {
  it("문항마다 마지막으로 끝낸 판 · «한 번에»는 그 문항의 첫 판 · 유형별", () => {
    const report = roundReport(
      {
        items: [
          { itemId: "q2", number: 2, type: "gist" },
          { itemId: "q1", number: 1, type: "reply" },
          { itemId: "q3", number: 3, type: "reply" },
        ],
      },
      [
        // 처음에는 틀렸다 — 뒤 판에서 한 번에 맞혀도 «한 번에»가 아니다
        {
          itemId: "q1",
          startedAt: "2026-12-01T00:00:00Z",
          record: record({ dictationScore: 50, firstTryCorrect: false }),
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
          record: record({}),
        },
      ],
    );
    expect(report.items.map((i) => [i.number, i.runs, i.firstTry])).toEqual([
      [1, 3, false],
      [2, 1, true],
      [3, 0, null],
    ]);
    expect(report.items[0]!.record?.dictationScore).toBe(90);
    expect(report).toMatchObject({
      done: 2,
      firstTryCorrect: 1,
      averageScore: 85,
      byType: {
        reply: { total: 2, done: 1, firstTryCorrect: 0 },
        gist: { total: 1, done: 1, firstTryCorrect: 1 },
      },
    });
  });
});

describe("«한 번에 맞힘»은 그 문항을 처음 푼 판으로(원장님 2026-12-11)", () => {
  const attempt = (
    itemId: string,
    sourceId: string,
    answeredAt: string,
    correct: boolean | null,
    kind: "self" | "exam" | "homework" = "self",
  ) => ({
    itemId,
    kind,
    sourceId,
    answeredAt,
    date: answeredAt.slice(0, 10),
    correct,
  });

  it("가장 먼저 고른 답 — 입력 차례 · 뒤 판의 정답과 무관 · 아직 안 고른 판은 건너뛴다", () => {
    const first = firstAnswers([
      attempt("a", "r3", "2027-03-03T01:00:00.000Z", true, "homework"),
      attempt("a", "r1", "2027-03-01T01:00:00.000Z", null),
      attempt("a", "r2", "2027-03-02T01:00:00.000Z", false, "exam"),
      attempt("b", "r9", "2027-03-05T01:00:00.000Z", true),
      // 같은 시각이면 판 id 차례
      attempt("c", "x2", "2027-03-05T01:00:00.000Z", true),
      attempt("c", "x1", "2027-03-05T01:00:00.000Z", false),
    ]);
    expect(first.get("a")).toEqual({
      correct: false,
      kind: "exam",
      date: "2027-03-02",
      sourceId: "r2",
    });
    expect(first.get("b")?.correct).toBe(true);
    expect(first.get("c")?.sourceId).toBe("x1");
    expect(first.has("z")).toBe(false);
  });

  it("실전 — 넘어간 걸음의 문항만 답이 정해진다(안 고름 = 틀림) · 지금 걸음 · 남은 걸음은 아직 · 묶음(한 담화 두 물음)은 함께", () => {
    const T = "2027-03-02T01:00:00.000Z";
    const t = (s: number) => new Date(Date.parse(T) + s * 1000).toISOString();
    const items = ["a", "b", "c"].map((itemId, i) => ({
      itemId,
      type: "reply",
      answer: i + 1,
      choiceCount: 5,
    }));
    // a 하나 · b 와 c 는 한 담화(한 걸음)
    let s = startExam(
      items,
      [
        { items: [0], durationMs: 20_000 },
        { items: [1, 2], durationMs: 60_000 },
      ],
      T,
    );
    for (const event of [
      { type: "played", index: 0 },
      { type: "answer", index: 0, itemId: "a", choice: 1 },
      { type: "next", index: 0 },
      { type: "played", index: 1 },
      // 묶음의 한 물음에 답해도 걸음을 넘기 전에는 «아직»
      { type: "answer", index: 1, itemId: "b", choice: 2 },
    ] as const) {
      const r = advanceExam(s, event, t(1));
      if (!r.ok) throw new Error(r.code);
      s = r.state;
    }
    expect(
      examAttempts("e", s, () => "2027-03-02").map((a) => a.correct),
    ).toEqual([true, null, null]);
    const finished = settleExam(s, t(600));
    expect(
      examAttempts("e", finished, () => "2027-03-02").map((a) => [
        a.itemId,
        a.kind,
        a.correct,
      ]),
    ).toEqual([
      ["a", "exam", true],
      ["b", "exam", true],
      ["c", "exam", false],
    ]);
  });

  it("실전의 «답을 고른 때»는 그 걸음이 넘어간 때 — 다음 걸음이 보인 때 · 마지막은 끝난 때(검토 2차 B5)", () => {
    const T = "2027-03-02T01:00:00.000Z";
    const t = (s: number) => new Date(Date.parse(T) + s * 1000).toISOString();
    const items = ["a", "b", "c"].map((itemId, i) => ({
      itemId,
      type: "reply",
      answer: i + 1,
      choiceCount: 5,
    }));
    let s = startExam(
      items,
      [
        { items: [0], durationMs: 20_000 },
        { items: [1, 2], durationMs: 60_000 },
      ],
      T,
    );
    for (const [event, sec] of [
      [{ type: "played", index: 0 }, 0],
      [{ type: "answer", index: 0, itemId: "a", choice: 1 }, 3],
      [{ type: "next", index: 0 }, 7],
    ] as const) {
      const r = advanceExam(s, event, t(sec));
      if (!r.ok) throw new Error(r.code);
      s = r.state;
    }
    const finished = settleExam(s, t(600));
    // 7 + 60 + 10 = 77초에 시각으로 끝난다 — 묶음 둘 다 그때 정해진다
    expect(
      examAttempts("e", finished, (iso) => iso.slice(0, 10)).map((a) => [
        a.itemId,
        a.answeredAt,
      ]),
    ).toEqual([
      ["a", t(7)],
      ["b", t(77)],
      ["c", t(77)],
    ]);
  });
});

describe("판이 오르며 정답만 고쳐졌으면 첫 답을 지금 정답으로 다시 본다(검토 2차 S9 — 리드 결정 · 3차 B6)", () => {
  const AUDIO = {
    assetId: "7e36a1bb-9672-5cb3-93b5-047b309df0bf",
    startMs: 19_040,
    endMs: 55_942,
  };
  const SENTENCES = [
    { speaker: "M", en: "Where is the station?" },
    { speaker: "W", en: "Turn left at the bakery." },
  ];
  const face = (answer: number, over: object = {}) => ({
    stemKo: "1번 발문",
    choices: [{ kind: "text", text: "one" }],
    audio: AUDIO,
    sentences: SENTENCES,
    answer,
    ...over,
  });
  it("정답만 바뀜 → 고른 답을 새 정답으로 · 발문 · 보기 · 발문 그림이 바뀌었으면 그대로 · 모르면 그대로", () => {
    // 옛 판 정답 3, 학생은 4 → 새 판이 정답을 4 로 고침 → 맞음
    expect(rejudgeFirstAnswer(false, 4, face(3), face(4))).toBe(true);
    // 옛 판에서 맞았던 3 → 새 정답 4 → 틀림
    expect(rejudgeFirstAnswer(true, 3, face(3), face(4))).toBe(false);
    // 정답이 같으면 저장된 판정 그대로
    expect(rejudgeFirstAnswer(false, 4, face(3), face(3))).toBe(false);
    // 발문 · 보기 · 발문 그림이 바뀌었으면 옛 판의 판정 그대로
    expect(
      rejudgeFirstAnswer(false, 4, face(3), face(4, { stemKo: "고친 발문" })),
    ).toBe(false);
    expect(
      rejudgeFirstAnswer(
        false,
        4,
        face(3),
        face(4, { choices: [{ kind: "text", text: "two" }] }),
      ),
    ).toBe(false);
    expect(
      rejudgeFirstAnswer(
        false,
        4,
        face(3),
        face(4, { stemImage: { key: "x" } }),
      ),
    ).toBe(false);
    // 고른 답이 없거나(실전 안 고름) 판을 모르면 그대로
    expect(rejudgeFirstAnswer(false, null, face(3), face(4))).toBe(false);
    expect(rejudgeFirstAnswer(false, 4, undefined, face(4))).toBe(false);
    expect(rejudgeFirstAnswer(false, 4, face(3), undefined)).toBe(false);
  });

  it("B6 — 들은 것이 바뀐 판도 그대로: 음원 자산(= 음원 sha256) · 구간 · 문장 글 · 화자 · 문장 수. 문장의 구간 · 해석만 바뀐 판은 다시 본다", () => {
    for (const [what, over] of [
      [
        "음원 자산",
        {
          audio: { ...AUDIO, assetId: "1c0e4a2b-5d6f-5a7b-8c9d-0e1f2a3b4c5d" },
        },
      ],
      ["음원 시작", { audio: { ...AUDIO, startMs: 19_041 } }],
      ["음원 끝", { audio: { ...AUDIO, endMs: 55_000 } }],
      [
        "문장 글",
        {
          sentences: [
            SENTENCES[0],
            { speaker: "W", en: "Turn right at the bakery." },
          ],
        },
      ],
      [
        "화자",
        { sentences: [SENTENCES[0], { speaker: "M", en: SENTENCES[1]!.en }] },
      ],
      ["문장 수", { sentences: SENTENCES.slice(0, 1) }],
    ] as const) {
      expect(rejudgeFirstAnswer(false, 4, face(3), face(4, over)), what).toBe(
        false,
      );
      expect(rejudgeFirstAnswer(true, 3, face(3), face(4, over)), what).toBe(
        true,
      );
    }
    // 대본의 구간 · 해석은 겉이 아니다 — 같은 음원 안의 맞춤 · 우리 말 고침
    const timed = SENTENCES.map((x, i) => ({
      ...x,
      ko: `${i}번 해석 고침`,
      startMs: 20_000 + i * 3_000,
      endMs: 22_000 + i * 3_000,
    }));
    expect(
      rejudgeFirstAnswer(false, 4, face(3), face(4, { sentences: timed })),
    ).toBe(true);
  });
});

describe("그림이 든 문항의 다시 판정 — 그림 바이트(sha256)까지 같아야 «정답만 고침»(세트 저장소 3차 3F1 · 리드 결정)", () => {
  const AUDIO = {
    assetId: "7e36a1bb-9672-5cb3-93b5-047b309df0bf",
    startMs: 19_040,
    endMs: 55_942,
  };
  const A = "a".repeat(64);
  const B = "b".repeat(64);
  const image = (n: number, sha256?: string) => ({
    key: `2026-2/middle2/q03-choice${n}.png`,
    width: 320,
    height: 200,
    ...(sha256 === undefined ? {} : { sha256 }),
  });
  /** 그림 보기 다섯 — `third` 는 3번 보기 그림의 sha256 */
  const pictured = (
    answer: number,
    third: string | undefined,
    others: string | undefined = A,
  ) => ({
    stemKo: "3번 발문",
    choices: [1, 2, 3, 4, 5].map((n) => ({
      kind: "image",
      image: image(n, n === 3 ? third : others),
    })),
    audio: AUDIO,
    sentences: [{ speaker: "M", en: "Look at the pictures." }],
    answer,
  });
  it("같은 열쇠 · 다른 그림(sha256) · 정답도 바뀜 → 옛 판정 그대로(맞힌 학생이 틀림이 되지 않는다)", () => {
    // 검토 3F1 의 장면 — 1판 정답 3, 2판은 3번 보기 그림 바이트와 정답(4)을 같이 고쳤다
    expect(rejudgeFirstAnswer(true, 3, pictured(3, A), pictured(4, B))).toBe(
      true,
    );
    expect(rejudgeFirstAnswer(false, 4, pictured(3, A), pictured(4, B))).toBe(
      false,
    );
  });
  it("그림 바이트까지 같고 정답만 바뀜 → 지금 정답으로 다시 판정(칸 차례가 달라도 같은 그림)", () => {
    expect(rejudgeFirstAnswer(false, 4, pictured(3, A), pictured(4, A))).toBe(
      true,
    );
    expect(rejudgeFirstAnswer(true, 3, pictured(3, A), pictured(4, A))).toBe(
      false,
    );
    // 그림 자리의 칸 차례는 겉이 아니다(같은 그림을 다른 차례로 적은 판)
    const reordered = pictured(4, A);
    reordered.choices = reordered.choices.map((c) => ({
      kind: c.kind,
      image: Object.fromEntries(
        Object.entries(c.image).reverse(),
      ) as typeof c.image,
    }));
    expect(rejudgeFirstAnswer(false, 4, pictured(3, A), reordered)).toBe(true);
  });
  it("어느 한쪽이라도 그림의 sha256 이 없으면 «바뀜» — 옛 판정 그대로", () => {
    // 양쪽 다 없음(sha256 을 싣기 전의 판) · 옛 판만 없음 · 지금 판만 없음 · 그림 하나만 없음
    for (const [what, before, after] of [
      [
        "둘 다 없음",
        pictured(3, undefined, undefined),
        pictured(4, undefined, undefined),
      ],
      ["옛 판 없음", pictured(3, undefined, undefined), pictured(4, A)],
      ["지금 판 없음", pictured(3, A), pictured(4, undefined, undefined)],
      ["그림 하나 없음", pictured(3, undefined), pictured(4, undefined)],
    ] as const) {
      expect(rejudgeFirstAnswer(false, 4, before, after), what).toBe(false);
      expect(rejudgeFirstAnswer(true, 3, before, after), what).toBe(true);
    }
  });
  it("발문 그림도 같다 — 바이트가 다르거나 sha256 이 없으면 그대로 · 같으면 다시 판정", () => {
    const stem = (answer: number, sha256?: string) => ({
      stemKo: "1번 발문",
      stemImage: {
        key: "2026-2/middle2/q01.png",
        width: 800,
        height: 400,
        ...(sha256 === undefined ? {} : { sha256 }),
      },
      choices: [
        { kind: "text", text: "one" },
        { kind: "text", text: "two" },
      ],
      audio: AUDIO,
      sentences: [{ speaker: "W", en: "Which room is hers?" }],
      answer,
    });
    expect(rejudgeFirstAnswer(false, 2, stem(1, A), stem(2, A))).toBe(true);
    expect(rejudgeFirstAnswer(false, 2, stem(1, A), stem(2, B))).toBe(false);
    expect(rejudgeFirstAnswer(false, 2, stem(1), stem(2, A))).toBe(false);
    expect(rejudgeFirstAnswer(false, 2, stem(1, A), stem(2))).toBe(false);
  });
});
