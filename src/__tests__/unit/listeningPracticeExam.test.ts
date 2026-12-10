// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  advanceExam,
  examBand,
  examGroupOf,
  gradeExam,
  settleExam,
  startExam,
  type ExamItemShape,
  type ExamState,
} from "@/lib/english/listening/practice/exam";

const T0 = Date.parse("2026-12-10T10:00:00.000Z");
const at = (s: number) => new Date(T0 + s * 1000).toISOString();
const items: ExamItemShape[] = [
  { itemId: "a", type: "reply", answer: 2, choiceCount: 5, durationMs: 20_000 },
  {
    itemId: "b",
    type: "number",
    answer: 3,
    choiceCount: 5,
    durationMs: 30_000,
  },
  { itemId: "c", type: "gist", answer: 1, choiceCount: 5, durationMs: 25_000 },
];
const ok = (r: ReturnType<typeof advanceExam>): ExamState => {
  if (!r.ok) throw new Error(r.code);
  return r.state;
};

describe("실전 모드 — 한 번 듣기 · 10초 · 취소 없음", () => {
  it("음성이 끝나기 전의 «끝났다»는 안 받는다 — 듣기를 건너뛰지 못한다", () => {
    const s = startExam(items, at(0));
    expect(advanceExam(s, { type: "audioEnded" }, at(5))).toMatchObject({
      ok: false,
      code: "TOO_EARLY",
    });
    expect(advanceExam(s, { type: "next" }, at(5))).toMatchObject({
      ok: false,
      code: "OUT_OF_ORDER",
    });
    // 재생기 반올림 1초까지는 받는다
    expect(advanceExam(s, { type: "audioEnded" }, at(19.5)).ok).toBe(true);
  });

  it("고르고 다음 — 다음 문항은 그때 나온다", () => {
    let s = startExam(items, at(0));
    s = ok(advanceExam(s, { type: "answer", choice: 2 }, at(10)));
    s = ok(advanceExam(s, { type: "audioEnded" }, at(20)));
    s = ok(advanceExam(s, { type: "next" }, at(22)));
    expect(s.current).toBe(1);
    expect(s.entries[1]!.shownAt).toBe(at(22));
  });

  it("음성 끝나고 10초면 저절로 다음 — 창을 닫아도 서버가 시각으로 닫는다", () => {
    let s = startExam(items, at(0));
    s = ok(advanceExam(s, { type: "audioEnded" }, at(20)));
    // 30초 마감 + 여유 2초 안은 아직 그 문항
    expect(settleExam(s, at(31)).current).toBe(0);
    const later = settleExam(s, at(33));
    expect(later.current).toBe(1);
    expect(later.entries[0]).toMatchObject({ choice: null, timedOut: true });
    // 다음 문항은 앞 문항의 마감(30초)에 나온 것으로 본다
    expect(later.entries[1]!.shownAt).toBe(at(30));
    // 아무것도 안 하면 끝까지: b 는 30+30+10=70, c 는 70+25+10=105
    const end = settleExam(s, at(200));
    expect(end.finishedAt).toBe(at(105));
    expect(
      advanceExam(end, { type: "answer", choice: 1 }, at(200)),
    ).toMatchObject({ ok: false, code: "FINISHED" });
  });

  it("마감 뒤의 답은 그 문항이 아니라 다음 문항에 간다", () => {
    let s = startExam(items, at(0));
    s = ok(advanceExam(s, { type: "audioEnded" }, at(20)));
    s = ok(advanceExam(s, { type: "answer", choice: 3 }, at(40)));
    expect(s.current).toBe(1);
    expect(s.entries[0]!.choice).toBeNull();
    expect(s.entries[1]!.choice).toBe(3);
  });

  it("없는 보기는 잘못된 요청 · 취소 사건은 없다", () => {
    const s = startExam(items, at(0));
    expect(advanceExam(s, { type: "answer", choice: 6 }, at(1))).toMatchObject({
      ok: false,
      code: "INVALID",
    });
    expect(advanceExam(s, { type: "cancel" } as never, at(1))).toMatchObject({
      ok: false,
      code: "INVALID",
    });
  });

  it("채점 — 유형별 · 묶음별 맞힌 수 · 100점 환산 · 띠", () => {
    let s = startExam(items, at(0));
    s = ok(advanceExam(s, { type: "answer", choice: 2 }, at(5)));
    s = ok(advanceExam(s, { type: "audioEnded" }, at(20)));
    s = ok(advanceExam(s, { type: "next" }, at(21)));
    s = ok(advanceExam(s, { type: "answer", choice: 1 }, at(30)));
    s = settleExam(s, at(500));
    const g = gradeExam(s);
    expect(g).toMatchObject({
      total: 3,
      correct: 1,
      unanswered: 1,
      score: 33,
      band: "band5",
    });
    expect(g.byType).toEqual({
      reply: { total: 1, correct: 1 },
      number: { total: 1, correct: 0 },
      gist: { total: 1, correct: 0 },
    });
    expect(g.byGroup).toEqual({
      response: { total: 1, correct: 1 },
      visual: { total: 1, correct: 0 },
      main: { total: 1, correct: 0 },
    });
  });

  it("묶음 · 띠의 경계", () => {
    expect(examGroupOf("relationship")).toBe("context");
    expect(examGroupOf("unknown")).toBe("other");
    expect([100, 90, 89, 75, 60, 40, 39, 0].map((v) => examBand(v))).toEqual([
      "band1",
      "band1",
      "band2",
      "band2",
      "band3",
      "band4",
      "band5",
      "band5",
    ]);
  });
});
