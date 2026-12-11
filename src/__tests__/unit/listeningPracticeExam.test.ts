// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  advanceExam,
  examGroupOf,
  gradeExam,
  examDeadline,
  examSteps,
  passedItems,
  settleExam,
  startExam,
  type ExamItemShape,
  type ExamState,
} from "@/lib/english/listening/practice/exam";

const T0 = Date.parse("2026-12-10T10:00:00.000Z");
const at = (s: number) => new Date(T0 + s * 1000).toISOString();
const items: ExamItemShape[] = [
  { itemId: "a", type: "reply", answer: 2, choiceCount: 5 },
  { itemId: "b", type: "number", answer: 3, choiceCount: 5 },
  { itemId: "c", type: "gist", answer: 1, choiceCount: 5 },
];
/** 묶음 없는 회차 — 걸음마다 문항 하나(20 · 30 · 25초) */
const solo = [
  { items: [0], durationMs: 20_000 },
  { items: [1], durationMs: 30_000 },
  { items: [2], durationMs: 25_000 },
];
const begin = (t: string) => startExam(items, solo, t);
const ok = (r: ReturnType<typeof advanceExam>): ExamState => {
  if (!r.ok) throw new Error(r.code);
  return r.state;
};
/** 문항을 보이자마자 재생했다(화면이 «재생»을 알린다) */
const played = (s: ExamState, index: number, t: number) =>
  ok(advanceExam(s, { type: "played", index }, at(t)));

describe("실전 모드 — 한 번 듣기 · 10초 · 취소 없음", () => {
  it("음성이 끝나기 전의 «끝났다»는 안 받는다 — 듣기를 건너뛰지 못한다", () => {
    const s = played(begin(at(0)), 0, 0);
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
    let s = played(begin(at(0)), 0, 0);
    s = ok(
      advanceExam(
        s,
        { type: "answer", index: 0, itemId: "a", choice: 2 },
        at(10),
      ),
    );
    s = ok(advanceExam(s, { type: "audioEnded", index: 0 }, at(20)));
    s = ok(advanceExam(s, { type: "next", index: 0 }, at(22)));
    expect(s.current).toBe(1);
    expect(s.steps[1]!.shownAt).toBe(at(22));
  });

  it("답을 고르면 바로 다음 — 음성이 끝나기 전이어도 · 안 고른 채로는 음성 끝 + 10초가 지나야(NOT_YET — 서버도 지킨다)", () => {
    let s = played(begin(at(0)), 0, 0);
    s = ok(
      advanceExam(
        s,
        { type: "answer", index: 0, itemId: "a", choice: 2 },
        at(5),
      ),
    );
    s = ok(advanceExam(s, { type: "next", index: 0 }, at(6)));
    expect(s.current).toBe(1);
    expect(s.entries[0]).toMatchObject({ choice: 2 });
    expect(s.steps[0]).toMatchObject({ audioEndedAt: null });
    s = played(s, 1, 6);
    // 음성 전 · 음성이 끝난 뒤 10초 안 — 답 없이는 못 넘긴다(원장님 Hi-fi «고르기 전에는 단추가 잠겨 10초를 기다린다»)
    expect(advanceExam(s, { type: "next", index: 1 }, at(10))).toMatchObject({
      ok: false,
      code: "NOT_YET",
    });
    s = ok(advanceExam(s, { type: "audioEnded", index: 1 }, at(36)));
    // 마감은 46초 — 재생기 반올림 1초 앞(45초)부터 받는다. 그 전은 남은 ms 와 함께 NOT_YET(검토 2차 F7)
    expect(advanceExam(s, { type: "next", index: 1 }, at(44.9))).toMatchObject({
      ok: false,
      code: "NOT_YET",
      waitMs: 100,
    });
    // 안 고른 채 넘어간 문항은 시간 끝
    const moved = ok(advanceExam(s, { type: "next", index: 1 }, at(45)));
    expect(moved.current).toBe(2);
    expect(moved.entries[1]).toMatchObject({ choice: null, timedOut: true });
  });

  it("안 고른 «다음»의 틈(검토 2차 F7) — 음성 끝 알림이 늦게 닿아도 서버 시각 «재생 + 길이 + 10초»부터 · 위 끝 없음", () => {
    let s = played(begin(at(0)), 0, 0);
    // 화면에서는 20초에 끝났는데 알림이 23초에 닿았다 — 마감은 33초지만 «재생 + 20 + 10 = 30»이 이르다 → 29초부터
    s = ok(advanceExam(s, { type: "audioEnded", index: 0 }, at(23)));
    expect(examDeadline(s)).toBe(Date.parse(at(33)));
    expect(advanceExam(s, { type: "next", index: 0 }, at(28.5))).toMatchObject({
      ok: false,
      code: "NOT_YET",
      waitMs: 500,
    });
    expect(ok(advanceExam(s, { type: "next", index: 0 }, at(29))).current).toBe(
      1,
    );
    // 서버가 시각으로 이미 닫은 걸음의 «다음»(마감 + 여유 2초 뒤)은 거절하지 않고 지금 상태 — 한 번 더 넘기지 않는다
    const late = ok(advanceExam(s, { type: "next", index: 0 }, at(40)));
    expect(late.current).toBe(1);
    expect(late.steps[1]!.shownAt).toBe(at(33));
    expect(late).toEqual(settleExam(s, at(40)));
    // 시각으로 끝난 실전의 마지막 «다음»도 받는다(끝난 상태 그대로 · 시간 끝 표지 그대로)
    const ended = ok(advanceExam(s, { type: "next", index: 2 }, at(1000)));
    // 33 → 33 + 30 + 10 = 73 → 73 + 25 + 10 = 108
    expect(ended).toMatchObject({ finishedAt: at(108), timeUp: true });
    // 다른 사건은 전처럼 — 끝난 실전의 답은 FINISHED · 아직 안 온 걸음의 «다음»은 MOVED_ON
    expect(
      advanceExam(
        s,
        { type: "answer", index: 2, itemId: "c", choice: 1 },
        at(1000),
      ),
    ).toMatchObject({ ok: false, code: "FINISHED" });
    expect(advanceExam(s, { type: "next", index: 1 }, at(1))).toMatchObject({
      ok: false,
      code: "MOVED_ON",
    });
  });

  it("안 고르고 넘긴 문항 · 시간이 끝난 문항은 틀림(빈 답 = 틀림)", () => {
    let s = played(begin(at(0)), 0, 0);
    s = ok(advanceExam(s, { type: "audioEnded", index: 0 }, at(20)));
    // 1번 · 2번은 고르지 않고 시간이 끝난다 · 3번은 맞힌다
    s = settleExam(s, at(30 + 2.5));
    expect(s.current).toBe(1);
    s = settleExam(s, at(30 + 30 + 10 + 3));
    expect(s.current).toBe(2);
    s = played(s, 2, 74);
    s = ok(
      advanceExam(
        s,
        { type: "answer", index: 2, itemId: "c", choice: 1 },
        at(80),
      ),
    );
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
    let s = played(begin(at(0)), 0, 0);
    s = ok(advanceExam(s, { type: "audioEnded", index: 0 }, at(20)));
    // 30초 마감 + 여유 2초 안은 아직 그 문항
    expect(settleExam(s, at(31)).current).toBe(0);
    const later = settleExam(s, at(33));
    expect(later.current).toBe(1);
    expect(later.entries[0]).toMatchObject({ choice: null, timedOut: true });
    // 다음 문항은 앞 문항의 마감(30초)에 나온 것으로 본다
    expect(later.steps[1]!.shownAt).toBe(at(30));
    // 아무것도 안 하면 끝까지: b 는 30+30+10=70, c 는 70+25+10=105
    const end = settleExam(s, at(200));
    expect(end.finishedAt).toBe(at(105));
    expect(
      advanceExam(
        end,
        { type: "answer", index: 2, itemId: "c", choice: 1 },
        at(200),
      ),
    ).toMatchObject({ ok: false, code: "FINISHED" });
  });

  it("재생을 늦춰 문제를 먼저 읽는 시간은 10초까지 — 마감은 «보인 때 + 10초 + 음원 길이 + 10초»를 넘지 않는다", () => {
    const s0 = begin(at(0));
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
    let s = played(begin(at(0)), 0, 0);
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
      s = ok(
        advanceExam(
          s,
          { type: "answer", index, itemId: items[index]!.itemId, choice: 1 },
          at(t + 1),
        ),
      );
      s = ok(advanceExam(s, { type: "next", index }, at(t + 2)));
    }
    expect(s).toMatchObject({ finishedAt: at(6), timeUp: false });
  });

  it("마감 뒤에 온 답은 다음 문항에 안 들어간다 — 화면이 보던 문항이 넘어갔으면 MOVED_ON", () => {
    let s = played(begin(at(0)), 0, 0);
    s = ok(advanceExam(s, { type: "audioEnded", index: 0 }, at(20)));
    // 화면은 아직 1번(index 0)을 보인다. 서버는 32초에 1번을 닫았다.
    // «다음»만은 거절하지 않는다(이미 넘어갔다 — 검토 2차 F7) · 나머지는 MOVED_ON
    expect(ok(advanceExam(s, { type: "next", index: 0 }, at(40))).current).toBe(
      1,
    );
    for (const event of [
      { type: "answer", index: 0, itemId: "a", choice: 3 },
      { type: "audioEnded", index: 0 },
      { type: "played", index: 0 },
    ] as const)
      expect(advanceExam(s, event, at(40)), event.type).toMatchObject({
        ok: false,
        code: "MOVED_ON",
      });
    const moved = settleExam(s, at(40));
    expect(moved.current).toBe(1);
    expect(moved.entries[0]!.choice).toBeNull();
    expect(moved.entries[1]!.choice).toBeNull();
    expect(moved.steps[1]!.audioEndedAt).toBeNull();
    // 새 문항 번호로 보내면 그 문항에 들어간다
    s = ok(
      advanceExam(
        s,
        { type: "answer", index: 1, itemId: "b", choice: 3 },
        at(41),
      ),
    );
    expect(s.entries[1]!.choice).toBe(3);
    // 아직 안 온 문항 번호도 받지 않는다
    expect(
      advanceExam(begin(at(0)), { type: "next", index: 2 }, at(1)),
    ).toMatchObject({ ok: false, code: "MOVED_ON" });
  });

  it("없는 보기는 잘못된 요청 · 취소 사건은 없다", () => {
    const s = begin(at(0));
    expect(
      advanceExam(
        s,
        { type: "answer", index: 0, itemId: "a", choice: 6 },
        at(1),
      ),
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
    let s = played(begin(at(0)), 0, 0);
    s = ok(
      advanceExam(
        s,
        { type: "answer", index: 0, itemId: "a", choice: 2 },
        at(5),
      ),
    );
    s = ok(advanceExam(s, { type: "audioEnded", index: 0 }, at(20)));
    s = ok(advanceExam(s, { type: "next", index: 0 }, at(21)));
    s = ok(
      advanceExam(
        s,
        { type: "answer", index: 1, itemId: "b", choice: 1 },
        at(30),
      ),
    );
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
    let s = begin(at(0));
    expect(
      advanceExam(s, { type: "audioEnded", index: 0 }, at(25)),
    ).toMatchObject({ ok: false, code: "NOT_PLAYED" });
    s = played(s, 0, 3);
    expect(s.steps[0]!.playedAt).toBe(at(3));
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
    s = ok(
      advanceExam(
        s,
        { type: "answer", index: 0, itemId: "a", choice: 2 },
        at(22.5),
      ),
    );
    s = ok(advanceExam(s, { type: "next", index: 0 }, at(23)));
    // 다음 문항은 다시 한 번
    s = played(s, 1, 23);
    expect(s.steps[1]!.playedAt).toBe(at(23));
    expect(advanceExam(s, { type: "played", index: 1 }, at(30))).toMatchObject({
      ok: false,
      code: "ALREADY_PLAYED",
    });
  });
});

describe("한 담화 두 물음 — 실전에서 한 걸음(고2 · 고3 19 · 20 · 원장님 2026-12-11)", () => {
  const A = "00000000-0000-4000-8000-0000000000a1";
  const B = "00000000-0000-4000-8000-0000000000b2";
  const audio = (startMs: number, endMs: number, assetId = A) => ({
    assetId,
    startMs,
    endMs,
  });

  it("묶음은 이웃한 문항의 음원 구간이 똑같을 때만 — 자산 · 시작 · 끝 셋 다 · 묶음 구간은 한 번만 센다", () => {
    expect(
      examSteps({
        items: [
          { audio: audio(0, 20_000) },
          { audio: audio(20_000, 50_000) },
          // 19 · 20 — 같은 구간
          { audio: audio(50_000, 120_000) },
          { audio: audio(50_000, 120_000) },
          // 같은 시작 · 다른 끝은 따로
          { audio: audio(120_000, 140_000) },
          { audio: audio(120_000, 141_000) },
          // 다른 시작 · 같은 끝도 따로(세트 저장소 2차 2S4)
          { audio: audio(121_000, 141_000) },
          // 같은 시각 · 다른 음원은 따로
          { audio: audio(0, 20_000, B) },
          // 같은 구간이어도 이웃이 아니면 따로(앞 문항과 견준다)
          { audio: audio(0, 20_000) },
        ],
      }),
    ).toEqual([
      { items: [0], durationMs: 20_000 },
      { items: [1], durationMs: 30_000 },
      { items: [2, 3], durationMs: 70_000 },
      { items: [4], durationMs: 20_000 },
      { items: [5], durationMs: 21_000 },
      { items: [6], durationMs: 20_000 },
      { items: [7], durationMs: 20_000 },
      { items: [8], durationMs: 20_000 },
    ]);
  });

  /** 18 · 19-20(묶음 · 70초) · 21 — 20번은 보기 셋 */
  const pair: ExamItemShape[] = [
    { itemId: "q18", type: "reply", answer: 1, choiceCount: 5 },
    { itemId: "q19", type: "gist", answer: 2, choiceCount: 5 },
    { itemId: "q20", type: "detail", answer: 3, choiceCount: 3 },
    { itemId: "q21", type: "reply", answer: 4, choiceCount: 5 },
  ];
  const pairSteps = [
    { items: [0], durationMs: 20_000 },
    { items: [1, 2], durationMs: 70_000 },
    { items: [3], durationMs: 20_000 },
  ];
  /** 18번을 고르고 넘겨 묶음 걸음(index 1)을 5초에 연다 */
  const atPair = () => {
    let s = startExam(pair, pairSteps, at(0));
    s = played(s, 0, 0);
    s = ok(
      advanceExam(
        s,
        { type: "answer", index: 0, itemId: "q18", choice: 1 },
        at(4),
      ),
    );
    return ok(advanceExam(s, { type: "next", index: 0 }, at(5)));
  };

  it("담화는 걸음마다 한 번 — 두 번째 재생은 ALREADY_PLAYED · 마감은 묶음 구간 한 번 + 10초", () => {
    let s = atPair();
    expect(s.current).toBe(1);
    expect(s.steps[1]!.shownAt).toBe(at(5));
    s = played(s, 1, 5);
    expect(advanceExam(s, { type: "played", index: 1 }, at(30))).toMatchObject({
      ok: false,
      code: "ALREADY_PLAYED",
    });
    // 5 + 70 + 10 = 85초(물음 둘이라고 두 번 세지 않는다)
    expect(examDeadline(s)).toBe(Date.parse(at(85)));
    expect(
      advanceExam(s, { type: "audioEnded", index: 1 }, at(73.9)),
    ).toMatchObject({ ok: false, code: "TOO_EARLY" });
  });

  it("두 물음에 따로 답한다 — 이 걸음의 문항이 아니면 INVALID · 보기 수는 문항마다", () => {
    let s = played(atPair(), 1, 5);
    for (const itemId of ["q18", "q21", "zz"])
      expect(
        advanceExam(s, { type: "answer", index: 1, itemId, choice: 1 }, at(10)),
        itemId,
      ).toMatchObject({ ok: false, code: "INVALID" });
    // 20번은 보기 셋
    expect(
      advanceExam(
        s,
        { type: "answer", index: 1, itemId: "q20", choice: 4 },
        at(10),
      ),
    ).toMatchObject({ ok: false, code: "INVALID" });
    s = ok(
      advanceExam(
        s,
        { type: "answer", index: 1, itemId: "q20", choice: 3 },
        at(10),
      ),
    );
    s = ok(
      advanceExam(
        s,
        { type: "answer", index: 1, itemId: "q19", choice: 1 },
        at(11),
      ),
    );
    // 고른 답을 바꿀 수 있다 — 그 물음 칸만
    s = ok(
      advanceExam(
        s,
        { type: "answer", index: 1, itemId: "q19", choice: 2 },
        at(12),
      ),
    );
    expect(s.entries.map((e) => e.choice)).toEqual([1, 2, 3, null]);
  });

  it("«다음»은 두 물음을 다 골라야 바로 — 하나만 골랐으면 음성 끝 + 10초까지 NOT_YET", () => {
    let s = played(atPair(), 1, 5);
    s = ok(
      advanceExam(
        s,
        { type: "answer", index: 1, itemId: "q19", choice: 2 },
        at(20),
      ),
    );
    expect(advanceExam(s, { type: "next", index: 1 }, at(21))).toMatchObject({
      ok: false,
      code: "NOT_YET",
    });
    s = ok(advanceExam(s, { type: "audioEnded", index: 1 }, at(75)));
    // 마감 85초 — 1초 앞(84초)부터 받는다
    expect(advanceExam(s, { type: "next", index: 1 }, at(83.9))).toMatchObject({
      ok: false,
      code: "NOT_YET",
    });
    // 마감 — 받고, 안 고른 20번은 시간 끝(틀림) · 고른 19번은 그대로
    const timed = ok(advanceExam(s, { type: "next", index: 1 }, at(84)));
    expect(timed.current).toBe(2);
    expect(timed.entries.slice(1, 3)).toMatchObject([
      { choice: 2, timedOut: false },
      { choice: null, timedOut: true },
    ]);
    // 둘 다 고르면 음성이 끝나기 전이어도 바로
    s = ok(
      advanceExam(
        s,
        { type: "answer", index: 1, itemId: "q20", choice: 3 },
        at(76),
      ),
    );
    const both = ok(advanceExam(s, { type: "next", index: 1 }, at(77)));
    expect(both.current).toBe(2);
    expect(both.steps[2]!.shownAt).toBe(at(77));
  });

  it("시간 끝도 걸음 단위 — 묶음은 함께 닫히고 둘 다 시간 끝 · 채점 · 첫 답 셈은 문항마다", () => {
    const s = played(atPair(), 1, 5);
    // 85초 마감 + 여유 2초
    expect(settleExam(s, at(86.9)).current).toBe(1);
    const closed = settleExam(s, at(87.1));
    expect(closed.current).toBe(2);
    expect(closed.steps[2]!.shownAt).toBe(at(85));
    expect(closed.entries.slice(1, 3)).toMatchObject([
      { choice: null, timedOut: true },
      { choice: null, timedOut: true },
    ]);
    // 지난 걸음의 물음만 «답이 정해짐» — 묶음은 둘 다 함께
    expect([...passedItems(s)]).toEqual([0]);
    expect([...passedItems(closed)].sort()).toEqual([0, 1, 2]);
    // 끝까지 — 21번 마감 85 + 20 + 10 = 115
    const end = settleExam(s, at(500));
    expect(end).toMatchObject({ finishedAt: at(115), timeUp: true });
    expect([...passedItems(end)].sort()).toEqual([0, 1, 2, 3]);
    const g = gradeExam(end);
    expect(g).toMatchObject({ total: 4, correct: 1, unanswered: 3 });
    expect(g.items.map((i) => [i.itemId, i.correct])).toEqual([
      ["q18", true],
      ["q19", false],
      ["q20", false],
      ["q21", false],
    ]);
  });
});
