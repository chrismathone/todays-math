// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  advanceItem,
  itemRecord,
  startItem,
  type ItemFlowPolicy,
  type ItemFlowState,
  type ItemFlowEvent,
} from "@/lib/english/listening/practice/flow";

const policy = (over: Partial<ItemFlowPolicy> = {}): ItemFlowPolicy => ({
  dictationScope: "all",
  dictationForm: "basic",
  passMark: 70,
  retryBelowPass: false,
  ...over,
});
const T0 = "2026-12-10T10:00:00.000Z";
const at = (s: number) => new Date(Date.parse(T0) + s * 1000).toISOString();
// 음원 20초 · 문장 1 ~ 1.5초 — 아래 시험의 시각(듣기 30초 · 문장 1초 간격)이 모두 음원보다 늦다
const SHAPE = {
  sentenceCount: 3,
  choiceCount: 5,
  answer: 2,
  audioMs: 20_000,
  sentenceMs: [1_000, 1_500, 1_000],
};
const start = (p = policy()) => startItem(SHAPE, p, T0);

function run(state: ItemFlowState, events: [ItemFlowEvent, number][]) {
  for (const [event, s] of events) {
    const next = advanceItem(state, event, at(s));
    if (!next.ok) throw new Error(`${event.type}: ${next.code}`);
    state = next.state;
  }
  return state;
}
const hearAll = (s: number): [ItemFlowEvent, number][] => [
  [{ type: "heard", sentence: 0 }, s],
  [{ type: "heard", sentence: 1 }, s + 1],
  [{ type: "heard", sentence: 2 }, s + 2],
];

describe("한 문항의 흐름 — 서버가 차례를 지킨다", () => {
  it("듣기 → 문제 → 맞으면 받아쓰기 → 끝", () => {
    let s = run(start(), [
      [{ type: "listened" }, 30],
      [{ type: "answer", choice: 2 }, 40],
    ]);
    expect(s.phase).toBe("dictation");
    expect(s.firstTryCorrect).toBe(true);
    s = run(s, [[{ type: "dictated", form: "basic", score: 80 }, 90]]);
    expect(s.phase).toBe("done");
    expect(itemRecord(s)).toMatchObject({
      firstTryCorrect: true,
      wrongCount: 0,
      sentencePlays: 0,
      translationUsed: false,
      dictationForm: "basic",
      dictationScore: 80,
      dictationPassed: true,
      dictationFirstScore: 80,
      dictationFirstPassed: true,
      heardCounts: [0, 0, 0],
      elapsedMs: 90_000,
    });
  });

  it("건너뛰기는 거절 — 듣기 전에 답 · 문제에서 받아쓰기 · 끝난 뒤 다시 답", () => {
    const s = start();
    expect(advanceItem(s, { type: "answer", choice: 2 }, at(1))).toMatchObject({
      ok: false,
      code: "OUT_OF_ORDER",
    });
    const q = run(s, [[{ type: "listened" }, 30]]);
    expect(
      advanceItem(q, { type: "dictated", form: "basic", score: 100 }, at(31)),
    ).toMatchObject({ ok: false, code: "OUT_OF_ORDER" });
    expect(advanceItem(q, { type: "retry" }, at(31))).toMatchObject({
      ok: false,
      code: "OUT_OF_ORDER",
    });
    const done = run(start(policy({ dictationScope: "none" })), [
      [{ type: "listened" }, 30],
      [{ type: "answer", choice: 2 }, 40],
    ]);
    expect(done.phase).toBe("done");
    expect(
      advanceItem(done, { type: "answer", choice: 2 }, at(50)),
    ).toMatchObject({ ok: false, code: "OUT_OF_ORDER" });
  });

  it("없는 보기 · 없는 문장은 잘못된 요청", () => {
    const q = run(start(), [[{ type: "listened" }, 30]]);
    expect(advanceItem(q, { type: "answer", choice: 6 }, at(31))).toMatchObject(
      { ok: false, code: "INVALID" },
    );
    const p = run(q, [[{ type: "answer", choice: 1 }, 32]]);
    expect(
      advanceItem(p, { type: "heard", sentence: 3 }, at(33)),
    ).toMatchObject({ ok: false, code: "INVALID" });
  });

  it("틀리면 문장별 다시 듣기 — 모든 문장을 다 들어야 문제로 돌아간다", () => {
    let s = run(start(), [
      [{ type: "listened" }, 30],
      [{ type: "answer", choice: 1 }, 40],
    ]);
    expect(s.phase).toBe("practice");
    expect(s.practice).toMatchObject({ round: 1, heard: [] });
    s = run(s, [
      [{ type: "heard", sentence: 0 }, 41],
      [{ type: "heard", sentence: 0 }, 42],
      [{ type: "heard", sentence: 2 }, 43],
    ]);
    expect(advanceItem(s, { type: "retry" }, at(44))).toMatchObject({
      ok: false,
      code: "NOT_ALL_HEARD",
    });
    s = run(s, [
      [{ type: "heard", sentence: 1 }, 45],
      [{ type: "retry" }, 46],
    ]);
    expect(s.phase).toBe("question");
    expect(s.sentencePlays).toBe(4);
    // 문장마다 다시 들은 횟수 — 리포트의 «가장 많이 다시 들은 문장»
    expect(s.heardCounts).toEqual([2, 1, 1]);
    expect(itemRecord(s).heardCounts).toEqual([2, 1, 1]);
  });

  it("«듣기 끝» · «들음»은 음원이 실제로 끝날 만큼 지나야 받는다 — 재생기 반올림 1초까지", () => {
    const slow = startItem(
      { ...SHAPE, audioMs: 30_000, sentenceMs: [4_000, 6_000, 3_000] },
      policy(),
      T0,
    );
    expect(advanceItem(slow, { type: "listened" }, at(28.9))).toMatchObject({
      ok: false,
      code: "TOO_EARLY",
    });
    let s = run(slow, [
      [{ type: "listened" }, 29],
      [{ type: "answer", choice: 1 }, 40],
    ]);
    // 4초 문장을 1초 만에 «들었다»는 안 받는다 — 들은 횟수도 안 는다
    const early = advanceItem(s, { type: "heard", sentence: 0 }, at(41));
    expect(early).toMatchObject({ ok: false, code: "TOO_EARLY" });
    s = run(s, [[{ type: "heard", sentence: 0 }, 43]]);
    // 다음 문장은 앞 문장을 들은 때부터 센다(43 + 6 − 1 = 48)
    expect(
      advanceItem(s, { type: "heard", sentence: 1 }, at(47.9)),
    ).toMatchObject({ ok: false, code: "TOO_EARLY" });
    s = run(s, [
      [{ type: "heard", sentence: 1 }, 48],
      [{ type: "heard", sentence: 2 }, 50],
      [{ type: "retry" }, 50],
    ]);
    expect(s.phase).toBe("question");
    expect(s.sentencePlays).toBe(3);
    // 두 번째로 틀리면 다시 그때부터 센다
    s = run(s, [[{ type: "answer", choice: 3 }, 60]]);
    expect(
      advanceItem(s, { type: "heard", sentence: 2 }, at(61.9)),
    ).toMatchObject({ ok: false, code: "TOO_EARLY" });
    expect(advanceItem(s, { type: "heard", sentence: 2 }, at(62)).ok).toBe(
      true,
    );
  });

  it("첫 다시 듣기는 영문만 — 두 번째로 틀려야 해석을 켤 수 있다", () => {
    let s = run(start(), [
      [{ type: "listened" }, 30],
      [{ type: "answer", choice: 1 }, 40],
    ]);
    expect(
      advanceItem(s, { type: "translation", on: true }, at(41)),
    ).toMatchObject({ ok: false, code: "TRANSLATION_LOCKED" });
    s = run(s, [
      ...hearAll(41),
      [{ type: "retry" }, 45],
      [{ type: "answer", choice: 3 }, 50],
    ]);
    expect(s.practice).toMatchObject({
      round: 2,
      heard: [],
      translationOn: false,
    });
    s = run(s, [[{ type: "translation", on: true }, 51]]);
    expect(s.practice?.translationOn).toBe(true);
    expect(s.translationUsed).toBe(true);
  });

  it("맞힐 때까지 되풀이 — 틀린 횟수 · 처음에 못 맞힘 · 고른 답의 차례가 남는다", () => {
    const s = run(start(policy({ dictationScope: "none" })), [
      [{ type: "listened" }, 30],
      [{ type: "answer", choice: 1 }, 40],
      ...hearAll(41),
      [{ type: "retry" }, 45],
      [{ type: "answer", choice: 4 }, 50],
      ...hearAll(51),
      [{ type: "retry" }, 55],
      [{ type: "answer", choice: 2 }, 60],
    ]);
    expect(s.phase).toBe("done");
    expect(s.answers).toEqual([1, 4, 2]);
    expect(itemRecord(s)).toMatchObject({
      firstTryCorrect: false,
      wrongCount: 2,
      sentencePlays: 6,
      dictationForm: null,
      dictationScore: null,
    });
  });

  it("받아쓰기 범위 «틀린 것만» — 한 번에 맞히면 받아쓰기 없이 끝", () => {
    const once = run(start(policy({ dictationScope: "wrongOnly" })), [
      [{ type: "listened" }, 30],
      [{ type: "answer", choice: 2 }, 40],
    ]);
    expect(once.phase).toBe("done");
    const wrong = run(start(policy({ dictationScope: "wrongOnly" })), [
      [{ type: "listened" }, 30],
      [{ type: "answer", choice: 5 }, 40],
      ...hearAll(41),
      [{ type: "retry" }, 45],
      [{ type: "answer", choice: 2 }, 50],
    ]);
    expect(wrong.phase).toBe("dictation");
  });

  it("받아쓰기 형은 판을 열 때 정해진다 — 숙제는 교사가 · 혼자 연습은 학생이 회차를 시작할 때. 고르는 사건은 없다", () => {
    const fixed = run(start(policy({ dictationForm: "advanced" })), [
      [{ type: "listened" }, 30],
      [{ type: "answer", choice: 2 }, 40],
    ]);
    expect(fixed.phase).toBe("dictation");
    expect(fixed.dictation.form).toBe("advanced");
    expect(
      advanceItem(
        fixed,
        { type: "chooseDictation", form: "basic" } as never,
        at(41),
      ),
    ).toMatchObject({ ok: false, code: "INVALID" });
    expect(
      advanceItem(
        fixed,
        { type: "dictated", form: "basic", score: 100 },
        at(41),
      ),
    ).toMatchObject({ ok: false, code: "INVALID" });
  });

  it("실전에서 틀린 문항을 잇는 판 — 다시 듣기부터(학생 Hi-fi 최종 17) · 실전의 틀림이 «첫 번째 틀림»이라 연습에서 한 번 더 틀리면 해석", () => {
    const carried = startItem(SHAPE, policy(), T0, { examId: "e1" });
    // 17 · «4번 · 다시 듣기 · 1 / 8» — 첫 화면이 다시 듣기 첫 라운드 · 아무 문장도 안 들음 · 해석 꺼짐
    expect(carried).toMatchObject({
      phase: "practice",
      wrongCount: 1,
      firstTryCorrect: false,
      fromExam: "e1",
      practice: { round: 1, heard: [], translationOn: false, since: T0 },
    });
    // 듣기 단계는 건너뛴다 — 실전에서 이미 들었다
    expect(advanceItem(carried, { type: "listened" }, at(30))).toMatchObject({
      ok: false,
      code: "OUT_OF_ORDER",
    });
    // 첫 라운드는 영문만 · 다 들어야 문제로
    expect(
      advanceItem(carried, { type: "translation", on: true }, at(1)),
    ).toMatchObject({ ok: false, code: "TRANSLATION_LOCKED" });
    expect(advanceItem(carried, { type: "retry" }, at(1))).toMatchObject({
      ok: false,
      code: "NOT_ALL_HEARD",
    });
    // 첫 문장도 그 길이만큼 들어야(시작 때부터 센다)
    expect(
      advanceItem(carried, { type: "heard", sentence: 0 }, at(-0.1)),
    ).toMatchObject({ ok: false, code: "TOO_EARLY" });
    let s = run(carried, [...hearAll(2), [{ type: "retry" }, 5]]);
    expect(s.phase).toBe("question");
    // 연습에서 또 틀리면 두 번째 라운드 — 해석을 켤 수 있다
    s = run(s, [
      [{ type: "answer", choice: 1 }, 10],
      [{ type: "translation", on: true }, 11],
    ]);
    expect(s.practice).toMatchObject({ round: 2, translationOn: true });
    // 잇지 않은 판은 첫 틀림에 해석이 잠겨 있다
    const plain = run(start(), [
      [{ type: "listened" }, 30],
      [{ type: "answer", choice: 1 }, 40],
    ]);
    expect(
      advanceItem(plain, { type: "translation", on: true }, at(41)),
    ).toMatchObject({ ok: false, code: "TRANSLATION_LOCKED" });
    // 다시 듣기 뒤 바로 맞혀도 «한 번에»가 아니다 — 처음 고른 답은 실전의 것(F6 은 원장님 답 대기 — 지금 셈 그대로)
    const right = run(startItem(SHAPE, policy(), T0, { examId: "e1" }), [
      ...hearAll(2),
      [{ type: "retry" }, 5],
      [{ type: "answer", choice: 2 }, 10],
    ]);
    expect(right.phase).toBe("dictation");
    expect(itemRecord(right)).toMatchObject({
      firstTryCorrect: false,
      wrongCount: 1,
      sentencePlays: 3,
    });
  });

  it("합격선 미달이면 다시 — «미달이면 다시»가 켜졌을 때만", () => {
    const base = (p: ItemFlowPolicy) =>
      run(start(p), [
        [{ type: "listened" }, 30],
        [{ type: "answer", choice: 2 }, 40],
        [{ type: "dictated", form: "basic", score: 50 }, 60],
      ]);
    // 넘김(혼자 연습의 기본) — 끝나고 기록에 «미달»
    const below = base(policy());
    expect(below.phase).toBe("done");
    expect(itemRecord(below)).toMatchObject({
      dictationScore: 50,
      dictationPassed: false,
      dictationFirstPassed: false,
    });
    const again = base(policy({ retryBelowPass: true }));
    expect(again.phase).toBe("dictation");
    expect(again.dictation.form).toBe("basic");
    const passed = run(again, [
      [{ type: "dictated", form: "basic", score: 90 }, 90],
    ]);
    expect(passed.phase).toBe("done");
    // 처음 점수는 따로 남는다 — 검사표의 «첫 번에 합격» · 평균은 이것으로 센다
    expect(itemRecord(passed)).toMatchObject({
      dictationScore: 90,
      dictationPassed: true,
      dictationFirstScore: 50,
      dictationFirstPassed: false,
      dictationAttempts: 2,
    });
  });
});
