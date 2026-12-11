// @vitest-environment node
/**
 * 듣기평가 연습 신호 — 다른 에이전트 검토(signals-review.md · B0 F8 S7)의 반영을 무는 시험. 검토의 탐침 차례(A ~ I)를
 * 그대로 옮겼다(지어낸 문장 · 이름만).
 *
 *  - F1 ~ F3: 첫 답 · 맞음 · 고름은 **서버 판 상태**(문항 판 `state.answers` · 실전 `entries[].choice`)에서 읽고, 신호는 시간만
 *    보탠다. 같은 걸음 · 라운드 · 문장은 화면(새로 고침)을 가로질러 하나로 묶는다 — 간격은 화면 안에서만 잰다.
 *  - F4: 느림 성분의 기준은 그 학생의 «낱말 안» 속도(같은 자). F5: 넘긴 문장에서 커서가 멈춘 낱말 하나만 오답 1, 그 뒤 낱말은
 *    «안 침»(오답에 넣지 않는다).
 *  - F8: 지워도 초록이던 🔴 규칙(«+1» · 머문 시간의 이탈 빼기 · 이른 반응 빼기)을 무는 예.
 *  - S1: 들은 시간에서 버퍼링을 뺀다. S7: 살아남은 변이(C1 · C2 · C3 · C6 · C7 · C17 · C18 · C26 · S23 · S24)를 무는 예.
 */
import { describe, expect, it } from "vitest";
import { practiceSignalPacketSchema } from "@/contracts/listeningPracticeSignals.contract";
import { WEAK_WORD_WEIGHTS } from "@/lib/english/listening/practice/signals/constants";
import type { DictationWordSignal } from "@/lib/english/listening/practice/signals/dictationSignals";
import { examSignals } from "@/lib/english/listening/practice/signals/examSignals";
import {
  runSignals,
  type RunSignalInput,
  type SignalItemContext,
} from "@/lib/english/listening/practice/signals/runSignals";
import {
  classWeakTypes,
  classWeakWordRanking,
  studentSignalSummary,
  weakWordRanking,
  wordPriority,
  type WeakType,
} from "@/lib/english/listening/practice/signals/summary";
import {
  overlapsAway,
  sessionsOf,
} from "@/lib/english/listening/practice/signals/timeline";
import {
  itemContext,
  keys,
  nextUuid,
  screen,
} from "../helpers/listeningPracticeSignals";

const ITEM = itemContext(1, "reply", 2);
const run = (
  rows: RunSignalInput["rows"],
  over: Partial<RunSignalInput> = {},
) =>
  runSignals({
    runId: nextUuid(),
    itemId: ITEM.itemId,
    finished: true,
    dictationForm: "advanced",
    item: ITEM,
    state: { answers: [], key: ITEM.answer, carried: false },
    rows,
    ...over,
  });
/** 화면 둘 — 둘째가 한 시간 뒤에 받은 것(새로 고침) */
const twoScreens = () => [
  screen(nextUuid(), Date.UTC(2026, 11, 11, 1)),
  screen(nextUuid(), Date.UTC(2026, 11, 11, 2)),
];

describe("F1 · F2 — 첫 답 · 맞음은 서버 판 상태 · 신호는 화면을 가로질러 하나로", () => {
  it("탐침 A — 고르고 새로 고침 → 다시 고르고 확인: 한 번의 풀기 · 첫 답 2 · 반응은 앞 화면에서", () => {
    const [a, b] = twoScreens();
    const r = run(
      [
        a!.packet("listen", 1, [
          { type: "play", t: 0 },
          { type: "end", t: 10_100 },
        ]),
        a!.packet("question", 1, [
          { type: "choose", t: 12_000, choice: 3 },
          { type: "leave", t: 13_000, via: "pagehide" },
        ]),
        b!.packet("page", 0, [
          { type: "open", t: 0, nav: "reload", resume: true },
        ]),
        b!.packet("question", 1, [
          { type: "choose", t: 3_000, choice: 2 },
          { type: "confirm", t: 4_000, choice: 2, ok: true },
        ]),
      ],
      { state: { answers: [2], key: 2, carried: false } },
    );
    expect(r.tries).toHaveLength(1);
    expect(r.tries[0]).toMatchObject({
      try: 1,
      sessions: [a!.session, b!.session],
      signals: true,
      answer: 2,
      correct: true,
      changes: 1,
      reaction: { ms: 1_900, early: false, excluded: false, from: "audioEnd" },
      // 확인까지는 확인이 든 화면 안에서만 — 둘째 화면의 고름 → 확인
      decide: { ms: 1_000, excluded: false },
    });
    // 고른 때는 반응의 기준과 같은 화면에서만 잰다(다른 화면의 고름은 ms 없음)
    expect(r.tries[0]!.chooses).toEqual([
      { choice: 3, ms: 1_900 },
      { choice: 2, ms: null },
    ]);
    expect(r).toMatchObject({
      firstAnswer: 2,
      firstCorrect: true,
      secondAnswer: null,
      lastAnswer: 2,
      lastCorrect: true,
    });
    expect(studentSignalSummary([r], []).firstAnswer).toEqual({
      answered: 1,
      correct: 1,
      rate: 100,
    });
  });

  it("탐침 B — 첫 풀기 꾸러미가 빠져도 첫 답은 서버의 것(3 · 틀림) · 둘째 답의 반응은 돌아온 때부터", () => {
    const sc = screen();
    const r = run(
      [
        sc.packet("listen", 1, [
          { type: "play", t: 0 },
          { type: "end", t: 10_000 },
        ]),
        sc.packet("practice", 1, [
          { type: "sentence", t: 16_000, s: 0 },
          { type: "play", t: 16_000, s: 0, auto: true },
          { type: "end", t: 18_000, s: 0 },
          { type: "back", t: 19_000 },
        ]),
        sc.packet("question", 2, [
          { type: "choose", t: 20_500, choice: 2 },
          { type: "confirm", t: 21_000, choice: 2, ok: true },
        ]),
      ],
      { state: { answers: [3, 2], key: 2, carried: false } },
    );
    expect(r.tries.map((x) => [x.try, x.answer, x.correct, x.signals])).toEqual(
      [
        [1, 3, false, false],
        [2, 2, true, true],
      ],
    );
    expect(r.tries[0]!.reaction).toEqual({
      ms: null,
      early: false,
      excluded: false,
      from: null,
    });
    expect(r.tries[1]!.reaction).toMatchObject({ ms: 1_500, from: "back" });
    expect(r).toMatchObject({
      firstAnswer: 3,
      firstCorrect: false,
      secondAnswer: 2,
    });
    const summary = studentSignalSummary([r], []);
    expect(summary.firstAnswer).toEqual({ answered: 1, correct: 0, rate: 0 });
    // 첫 반응은 첫 풀기의 것만 — 꾸러미가 없으면 표본이 아니다(둘째 답의 반응을 끌어오지 않는다)
    expect(summary.firstReaction).toMatchObject({ median: null, n: 0 });
  });

  it("신호에만 있는 확인(서버가 받지 않음)은 답이 없다 · 화면의 ok 를 믿지 않는다", () => {
    const sc = screen();
    const r = run(
      [
        sc.packet("question", 1, [
          { type: "choose", t: 1_000, choice: 2 },
          { type: "confirm", t: 2_000, choice: 2, ok: true },
        ]),
      ],
      { state: { answers: [], key: 2, carried: false } },
    );
    expect(r.tries[0]).toMatchObject({ try: 1, answer: null, correct: null });
    expect(r.firstCorrect).toBeNull();
    expect(studentSignalSummary([r], []).firstAnswer.answered).toBe(0);
  });

  it("세트 판을 못 읽어도 맞음은 서버 판 상태의 정답으로 — 판에 «문맥 없음» 표지(S2)", () => {
    const sc = screen();
    const r = run(
      [
        sc.packet("question", 1, [
          { type: "choose", t: 1_000, choice: 4 },
          { type: "confirm", t: 2_000, choice: 4, ok: true },
        ]),
      ],
      { item: null, state: { answers: [4], key: 2, carried: false } },
    );
    expect(r).toMatchObject({
      context: "missing",
      type: null,
      firstAnswer: 4,
      firstCorrect: false,
    });
    expect(studentSignalSummary([r], []).contextMissing).toBe(1);
  });

  it("실전에서 이어받은 판 — 첫 답은 실전의 것이라 이 판의 답은 둘째부터(첫 답 정답률에 넣지 않는다)", () => {
    const sc = screen();
    const r = run(
      [
        sc.packet("question", 2, [
          { type: "choose", t: 1_000, choice: 2 },
          { type: "confirm", t: 2_000, choice: 2, ok: true },
        ]),
      ],
      { state: { answers: [2], key: 2, carried: true } },
    );
    expect(r.carried).toBe(true);
    expect(r.tries.map((x) => [x.try, x.answer, x.correct])).toEqual([
      [2, 2, true],
    ]);
    expect(r).toMatchObject({ firstAnswer: null, secondAnswer: 2 });
    expect(studentSignalSummary([r], []).firstAnswer.answered).toBe(0);
  });

  it("다시 듣기 한 라운드 · 받아쓰기 한 문장이 화면 둘에 걸쳐도 하나 — 반쯤 친 낱말의 만남은 한 번", () => {
    const [a, b] = twoScreens();
    const r = run(
      [
        a!.packet("practice", 1, [
          { type: "sentence", t: 0, s: 0 },
          { type: "play", t: 0, s: 0, auto: true },
          { type: "end", t: 2_000, s: 0 },
        ]),
        a!.packet("dictation", 1, [
          { type: "dictStart", t: 5_000, s: 1, form: "advanced" },
          ...keys(1, 0, [[6_000, "I"]]),
          ...keys(1, 1, [
            [6_800, "b"],
            [7_000, "o"],
          ]),
          { type: "leave", t: 7_500, via: "pagehide" },
        ]),
        b!.packet("practice", 1, [
          { type: "sentence", t: 0, s: 1 },
          { type: "play", t: 0, s: 1 },
          { type: "end", t: 3_000, s: 1 },
        ]),
        b!.packet("dictation", 1, [
          { type: "dictStart", t: 5_000, s: 1, form: "advanced" },
          ...keys(1, 0, [[6_000, "I"]]),
          ...keys(
            1,
            1,
            "bought"
              .split("")
              .map((ch, i): [number, string] => [6_800 + i * 200, ch]),
          ),
          ...keys(1, 2, [[8_600, "a"]]),
          ...keys(1, 3, [
            [9_400, "n"],
            [9_600, "e"],
            [9_800, "w"],
          ]),
          ...keys(
            1,
            4,
            "backpack"
              .split("")
              .map((ch, i): [number, string] => [10_600 + i * 200, ch]),
          ),
          ...keys(
            1,
            5,
            "yesterday"
              .split("")
              .map((ch, i): [number, string] => [12_800 + i * 200, ch]),
          ),
          { type: "done", t: 14_700, s: 1 },
        ]),
      ],
      { state: { answers: [1, 2], key: 2, carried: false } },
    );
    expect(r.practice).toHaveLength(1);
    expect(r.practice[0]!.sessions).toEqual([a!.session, b!.session]);
    expect(r.practice[0]!.sentences.map((s) => [s.s, s.plays])).toEqual([
      [0, 1],
      [1, 1],
    ]);
    expect(r.dictation).toHaveLength(1);
    expect(r.dictation[0]).toMatchObject({
      attempt: 1,
      sentence: 1,
      sessions: [a!.session, b!.session],
      done: true,
      skipped: false,
      keys: 3 + 28,
    });
    const bought = r.dictation[0]!.words.find((w) => w.text === "bought")!;
    expect(bought).toMatchObject({ keys: 8, skipped: false, unreached: false });
    const summary = studentSignalSummary([r], []);
    expect(summary.dictation.sentences).toBe(1);
    // 걸린 시간은 끝낸 화면 안에서만(첫 화면의 7.5초는 화면이 달라 잇지 않는다)
    expect(r.dictation[0]!.duration).toEqual({ ms: 9_700, excluded: false });
  });
});

describe("F3 — 실전의 고름 · 맞음 · 안 고름은 서버 실전 상태", () => {
  const i1 = itemContext(1, "reply", 2);
  const i2 = itemContext(2, "number", 3);
  const i3 = itemContext(3, "gist", 1);
  const facts = (
    item: SignalItemContext,
    choice: number | null,
    timedOut = false,
  ) => ({
    itemId: item.itemId,
    type: item.type,
    answer: item.answer,
    choice,
    timedOut,
  });

  it("탐침 E — 고르고 새로 고침 → «다음»: 앞 화면의 고름이 남는다 · 시간이 넘긴 걸음만 안 고름", () => {
    const [a, b] = twoScreens();
    const e = examSignals({
      examId: nextUuid(),
      finished: true,
      timeUp: true,
      steps: [[facts(i1, 2)], [facts(i2, null, true)], [facts(i3, 1)]],
      rows: [
        a!.packet("exam", 0, [
          { type: "shown", t: 0 },
          { type: "play", t: 1_000 },
          { type: "end", t: 31_000 },
          { type: "choose", t: 32_000, choice: 2 },
          { type: "leave", t: 33_000, via: "pagehide" },
        ]),
        b!.packet("exam", 0, [
          { type: "shown", t: 0 },
          { type: "next", t: 2_000, by: "student" },
        ]),
        b!.packet("exam", 1, [
          { type: "shown", t: 2_000 },
          { type: "play", t: 2_500 },
          { type: "end", t: 32_500 },
          { type: "next", t: 42_600, by: "auto" },
        ]),
      ],
    });
    const [s0, s1, s2] = e.steps;
    expect(s0!.sessions).toEqual([a!.session, b!.session]);
    expect(s0!.items[0]).toMatchObject({
      choice: 2,
      correct: true,
      timedOut: false,
      reaction: { ms: 1_000, early: false, from: "audioEnd" },
      windowLeftMs: 9_000,
    });
    expect(s0!.next).toBe("student");
    // 🔴 안 고름 → 맞음은 모름(틀림이 아니다)
    expect(s1!.items[0]).toMatchObject({
      choice: null,
      correct: null,
      timedOut: true,
    });
    // C18 — 화면이 못 본 걸음도 서버가 받은 답은 맞음이 있다(꾸러미를 잃었을 뿐)
    expect(s2!.sessions).toEqual([]);
    expect(s2!.items[0]).toMatchObject({ choice: 1, correct: true });
    expect(e.unanswered).toBe(1);
    expect(e.autoNext).toBe(1);
    const summary = studentSignalSummary([], [e]);
    expect(summary.firstAnswer).toEqual({ answered: 2, correct: 2, rate: 100 });
    expect(summary.exams.unanswered).toBe(1);
  });

  it("C17 — 소리가 끝나기 전에 마지막으로 고른 물음은 «남은 시간»이 없다", () => {
    const sc = screen();
    const e = examSignals({
      examId: nextUuid(),
      finished: true,
      timeUp: false,
      steps: [[facts(i1, 2)]],
      rows: [
        sc.packet("exam", 0, [
          { type: "shown", t: 0 },
          { type: "play", t: 500 },
          { type: "choose", t: 20_000, choice: 2 },
          { type: "end", t: 30_500 },
          { type: "next", t: 31_000, by: "student" },
        ]),
      ],
    });
    expect(e.steps[0]!.items[0]).toMatchObject({
      windowLeftMs: null,
      reaction: { ms: -10_500, early: true },
    });
  });
});

describe("F4 — 느림 성분은 그 학생의 «낱말 안» 속도와 견준다", () => {
  /** 탐침 C — 낱말 안 200ms · 낱말 사이 800ms, backpack 만 낱말 안 300ms(1.5배 느림). 심화형 «I bought a new backpack yesterday.» */
  const probeC = () => {
    const sc = screen();
    const words: [number, string][] = [
      [0, "I"],
      [1, "bought"],
      [2, "a"],
      [3, "new"],
      [4, "backpack"],
      [5, "yesterday"],
    ];
    let t = 1_000;
    const events = words.flatMap(([slot, text], w) => {
      if (w > 0) t += 800;
      const step = text === "backpack" ? 300 : 200;
      return keys(
        1,
        slot,
        text.split("").map((ch, i): [number, string] => {
          if (i > 0) t += step;
          return [t, ch];
        }),
      );
    });
    return run([
      sc.packet("dictation", 1, [
        { type: "dictStart", t: 0, s: 1, form: "advanced" },
        { type: "end", t: 500, s: 1 },
        ...events,
        { type: "done", t: t + 100, s: 1 },
      ]),
    ]);
  };

  it("1.5배 느린 낱말은 느림 > 0 · 기준은 낱말 안 속도(맞은 글자 22 / 5.1초 = 259) · 3글자 이하 낱말은 속도가 없다", () => {
    const r = probeC();
    const d = r.dictation[0]!;
    const word = (text: string) => d.words.find((w) => w.text === text)!;
    expect(word("backpack").lpm).toBe(200);
    expect(word("bought").lpm).toBe(300);
    expect(word("new").lpm).toBeNull();
    // 문장 속도(낱말 사이 넘어가기가 든다)는 낱말 안 속도보다 늘 느리다 — 그것과 견주면 느림이 0 이었다
    expect(d.speed.netLpm).toBe(178);
    const summary = studentSignalSummary([r], []);
    expect(summary.dictation.wordLpm).toBe(259);
    const slow = wordPriority(word("backpack"), summary.dictation.wordLpm);
    expect(slow).toBeCloseTo(WEAK_WORD_WEIGHTS.slowness * (1 - 200 / 259), 6);
    expect(summary.weakWords.map((w) => w.word)).toEqual(["backpack"]);
  });
});

describe("F5 — 넘긴 문장: 커서가 멈춘 낱말만 오답 1 · 그 뒤 낱말은 «안 침»", () => {
  it("탐침 D — 첫 낱말만 치고 Enter 두 번: 멈춘 낱말 bought 하나가 1 · 나머지 넷은 안 침", () => {
    const sc = screen();
    const r = run([
      sc.packet("dictation", 1, [
        { type: "dictStart", t: 0, s: 1, form: "advanced" },
        { type: "end", t: 500, s: 1 },
        ...keys(1, 0, [[1_000, "I"]]),
        { type: "enter", t: 2_000, s: 1 },
        { type: "enter", t: 2_400, s: 1 },
        { type: "skip", t: 2_400, s: 1, via: "enter" },
      ]),
    ]);
    const words = r.dictation[0]!.words;
    expect(words.map((w) => [w.text, w.skipped, w.unreached])).toEqual([
      ["i", false, false],
      ["bought", true, false],
      ["a", false, true],
      ["new", false, true],
      ["backpack", false, true],
      ["yesterday", false, true],
    ]);
    const summary = studentSignalSummary([r], []);
    expect(summary.weakWords.map((w) => [w.rank, w.word, w.priority])).toEqual([
      [1, "bought", 0.2],
    ]);
    expect(summary.dictation.unreachedWords).toBe(4);
  });

  it("친 뒤 넘긴 낱말도 1 — 반쯤 친 bought 에서 넘김", () => {
    const sc = screen();
    const r = run([
      sc.packet("dictation", 1, [
        { type: "dictStart", t: 0, s: 1, form: "advanced" },
        ...keys(1, 0, [[1_000, "I"]]),
        ...keys(1, 1, [
          [1_800, "b"],
          [2_000, "o"],
        ]),
        { type: "skip", t: 3_000, s: 1, via: "button" },
      ]),
    ]);
    const bought = r.dictation[0]!.words[1]!;
    expect(bought).toMatchObject({ text: "bought", skipped: true, keys: 2 });
    expect(wordPriority(bought, null)).toBeCloseTo(0.4, 10);
    expect(r.dictation[0]!.words.filter((w) => w.unreached)).toHaveLength(4);
  });
});

describe("F8 — 지워도 초록이던 규칙을 무는 예", () => {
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

  it("«+1» — 세 번 나와 매번 0.4 인 낱말(0.300)이 한 번 0.5 인 낱말(0.250)보다 앞(§4.3 의 예)", () => {
    const alpha = word("alpha", { wrong: 5 });
    const beta = word("beta", { wrong: 5, hesitationMs: 2_400 });
    expect(wordPriority(alpha, 300)).toBeCloseTo(0.4, 10);
    expect(wordPriority(beta, 300)).toBeCloseTo(0.5, 10);
    const ranking = weakWordRanking([alpha, alpha, alpha, beta], 300);
    expect(ranking.map((w) => w.word)).toEqual(["alpha", "beta"]);
    expect(ranking[0]!.priority).toBeCloseTo(0.3, 10);
    expect(ranking[1]!.priority).toBeCloseTo(0.25, 10);
  });

  it("반의 «+1» — 세 학생이 0.2 씩(0.150)이 한 학생 0.25(0.125)보다 앞", () => {
    const one = (text: string, over: Partial<DictationWordSignal>) => [
      word(text, over),
    ];
    const ranking = classWeakWordRanking([
      { studentId: "가", ownLpm: 300, words: one("alpha", { wrong: 5 }) },
      { studentId: "나", ownLpm: 300, words: one("alpha", { wrong: 5 }) },
      { studentId: "다", ownLpm: 300, words: one("alpha", { wrong: 5 }) },
      {
        studentId: "라",
        ownLpm: 300,
        words: one("beta", { wrong: 5, hesitationMs: 2_400 }),
      },
    ]);
    expect(ranking.map((w) => [w.word, w.students])).toEqual([
      ["alpha", 3],
      ["beta", 1],
    ]);
    expect(ranking[0]!.priority).toBeCloseTo(0.15, 10);
    expect(ranking[1]!.priority).toBeCloseTo(0.125, 10);
  });

  it("다시 듣기 머문 시간 — 🔴 이탈과 겹친 문장 구간은 빼고 «뺐다»를 센다", () => {
    const sc = screen();
    const r = run([
      sc.packet("practice", 1, [
        { type: "sentence", t: 0, s: 0 },
        { type: "sentence", t: 2_000, s: 1 },
        { type: "hidden", t: 2_500 },
        { type: "visible", t: 10_000 },
        { type: "sentence", t: 11_000, s: 2 },
        { type: "back", t: 13_000 },
      ]),
    ]);
    const round = r.practice[0]!;
    expect(round.sentences.map((s) => [s.s, s.dwellMs])).toEqual([
      [0, 2_000],
      [1, 0],
      [2, 2_000],
    ]);
    expect(round.excludedSpans).toBe(1);
  });

  it("첫 반응 중앙값 — 이른 고름(음수)과 이탈과 겹친 반응은 빼고 따로 센다", () => {
    const one = (
      events: Parameters<ReturnType<typeof screen>["packet"]>[2],
    ) => {
      const sc = screen();
      return run(
        [
          sc.packet("listen", 1, [{ type: "play", t: 0 }]),
          sc.packet("question", 1, events),
        ],
        { state: { answers: [2], key: 2, carried: false } },
      );
    };
    const runs = [
      one([
        { type: "end", t: 10_000 },
        { type: "choose", t: 12_000, choice: 2 },
        { type: "confirm", t: 12_500, choice: 2 },
      ]),
      one([
        { type: "choose", t: 9_500, choice: 2 },
        { type: "end", t: 10_000 },
        { type: "confirm", t: 10_500, choice: 2 },
      ]),
      one([
        { type: "end", t: 10_000 },
        { type: "blur", t: 10_500 },
        { type: "focus", t: 30_000 },
        { type: "choose", t: 31_000, choice: 2 },
        { type: "confirm", t: 31_500, choice: 2 },
      ]),
    ];
    expect(studentSignalSummary(runs, []).firstReaction).toEqual({
      median: 2_000,
      n: 1,
      early: 1,
      excluded: 1,
    });
  });
});

describe("S1 · S7 — 들은 시간 · 이탈 구간 · 머뭇거림 자리 · 계약", () => {
  it("S1 — 들은 시간에서 버퍼링을 뺀다 · C26 — 끊음(stop)은 들은 구간의 끝", () => {
    const sc = screen();
    const r = run([
      sc.packet("listen", 1, [
        { type: "play", t: 0 },
        { type: "stall", t: 8_000, ms: 5_000 },
        { type: "end", t: 13_000 },
      ]),
      sc.packet("practice", 1, [
        { type: "play", t: 20_000, s: 0 },
        { type: "stop", t: 21_000, s: 0, at: 1_000 },
        { type: "play", t: 25_000, s: 1 },
        { type: "end", t: 27_000, s: 1 },
      ]),
    ]);
    expect(r.page.audio).toMatchObject({
      heardMs: 8_000 + 1_000 + 2_000,
      stalls: 1,
      stallMs: 5_000,
      cuts: 1,
    });
  });

  it("C1 · C2 · C3 — 끝이 닿기만 하면 겹침이 아니다 · 겹친 이탈은 합친다 · 안 돌아온 이탈은 마지막 시각까지", () => {
    const sc = screen();
    const [session] = sessionsOf([
      sc.packet("page", 0, [
        { type: "blur", t: 1_000 },
        { type: "hidden", t: 2_000 },
        { type: "focus", t: 3_000 },
        { type: "visible", t: 4_000 },
        { type: "hidden", t: 5_000 },
        { type: "open", t: 9_000, nav: "other", resume: false },
      ]),
    ]);
    expect(session!.away).toEqual([
      [1_000, 4_000],
      [5_000, 9_000],
    ]);
    expect(session!.hidden).toEqual({ count: 2, ms: 2_000 + 4_000 });
    expect(session!.blur).toEqual({ count: 1, ms: 2_000 });
    expect(overlapsAway(session!, 4_000, 4_500)).toBe(false);
    expect(overlapsAway(session!, 500, 1_000)).toBe(false);
    expect(overlapsAway(session!, 3_900, 4_100)).toBe(true);
    const r = run([
      sc.packet("page", 0, [
        { type: "blur", t: 1_000 },
        { type: "hidden", t: 2_000 },
        { type: "focus", t: 3_000 },
        { type: "visible", t: 4_000 },
      ]),
    ]);
    // 합친 이탈 — 가려짐 2초 + 초점 2초가 아니라 3초
    expect(r.page.awayMs).toBe(3_000);
  });

  it("C6 · C7 — «낱말 앞»은 낱말의 첫 칸 첫 글자만(don't 의 t 칸은 안) · 문턱과 같은 간격은 머뭇거림이 아니다", () => {
    const ctx: SignalItemContext = {
      itemId: nextUuid(),
      number: 1,
      type: "reply",
      answer: 1,
      sentences: [{ index: 0, speaker: "A", en: "I don't know." }],
    };
    const sc = screen();
    const r = run(
      [
        sc.packet("dictation", 1, [
          { type: "dictStart", t: 0, s: 0, form: "advanced" },
          ...keys(0, 0, [[1_000, "I"]]),
          ...keys(0, 1, [
            [2_500, "d"], // 앞 키와 꼭 1,500ms — 문턱과 같다(넘지 않음)
            [2_700, "o"],
            [2_900, "n"],
          ]),
          ...keys(0, 2, [[5_000, "t"]]), // 2.1초 — 칸의 첫 글자지만 낱말 안
          ...keys(0, 3, [
            [7_000, "k"], // 2초 — 낱말 앞
            [7_200, "n"],
            [7_400, "o"],
            [7_600, "w"],
          ]),
          { type: "done", t: 8_000, s: 0 },
        ]),
      ],
      { item: ctx },
    );
    expect(
      r.dictation[0]!.hesitations.map((h) => [h.word, h.where, h.ms]),
    ).toEqual([
      ["don't", "inside", 2_100],
      ["know", "before", 2_000],
    ]);
  });

  it("S23 · S24 — 계약: 2026년 앞의 보낸 때 · 차례가 거꾸로인 사건 · 마지막 사건보다 앞선 보낸 때는 받지 않는다", () => {
    const base = {
      v: 1,
      packetId: nextUuid(),
      session: nextUuid(),
      seq: 0,
      step: "page",
      round: 0,
      sentT: 100,
      sentAt: Date.UTC(2026, 0, 1),
      events: [
        { type: "blur", t: 10 },
        { type: "focus", t: 20 },
      ],
    };
    expect(practiceSignalPacketSchema.safeParse(base).success).toBe(true);
    expect(
      practiceSignalPacketSchema.safeParse({
        ...base,
        sentAt: Date.UTC(2025, 11, 31, 23, 59),
      }).success,
    ).toBe(false);
    expect(
      practiceSignalPacketSchema.safeParse({
        ...base,
        events: [
          { type: "blur", t: 20 },
          { type: "focus", t: 10 },
        ],
      }).success,
    ).toBe(false);
    expect(
      practiceSignalPacketSchema.safeParse({ ...base, sentT: 15 }).success,
    ).toBe(false);
  });
});

describe("S5 — 반 취약 유형은 학생마다 같은 무게(반 취약 낱말과 같은 결)", () => {
  it("많이 푼 학생 하나가 반의 정답률을 덮지 않는다 — 학생마다 정답률을 내고 모은다", () => {
    const type = (
      name: string,
      answered: number,
      correct: number,
      median: number,
    ): WeakType => ({
      type: name,
      answered,
      firstCorrect: correct,
      firstRate: Math.round((100 * correct) / answered),
      reaction: { median, n: answered },
      early: 0,
      relistenPlays: 0,
      relistenPerRun: 0,
    });
    const out = classWeakTypes([
      [type("number", 10, 10, 2_000)],
      [type("number", 1, 0, 6_000), type("gist", 1, 1, 3_000)],
    ]);
    expect(
      out.map((t) => [t.type, t.students, t.answered, t.firstRate, t.reaction]),
    ).toEqual([
      // 물음을 다 모으면 10/11 = 91% 지만, 학생마다 100 · 0 의 평균은 50
      ["number", 2, 11, 50, { median: 4_000, n: 2 }],
      ["gist", 1, 1, 100, { median: 3_000, n: 1 }],
    ]);
  });
});
