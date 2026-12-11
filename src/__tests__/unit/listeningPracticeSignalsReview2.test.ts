// @vitest-environment node
/**
 * 듣기평가 연습 신호 — 2차 검토(signals-review.md «2차» · B0 F2 S6)의 반영을 무는 시험(순수 함수 쪽). 검토의 탐침 차례
 * (D2 · D3 · D4)를 그대로 옮겼다(지어낸 문장 «I bought a new backpack yesterday.» · 심화형).
 *
 *  - 2F1: 넘긴 문장의 멈춘 낱말은 `skip` 에 실린 커서 자리(`slot` · `pos`)로 정한다. 새로 고친 화면은 칸을 비우고 커서를 첫
 *    빈칸에 두므로, 이 문장의 앞 화면에서 다 맞게 친 낱말은 멈춘 낱말이 아니다(커서 낱말부터 처음으로 «어느 화면에서도 다 못
 *    친» 낱말). 커서가 없는 꾸러미는 끝낸 화면에서 처음으로 다 못 친 낱말로 어림한다.
 *  - 2S1(리드 결정): 한 글자도 안 친 채 넘긴 문장은 커서가 첫 빈칸 낱말에 있다 — 그 낱말 하나가 «넘김», 나머지는 «닿지 않음».
 *  - 2S6: 살아남은 변이 N9(«못 푼 물음»을 `choice === null` 로) · N13(«닿지 않음»의 키 0 조건 뺌)을 무는 예.
 */
import { describe, expect, it } from "vitest";
import { practiceSignalPacketSchema } from "@/contracts/listeningPracticeSignals.contract";
import { examSignals } from "@/lib/english/listening/practice/signals/examSignals";
import {
  runSignals,
  type RunSignalInput,
} from "@/lib/english/listening/practice/signals/runSignals";
import { studentSignalSummary } from "@/lib/english/listening/practice/signals/summary";
import {
  itemContext,
  keys,
  nextUuid,
  screen,
} from "../helpers/listeningPracticeSignals";

const ITEM = itemContext(1, "reply", 2);
const run = (rows: RunSignalInput["rows"]) =>
  runSignals({
    runId: nextUuid(),
    itemId: ITEM.itemId,
    finished: true,
    dictationForm: "advanced",
    item: ITEM,
    state: { answers: [1, 2], key: 2, carried: false },
    rows,
  });
const twoScreens = () => [
  screen(nextUuid(), Date.UTC(2026, 11, 11, 1)),
  screen(nextUuid(), Date.UTC(2026, 11, 11, 2)),
];
const spell = (
  slot: number,
  text: string,
  from: number,
  startPos = 0,
): ReturnType<typeof keys> =>
  keys(
    1,
    slot,
    text.split("").map((ch, i): [number, string] => [from + i * 200, ch]),
    startPos,
  );
type Cursor = { slot: number; pos: number } | Record<string, never>;
const marks = (r: ReturnType<typeof run>) =>
  r.dictation[0]!.words.map((w) => [w.text, w.skipped, w.unreached]);

/** D3 — 앞 화면에서 i · bought 를 다 치고 새로 고침 → 뒤 화면에서 한 글자도 안 치고 넘김(커서는 첫 칸) */
const probeD3 = (cursor: Cursor) => {
  const [a, b] = twoScreens();
  return run([
    a!.packet("dictation", 1, [
      { type: "dictStart", t: 0, s: 1, form: "advanced" },
      { type: "end", t: 500, s: 1 },
      ...spell(0, "I", 1_000),
      ...spell(1, "bought", 1_800),
      { type: "leave", t: 4_000, via: "pagehide" },
    ]),
    b!.packet("page", 0, [{ type: "open", t: 0, nav: "reload", resume: true }]),
    b!.packet("dictation", 1, [
      { type: "dictStart", t: 1_000, s: 1, form: "advanced" },
      { type: "skip", t: 2_000, s: 1, via: "button", ...cursor },
    ]),
  ]);
};
/** D4 — 앞 화면에서 i · bou → 뒤로 가기 캐시로 살아난 화면(칸이 그대로)에서 ght · a 를 치고 넘김(커서는 new) */
const probeD4 = (cursor: Cursor) => {
  const [a, b] = twoScreens();
  return run([
    a!.packet("dictation", 1, [
      { type: "dictStart", t: 0, s: 1, form: "advanced" },
      { type: "end", t: 500, s: 1 },
      ...spell(0, "I", 1_000),
      ...spell(1, "bou", 1_800),
      { type: "leave", t: 3_000, via: "pagehide" },
    ]),
    // 살아난 화면은 문장 칸을 다시 열지 않는다(dictStart 없음) — 이어 친다
    b!.packet("dictation", 1, [
      ...spell(1, "ght", 1_000, 3),
      ...spell(2, "a", 2_000),
      { type: "skip", t: 3_000, s: 1, via: "enter", ...cursor },
    ]),
  ]);
};

describe("2F1 — 넘긴 문장의 멈춘 낱말은 커서 자리로(화면이 둘인 문장)", () => {
  it("계약 — skip 은 커서 자리(slot · pos)를 싣는다 · 둘 중 하나만은 거절 · 없는 꼴(옛 꾸러미)도 받는다", () => {
    const parse = (extra: object) =>
      practiceSignalPacketSchema.safeParse({
        v: 1,
        packetId: nextUuid(),
        session: nextUuid(),
        seq: 0,
        step: "dictation",
        round: 1,
        sentT: 10,
        sentAt: Date.UTC(2026, 11, 11),
        events: [{ type: "skip", t: 10, s: 1, via: "enter", ...extra }],
      }).success;
    expect(parse({ slot: 3, pos: 0 })).toBe(true);
    expect(parse({})).toBe(true);
    expect(parse({ slot: 3 })).toBe(false);
    expect(parse({ pos: 0 })).toBe(false);
    expect(parse({ slot: 80, pos: 0 })).toBe(false);
  });

  it("D3 새로 고침 — 앞 화면에서 다 친 i · bought 는 넘김이 아니다 · 멈춘 낱말은 a · 뒤 셋은 닿지 않음", () => {
    const expected = [
      ["i", false, false],
      ["bought", false, false],
      ["a", true, false],
      ["new", false, true],
      ["backpack", false, true],
      ["yesterday", false, true],
    ];
    expect(marks(probeD3({ slot: 0, pos: 0 }))).toEqual(expected);
    // 커서가 없는 꾸러미(옛 꼴)도 같은 낱말 — 끝낸 화면의 어림(i)에서 앞 화면이 다 친 낱말을 건너뛴다
    expect(marks(probeD3({}))).toEqual(expected);
    const summary = studentSignalSummary([probeD3({ slot: 0, pos: 0 })], []);
    expect(summary.weakWords.map((w) => w.word)).toEqual(["a"]);
  });

  it("D4 뒤로 가기 캐시 — 커서가 선 new 가 넘김 · 친 i 는 오답이 아니다 · 화면을 가로질러 다 친 bought 도", () => {
    const expected = [
      ["i", false, false],
      ["bought", false, false],
      ["a", false, false],
      ["new", true, false],
      ["backpack", false, true],
      ["yesterday", false, true],
    ];
    const r = probeD4({ slot: 3, pos: 0 });
    expect(marks(r)).toEqual(expected);
    expect(r.dictation[0]!.words[1]).toMatchObject({
      text: "bought",
      keys: 6,
      okLetters: 6,
    });
    // 커서가 없는 꾸러미(옛 꼴)도 — 끝낸 화면의 어림은 i(그 화면에서 안 침)지만 i · bought · a 는 화면을 가로질러 다 쳤다
    expect(marks(probeD4({}))).toEqual(expected);
  });

  it("한 화면에서 반쯤 친 낱말에 커서 — 그 낱말이 넘김(커서가 어림보다 먼저다)", () => {
    const sc = screen();
    const r = run([
      sc.packet("dictation", 1, [
        { type: "dictStart", t: 0, s: 1, form: "advanced" },
        ...spell(0, "I", 1_000),
        ...spell(1, "bo", 1_800),
        { type: "skip", t: 3_000, s: 1, via: "button", slot: 1, pos: 2 },
      ]),
    ]);
    expect(marks(r).filter(([, skipped]) => skipped)).toEqual([
      ["bought", true, false],
    ]);
  });
});

describe("2F1 — 커서가 홀로 일하는 때 · 화면을 가로지른 «다 침»은 자리로 센다", () => {
  it("키가 든 앞 꾸러미를 잃었다(재시도 뒤 버림) — 어림은 첫 낱말이지만 넘김 꾸러미의 커서가 new 를 짚는다", () => {
    const sc = screen();
    // 앞 꾸러미(i · bought · a 의 키)는 서버에 오지 않았다 — 넘김이 든 꾸러미만 왔다
    sc.packet("dictation", 1, [
      { type: "dictStart", t: 0, s: 1, form: "advanced" },
      ...spell(0, "I", 1_000),
      ...spell(1, "bought", 1_800),
      ...spell(2, "a", 3_400),
    ]);
    const r = run([
      sc.packet("dictation", 1, [
        { type: "skip", t: 40_000, s: 1, via: "button", slot: 3, pos: 0 },
      ]),
    ]);
    expect(marks(r)).toEqual([
      ["i", false, false],
      ["bought", false, false],
      ["a", false, false],
      ["new", true, false],
      ["backpack", false, true],
      ["yesterday", false, true],
    ]);
  });

  it("새로 고친 화면에서 같은 글자를 다시 친 것은 한 번 — bou 를 두 번 친 bought 는 다 친 것이 아니다(자리로 센다)", () => {
    const [a, b] = twoScreens();
    const r = run([
      a!.packet("dictation", 1, [
        { type: "dictStart", t: 0, s: 1, form: "advanced" },
        ...spell(0, "I", 1_000),
        ...spell(1, "bou", 1_800),
        { type: "leave", t: 3_000, via: "pagehide" },
      ]),
      b!.packet("dictation", 1, [
        { type: "dictStart", t: 1_000, s: 1, form: "advanced" },
        ...spell(0, "I", 2_000),
        ...spell(1, "bou", 2_800),
        { type: "skip", t: 4_000, s: 1, via: "button", slot: 1, pos: 3 },
      ]),
    ]);
    expect(marks(r).filter(([, skipped]) => skipped)).toEqual([
      ["bought", true, false],
    ]);
    expect(r.dictation[0]!.words[1]).toMatchObject({ keys: 6, okLetters: 6 });
  });
});

describe("2S1 — 한 글자도 안 친 채 넘긴 문장(리드 결정 · F5 규칙 그대로)", () => {
  it("D2 — 커서는 첫 빈칸 낱말 i 에 있다: i 하나가 넘김 · 나머지는 닿지 않음", () => {
    const sc = screen();
    const r = run([
      sc.packet("dictation", 1, [
        { type: "dictStart", t: 0, s: 1, form: "advanced" },
        { type: "end", t: 2_000, s: 1 },
        { type: "enter", t: 4_000, s: 1 },
        { type: "skip", t: 4_300, s: 1, via: "enter", slot: 0, pos: 0 },
      ]),
    ]);
    expect(r.dictation[0]).toMatchObject({ skipped: true, keys: 0 });
    expect(marks(r)).toEqual([
      ["i", true, false],
      ["bought", false, true],
      ["a", false, true],
      ["new", false, true],
      ["backpack", false, true],
      ["yesterday", false, true],
    ]);
    const summary = studentSignalSummary([r], []);
    expect(summary.dictation.unreachedWords).toBe(5);
    expect(summary.weakWords.map((w) => w.word)).toEqual(["i"]);
  });
});

describe("2S6 — 살아남은 변이를 무는 예", () => {
  it("N13 — 친 글자가 있는 낱말은 «닿지 않음»이 아니다(커서가 그 앞에 있어도 — 화면과 서버의 지면이 어긋난 꾸러미)", () => {
    const sc = screen();
    const r = run([
      sc.packet("dictation", 1, [
        { type: "dictStart", t: 0, s: 1, form: "advanced" },
        ...spell(0, "I", 1_000),
        ...spell(3, "ne", 1_800),
        { type: "skip", t: 3_000, s: 1, via: "button", slot: 1, pos: 0 },
      ]),
    ]);
    expect(marks(r)).toEqual([
      ["i", false, false],
      ["bought", true, false],
      ["a", false, true],
      ["new", false, false],
      ["backpack", false, true],
      ["yesterday", false, true],
    ]);
  });

  it("N9 — 안 끝난 실전에서 아직 안 온 걸음(고름 없음 · 시간이 넘기지 않음)은 «못 푼 물음»이 아니다", () => {
    const i1 = itemContext(1, "reply", 2);
    const i2 = itemContext(2, "number", 3);
    const fact = (
      item: typeof i1,
      choice: number | null,
      timedOut: boolean,
    ) => ({
      itemId: item.itemId,
      type: item.type,
      answer: item.answer,
      choice,
      timedOut,
    });
    const sc = screen();
    const e = examSignals({
      examId: nextUuid(),
      finished: false,
      timeUp: null,
      steps: [[fact(i1, 2, false)], [fact(i2, null, false)]],
      rows: [
        sc.packet("exam", 0, [
          { type: "shown", t: 0 },
          { type: "play", t: 500 },
          { type: "end", t: 30_500 },
          { type: "choose", t: 31_000, choice: 2 },
          { type: "next", t: 32_000, by: "student" },
        ]),
      ],
    });
    expect(e.unanswered).toBe(0);
    expect(e.steps[1]!.items[0]).toMatchObject({
      choice: null,
      correct: null,
      timedOut: false,
    });
  });
});
