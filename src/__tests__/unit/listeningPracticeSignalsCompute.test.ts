// @vitest-environment node
/**
 * 듣기평가 연습 신호의 계산(D-166 · listen-signals) — 손으로 지은 사건 열로 값이 맞는지 잰다.
 * 첫 반응(음수 따로) · 답 바꿈 · 확인까지 · 다시 듣기 머문 시간 · 받아쓰기 첫 키 · 틀린 글자(무엇을 무엇으로) · 지움 · 다시 재생 ·
 * 머뭇거림 문턱(초과) · 낱말 묶기 · 속도(뺀 값 · 넣은 값) · 화면 이탈 빼기 · 실전 묶음 차례 · 취약 낱말(학생 · 반) · 취약 유형.
 * 🔴 답 · 맞음은 서버 판 상태(`state`)에서 온다 — 시험은 판 상태를 같이 준다(검토 F1 ~ F3 · 검토 반영 시험은
 * `listeningPracticeSignalsReview.test.ts`).
 */
import { describe, expect, it } from "vitest";
import { HESITATION_MS } from "@/lib/english/listening/practice/signals/constants";
import { examSignals } from "@/lib/english/listening/practice/signals/examSignals";
import { runSignals } from "@/lib/english/listening/practice/signals/runSignals";
import {
  classWeakWordRanking,
  studentSignalSummary,
  weakTypes,
  weakWordRanking,
  wordPriority,
} from "@/lib/english/listening/practice/signals/summary";
import {
  medianOf,
  sessionsOf,
} from "@/lib/english/listening/practice/signals/timeline";
import type { DictationWordSignal } from "@/lib/english/listening/practice/signals/dictationSignals";
import {
  dictationWordMap,
  wordsOfSheet,
} from "@/lib/english/listening/practice/signals/words";
import { buildDictation } from "@/lib/english/listening/practice/dictation";
import {
  itemContext,
  keys,
  nextUuid,
  screen,
} from "../helpers/listeningPracticeSignals";

const ITEM = itemContext(1, "reply", 2);
type RunInput = Parameters<typeof runSignals>[0];
/** 판 상태 — 고른 답(차례대로) · 판을 연 때의 정답 */
const state = (
  answers: number[] = [],
  key = ITEM.answer,
): RunInput["state"] => ({ answers, key, carried: false });
const run = (rows: RunInput["rows"], extra: Partial<RunInput> = {}) =>
  runSignals({
    runId: nextUuid(),
    itemId: ITEM.itemId,
    finished: true,
    dictationForm: "advanced",
    item: ITEM,
    state: state(),
    rows,
    ...extra,
  });

describe("답 — 첫 반응 · 고른 차례 · 바꾼 횟수 · 확인까지", () => {
  it("소리 끝 → 첫 고름 · 바꾼 횟수 둘 · 마지막 고름 → 확인 · 답 · 맞음은 판 상태로", () => {
    const sc = screen();
    const r = run(
      [
        sc.packet("page", 0, [
          { type: "open", t: 0, nav: "navigate", resume: false },
          { type: "device", t: 1, w: 390, h: 844, touch: true, kind: "phone" },
        ]),
        sc.packet("listen", 1, [
          { type: "play", t: 100, delay: 250 },
          { type: "end", t: 30_100 },
        ]),
        sc.packet("question", 1, [
          { type: "choose", t: 32_600, choice: 2 },
          { type: "choose", t: 33_100, choice: 3 },
          { type: "choose", t: 34_000, choice: 2 },
          { type: "confirm", t: 35_000, choice: 2, ok: false },
        ]),
      ],
      { state: state([2]) },
    );
    const first = r.tries[0]!;
    expect(first.reaction).toEqual({
      ms: 2_500,
      early: false,
      excluded: false,
      from: "audioEnd",
    });
    expect(first.chooses).toEqual([
      { choice: 2, ms: 2_500 },
      { choice: 3, ms: 3_000 },
      { choice: 2, ms: 3_900 },
    ]);
    expect(first.changes).toBe(2);
    expect(first.decide).toEqual({ ms: 1_000, excluded: false });
    // 화면의 ok(false)는 읽지 않는다 — 판 상태의 답(2)과 정답(2)
    expect(first.answer).toBe(2);
    expect(first.correct).toBe(true);
    expect(r.firstAnswer).toBe(2);
    expect(r.firstCorrect).toBe(true);
    expect(r.answerChanges).toBe(2);
    // 실제 들은 시간 = 소리가 난 때(play 의 t)부터 끝까지
    expect(r.page.audio.heardMs).toBe(30_000);
    expect(r.page.audio.startDelay).toEqual({ median: 250, n: 1 });
    expect(r.page.devices).toEqual(["phone"]);
  });

  it("소리 중에 고르면 음수로 따로(early) — 세트가 없어도 맞음은 판 상태의 정답으로 · 문맥 없음 표지", () => {
    const sc = screen();
    const r = run(
      [
        sc.packet("listen", 1, [{ type: "play", t: 0 }]),
        sc.packet("question", 1, [
          { type: "choose", t: 28_000, choice: 4 },
          { type: "end", t: 30_000 },
          { type: "confirm", t: 31_000, choice: 4, ok: false },
        ]),
      ],
      { item: null, state: state([4]) },
    );
    expect(r.tries[0]!.reaction).toMatchObject({ ms: -2_000, early: true });
    expect(r.tries[0]!.correct).toBe(false);
    expect(r.type).toBeNull();
    expect(r.context).toBe("missing");
  });

  it("🔴 화면 이탈이 낀 반응은 값을 빼고 «뺐다»", () => {
    const sc = screen();
    const r = run(
      [
        sc.packet("listen", 1, [
          { type: "play", t: 0 },
          { type: "end", t: 30_000 },
        ]),
        sc.packet("question", 1, [
          { type: "hidden", t: 31_000 },
          { type: "visible", t: 90_000 },
          { type: "choose", t: 91_000, choice: 2 },
          { type: "confirm", t: 92_000, choice: 2 },
        ]),
      ],
      { state: state([2]) },
    );
    expect(r.tries[0]!.reaction).toEqual({
      ms: null,
      early: false,
      excluded: true,
      from: "audioEnd",
    });
    // 확인까지는 이탈 뒤라 그대로
    expect(r.tries[0]!.decide).toEqual({ ms: 1_000, excluded: false });
    expect(r.page.hidden).toEqual({ count: 1, ms: 59_000 });
    const summary = studentSignalSummary([r], []);
    expect(summary.firstReaction).toMatchObject({
      median: null,
      n: 0,
      excluded: 1,
    });
  });
});

describe("틀린 뒤 — 다시 듣기 라운드 · 둘째 답", () => {
  it("문장별 재생 · 끝까지 · 끊음 · 머문 시간 · 해석 · 돌아가기까지 · 둘째 답의 반응은 돌아온 때부터", () => {
    const sc = screen();
    const r = run(
      [
        sc.packet("listen", 1, [
          { type: "play", t: 0 },
          { type: "end", t: 30_000 },
        ]),
        sc.packet("question", 1, [
          { type: "choose", t: 33_000, choice: 1 },
          { type: "confirm", t: 35_000, choice: 1, ok: false },
        ]),
        sc.packet("practice", 1, [
          { type: "sentence", t: 36_000, s: 0 },
          { type: "play", t: 36_000, s: 0, auto: true },
          { type: "end", t: 38_000, s: 0 },
          { type: "sentence", t: 38_500, s: 1 },
          { type: "play", t: 38_500, s: 1 },
          { type: "stop", t: 39_000, s: 1, at: 500 },
          { type: "play", t: 39_200, s: 1 },
          { type: "end", t: 42_200, s: 1 },
          { type: "translation", t: 42_300, on: true },
          { type: "translation", t: 43_000, on: false },
          { type: "sentence", t: 43_000, s: 2 },
          { type: "play", t: 43_000, s: 2 },
          { type: "end", t: 45_000, s: 2 },
          { type: "back", t: 45_500 },
        ]),
        sc.packet("question", 2, [
          { type: "choose", t: 46_700, choice: 2 },
          { type: "confirm", t: 47_000, choice: 2, ok: true },
        ]),
      ],
      { state: state([1, 2]) },
    );
    const round = r.practice[0]!;
    expect(round.toBack).toEqual({ ms: 10_500, excluded: false });
    expect(round.sentences).toEqual([
      { s: 0, plays: 1, ended: 1, cuts: 0, dwellMs: 2_500 },
      { s: 1, plays: 2, ended: 1, cuts: 1, dwellMs: 4_500 },
      { s: 2, plays: 1, ended: 1, cuts: 0, dwellMs: 2_500 },
    ]);
    expect(round.translation).toEqual({ toggles: 2, on: false });
    expect(r.tries[1]!.reaction).toMatchObject({ ms: 1_200, from: "back" });
    expect(r.firstCorrect).toBe(false);
    expect(r.secondAnswer).toBe(2);
    expect(r.lastCorrect).toBe(true);
  });
});

describe("받아쓰기 — 낱말 지도", () => {
  it("심화형은 낱말 안 부호로 칸이 나뉘어도 한 낱말 · 기본형은 빈칸 하나가 낱말", () => {
    const advanced = wordsOfSheet(
      buildDictation("I don't know, it's 3:30 now.", "advanced", new Set()),
    );
    expect(advanced.words.map((w) => w.text)).toEqual([
      "i",
      "don't",
      "know",
      "it's",
      "3:30",
      "now",
    ]);
    expect(advanced.words[1]!.slots).toEqual([1, 2]);
    expect(advanced.wordOfSlot[2]).toBe(1);
    const basic = dictationWordMap(ITEM.sentences, 1, "basic")!;
    expect(basic.words).toEqual([{ text: "yesterday", slots: [0] }]);
  });
});

describe("받아쓰기 한 문장 — 키 · 머뭇거림 · 속도", () => {
  // «I bought a new backpack yesterday.» 심화형 — 칸 0 I · 1 bought · 2 a · 3 new · 4 backpack · 5 yesterday
  const typing = () => {
    const sc = screen();
    return run([
      sc.packet("dictation", 1, [
        { type: "dictStart", t: 1_000, s: 1, form: "advanced" },
        { type: "play", t: 1_000, s: 1, auto: true },
        { type: "end", t: 4_000, s: 1 },
        ...keys(1, 0, [[5_000, "I"]]),
        ...keys(1, 1, [
          [5_300, "b"],
          [5_500, "o"],
          [5_700, "u"],
          [5_900, "g"],
          [6_100, "h"],
          [6_300, "t"],
        ]),
        ...keys(1, 2, [[6_500, "a"]]),
        ...keys(1, 3, [
          [6_700, "n"],
          [6_900, "e"],
          [7_100, "w"],
        ]),
        // 낱말 앞에서 1.9초 머뭇 → b 자리에 p(틀림) → 지움 → b …
        {
          type: "key",
          t: 9_000,
          s: 1,
          slot: 4,
          pos: 0,
          ch: "p",
          ok: false,
          want: "b",
        },
        { type: "erase", t: 9_200, s: 1, slot: 4, pos: 0 },
        ...keys(1, 4, [
          [9_400, "b"],
          [9_600, "a"],
          [9_800, "c"],
          [11_800, "k"], // 낱말 안에서 2초 머뭇
          [12_000, "p"],
          [12_200, "a"],
          [12_400, "c"],
          [12_600, "k"],
        ]),
        // Space 로 다시 재생 — 그 사이 간격은 머뭇거림 · 속도에서 뺀다
        { type: "play", t: 13_000, s: 1 },
        { type: "end", t: 16_000, s: 1 },
        ...keys(
          1,
          5,
          "yesterday"
            .split("")
            .map((ch, i): [number, string] => [16_500 + i * 200, ch]),
        ),
        { type: "done", t: 18_100, s: 1 },
      ]),
    ]);
  };

  it("첫 키 · 틀린 글자(무엇을 무엇으로) · 지움 · 다시 재생 · 걸린 시간", () => {
    const d = typing().dictation[0]!;
    expect(d).toMatchObject({
      attempt: 1,
      sentence: 1,
      form: "advanced",
      firstKey: { ms: 1_000, early: false, excluded: false },
      keys: 29,
      okLetters: 28,
      wrongLetters: 1,
      wrong: [{ slot: 4, pos: 0, want: "b", typed: "p" }],
      erases: 1,
      replays: 1,
      replayAt: [12_000],
      skipped: false,
      done: true,
      duration: { ms: 17_100, excluded: false },
      replayedGaps: 1,
      excludedGaps: 0,
    });
  });

  it("머뭇거림 — 문턱(1.5초) 넘는 간격 둘 · 낱말 앞 · 낱말 안 · 그 낱말", () => {
    const d = typing().dictation[0]!;
    expect(HESITATION_MS).toBe(1_500);
    expect(d.hesitations).toEqual([
      { slot: 4, pos: 0, ms: 1_900, where: "before", word: "backpack" },
      { slot: 4, pos: 3, ms: 2_000, where: "inside", word: "backpack" },
    ]);
  });

  it("속도 — 맞은 글자/분, 머뭇거림 뺀 값(283) · 넣은 값(170)", () => {
    // 뺀 값: 맞은 글자 25 · 5,300ms / 넣은 값: 26 · 9,200ms (다시 재생 간격은 둘 다 뺀다)
    expect(typing().dictation[0]!.speed).toEqual({
      netLpm: 283,
      grossLpm: 170,
    });
  });

  it("낱말마다 모은 값 — backpack 은 틀림 1 · 지움 1 · 머뭇 2(3.9초) · 낱말 안 속도 300", () => {
    const words = typing().dictation[0]!.words;
    expect(words.map((w) => w.text)).toEqual([
      "i",
      "bought",
      "a",
      "new",
      "backpack",
      "yesterday",
    ]);
    expect(words[4]).toEqual({
      word: 4,
      text: "backpack",
      letters: 8,
      keys: 9,
      okLetters: 8,
      wrong: 1,
      erases: 1,
      hesitations: 2,
      hesitationMs: 3_900,
      activeMs: 1_200,
      speedLetters: 6,
      lpm: 300,
      skipped: false,
      unreached: false,
    });
    expect(words[1]).toMatchObject({ wrong: 0, hesitations: 0, lpm: 300 });
  });

  it("문턱을 바꿔 다시 계산할 수 있다(규칙을 고치면 다시 계산)", () => {
    const sc = screen();
    const rows = [
      sc.packet("dictation", 1, [
        { type: "dictStart", t: 0, s: 2, form: "advanced" },
        ...keys(2, 0, [
          [1_000, "Y"],
          [2_200, "e"],
          [2_400, "s"],
        ]),
      ]),
    ];
    expect(run(rows).dictation[0]!.hesitations).toEqual([]);
    expect(
      run(rows, { hesitationMs: 1_000 }).dictation[0]!.hesitations,
    ).toHaveLength(1);
  });

  it("🔴 이탈이 낀 키 간격은 머뭇거림 · 속도에서 빼고 센다 · 걸린 시간도 뺀다", () => {
    const sc = screen();
    const d = run([
      sc.packet("dictation", 1, [
        { type: "dictStart", t: 0, s: 2, form: "advanced" },
        { type: "end", t: 500, s: 2 },
        ...keys(2, 0, [
          [1_000, "Y"],
          [1_200, "e"],
        ]),
        { type: "hidden", t: 1_300 },
        { type: "visible", t: 60_000 },
        ...keys(2, 0, [[60_300, "s"]], 2),
        { type: "done", t: 61_000, s: 2 },
      ]),
    ]).dictation[0]!;
    expect(d.hesitations).toEqual([]);
    expect(d.excludedGaps).toBe(1);
    expect(d.duration).toEqual({ ms: null, excluded: true });
  });

  it("넘김 · Enter 한 번만 누르고 멈춤 · 소리 중 첫 키는 음수", () => {
    const sc = screen();
    const r = run([
      sc.packet("dictation", 1, [
        { type: "dictStart", t: 0, s: 0, form: "advanced" },
        { type: "play", t: 0, s: 0, auto: true },
        ...keys(0, 0, [[1_500, "D"]]),
        { type: "end", t: 2_000, s: 0 },
        { type: "enter", t: 3_000, s: 0 },
        ...keys(0, 0, [[3_500, "o"]], 1),
        { type: "enter", t: 5_000, s: 0 },
        { type: "skip", t: 5_200, s: 0, via: "enter" },
      ]),
    ]);
    const d = r.dictation[0]!;
    expect(d.firstKey).toEqual({ ms: -500, early: true, excluded: false });
    expect(d.enterStops).toBe(1);
    expect(d).toMatchObject({ skipped: true, skipVia: "enter", done: false });
    // «Do» 는 다 쳤고 커서는 «you» 에 멈췄다 — 넘긴 낱말은 거기 하나 · 뒤는 «닿지 않음»(만남이 아니다 · 검토 F5)
    expect(d.words.map((w) => [w.text, w.skipped, w.unreached])).toEqual([
      ["do", false, false],
      ["you", true, false],
      ["like", false, true],
      ["apples", false, true],
    ]);
  });
});

describe("화면 · 판 전체", () => {
  it("화면 둘(새로 고침) · 같은 차례 꾸러미 두 번은 하나 · 떠남 · 기기 · 입력 · 망 실패", () => {
    const a = screen(nextUuid(), Date.UTC(2026, 11, 11, 1));
    const b = screen(nextUuid(), Date.UTC(2026, 11, 11, 2));
    const first = a.packet("page", 0, [
      { type: "open", t: 0, nav: "navigate", resume: false },
      { type: "device", t: 1, w: 1280, h: 800, touch: false, kind: "pc" },
      { type: "input", t: 5, via: "mouse" },
      { type: "blur", t: 10 },
      { type: "focus", t: 2_010 },
      { type: "netFail", t: 3_000, what: "event", status: 0 },
    ]);
    const rows = [
      first,
      {
        ...first,
        receivedAt: new Date(Date.UTC(2026, 11, 11, 1, 30)).toISOString(),
      },
      b.packet("page", 0, [
        { type: "open", t: 0, nav: "reload", resume: true },
        { type: "device", t: 1, w: 390, h: 844, touch: true, kind: "phone" },
        { type: "input", t: 3, via: "touch" },
        { type: "leave", t: 9_000, via: "pagehide" },
      ]),
    ];
    const sessions = sessionsOf(rows);
    expect(sessions.map((s) => s.id)).toEqual([a.session, b.session]);
    expect(sessions[0]!.events).toHaveLength(6);
    const r = run(rows, { finished: false });
    expect(r.page).toMatchObject({
      packets: 3,
      sessions: 2,
      reloads: 1,
      resumes: 1,
      devices: ["pc", "phone"],
      screen: { w: 390, h: 844, touch: true },
      inputs: ["mouse", "touch"],
      blur: { count: 1, ms: 2_000 },
      leave: { via: "pagehide", step: "page", round: 0 },
      netFails: { event: 1, signal: 0, media: 0 },
    });
  });

  it("중앙값과 표본 수 — 평균이 아니다", () => {
    expect(medianOf([1_000, 1_200, 900, 60_000])).toEqual({
      median: 1_100,
      n: 4,
    });
    expect(medianOf([null, undefined])).toEqual({ median: null, n: 0 });
  });
});

describe("실전 — 걸음 · 묶음(19 · 20) 안에서 고른 차례 · 잠김 동안 남은 시간 · 자동 넘김", () => {
  it("묶음 걸음은 20번을 먼저 골랐다 · 19번은 한 번 바꿨다 · 시간이 넘긴 걸음은 안 고름", () => {
    const i19 = itemContext(19, "detail", 1);
    const i20 = itemContext(20, "inference", 3);
    const i1 = itemContext(1, "reply", 2);
    const sc = screen();
    // 고름 · 맞음은 서버 실전 상태(entries)에서 — 시간이 넘긴 걸음의 안 고른 물음은 timedOut(검토 F3)
    const fact = (
      i: ReturnType<typeof itemContext>,
      choice: number | null,
      timedOut = false,
    ) => ({
      itemId: i.itemId,
      type: i.type,
      answer: i.answer,
      choice,
      timedOut,
    });
    const e = examSignals({
      examId: nextUuid(),
      finished: true,
      timeUp: false,
      steps: [[fact(i19, 1), fact(i20, 3)], [fact(i1, null, true)]],
      rows: [
        sc.packet("exam", 0, [
          { type: "shown", t: 0 },
          { type: "play", t: 2_000, delay: 150 },
          { type: "end", t: 32_000 },
          { type: "choose", t: 33_000, choice: 3, item: i20.itemId },
          { type: "choose", t: 34_000, choice: 2, item: i19.itemId },
          { type: "choose", t: 35_000, choice: 1, item: i19.itemId },
          { type: "next", t: 36_000, by: "student" },
        ]),
        sc.packet("exam", 1, [
          { type: "shown", t: 36_000 },
          { type: "play", t: 36_500 },
          { type: "end", t: 66_500 },
          { type: "locked", t: 70_000, left: 6_500 },
          { type: "next", t: 76_600, by: "auto" },
        ]),
      ],
    });
    const [bundle, single] = e.steps;
    expect(bundle!.order).toEqual([i20.itemId, i19.itemId]);
    expect(bundle!.inOrder).toBe(false);
    expect(bundle!.playAfter).toEqual({ ms: 2_000, excluded: false });
    expect(bundle!.items[0]).toMatchObject({
      itemId: i19.itemId,
      type: "detail",
      reaction: { ms: 2_000, early: false },
      changes: 1,
      choice: 1,
      correct: true,
      windowLeftMs: 7_000,
    });
    expect(bundle!.items[1]).toMatchObject({
      choice: 3,
      correct: true,
      windowLeftMs: 9_000,
    });
    expect(single!).toMatchObject({ next: "auto", lockedLeft: [6_500] });
    expect(single!.items[0]).toMatchObject({
      choice: null,
      correct: null,
      timedOut: true,
    });
    expect(e).toMatchObject({
      autoNext: 1,
      unanswered: 1,
      outOfOrder: 1,
      timeUp: false,
    });
  });
});

describe("취약 낱말 · 취약 유형", () => {
  const word = (
    text: string,
    over: Partial<DictationWordSignal> = {},
  ): DictationWordSignal => ({
    word: 0,
    text,
    letters: 5,
    keys: 5,
    okLetters: 5,
    wrong: 0,
    erases: 0,
    hesitations: 0,
    hesitationMs: 0,
    activeMs: 800,
    speedLetters: 4,
    lpm: 300,
    skipped: false,
    unreached: false,
    ...over,
  });

  it("한 번 나온 값 — 틀림 · 머뭇거림 · 지움 · 느림의 무게 합", () => {
    // 틀림 1/5 → 0.2×0.4 · 머뭇 3초/6초 → 0.5×0.25 · 지움 1/5 → 0.2×0.15 · 느림 1 − 150/300 → 0.5×0.2
    const v = wordPriority(
      word("apple", { wrong: 1, hesitationMs: 3_000, erases: 1, lpm: 150 }),
      300,
    );
    expect(v).toBeCloseTo(0.08 + 0.125 + 0.03 + 0.1, 10);
    expect(
      wordPriority(word("apple", { skipped: true, keys: 2 }), 300),
    ).toBeCloseTo(0.4, 10);
    expect(wordPriority(word("apple"), 300)).toBe(0);
  });

  it("여러 번 어려워한 낱말이 한 번 크게 틀린 낱말보다 앞 · 잘 친 낱말은 없다 · 차례 값은 따로", () => {
    const ranking = weakWordRanking(
      [
        word("yesterday", { wrong: 3, letters: 9, keys: 12 }),
        word("bought", { wrong: 1, letters: 6, hesitationMs: 6_000 }),
        word("bought", { wrong: 1, letters: 6, hesitationMs: 6_000 }),
        word("bought", { wrong: 2, letters: 6, hesitationMs: 3_000 }),
        word("apple"),
        word("never", { keys: 0 }), // 만나지 않았다
        word("later", { keys: 0, unreached: true }), // 넘긴 문장에서 닿지 않았다 — 차례에 없다
      ],
      300,
    );
    expect(ranking.map((w) => [w.rank, w.word, w.occurrences])).toEqual([
      [1, "bought", 3],
      [2, "yesterday", 1],
    ]);
    expect(ranking[0]).toMatchObject({
      wrongLetters: 4,
      hesitationMs: 15_000,
      lpm: { median: 300, n: 3 },
    });
  });

  it("반 — 학생마다 같은 무게 · 어려워한 학생 수", () => {
    const ranking = classWeakWordRanking([
      {
        studentId: "가",
        ownLpm: 300,
        words: [
          word("apple", { wrong: 2 }),
          word("apple", { wrong: 2 }),
          word("apple", { wrong: 2 }),
          word("pencil", { wrong: 3 }),
        ],
      },
      {
        studentId: "나",
        ownLpm: 300,
        words: [word("apple"), word("pencil", { wrong: 3 })],
      },
    ]);
    expect(ranking.map((w) => [w.word, w.students, w.struggled])).toEqual([
      ["pencil", 2, 2],
      ["apple", 2, 1],
    ]);
  });

  it("취약 유형 — 판마다 첫 답 정답률이 낮은 차례 · 첫 반응 중앙값 · 다시 듣기 수", () => {
    const mk = (
      type: string,
      answer: number,
      choice: number,
      reactMs: number,
      plays = 0,
    ) => {
      const sc = screen();
      const ctx = { ...itemContext(1, type, answer) };
      return runSignals({
        runId: nextUuid(),
        itemId: ctx.itemId,
        finished: true,
        dictationForm: null,
        item: ctx,
        state: { answers: [choice], key: answer, carried: false },
        rows: [
          sc.packet("listen", 1, [
            { type: "play", t: 0 },
            { type: "end", t: 1_000 },
          ]),
          sc.packet("question", 1, [
            { type: "choose", t: 1_000 + reactMs, choice },
            { type: "confirm", t: 2_000 + reactMs, choice },
          ]),
          ...(plays
            ? [
                sc.packet(
                  "practice",
                  1,
                  Array.from({ length: plays }, (_, i) => ({
                    type: "play" as const,
                    t: 10_000 + reactMs + i,
                    s: 0,
                  })),
                ),
              ]
            : []),
        ],
      });
    };
    const runs = [
      mk("number", 3, 3, 1_000),
      mk("number", 3, 1, 3_000, 4),
      mk("gist", 1, 1, 2_000),
      mk("location", 2, 4, 5_000, 2),
    ];
    const types = weakTypes(runs, []);
    expect(types.map((t) => [t.type, t.firstRate, t.reaction.median])).toEqual([
      ["location", 0, 5_000],
      ["number", 50, 2_000],
      ["gist", 100, 2_000],
    ]);
    expect(types[1]).toMatchObject({ relistenPlays: 4, relistenPerRun: 2 });
    const summary = studentSignalSummary(runs, []);
    expect(summary.firstAnswer).toEqual({ answered: 4, correct: 2, rate: 50 });
    expect(summary.runs).toEqual({ opened: 4, finished: 4, completion: 100 });
    // 🔴 종합 점수 칸이 없다
    expect(Object.keys(summary)).not.toContain("score");
  });

  it("혼동 — 바른 글자 → 친 글자 많은 차례", () => {
    const sc = screen();
    const r = run([
      sc.packet("dictation", 1, [
        { type: "dictStart", t: 0, s: 1, form: "advanced" },
        {
          type: "key",
          t: 100,
          s: 1,
          slot: 1,
          pos: 0,
          ch: "p",
          ok: false,
          want: "b",
        },
        {
          type: "key",
          t: 200,
          s: 1,
          slot: 1,
          pos: 0,
          ch: "P",
          ok: false,
          want: "b",
        },
        {
          type: "key",
          t: 300,
          s: 1,
          slot: 1,
          pos: 0,
          ch: "v",
          ok: false,
          want: "b",
        },
      ]),
    ]);
    expect(studentSignalSummary([r], []).dictation.confusions).toEqual([
      { want: "b", typed: "p", n: 2 },
      { want: "b", typed: "v", n: 1 },
    ]);
  });
});
