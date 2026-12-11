// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

// 카드 재료는 서버 전용 파일이다 — 시험(node)에서는 그 표지를 비운다
vi.mock("server-only", () => ({}));
import {
  BOARD_DIFFICULTIES,
  boardAnswer,
  boardClose,
  boardFinish,
  boardOpen,
  boardQuestion,
  boardStart,
  boardSummary,
  boardTargetMs,
  pickBoardCards,
  resolveBoardFeedback,
  type BoardPick,
  type BoardQuestion,
  type BoardState,
} from "@/lib/math-arcade/board";
import { arcadeBoardCards } from "@/lib/math-arcade/boardCards";
import { arcadeRng } from "@/lib/math-arcade/rng";
import { readingTargetMs, streakWindowMs } from "@/lib/math-arcade/streak";
import type { ArcadeBoardCard } from "@/lib/math-arcade/types";
import { cardFixes } from "@/lib/math-explorers/conceptSentenceFixes";
import {
  definitionCards,
  definitionSourceCards,
  definitionUnits,
  gradeLabel,
} from "@/lib/math-explorers/definition-cards";

/**
 * 수학 오락실 C «복습판 뒤집기»의 계산 — 화면 없이 순수 함수만 본다.
 *
 * 재료는 탐험 카드다. 보기를 기계로 지어내지 않으므로(합의 2026-12-11) 물음은 카드의 글에서만 나온다:
 * 빈칸 하나(다른 빈칸은 원래 낱말로 채움 · 보기는 카드의 낱말 넷) · 함정 문장 ○×.
 * 판의 맞음 · 틀림은 그 판의 기록으로만 남는다 — 그래서 상태는 씨앗과 누른 차례만으로 다시 지을 수 있어야 한다.
 */
const GRADES = ["초3", "초4", "초5", "초6", "중1", "중2", "중3"] as const;

/** 손으로 지은 카드 — 판의 흐름은 실제 카드의 글과 무관하게 본다. */
function fakeCard(n: number): ArcadeBoardCard {
  return {
    id: `card-${n}`,
    name: `개념 ${n}`,
    pieces: [`${n}번 문장은 `, `에서 `, `로 끝난다.`],
    words: [`첫${n}`, `둘${n}`, `틀린${n}`, `다른${n}`],
    trap: `${n}번 개념은 언제나 참이다.`,
    truth: n % 2 === 0,
    explanation: `${n}번 개념의 까닭이야.`,
  };
}
const fakeCards = (count: number) =>
  Array.from({ length: count }, (_, i) => fakeCard(i + 1));

/** 물음 셋 가운데 어느 것인가 — 첫 빈칸 · 둘째 빈칸 · 함정. */
const slotOf = (question: BoardQuestion) =>
  question.kind === "blank" ? `blank${question.blank}` : "trap";

function asked(state: BoardState): BoardQuestion {
  if (!state.question) throw new Error("열린 물음이 없다");
  return state.question;
}

type How = "right" | "wrong" | "pass";
function pickFor(question: BoardQuestion, how: How): BoardPick {
  if (how === "pass") return null;
  if (question.kind === "blank")
    return how === "right"
      ? question.answerIndex
      : (question.answerIndex + 1) % question.choices.length;
  return how === "right" ? question.answer : !question.answer;
}
/** 칸을 열어 답한다 — feedback 까지. */
function answerCell(
  state: BoardState,
  cell: number,
  how: How,
  elapsedMs = 1000,
): BoardState {
  const asking = boardOpen(state, cell);
  if (asking.phase !== "asking") throw new Error(`칸 ${cell} 이 열리지 않았다`);
  return boardAnswer(asking, pickFor(asked(asking), how), elapsedMs);
}
/** 칸을 열어 답하고 닫는다. */
const playCell = (
  state: BoardState,
  cell: number,
  how: How,
  elapsedMs?: number,
) => boardClose(answerCell(state, cell, how, elapsedMs));

describe("정사각형 빙고", () => {
  it.each([
    ["easy", 30, 3],
    ["normal", 30, 4],
    ["hard", 30, 5],
    ["hard", 24, 4],
    ["normal", 15, 3],
    ["hard", 8, 0],
  ] as const)("%s · %i장 → 한 변 %i칸", (difficulty, count, size) => {
    const state = boardStart(fakeCards(count), 41, difficulty);
    expect(state.size).toBe(size);
    expect(state.cells).toHaveLength(size ** 2);
    expect(state.phase).toBe(size ? "board" : "done");
    expect(state.cleared).toBe(false);
  });

  it.each([
    [0, 1, 2],
    [0, 3, 6],
    [0, 4, 8],
    [2, 4, 6],
  ])("가로 · 세로 · 대각선 (%i,%i,%i)은 풀이를 닫을 때 지워진다", (a, b, c) => {
    let state = boardStart(fakeCards(12), 41, "easy");
    state = playCell(playCell(state, a, "right"), b, "right");
    const feedback = answerCell(state, c, "right");
    expect(feedback.phase).toBe("feedback");
    expect(feedback.removed).toBe(0);
    expect(feedback.cells[c]?.state).toBe("flipped");
    expect(boardClose(feedback)).toMatchObject({
      removed: 3,
      lines: 1,
      chains: 0,
      phase: "board",
      nextCard: 12,
    });
  });

  it("겹친 가로 · 세로 두 줄을 한 번에 지운다", () => {
    let state = boardStart(fakeCards(14), 41, "easy");
    for (const slot of [1, 3, 5, 7, 4]) state = playCell(state, slot, "right");
    expect(state).toMatchObject({
      removed: 5,
      lines: 2,
      chains: 0,
      nextCard: 14,
    });
    expect(state.cells.every((cell) => cell?.state === "closed")).toBe(true);
  });

  it("카드는 제 열에서 순서를 보존하고, 덱 끝에서는 위쪽을 비워 둔다", () => {
    let state = boardStart(fakeCards(11), 41, "easy");
    state = playCell(state, 0, "wrong");
    for (const slot of [6, 7, 8]) state = playCell(state, slot, "right");
    expect(state.cells.map((cell) => cell?.card.id ?? null)).toEqual([
      "card-10",
      "card-11",
      null,
      "card-1",
      "card-2",
      "card-3",
      "card-4",
      "card-5",
      "card-6",
    ]);
    expect(state.cells[3]).toMatchObject({
      state: "retry",
      attempts: 1,
      firstMark: "wrong",
    });
    expect(boardOpen(state, 2)).toBe(state);
    expect(boardOpen(state, 3).question).toEqual(
      boardQuestion(fakeCard(1), 1, 41),
    );
  });

  it("낙하 후 빈 칸과 뒤집힌 카드로 이룬 대각선은 연쇄로 지운다", () => {
    let state = boardStart(fakeCards(9), 41, "easy");
    for (const slot of [0, 1, 5, 6, 7]) state = playCell(state, slot, "right");
    expect(state.removed).toBe(0);
    const { next, waves } = resolveBoardFeedback(answerCell(state, 8, "right"));
    expect(waves.map((wave) => wave.removed)).toEqual([[6, 7, 8], [4, 8], [3]]);
    expect(next).toMatchObject({
      removed: 6,
      lines: 3,
      chains: 2,
      phase: "board",
    });
    expect(next.cells.map((cell) => cell?.card.id ?? null)).toEqual([
      null,
      null,
      null,
      null,
      null,
      null,
      "card-4",
      "card-5",
      "card-3",
    ]);
  });

  it("세로줄을 지운 뒤 덱이 한 장만 남으면 그 열의 바닥까지 떨어진다", () => {
    let state = boardStart(fakeCards(10), 41, "easy");
    for (const slot of [0, 3, 6]) state = playCell(state, slot, "right");
    expect([0, 3, 6].map((slot) => state.cells[slot]?.card.id ?? null)).toEqual(
      [null, null, "card-10"],
    );
  });

  it("마지막 카드도 지워야 클리어하고, 지운 카드의 첫 답을 끝까지 보존한다", () => {
    let state = boardStart(fakeCards(10), 41, "easy");
    state = playCell(state, 0, "wrong");
    expect(boardFinish(state).cleared).toBe(false);
    for (let answers = 0; answers < 10; answers++) {
      const slot = state.cells.findIndex(
        (cell) => cell && cell.state !== "flipped",
      );
      if (slot < 0) throw new Error("열 카드가 없다");
      const feedback = answerCell(state, slot, "right");
      expect(feedback.cleared).toBe(false);
      state = boardClose(feedback);
    }
    expect(state).toMatchObject({ cleared: true, removed: 10, phase: "done" });
    expect(state.cells).toEqual(Array(9).fill(null));
    expect(boardSummary(state)).toMatchObject({
      score: 9,
      total: 10,
      marks: ["wrong", ...Array(9).fill("right")],
    });
  });
});

/** 얼린 값은 고치려 하면 던진다(모듈은 엄격 모드) — 순수 함수인지 본다. */
function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const inner of Object.values(value)) deepFreeze(inner);
  }
  return value;
}

describe("재료 — 탐험 카드를 판의 카드로", () => {
  it("학년 일곱 모두 어려움 판을 채우고도 카드가 남는다", () => {
    for (const grade of GRADES)
      expect(arcadeBoardCards(grade).length, grade).toBeGreaterThan(25);
  });

  it("화면에 나가는 카드를 단원 차례 · 단원 안 차례 그대로, 판에 쓰는 칸만 옮긴다 — 빠진 카드가 없다", () => {
    for (const grade of GRADES) {
      const expected = definitionUnits
        .filter((unit) => gradeLabel(unit.grade) === grade)
        .flatMap((unit) =>
          definitionCards.filter((card) => card.unit === unit.id),
        )
        .map((card) => ({
          id: card.id,
          name: card.name,
          pieces: card.pieces,
          words: card.words,
          trap: card.trap,
          truth: card.truth,
          explanation: card.explanation,
        }));
      expect(arcadeBoardCards(grade), grade).toEqual(expected);
    }
    // 모양이 어긋나 걸러진 카드가 있으면 여기서 수가 모자란다
    expect(GRADES.flatMap((grade) => arcadeBoardCards(grade))).toHaveLength(
      definitionCards.length,
    );
  });

  it("문장 고침을 입은 글로 나온다 — 고치기 전 원본을 읽지 않는다", () => {
    const byId = new Map(
      GRADES.flatMap((grade) => arcadeBoardCards(grade)).map((card) => [
        card.id,
        card,
      ]),
    );
    let checked = 0;
    for (const [id, fix] of Object.entries(cardFixes)) {
      const card = byId.get(id);
      expect(card, id).toBeDefined();
      if (!card) continue;
      if (fix.name !== undefined) expect(card.name, id).toBe(fix.name);
      if (fix.pieces) expect(card.pieces, id).toEqual(fix.pieces);
      if (fix.words) expect(card.words, id).toEqual(fix.words);
      if (fix.trap !== undefined) expect(card.trap, id).toBe(fix.trap);
      if (fix.truth !== undefined) expect(card.truth, id).toBe(fix.truth);
      if (fix.explanation !== undefined)
        expect(card.explanation, id).toBe(fix.explanation);
      checked += 1;
    }
    expect(checked).toBeGreaterThan(0);
    // 닻 하나 — 전개도는 «틀림»으로 고친 카드다. 원본의 낱말과 달라야 고침을 읽은 것이다.
    const source = definitionSourceCards.find((card) => card.id === "g6-net");
    expect(byId.get("g6-net")?.words).toEqual([
      "모서리",
      "평면",
      "넓이",
      "공간",
    ]);
    expect(source?.words).not.toEqual(byId.get("g6-net")?.words);
  });

  it("모르는 학년이면 빈 목록이다", () => {
    for (const grade of ["", "초2", "중4", "고1", "3", "초 3", "g3"])
      expect(arcadeBoardCards(grade), `«${grade}»`).toEqual([]);
  });

  it("탐험 카드는 모두 조각 셋 · 서로 다른 낱말 넷이다 — 하나라도 어긋나면 빈칸 물음이 서지 않는다", () => {
    // 판의 카드가 아니라 원천 목록을 본다 — 판은 어긋난 카드를 걸러 내므로, 걸러 낸 뒤를 보면 어긋난 카드가 안 보인다
    expect(definitionCards.length).toBeGreaterThan(200);
    for (const card of definitionCards) {
      expect(card.pieces, card.id).toHaveLength(3);
      expect(card.words, card.id).toHaveLength(4);
      expect(new Set(card.words).size, card.id).toBe(4);
      for (const word of card.words) expect(word.trim(), card.id).not.toBe("");
      expect(card.name.trim(), card.id).not.toBe("");
      expect(card.trap.trim(), card.id).not.toBe("");
      expect(card.explanation.trim(), card.id).not.toBe("");
    }
    // 그래서 걸러진 카드가 없다 — 학년 일곱의 판 카드를 모으면 탐험 카드 전부가 한 번씩이다
    const onBoards = GRADES.flatMap((grade) =>
      arcadeBoardCards(grade).map((card) => card.id),
    );
    expect([...onBoards].sort()).toEqual(
      definitionCards.map((card) => card.id).sort(),
    );
  });

  it("모양이 어긋난 카드는 판에 올리지 않는다 — 조각이 셋이 아니거나, 낱말이 넷이 아니거나, 낱말이 겹치면", async () => {
    // 지금 탐험 카드에는 그런 카드가 없다(위 시험). 그래서 어긋난 카드를 끼운 목록으로 바꿔 끼워, 거르는 줄이 정말 거르는지 본다 —
    // 거르지 않으면 빈칸 문장에 «undefined» 가 찍히거나 같은 보기가 둘 나온다.
    const base = definitionCards.find((card) => card.id === "g3-place");
    if (!base) throw new Error("g3-place 카드가 없다");
    const [w0, w1, w2, w3] = base.words;
    const cards = [
      base,
      { ...base, id: "two-pieces", pieces: base.pieces.slice(0, 2) },
      { ...base, id: "four-pieces", pieces: [...base.pieces, "덧"] },
      { ...base, id: "three-words", words: base.words.slice(0, 3) },
      { ...base, id: "five-words", words: [...base.words, "덧"] },
      // 서로 다른 낱말은 넷인데 수가 다섯 — 겹침만 세면 지나간다
      { ...base, id: "five-words-one-twin", words: [w0, w1, w2, w3, w3] },
      { ...base, id: "same-words", words: [w0, w1, w2, w2] },
      { ...base, id: "fine-clone" },
    ];
    vi.resetModules();
    vi.doMock(
      "@/lib/math-explorers/definition-cards",
      async (importOriginal) => ({
        ...(await importOriginal<Record<string, unknown>>()),
        definitionCards: cards,
      }),
    );
    try {
      const mocked = await import("@/lib/math-arcade/boardCards");
      expect(mocked.arcadeBoardCards("초3").map((card) => card.id)).toEqual([
        "g3-place",
        "fine-clone",
      ]);
    } finally {
      vi.doUnmock("@/lib/math-explorers/definition-cards");
      vi.resetModules();
    }
  });

  it("모든 카드의 물음 셋이 선다 — 빈칸의 정답은 보기에 꼭 한 번, 채우면 뜻 문장 전체", () => {
    const definitionOf = new Map(
      definitionCards.map((card) => [card.id, card.definition]),
    );
    let blanks = 0;
    let traps = 0;
    for (const grade of GRADES)
      for (const card of arcadeBoardCards(grade))
        for (const seed of [1, 20261211, 987654321]) {
          const three = [0, 1, 2].map((attempt) =>
            boardQuestion(card, attempt, seed),
          );
          expect(three.map(slotOf).sort(), card.id).toEqual([
            "blank0",
            "blank1",
            "trap",
          ]);
          for (const question of three) {
            if (question.kind === "trap") {
              traps += 1;
              expect(question, card.id).toEqual({
                kind: "trap",
                statement: card.trap,
                answer: card.truth,
                why: card.explanation,
              });
              continue;
            }
            blanks += 1;
            const answer = card.words[question.blank];
            // 보기는 사람이 쓴 낱말 넷 그대로 — 더하지도 빼지도 않는다
            expect([...question.choices].sort(), card.id).toEqual(
              [...card.words].sort(),
            );
            expect(
              question.choices.filter((choice) => choice === answer),
              card.id,
            ).toHaveLength(1);
            expect(question.choices[question.answerIndex], card.id).toBe(
              answer,
            );
            expect(question.before + answer + question.after, card.id).toBe(
              question.why,
            );
            // 탐험 화면이 보이는 뜻 문장과 글자 그대로 같다
            expect(question.why, card.id).toBe(definitionOf.get(card.id));
            expect(question.why, card.id).toBe(
              card.pieces[0] +
                card.words[0] +
                card.pieces[1] +
                card.words[1] +
                card.pieces[2],
            );
          }
        }
    expect(traps).toBe(definitionCards.length * 3);
    expect(blanks).toBe(definitionCards.length * 3 * 2);
  });
});

describe("pickBoardCards — 씨앗에서 시작하는 고리 덱", () => {
  it("목록을 고치지 않고 씨앗이 정한 시작 자리부터 끝까지 한 바퀴 돈다", () => {
    const cards = deepFreeze(fakeCards(30));
    const starts = new Set<number>();
    for (let seed = 1; seed <= 200; seed++) {
      const picked = pickBoardCards(cards, seed);
      const start = cards.indexOf(picked[0]);
      starts.add(start);
      expect(start).toBeGreaterThanOrEqual(0);
      expect(picked).toEqual([...cards.slice(start), ...cards.slice(0, start)]);
      expect(pickBoardCards(cards, seed)).toEqual(picked);
    }
    expect(starts.size).toBe(cards.length);
    expect(cards).toEqual(fakeCards(30));
  });

  it("빈 덱과 이상한 씨앗도 다룬다", () => {
    const cards = fakeCards(14);
    expect(pickBoardCards([], 3)).toEqual([]);
    for (const seed of [0, -1, 1.5, Number.NaN, 2 ** 40, -(2 ** 33)])
      expect(new Set(pickBoardCards(cards, seed))).toEqual(new Set(cards));
  });
});

describe("boardQuestion — 칸을 열 때마다의 물음", () => {
  const card: ArcadeBoardCard = {
    id: "prime",
    name: "소수",
    pieces: ["", " 중에서 약수가 ", "뿐인 수."],
    words: ["1보다 큰 자연수", "1과 자기 자신", "4의 배수", "1"],
    trap: "1은 약수가 1뿐이므로 소수이다.",
    truth: false,
    explanation: "1의 약수는 1개이므로 소수가 아니야.",
  };
  const seedWhere = (slots: string) => {
    for (let seed = 1; seed <= 500; seed++)
      if (
        [0, 1, 2].map((a) => slotOf(boardQuestion(card, a, seed))).join() ===
        slots
      )
        return seed;
    throw new Error(`차례 ${slots} 를 내는 씨앗이 없다`);
  };

  it("첫 빈칸 — 둘째 빈칸은 원래 낱말로 채워 보인다", () => {
    const question = boardQuestion(card, 0, seedWhere("blank0,blank1,trap"));
    expect(question).toMatchObject({
      kind: "blank",
      blank: 0,
      before: "",
      after: " 중에서 약수가 1과 자기 자신뿐인 수.",
      why: "1보다 큰 자연수 중에서 약수가 1과 자기 자신뿐인 수.",
    });
    if (question.kind !== "blank") throw new Error("빈칸 물음이 아니다");
    expect(question.choices[question.answerIndex]).toBe("1보다 큰 자연수");
  });

  it("둘째 빈칸 — 첫 빈칸은 원래 낱말로 채워 보인다", () => {
    const question = boardQuestion(card, 1, seedWhere("blank0,blank1,trap"));
    expect(question).toMatchObject({
      kind: "blank",
      blank: 1,
      before: "1보다 큰 자연수 중에서 약수가 ",
      after: "뿐인 수.",
      why: "1보다 큰 자연수 중에서 약수가 1과 자기 자신뿐인 수.",
    });
    if (question.kind !== "blank") throw new Error("빈칸 물음이 아니다");
    expect(question.choices[question.answerIndex]).toBe("1과 자기 자신");
  });

  it("함정 문장 — 문장 · 참거짓 · 까닭을 카드 그대로", () => {
    expect(boardQuestion(card, 2, seedWhere("blank0,blank1,trap"))).toEqual({
      kind: "trap",
      statement: "1은 약수가 1뿐이므로 소수이다.",
      answer: false,
      why: "1의 약수는 1개이므로 소수가 아니야.",
    });
  });

  it("다시 열면 다른 물음이다 — 셋을 돌리고 넷째부터 처음 물음으로 돌아간다", () => {
    for (const seed of [1, 2, 3, 20261211]) {
      const slots = [0, 1, 2, 3, 4, 5, 6].map((attempt) =>
        slotOf(boardQuestion(card, attempt, seed)),
      );
      expect(new Set(slots.slice(0, 3)).size).toBe(3);
      expect(slots.slice(3, 6)).toEqual(slots.slice(0, 3));
      expect(slots[6]).toBe(slots[0]);
      // 이웃한 두 번은 늘 다르다(셋째 → 넷째도)
      for (let attempt = 1; attempt < slots.length; attempt++)
        expect(slots[attempt]).not.toBe(slots[attempt - 1]);
    }
  });

  it("물음의 차례는 씨앗이 정한다 — 여섯 가지 차례가 다 나온다", () => {
    const orders = new Set<string>();
    for (let seed = 1; seed <= 200; seed++)
      orders.add(
        [0, 1, 2].map((a) => slotOf(boardQuestion(card, a, seed))).join(),
      );
    expect(orders.size).toBe(6);
  });

  it("같은 씨앗의 한 판에서도 카드마다 차례가 다르다 — 첫 물음이 한 가지로 쏠리지 않는다", () => {
    const first = { blank0: 0, blank1: 0, trap: 0 };
    let total = 0;
    for (const grade of GRADES)
      for (const each of arcadeBoardCards(grade)) {
        const slot = slotOf(boardQuestion(each, 0, 20261211));
        first[slot as keyof typeof first] += 1;
        total += 1;
      }
    for (const count of Object.values(first)) {
      expect(count / total).toBeGreaterThan(0.2);
      expect(count / total).toBeLessThan(0.47);
    }
  });

  it("같은 카드 · 같은 번째 · 같은 씨앗이면 글자 그대로 같은 물음이다 — 보기 섞기도 씨앗으로 고정", () => {
    for (const seed of [1, 7, 20261211])
      for (const attempt of [0, 1, 2, 3])
        expect(boardQuestion(card, attempt, seed)).toEqual(
          boardQuestion(card, attempt, seed),
        );
  });

  it("보기의 차례는 씨앗에 따라 달라지고 정답 자리가 한쪽으로 쏠리지 않는다", () => {
    const orders = new Set<string>();
    const at = [0, 0, 0, 0];
    let total = 0;
    for (const grade of GRADES)
      for (const each of arcadeBoardCards(grade))
        for (const seed of [1, 2, 3, 4])
          for (const attempt of [0, 1, 2]) {
            const question = boardQuestion(each, attempt, seed);
            if (question.kind !== "blank") continue;
            at[question.answerIndex] += 1;
            total += 1;
            if (each.id === "g3-place" && question.blank === 0)
              orders.add(question.choices.join("|"));
          }
    expect(orders.size).toBeGreaterThan(1);
    for (const count of at) {
      expect(count / total).toBeGreaterThan(0.2);
      expect(count / total).toBeLessThan(0.3);
    }
  });

  it("같은 물음으로 돌아와도 보기는 새로 섞인다 — 자리로 외워 맞히지 않게", () => {
    let same = 0;
    let moved = 0;
    for (const grade of GRADES)
      for (const each of arcadeBoardCards(grade))
        for (const attempt of [0, 1, 2]) {
          const firstTime = boardQuestion(each, attempt, 11);
          const again = boardQuestion(each, attempt + 3, 11);
          expect(slotOf(again)).toBe(slotOf(firstTime));
          if (firstTime.kind !== "blank" || again.kind !== "blank") continue;
          expect([...again.choices].sort()).toEqual(
            [...firstTime.choices].sort(),
          );
          if (again.choices.join("|") === firstTime.choices.join("|"))
            same += 1;
          else moved += 1;
        }
    // 넷을 섞으면 스물넷에 한 번은 같은 차례가 나온다 — 대부분은 달라야 한다
    expect(moved).toBeGreaterThan(same * 5);
  });

  it("번째가 이상해도(음수 · 소수 · NaN) 던지지 않고 물음을 낸다", () => {
    for (const attempt of [-1, 0.5, Number.NaN, 1e9])
      expect(() => boardQuestion(card, attempt, 1)).not.toThrow();
    expect(boardQuestion(card, -1, 1)).toEqual(boardQuestion(card, 0, 1));
    expect(boardQuestion(card, 1.9, 1)).toEqual(boardQuestion(card, 1, 1));
  });

  it("받은 카드를 고치지 않는다", () => {
    const frozen = deepFreeze(fakeCard(1));
    for (const attempt of [0, 1, 2])
      expect(() => boardQuestion(frozen, attempt, 9)).not.toThrow();
    expect(frozen).toEqual(fakeCard(1));
  });

  it("목표 시간은 보이는 글(문장 + 보기)을 읽는 시간이다", () => {
    const seed = seedWhere("blank0,blank1,trap");
    const blank = boardQuestion(card, 0, seed);
    const trap = boardQuestion(card, 2, seed);
    if (blank.kind !== "blank" || trap.kind !== "trap")
      throw new Error("차례가 다르다");
    expect(boardTargetMs(trap)).toBe(readingTargetMs(card.trap));
    expect(boardTargetMs(blank)).toBe(
      readingTargetMs(blank.before + blank.after + card.words.join("")),
    );
    // 보기 넷도 읽어야 하므로 문장만 읽는 것보다 길다
    expect(boardTargetMs(blank)).toBeGreaterThan(
      readingTargetMs(blank.before + blank.after),
    );
    for (const grade of GRADES)
      for (const each of arcadeBoardCards(grade))
        for (const attempt of [0, 1, 2]) {
          const target = boardTargetMs(boardQuestion(each, attempt, 3));
          expect(target).toBeGreaterThanOrEqual(4000);
          expect(target).toBeLessThanOrEqual(20000);
        }
  });
});

describe("판의 흐름", () => {
  const SEED = 20261211;
  const start = () => boardStart(fakeCards(16), SEED);
  /** 첫 물음이 그 꼴인 첫 칸. */
  const cellWith = (state: BoardState, kind: BoardQuestion["kind"]) => {
    const index = state.cells.findIndex(
      (cell) => cell && boardQuestion(cell.card, 0, state.seed).kind === kind,
    );
    if (index < 0) throw new Error(`첫 물음이 ${kind} 인 칸이 없다`);
    return index;
  };

  it("처음 — 받은 차례대로 기본 4×4 판에 닫힌 카드를 놓는다", () => {
    expect(start()).toMatchObject({
      seed: SEED,
      size: 4,
      cells: fakeCards(16).map((card) => ({
        card,
        state: "closed",
        attempts: 0,
        firstMark: null,
      })),
      nextCard: 16,
      marks: [],
      open: null,
      question: null,
      feedback: null,
      removed: 0,
      lines: 0,
      chains: 0,
      phase: "board",
    });
  });

  it("칸을 열면 그 카드의 첫 물음이 열린다", () => {
    const asking = boardOpen(start(), 4);
    expect(asking.phase).toBe("asking");
    expect(asking.open).toBe(4);
    expect(asking.question).toEqual(boardQuestion(fakeCard(5), 0, SEED));
    expect(asking.feedback).toBeNull();
    // 여는 순간 바뀌는 것은 그 칸의 «연 횟수»뿐이다 — 칸의 상태 · 첫 답 · 다른 칸은 그대로
    expect(asking.cells).toEqual(
      start().cells.map((cell, index) =>
        index === 4 ? { ...cell, attempts: 1 } : cell,
      ),
    );
    expect(asking.marks).toEqual([]);
  });

  it("«연 횟수»는 여는 순간 오르고 답할 때는 그대로다 — «칸 번호 + 연 횟수»가 물음 하나의 열쇠다", () => {
    // 화면은 이 열쇠로 시간을 재고 «연속 시간» 막대를 다시 채운다. 답하는 순간 값이 바뀌면 풀이를 보는 동안 막대가 다시 찬다.
    let state = start();
    const keys: string[] = [];
    for (const how of ["wrong", "pass", "right"] as const) {
      const before = state.cells[6]?.attempts ?? -1;
      const asking = boardOpen(state, 6);
      const feedback = boardAnswer(asking, pickFor(asked(asking), how), 1000);
      expect(asking.cells[6]?.attempts).toBe(before + 1);
      expect(feedback.cells[6]?.attempts).toBe(before + 1);
      // 열려 있는 물음은 묻는 동안에도 풀이 동안에도 «연 횟수 − 1»번째 물음이다
      for (const shown of [asking, feedback])
        expect(shown.question).toEqual(
          boardQuestion(fakeCard(7), (shown.cells[6]?.attempts ?? 0) - 1, SEED),
        );
      keys.push(`${asking.open}-${asking.cells[6]?.attempts}`);
      state = boardClose(feedback);
      expect(state.cells[6]?.attempts).toBe(before + 1);
    }
    expect(keys).toEqual(["6-1", "6-2", "6-3"]);
    // 열지 않은 칸의 횟수는 그대로다
    expect(
      state.cells.filter((cell) => cell && cell.attempts > 0),
    ).toHaveLength(1);
  });

  it("맞히면 칸이 뒤집힌다 — 닫으면 판으로 돌아온다", () => {
    const asking = boardOpen(start(), 4);
    const pick = pickFor(asked(asking), "right");
    const feedback = boardAnswer(asking, pick, 1200);
    expect(feedback.phase).toBe("feedback");
    expect(feedback.feedback).toEqual({ pick, mark: "right" });
    // feedback 동안 물음이 남아 있어야 화면이 정답과 까닭을 보인다
    expect(feedback.open).toBe(4);
    expect(feedback.question).toEqual(asking.question);
    expect(feedback.cells[4]).toEqual({
      card: fakeCard(5),
      state: "flipped",
      attempts: 1,
      firstMark: "right",
    });
    expect(feedback.marks).toEqual(["right"]);
    expect(feedback.missed).toEqual([]);
    expect(feedback.elapsedMs).toBe(1200);

    const closed = boardClose(feedback);
    expect(closed.phase).toBe("board");
    expect(closed.open).toBeNull();
    expect(closed.question).toBeNull();
    expect(closed.feedback).toBeNull();
    expect(closed.cells).toEqual(feedback.cells);
  });

  it("틀리면 «다시 볼 칸»이 된다", () => {
    const feedback = answerCell(start(), 7, "wrong");
    expect(feedback.feedback?.mark).toBe("wrong");
    expect(feedback.cells[7]).toMatchObject({
      state: "retry",
      attempts: 1,
      firstMark: "wrong",
    });
    expect(feedback.marks).toEqual(["wrong"]);
    expect(feedback.missed).toHaveLength(1);
  });

  it("«아직 모르겠어요»(null)도 «다시 볼 칸»이 된다 — 틀림과 달리 pass 로 남는다", () => {
    const feedback = answerCell(start(), 7, "pass");
    expect(feedback.feedback).toEqual({ pick: null, mark: "pass" });
    expect(feedback.cells[7]).toMatchObject({
      state: "retry",
      attempts: 1,
      firstMark: "pass",
    });
    expect(feedback.missed).toHaveLength(1);
    expect(feedback.missed[0]?.mine).toBe("모르겠어요");
  });

  it("다시 볼 칸을 다시 열면 같은 카드의 다른 물음이 나온다 — 세 번 다 다르고 넷째에 처음 물음", () => {
    let state = start();
    const seen: string[] = [];
    for (let attempt = 0; attempt < 4; attempt++) {
      const asking = boardOpen(state, 2);
      expect(asking.question).toEqual(
        boardQuestion(fakeCard(3), attempt, SEED),
      );
      seen.push(slotOf(asked(asking)));
      state = boardClose(boardAnswer(asking, null, 500));
      expect(state.cells[2]).toMatchObject({
        state: "retry",
        attempts: attempt + 1,
      });
    }
    expect(new Set(seen.slice(0, 3)).size).toBe(3);
    expect(seen[3]).toBe(seen[0]);
  });

  it("뒤집은 칸은 못 연다 · 없는 칸도 못 연다 — 상태 그대로", () => {
    const state = playCell(start(), 0, "right");
    expect(state.cells[0]?.state).toBe("flipped");
    expect(boardOpen(state, 0)).toBe(state);
    for (const index of [-1, 16, 1.5, Number.NaN, Number.POSITIVE_INFINITY])
      expect(boardOpen(state, index), `칸 ${index}`).toBe(state);
  });

  it("꼴이 안 맞는 답은 받지 않는다 — 상태 그대로", () => {
    const board = start();
    const blank = boardOpen(board, cellWith(board, "blank"));
    for (const pick of [true, false, 4, -1, 1.5, Number.NaN] as BoardPick[])
      expect(boardAnswer(blank, pick, 1000), `빈칸에 ${pick}`).toBe(blank);
    const trap = boardOpen(board, cellWith(board, "trap"));
    for (const pick of [0, 1, 3] as BoardPick[])
      expect(boardAnswer(trap, pick, 1000), `함정에 ${pick}`).toBe(trap);
    // 타입 밖의 값이 와도 던지지 않는다
    expect(boardAnswer(blank, undefined as unknown as BoardPick, 1000)).toBe(
      blank,
    );
    expect(boardAnswer(trap, "맞다" as unknown as BoardPick, 1000)).toBe(trap);
  });

  it("차례가 아닌 호출은 상태를 그대로 돌려준다 — 던지지 않는다", () => {
    const board = start();
    const asking = boardOpen(board, 1);
    const feedback = boardAnswer(asking, null, 100);
    const done = boardFinish(board);
    // 네 때가 정말 그 때여야 아래의 «그대로»가 뜻이 있다
    expect([board.phase, asking.phase, feedback.phase, done.phase]).toEqual([
      "board",
      "asking",
      "feedback",
      "done",
    ]);

    // 판에서는 답 · 닫기가 없다
    expect(boardAnswer(board, 0, 100)).toBe(board);
    expect(boardClose(board)).toBe(board);
    // 묻는 동안에는 다른 칸을 못 열고, 답하기 전에는 못 닫는다
    expect(boardOpen(asking, 2)).toBe(asking);
    expect(boardOpen(asking, 1)).toBe(asking);
    expect(boardClose(asking)).toBe(asking);
    // 답을 낸 뒤에는 또 답하지 못하고, 닫기 전에는 다른 칸을 못 연다
    expect(boardAnswer(feedback, null, 100)).toBe(feedback);
    expect(boardAnswer(feedback, 0, 100)).toBe(feedback);
    expect(boardOpen(feedback, 2)).toBe(feedback);
    // 끝난 판은 움직이지 않는다
    expect(boardOpen(done, 0)).toBe(done);
    expect(boardAnswer(done, 0, 100)).toBe(done);
    expect(boardClose(done)).toBe(done);
    expect(boardFinish(done)).toBe(done);
  });

  it("«그만하기» — 어느 때든 지금까지로 끝낸다", () => {
    // 판에서
    const some = playCell(playCell(start(), 0, "right"), 1, "wrong");
    const fromBoard = boardFinish(some);
    expect(fromBoard.phase).toBe("done");
    expect(fromBoard.cells).toEqual(some.cells);
    expect(fromBoard.marks).toEqual(["right", "wrong"]);

    // 묻는 동안 — 열어 둔 물음은 답이 아니다(칸은 닫힌 채 · 첫 답 없음 · 눈금에도 없다 — 연 횟수만 남는다)
    const asking = boardOpen(some, 5);
    const fromAsking = boardFinish(asking);
    expect(fromAsking.phase).toBe("done");
    expect(fromAsking.open).toBeNull();
    expect(fromAsking.question).toBeNull();
    expect(fromAsking.cells[5]).toEqual({
      card: fakeCard(6),
      state: "closed",
      attempts: 1,
      firstMark: null,
    });
    expect(fromAsking.marks).toEqual(["right", "wrong"]);
    expect(fromAsking.missed).toEqual(some.missed);
    expect(boardSummary(fromAsking).marks).toEqual(["right", "wrong"]);

    // 답을 낸 직후 — 그 답은 남는다
    const feedback = boardAnswer(asking, null, 300);
    const fromFeedback = boardFinish(feedback);
    expect(fromFeedback.phase).toBe("done");
    expect(fromFeedback.feedback).toBeNull();
    expect(fromFeedback.cells[5]).toMatchObject({
      state: "retry",
      attempts: 1,
      firstMark: "pass",
    });
    expect(fromFeedback.marks).toEqual(["right", "wrong", "pass"]);
  });

  it("첫 답은 바뀌지 않는다 — 다시 열어 맞혀도 눈금 · 틀린 것은 첫 답 그대로", () => {
    let state = playCell(start(), 3, "wrong");
    const missed = state.missed;
    state = playCell(state, 3, "pass");
    state = playCell(state, 3, "right");
    expect(state.cells[3]).toEqual({
      card: fakeCard(4),
      state: "flipped",
      attempts: 3,
      firstMark: "wrong",
    });
    expect(state.marks).toEqual(["wrong"]);
    expect(state.missed).toEqual(missed);
    expect(state.missed).toHaveLength(1);

    // 첫 답이 맞은 칸은 «틀린 것»에 없다
    state = playCell(state, 4, "right");
    expect(state.marks).toEqual(["wrong", "right"]);
    expect(state.missed).toHaveLength(1);
  });

  it("연속 정답은 첫 답만 센다 — 제때 맞히면 하나 더, 늦게 맞히거나 모르면 그대로, 틀리면 0", () => {
    let state = start();
    const late = (cell: number) =>
      streakWindowMs(
        boardTargetMs(
          boardQuestion(
            fakeCard(cell + 1),
            state.cells[cell]?.attempts ?? 0,
            SEED,
          ),
        ),
      ) + 1;
    const step = (cell: number, how: How, elapsedMs?: number) => {
      const feedback = answerCell(state, cell, how, elapsedMs);
      state = boardClose(feedback);
      return [feedback.streak, feedback.grew, feedback.bestStreak];
    };
    expect(step(0, "right")).toEqual([1, true, 1]);
    expect(step(1, "right")).toEqual([2, true, 2]);
    expect(step(2, "right", late(2))).toEqual([2, false, 2]);
    expect(step(3, "pass")).toEqual([2, false, 2]);
    expect(step(4, "right")).toEqual([3, true, 3]);
    expect(step(5, "wrong")).toEqual([0, false, 3]);
    expect(step(5, "right")).toEqual([0, false, 3]);
    expect(step(6, "pass", late(6))).toEqual([0, false, 3]);
    expect(step(7, "right")).toEqual([1, true, 3]);
    expect(step(3, "wrong")).toEqual([1, false, 3]);
    expect(step(3, "right")).toEqual([1, false, 3]);
    expect(step(8, "right")).toEqual([2, true, 3]);
    expect(state.streak).toBe(2);
    expect(state.bestStreak).toBe(3);
  });

  it("«제때»는 목표 시간의 1.5배까지다 — 꼭 그 시간이면 제때, 1ms 넘으면 늦음", () => {
    const board = start();
    const asking = boardOpen(board, 0);
    const edge = streakWindowMs(boardTargetMs(asked(asking)));
    const pick = pickFor(asked(asking), "right");
    expect(boardAnswer(asking, pick, edge)).toMatchObject({
      streak: 1,
      grew: true,
    });
    expect(boardAnswer(asking, pick, edge + 1)).toMatchObject({
      streak: 0,
      grew: false,
      feedback: { mark: "right" },
    });
  });

  it("«이번 답으로 늘었다»는 feedback 동안만 참이다 — 닫으면 내려간다", () => {
    const feedback = answerCell(start(), 0, "right");
    expect(feedback.grew).toBe(true);
    const closed = boardClose(feedback);
    expect(closed.grew).toBe(false);
    expect(closed.streak).toBe(1);
    expect(boardOpen(closed, 1).grew).toBe(false);
    expect(boardFinish(feedback).grew).toBe(false);
  });

  it("걸린 시간은 다시 연 칸까지 모두 더한다 — 잴 수 없는 시간은 0으로 치고 답은 버리지 않는다", () => {
    let state = playCell(start(), 0, "right", 1500);
    state = playCell(state, 1, "wrong", 2500);
    state = playCell(state, 1, "right", 700);
    state = playCell(state, 2, "pass", 300);
    expect(state.elapsedMs).toBe(5000);
    for (const broken of [
      -5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      const feedback = answerCell(state, 3, "right", broken);
      expect(feedback.phase, `시간 ${broken}`).toBe("feedback");
      expect(feedback.cells[3]?.state).toBe("flipped");
      expect(feedback.elapsedMs).toBe(5000);
    }
  });

  it("잴 수 없는 시간(NaN · 무한대)에 맞힌 답은 연속 정답을 늘리지 않는다 — 음수는 0으로 쳐서 제때다", () => {
    // 참·거짓 가리기(`truth.ts`)와 같은 규칙 — 재지 못한 답으로 연속 정답을 늘리지 않는다
    const board = playCell(start(), 0, "right");
    expect(board.streak).toBe(1);
    for (const broken of [
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      const feedback = answerCell(board, 1, "right", broken);
      expect(feedback.feedback?.mark, `시간 ${broken}`).toBe("right");
      expect([feedback.streak, feedback.grew], `시간 ${broken}`).toEqual([
        1,
        false,
      ]);
    }
    expect(answerCell(board, 1, "right", -5)).toMatchObject({
      streak: 2,
      grew: true,
    });
    // 틀린 답은 시간이 어떻든 0으로
    expect(answerCell(board, 1, "wrong", Number.NaN).streak).toBe(0);
  });

  it("어느 걸음도 받은 상태를 고치지 않는다 · 같은 씨앗에 같은 차례로 누르면 같은 판이다", () => {
    const script: [number, How, number][] = [
      [0, "right", 900],
      [5, "wrong", 4000],
      [5, "pass", 100],
      [11, "pass", 30000],
      [5, "right", 2000],
      [1, "right", 800],
      [2, "right", 800],
    ];
    const run = () => {
      let state = deepFreeze(boardStart(deepFreeze(fakeCards(16)), SEED));
      const trail: BoardState[] = [state];
      for (const [cell, how, elapsedMs] of script) {
        const asking = deepFreeze(boardOpen(state, cell));
        const feedback = deepFreeze(
          boardAnswer(asking, pickFor(asked(asking), how), elapsedMs),
        );
        state = deepFreeze(boardClose(feedback));
        trail.push(asking, feedback, state);
      }
      trail.push(deepFreeze(boardFinish(state)));
      return trail;
    };
    const first = run();
    expect(first).toEqual(run());
    // 얼렸는데도 끝까지 갔다 = 받은 상태를 고친 걸음이 없다
    expect(first.at(-1)?.phase).toBe("done");
    expect(first[0]).toEqual(boardStart(fakeCards(16), SEED));
  });

  it("상태는 그대로 직렬화된다 — JSON 으로 옮겼다 되돌려 이어 할 수 있다", () => {
    let state = playCell(start(), 0, "right");
    state = answerCell(playCell(state, 4, "wrong"), 9, "pass");
    const revived = JSON.parse(JSON.stringify(state)) as BoardState;
    expect(revived).toEqual(state);
    expect(playCell(boardClose(revived), 4, "right")).toEqual(
      playCell(boardClose(state), 4, "right"),
    );
  });

  it("실제 카드로 300판 — 무작위 답과 다시 열기에서도 카드와 첫 답 기록을 보존한다", () => {
    const difficulties = Object.keys(
      BOARD_DIFFICULTIES,
    ) as (keyof typeof BOARD_DIFFICULTIES)[];
    for (let seed = 1; seed <= 300; seed++) {
      const rng = arcadeRng(seed);
      const grade = GRADES[seed % GRADES.length];
      const deck = pickBoardCards(arcadeBoardCards(grade), seed);
      const firstAnswers = new Map<string, How>();
      const removedIds = new Set<string>();
      const stopEarly = seed % 5 === 0;
      let state = boardStart(
        deck,
        seed,
        difficulties[seed % difficulties.length],
      );
      for (
        let attempt = 0;
        state.phase !== "done" && attempt < 300;
        attempt++
      ) {
        if (stopEarly && attempt === 12) {
          state = boardFinish(state);
          break;
        }
        const slots = state.cells.flatMap((cell, index) =>
          cell && cell.state !== "flipped" ? [index] : [],
        );
        const slot = rng.pick(slots);
        const cell = state.cells[slot]!;
        const how: How =
          rng.int(0, 4) < 3 ? "right" : rng.int(0, 1) ? "wrong" : "pass";
        if (!firstAnswers.has(cell.card.id))
          firstAnswers.set(cell.card.id, how);
        const feedback = answerCell(state, slot, how);
        const next = boardClose(feedback);
        const onBoard = new Map(
          next.cells.flatMap((item) =>
            item ? [[item.card.id, item] as const] : [],
          ),
        );
        for (const previous of feedback.cells) {
          if (!previous) continue;
          const id = previous.card.id;
          if (onBoard.has(id)) expect(onBoard.get(id)).toBe(previous);
          else {
            expect(previous.state).toBe("flipped");
            removedIds.add(id);
          }
        }
        const remainingDeck = deck.slice(next.nextCard).map((item) => item.id);
        expect(
          [...onBoard.keys(), ...removedIds, ...remainingDeck].sort(),
        ).toEqual(deck.map((item) => item.id).sort());
        expect(next.removed).toBe(removedIds.size);
        expect(next.marks).toEqual([...firstAnswers.values()]);
        for (let slot = 0; slot < next.cells.length - next.size; slot++) {
          if (next.cells[slot])
            expect(next.cells[slot + next.size]).not.toBeNull();
        }
        state = next;
      }
      expect(state.phase, `씨앗 ${seed}`).toBe("done");
      expect(state.cleared).toBe(!stopEarly);
      const summary = boardSummary(state);
      expect(summary.score).toBe(
        state.marks.filter((mark) => mark === "right").length,
      );
      expect(summary.wrong.map((item) => item.id)).toEqual(
        [...firstAnswers]
          .filter(([, mark]) => mark !== "right")
          .map(([id]) => id),
      );
    }
  });
});

describe("boardSummary — 한 판 끝", () => {
  const SEED = 77;
  const start = () => boardStart(fakeCards(16), SEED);
  const cellsWith = (state: BoardState, kind: BoardQuestion["kind"]) =>
    state.cells.flatMap((cell, index) =>
      cell && boardQuestion(cell.card, 0, state.seed).kind === kind
        ? [index]
        : [],
    );

  it("아무것도 안 한 판 — 0 / 16, 눈금 없음", () => {
    expect(boardSummary(boardFinish(start()))).toEqual({
      game: "board",
      score: 0,
      total: 16,
      bestStreak: 0,
      elapsedMs: 0,
      marks: [],
      wrong: [],
      extras: [
        { label: "지운 카드", value: "0 / 16" },
        { label: "줄 완성", value: "0줄" },
        { label: "연쇄", value: "0회" },
        { label: "클리어", value: "미완료" },
      ],
      retryOnly: false,
    });
  });

  it("첫 답 점수 · 지운 카드 · 연쇄 · 클리어는 각각 센다", () => {
    let state = boardStart(fakeCards(9), SEED, "easy");
    state = playCell(state, 0, "wrong");
    for (const slot of [0, 1, 5, 6, 7, 8])
      state = playCell(state, slot, "right");
    const summary = boardSummary(boardFinish(state));
    expect(summary.marks).toEqual(["wrong", ...Array(5).fill("right")]);
    expect(summary.score).toBe(5);
    expect(summary.wrong.map((item) => item.id)).toEqual(["card-1"]);
    expect(summary.elapsedMs).toBe(7000);
    expect(summary.extras).toEqual([
      { label: "지운 카드", value: "6 / 9" },
      { label: "줄 완성", value: "3줄" },
      { label: "연쇄", value: "2회" },
      { label: "클리어", value: "미완료" },
    ]);
  });

  it("다시 연 세 칸을 연달아 맞혀도 결과의 최고 연속은 0이다", () => {
    let state = boardStart(fakeCards(9), SEED, "easy");
    for (const index of [0, 1, 2]) state = playCell(state, index, "pass");
    for (const index of [0, 1, 2]) state = playCell(state, index, "right");

    expect(boardSummary(boardFinish(state))).toMatchObject({
      score: 0,
      total: 9,
      bestStreak: 0,
      marks: ["pass", "pass", "pass"],
      extras: [
        { label: "지운 카드", value: "3 / 9" },
        { label: "줄 완성", value: "1줄" },
        { label: "연쇄", value: "0회" },
        { label: "클리어", value: "미완료" },
      ],
    });
  });

  it("틀린 것 — 빈칸은 «( )»로 비운 문장 · 고른 낱말 · 정답 낱말 · 뜻 문장 전체", () => {
    const board = start();
    for (const cell of cellsWith(board, "blank")) {
      const n = cell + 1;
      const asking = boardOpen(board, cell);
      const question = asked(asking);
      if (question.kind !== "blank") throw new Error("빈칸 물음이 아니다");
      const pick = (question.answerIndex + 1) % 4;
      const [item] = boardSummary(
        boardFinish(boardAnswer(asking, pick, 1000)),
      ).wrong;
      expect(item).toEqual({
        id: `card-${n}`,
        prompt:
          question.blank === 0
            ? `${n}번 문장은 ( )에서 둘${n}로 끝난다.`
            : `${n}번 문장은 첫${n}에서 ( )로 끝난다.`,
        mine: question.choices[pick],
        correct: question.blank === 0 ? `첫${n}` : `둘${n}`,
        why: `${n}번 문장은 첫${n}에서 둘${n}로 끝난다.`,
      });
      expect(item?.mine).not.toBe(item?.correct);

      const [passed] = boardSummary(
        boardFinish(boardAnswer(asking, null, 1000)),
      ).wrong;
      expect(passed).toEqual({ ...item, mine: "모르겠어요" });
    }
    expect(cellsWith(board, "blank").length).toBeGreaterThan(0);
  });

  it("틀린 것 — 함정 문장은 «맞다» · «틀리다»로 적는다", () => {
    const board = start();
    for (const cell of cellsWith(board, "trap")) {
      const n = cell + 1;
      const truth = n % 2 === 0;
      const asking = boardOpen(board, cell);
      const [item] = boardSummary(
        boardFinish(boardAnswer(asking, !truth, 1000)),
      ).wrong;
      expect(item).toEqual({
        id: `card-${n}`,
        prompt: `${n}번 개념은 언제나 참이다.`,
        mine: truth ? "틀리다" : "맞다",
        correct: truth ? "맞다" : "틀리다",
        why: `${n}번 개념의 까닭이야.`,
      });

      const [passed] = boardSummary(
        boardFinish(boardAnswer(asking, null, 1000)),
      ).wrong;
      expect(passed).toEqual({ ...item, mine: "모르겠어요" });
    }
    // 참인 함정 · 거짓인 함정을 둘 다 지나야 두 글이 다 시험된다
    const truths = cellsWith(board, "trap").map((cell) => (cell + 1) % 2 === 0);
    expect(new Set(truths).size).toBe(2);
  });

  it("요약을 고쳐도 판은 그대로다", () => {
    const state = boardFinish(playCell(start(), 0, "wrong"));
    const summary = boardSummary(state);
    summary.wrong.length = 0;
    summary.marks.length = 0;
    expect(state.missed).toHaveLength(1);
    expect(boardSummary(state).marks).toEqual(["wrong"]);
  });
});
