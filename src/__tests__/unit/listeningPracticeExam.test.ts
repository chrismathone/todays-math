// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  advanceExam,
  examGroupOf,
  gradeExam,
  examDeadline,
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
/** 문항을 보이자마자 재생했다(화면이 «재생»을 알린다) */
const played = (s: ExamState, index: number, t: number) =>
  ok(advanceExam(s, { type: "played", index }, at(t)));

describe("실전 모드 — 한 번 듣기 · 10초 · 취소 없음", () => {
  it("음성이 끝나기 전의 «끝났다»는 안 받는다 — 듣기를 건너뛰지 못한다", () => {
    const s = played(startExam(items, at(0)), 0, 0);
    expect(
      advanceExam(s, { type: "audioEnded", index: 0 }, at(5)),
    ).toMatchObject({
      ok: false,
      code: "TOO_EARLY",
    });
    expect(advanceExam(s, { type: "next", index: 0 }, at(5))).toMatchObject({
      ok: false,
      code: "NOT_YET",
    });
    // 재생기 반올림 1초까지는 받는다
    expect(advanceExam(s, { type: "audioEnded", index: 0 }, at(19.5)).ok).toBe(
      true,
    );
  });

  it("고르고 다음 — 다음 문항은 그때 나온다", () => {
    let s = played(startExam(items, at(0)), 0, 0);
    s = ok(advanceExam(s, { type: "answer", index: 0, choice: 2 }, at(10)));
    s = ok(advanceExam(s, { type: "audioEnded", index: 0 }, at(20)));
    s = ok(advanceExam(s, { type: "next", index: 0 }, at(22)));
    expect(s.current).toBe(1);
    expect(s.entries[1]!.shownAt).toBe(at(22));
  });

  it("답을 고르면 바로 다음 — 음성이 끝나기 전이어도 · 안 고른 채로는 음성 끝 + 10초가 지나야(NOT_YET — 서버도 지킨다)", () => {
    let s = played(startExam(items, at(0)), 0, 0);
    s = ok(advanceExam(s, { type: "answer", index: 0, choice: 2 }, at(5)));
    s = ok(advanceExam(s, { type: "next", index: 0 }, at(6)));
    expect(s.current).toBe(1);
    expect(s.entries[0]).toMatchObject({ choice: 2, audioEndedAt: null });
    s = played(s, 1, 6);
    // 음성 전 · 음성이 끝난 뒤 10초 안 — 답 없이는 못 넘긴다(원장님 Hi-fi «고르기 전에는 단추가 잠겨 10초를 기다린다»)
    expect(advanceExam(s, { type: "next", index: 1 }, at(10))).toMatchObject({
      ok: false,
      code: "NOT_YET",
    });
    s = ok(advanceExam(s, { type: "audioEnded", index: 1 }, at(36)));
    expect(advanceExam(s, { type: "next", index: 1 }, at(45.9))).toMatchObject({
      ok: false,
      code: "NOT_YET",
    });
    // 10초가 차면(망 여유 2초 안) 받는다 — 안 고른 채 넘어간 문항은 시간 끝
    const moved = ok(advanceExam(s, { type: "next", index: 1 }, at(46.5)));
    expect(moved.current).toBe(2);
    expect(moved.entries[1]).toMatchObject({ choice: null, timedOut: true });
  });

  it("안 고르고 넘긴 문항 · 시간이 끝난 문항은 틀림(빈 답 = 틀림)", () => {
    let s = played(startExam(items, at(0)), 0, 0);
    s = ok(advanceExam(s, { type: "audioEnded", index: 0 }, at(20)));
    // 1번 · 2번은 고르지 않고 시간이 끝난다 · 3번은 맞힌다
    s = settleExam(s, at(30 + 2.5));
    expect(s.current).toBe(1);
    s = settleExam(s, at(30 + 30 + 10 + 3));
    expect(s.current).toBe(2);
    s = played(s, 2, 74);
    s = ok(advanceExam(s, { type: "answer", index: 2, choice: 1 }, at(80)));
    s = ok(advanceExam(s, { type: "next", index: 2 }, at(81)));
    const g = gradeExam(s);
    expect(g.items.map((i) => [i.itemId, i.choice, i.correct])).toEqual([
      ["a", null, false],
      ["b", null, false],
      ["c", 1, true],
    ]);
    expect(g).toMatchObject({ correct: 1, unanswered: 2, score: 33 });
  });

  it("음성 끝나고 10초면 저절로 다음 — 창을 닫아도 서버가 시각으로 닫는다", () => {
    let s = played(startExam(items, at(0)), 0, 0);
    s = ok(advanceExam(s, { type: "audioEnded", index: 0 }, at(20)));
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
      advanceExam(end, { type: "answer", index: 2, choice: 1 }, at(200)),
    ).toMatchObject({ ok: false, code: "FINISHED" });
  });

  it("재생을 늦춰 문제를 먼저 읽는 시간은 10초까지 — 마감은 «보인 때 + 10초 + 음원 길이 + 10초»를 넘지 않는다", () => {
    const s0 = startExam(items, at(0));
    // 보이자마자(5초 안) 재생하면 그대로 — 재생 + 20초 + 10초
    expect(examDeadline(played(s0, 0, 5))).toBe(Date.parse(at(35)));
    // 15초 늦게 재생 — 마감은 보인 때 + 10 + 20 + 10 = 40초(재생 + 길이 + 10 = 45초가 아니다)
    let late = played(s0, 0, 15);
    expect(examDeadline(late)).toBe(Date.parse(at(40)));
    late = ok(advanceExam(late, { type: "audioEnded", index: 0 }, at(35)));
    expect(examDeadline(late)).toBe(Date.parse(at(40)));
    // 재생하지 않으면 보인 때 + 길이 + 10초
    expect(examDeadline(s0)).toBe(Date.parse(at(30)));
  });

  it("시간으로 끝난 실전에는 «시간 끝» 표지 — 마지막 문항을 «다음»으로 끝내면 없다", () => {
    let s = played(startExam(items, at(0)), 0, 0);
    expect(settleExam(s, at(1000))).toMatchObject({
      finishedAt: at(105),
      timeUp: true,
    });
    for (const [index, t] of [
      [0, 0],
      [1, 2],
      [2, 4],
    ] as const) {
      if (index) s = played(s, index, t);
      s = ok(advanceExam(s, { type: "answer", index, choice: 1 }, at(t + 1)));
      s = ok(advanceExam(s, { type: "next", index }, at(t + 2)));
    }
    expect(s).toMatchObject({ finishedAt: at(6), timeUp: false });
  });

  it("마감 뒤에 온 답은 다음 문항에 안 들어간다 — 화면이 보던 문항이 넘어갔으면 MOVED_ON", () => {
    let s = played(startExam(items, at(0)), 0, 0);
    s = ok(advanceExam(s, { type: "audioEnded", index: 0 }, at(20)));
    // 화면은 아직 1번(index 0)을 보인다. 서버는 32초에 1번을 닫았다.
    for (const event of [
      { type: "answer", index: 0, choice: 3 },
      { type: "audioEnded", index: 0 },
      { type: "played", index: 0 },
      { type: "next", index: 0 },
    ] as const)
      expect(advanceExam(s, event, at(40)), event.type).toMatchObject({
        ok: false,
        code: "MOVED_ON",
      });
    const moved = settleExam(s, at(40));
    expect(moved.current).toBe(1);
    expect(moved.entries[0]!.choice).toBeNull();
    expect(moved.entries[1]!.choice).toBeNull();
    expect(moved.entries[1]!.audioEndedAt).toBeNull();
    // 새 문항 번호로 보내면 그 문항에 들어간다
    s = ok(advanceExam(s, { type: "answer", index: 1, choice: 3 }, at(41)));
    expect(s.entries[1]!.choice).toBe(3);
    // 아직 안 온 문항 번호도 받지 않는다
    expect(
      advanceExam(startExam(items, at(0)), { type: "next", index: 2 }, at(1)),
    ).toMatchObject({ ok: false, code: "MOVED_ON" });
  });

  it("없는 보기는 잘못된 요청 · 취소 사건은 없다", () => {
    const s = startExam(items, at(0));
    expect(
      advanceExam(s, { type: "answer", index: 0, choice: 6 }, at(1)),
    ).toMatchObject({
      ok: false,
      code: "INVALID",
    });
    expect(
      advanceExam(s, { type: "cancel", index: 0 } as never, at(1)),
    ).toMatchObject({
      ok: false,
      code: "INVALID",
    });
  });

  it("채점 — 유형별 · 묶음별 맞힌 수 · 100점 환산 · 등급 이름은 붙이지 않는다", () => {
    let s = played(startExam(items, at(0)), 0, 0);
    s = ok(advanceExam(s, { type: "answer", index: 0, choice: 2 }, at(5)));
    s = ok(advanceExam(s, { type: "audioEnded", index: 0 }, at(20)));
    s = ok(advanceExam(s, { type: "next", index: 0 }, at(21)));
    s = ok(advanceExam(s, { type: "answer", index: 1, choice: 1 }, at(30)));
    s = settleExam(s, at(500));
    const g = gradeExam(s);
    expect(g).toMatchObject({
      total: 3,
      correct: 1,
      unanswered: 1,
      score: 33,
    });
    // 원장님 2026-12-11 — 실전 점수에 등급 · 학년 이름을 붙이지 않는다(점수만)
    expect(g).not.toHaveProperty("band");
    expect(Object.keys(g).sort()).toEqual([
      "byGroup",
      "byType",
      "correct",
      "items",
      "score",
      "total",
      "unanswered",
    ]);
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

  it("묶음", () => {
    expect(examGroupOf("relationship")).toBe("context");
    expect(examGroupOf("unknown")).toBe("other");
  });

  it("문항마다 한 번 듣기 — 두 번째 재생은 ALREADY_PLAYED · 재생 전 «음성 끝»은 NOT_PLAYED · 시각은 재생부터 센다", () => {
    let s = startExam(items, at(0));
    expect(
      advanceExam(s, { type: "audioEnded", index: 0 }, at(25)),
    ).toMatchObject({ ok: false, code: "NOT_PLAYED" });
    s = played(s, 0, 3);
    expect(s.entries[0]!.playedAt).toBe(at(3));
    expect(advanceExam(s, { type: "played", index: 0 }, at(4))).toMatchObject({
      ok: false,
      code: "ALREADY_PLAYED",
    });
    // 음성 끝은 재생 + 길이 − 1초부터(3 + 20 − 1 = 22)
    expect(
      advanceExam(s, { type: "audioEnded", index: 0 }, at(21.9)),
    ).toMatchObject({ ok: false, code: "TOO_EARLY" });
    // 끝을 안 알려도 마감은 재생 + 길이 + 10초(33), 여유 2초까지는 그 문항
    expect(settleExam(s, at(34.9)).current).toBe(0);
    expect(settleExam(s, at(35.1)).current).toBe(1);
    s = ok(advanceExam(s, { type: "audioEnded", index: 0 }, at(22)));
    s = ok(advanceExam(s, { type: "answer", index: 0, choice: 2 }, at(22.5)));
    s = ok(advanceExam(s, { type: "next", index: 0 }, at(23)));
    // 다음 문항은 다시 한 번
    s = played(s, 1, 23);
    expect(s.entries[1]!.playedAt).toBe(at(23));
    expect(advanceExam(s, { type: "played", index: 1 }, at(30))).toMatchObject({
      ok: false,
      code: "ALREADY_PLAYED",
    });
  });
});
