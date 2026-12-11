// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

// 카드 재료는 서버 전용 파일이다 — 시험(node)에서는 그 표지를 비운다
vi.mock("server-only", () => ({}));
import {
  BOARD_COLS,
  BOARD_ROWS,
  BOARD_SIZE,
  boardAnswer,
  boardClose,
  boardFinish,
  boardOpen,
  boardQuestion,
  boardStart,
  boardSummary,
  boardTargetMs,
  completedRows,
  pickBoardCards,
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

/** 얼린 값은 고치려 하면 던진다(모듈은 엄격 모드) — 순수 함수인지 본다. */
function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const inner of Object.values(value)) deepFreeze(inner);
  }
  return value;
}

/** 고른 자리들이 «목록을 고리로 본 한 토막»이면 그 시작 자리, 아니면 -1. */
function windowStart(indices: readonly number[], length: number): number {
  const picked = new Set(indices);
  for (const start of indices)
    if (indices.every((_, offset) => picked.has((start + offset) % length)))
      return start;
  return -1;
}

describe("재료 — 탐험 카드를 판의 카드로", () => {
  it("학년 일곱 모두 12장 이상이다 — 3칸 × 4줄 판이 선다", () => {
    expect(BOARD_SIZE).toBe(BOARD_COLS * BOARD_ROWS);
    for (const grade of GRADES) {
      const cards = arcadeBoardCards(grade);
      expect(cards.length, `${grade} ${cards.length}장`).toBeGreaterThanOrEqual(
        BOARD_SIZE,
      );
    }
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

describe("pickBoardCards — 판에 올릴 12장", () => {
  const cards = arcadeBoardCards("초3");
  const position = new Map(cards.map((card, index) => [card.id, index]));
  const indices = (picked: readonly ArcadeBoardCard[]) =>
    picked.map((card) => position.get(card.id) ?? -1);

  it("같은 씨앗이면 같은 판이다", () => {
    for (const seed of [1, 2, 20261211]) {
      const picked = pickBoardCards(cards, seed);
      expect(picked).toHaveLength(BOARD_SIZE);
      expect(pickBoardCards(cards, seed)).toEqual(picked);
    }
  });

  it("서로 다른 12장을 이어진 차례로 고르고, 목록의 차례대로 놓는다", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const at = indices(pickBoardCards(cards, seed));
      expect(at).toHaveLength(BOARD_SIZE);
      expect(new Set(at).size).toBe(BOARD_SIZE);
      expect(at.every((index) => index >= 0)).toBe(true);
      // 칸 자리는 섞지 않는다 — 한 줄이 비슷한 개념으로 모인다
      expect(at).toEqual([...at].sort((a, b) => a - b));
      // 이어진 한 토막이다(끝에 닿으면 처음으로 돌아가 잇는다)
      expect(windowStart(at, cards.length), `씨앗 ${seed}`).not.toBe(-1);
    }
  });

  it("씨앗에 따라 시작 자리가 달라지고, 어느 카드나 고르게 판에 오른다", () => {
    // 끝에서 처음으로 잇지 않으면 맨 앞 · 맨 뒤 카드는 19판에 한 번, 가운데 카드는 19판에 12번 나온다(30장 기준).
    // 첫 단원이 거의 안 나오는 복습판이 되지 않게 고리로 잇는다 — 그래서 카드마다 12/30 = 40%.
    const seeds = Array.from({ length: 600 }, (_, i) => i + 1);
    const starts = new Set<number>();
    const appear = new Map<string, number>();
    for (const seed of seeds) {
      const picked = pickBoardCards(cards, seed);
      starts.add(windowStart(indices(picked), cards.length));
      for (const card of picked)
        appear.set(card.id, (appear.get(card.id) ?? 0) + 1);
    }
    expect(starts.size).toBe(cards.length);
    for (const card of cards) {
      const share = (appear.get(card.id) ?? 0) / seeds.length;
      expect(share, card.id).toBeGreaterThan(0.3);
      expect(share, card.id).toBeLessThan(0.5);
    }
  });

  it("같은 단원의 카드가 판에서 흩어지지 않는다", () => {
    const unitOf = new Map(definitionCards.map((card) => [card.id, card.unit]));
    for (const grade of GRADES) {
      const all = arcadeBoardCards(grade);
      for (let seed = 1; seed <= 80; seed++) {
        const units = pickBoardCards(all, seed).map((card) =>
          unitOf.get(card.id),
        );
        expect(units).toHaveLength(BOARD_SIZE);
        const runs = units.filter(
          (unit, index) => index === 0 || unit !== units[index - 1],
        ).length;
        expect(runs, `${grade} 씨앗 ${seed}`).toBe(new Set(units).size);
      }
    }
  });

  it("12장보다 적으면 3의 배수로 내려 있는 만큼 — 줄은 늘 세 칸이다", () => {
    const table = [
      [0, 0],
      [2, 0],
      [3, 3],
      [5, 3],
      [9, 9],
      [10, 9],
      [11, 9],
      [12, 12],
      [13, 12],
      [40, 12],
    ] as const;
    for (const [given, expected] of table)
      for (const seed of [1, 2, 3]) {
        const picked = pickBoardCards(fakeCards(given), seed);
        expect(picked, `${given}장`).toHaveLength(expected);
        expect(new Set(picked.map((card) => card.id)).size).toBe(expected);
      }
    // 꼭 12장이면 고를 것이 없다 — 목록 그대로
    expect(pickBoardCards(fakeCards(12), 5)).toEqual(fakeCards(12));
  });

  it("씨앗이 이상해도(0 · 음수 · 소수 · NaN · 아주 큰 수) 판은 선다", () => {
    for (const seed of [0, -1, 1.5, Number.NaN, 2 ** 40, -(2 ** 33)])
      expect(pickBoardCards(cards, seed), `씨앗 ${seed}`).toHaveLength(
        BOARD_SIZE,
      );
  });

  it("받은 목록을 고치지 않는다", () => {
    const frozen = deepFreeze(fakeCards(20));
    expect(pickBoardCards(frozen, 3)).toHaveLength(BOARD_SIZE);
    expect(frozen).toEqual(fakeCards(20));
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
  const start = () => boardStart(fakeCards(12), SEED);
  /** 첫 물음이 그 꼴인 첫 칸. */
  const cellWith = (state: BoardState, kind: BoardQuestion["kind"]) => {
    const index = state.cells.findIndex(
      (cell) => boardQuestion(cell.card, 0, state.seed).kind === kind,
    );
    if (index < 0) throw new Error(`첫 물음이 ${kind} 인 칸이 없다`);
    return index;
  };

  it("처음 — 받은 차례대로 12칸이 모두 닫혀 있다", () => {
    expect(start()).toEqual({
      seed: SEED,
      cells: fakeCards(12).map((card) => ({
        card,
        state: "closed",
        attempts: 0,
        firstMark: null,
      })),
      open: null,
      question: null,
      feedback: null,
      order: [],
      streak: 0,
      bestStreak: 0,
      grew: false,
      elapsedMs: 0,
      missed: [],
      phase: "board",
    });
  });

  it("판은 세 칸짜리 줄로만 선다 — 넘치면 앞의 12장, 모자라면 3의 배수로, 한 줄도 못 채우면 끝난 판", () => {
    expect(boardStart(fakeCards(13), 1).cells).toHaveLength(12);
    expect(
      boardStart(fakeCards(30), 1).cells.map((cell) => cell.card.id),
    ).toEqual(fakeCards(12).map((card) => card.id));
    expect(boardStart(fakeCards(10), 1).cells).toHaveLength(9);
    const empty = boardStart(fakeCards(2), 1);
    expect(empty.cells).toEqual([]);
    // 열 칸이 없는 판이 «board» 에 머물면 영영 못 끝난다
    expect(empty.phase).toBe("done");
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
    expect(asking.order).toEqual([]);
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
    expect(state.cells.filter((cell) => cell.attempts > 0)).toHaveLength(1);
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
    expect(feedback.order).toEqual([4]);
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
    expect(feedback.order).toEqual([7]);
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
    for (const index of [-1, 12, 1.5, Number.NaN, Number.POSITIVE_INFINITY])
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

  it("12칸을 다 뒤집으면 판이 끝난다 — 마지막 답의 feedback 을 닫을 때", () => {
    let state = start();
    for (let cell = 0; cell < 11; cell++)
      state = playCell(state, cell, "right");
    expect(state.phase).toBe("board");
    const last = answerCell(state, 11, "right");
    expect(last.phase).toBe("feedback");
    const done = boardClose(last);
    expect(done.phase).toBe("done");
    expect(done.open).toBeNull();
    expect(done.question).toBeNull();
    expect(done.feedback).toBeNull();
    expect(done.cells.every((cell) => cell.state === "flipped")).toBe(true);
    expect(completedRows(done)).toEqual([0, 1, 2, 3]);
  });

  it("다시 볼 칸이 남아 있으면 끝나지 않는다 — 다시 열어 맞혀야 끝난다", () => {
    let state = start();
    for (let cell = 0; cell < 11; cell++)
      state = playCell(state, cell, "right");
    state = playCell(state, 11, "wrong");
    expect(state.phase).toBe("board");
    state = playCell(state, 11, "right");
    expect(state.phase).toBe("done");
  });

  it("«그만하기» — 어느 때든 지금까지로 끝낸다", () => {
    // 판에서
    const some = playCell(playCell(start(), 0, "right"), 1, "wrong");
    const fromBoard = boardFinish(some);
    expect(fromBoard.phase).toBe("done");
    expect(fromBoard.cells).toEqual(some.cells);
    expect(fromBoard.order).toEqual([0, 1]);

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
    expect(fromAsking.order).toEqual([0, 1]);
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
    expect(fromFeedback.order).toEqual([0, 1, 5]);
  });

  it("줄 완성 — 가로 세 칸이 다 뒤집힌 줄만", () => {
    let state = start();
    expect(completedRows(state)).toEqual([]);
    state = playCell(playCell(state, 0, "right"), 1, "right");
    expect(completedRows(state)).toEqual([]);
    state = playCell(state, 2, "right");
    expect(completedRows(state)).toEqual([0]);
    // 셋째 줄: 한 칸이 «다시 볼 칸»이면 완성이 아니다
    state = playCell(playCell(state, 6, "right"), 7, "right");
    state = playCell(state, 8, "wrong");
    expect(completedRows(state)).toEqual([0]);
    state = playCell(state, 8, "right");
    expect(completedRows(state)).toEqual([0, 2]);
    // 세로로 다 뒤집어도 줄이 아니다
    state = playCell(playCell(state, 4, "right"), 10, "right");
    expect(completedRows(state)).toEqual([0, 2]);
    // 답을 낸 순간(feedback)에 이미 센다 — 화면이 닫기 전에 줄 완성을 알릴 수 있다
    state = playCell(state, 3, "right");
    const completing = answerCell(state, 5, "right");
    expect(completing.phase).toBe("feedback");
    expect(completedRows(completing)).toEqual([0, 1, 2]);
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
    expect(state.order).toEqual([3]);
    expect(state.missed).toEqual(missed);
    expect(state.missed).toHaveLength(1);

    // 첫 답이 맞은 칸은 «틀린 것»에 없다
    state = playCell(state, 4, "right");
    expect(state.order).toEqual([3, 4]);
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
      let state = deepFreeze(boardStart(deepFreeze(fakeCards(12)), SEED));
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
    expect(first[0]).toEqual(boardStart(fakeCards(12), SEED));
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

  it("아무렇게나 눌러도 판의 셈이 어긋나지 않는다 — 실제 카드로 300판", () => {
    // 정해 둔 장면만으로는 «이 차례로 누르면 어긋난다»를 못 본다. 씨앗으로 정한 차례대로 아무 함수나 부르고(차례가 아닌 호출 ·
    // 없는 칸 · 꼴이 안 맞는 답 포함) 걸음마다 눈금 · 첫 답 · 틀린 것 · 줄 · 요약이 칸과 맞는지 본다.
    const picks: BoardPick[] = [0, 1, 2, 3, 4, -1, true, false, null];
    const problems: string[] = [];
    const ended = { cleared: 0, stopped: 0 };
    for (let seed = 1; seed <= 300; seed++) {
      const rng = arcadeRng(seed);
      const grade = GRADES[seed % GRADES.length];
      let state = boardStart(
        pickBoardCards(arcadeBoardCards(grade), seed),
        seed,
      );
      let stopped = false;
      for (let step = 0; step < 5000 && state.phase !== "done"; step++) {
        const before = state;
        const question = before.question;
        const roll = rng.int(1, 1000);
        let accepted: boolean;
        let call: string;
        /** 이 걸음에 받아들여진 «열기»의 칸 · «답»의 판정 — 아니면 그대로. */
        let opened = -1;
        let answered: How | null = null;
        if (roll <= 350) {
          const index = rng.int(-1, BOARD_SIZE);
          state = boardOpen(before, index);
          accepted =
            before.phase === "board" &&
            index >= 0 &&
            index < before.cells.length &&
            before.cells[index].state !== "flipped";
          if (accepted) opened = index;
          call = `열기 ${index}`;
        } else if (roll <= 700) {
          // 묻는 동안에는 열에 일곱은 맞는 답 — 다 뒤집어 끝나는 판도 나오게
          const pick =
            question && rng.int(1, 10) <= 7
              ? pickFor(question, "right")
              : rng.pick(picks);
          state = boardAnswer(before, pick, rng.int(-500, 40000));
          accepted =
            before.phase === "asking" &&
            question !== null &&
            (pick === null ||
              (question.kind === "blank"
                ? typeof pick === "number" && pick >= 0 && pick <= 3
                : typeof pick === "boolean"));
          if (accepted && question)
            answered =
              pick === null
                ? "pass"
                : pick ===
                    (question.kind === "blank"
                      ? question.answerIndex
                      : question.answer)
                  ? "right"
                  : "wrong";
          call = `답 ${String(pick)}`;
        } else if (roll <= 998) {
          state = boardClose(before);
          accepted = before.phase === "feedback";
          call = "닫기";
        } else {
          state = boardFinish(before);
          accepted = true;
          stopped = true;
          call = "그만하기";
        }
        const fail = (what: string) =>
          problems.push(`씨앗 ${seed} · ${step}걸음 ${call}: ${what}`);

        // 차례가 맞는 호출만 상태를 바꾼다
        if (accepted === (state === before))
          fail(
            accepted ? "받아야 할 호출을 안 받았다" : "차례가 아닌데 바뀌었다",
          );

        // 한 번 정해진 것은 바뀌지 않는다
        state.cells.forEach((cell, index) => {
          const was = before.cells[index];
          if (was.state === "flipped" && cell.state !== "flipped")
            fail(`칸 ${index} 이 다시 덮였다`);
          if (was.firstMark !== null && cell.firstMark !== was.firstMark)
            fail(`칸 ${index} 의 첫 답이 바뀌었다`);
          if (cell.attempts !== was.attempts + (index === opened ? 1 : 0))
            fail(`칸 ${index} 의 연 횟수 — 연 칸만 하나 올라야 한다`);
          if ((cell.state === "closed") !== (cell.firstMark === null))
            fail(`칸 ${index} — 닫힌 칸과 «답하지 않은 칸»이 어긋난다`);
        });
        if (
          state.order.slice(0, before.order.length).join() !==
          before.order.join()
        )
          fail("눈금의 앞쪽이 바뀌었다");
        if (
          !Number.isFinite(state.elapsedMs) ||
          state.elapsedMs < before.elapsedMs
        )
          fail("걸린 시간이 줄었다");
        if (
          state.bestStreak < before.bestStreak ||
          state.bestStreak < state.streak
        )
          fail("최장 연속이 줄었다");

        // 때와 열린 칸이 맞는다
        const showing = state.phase === "asking" || state.phase === "feedback";
        if ((state.open !== null) !== showing) fail("열린 칸이 때와 안 맞는다");
        if ((state.question !== null) !== showing)
          fail("물음이 때와 안 맞는다");
        if ((state.feedback !== null) !== (state.phase === "feedback"))
          fail("방금 낸 답이 때와 안 맞는다");
        if (state.grew && state.phase !== "feedback")
          fail("풀이를 보는 때가 아닌데 «연속 정답이 늘었다»가 남았다");
        if (answered === null) {
          if (state.streak !== before.streak)
            fail("답하지 않았는데 연속 정답이 바뀌었다");
        } else {
          if (state.grew !== state.streak > before.streak)
            fail("«연속 정답이 늘었다»가 연속 정답과 어긋난다");
          const cell = state.cells[before.open ?? -1];
          if (state.feedback?.mark !== answered)
            fail(`판정이 ${answered} 이 아니다`);
          if (cell?.state !== (answered === "right" ? "flipped" : "retry"))
            fail("맞히면 뒤집히고 아니면 «다시 볼 칸»이어야 한다");
          // 첫 답만 연속을 바꾼다. 다시 연 칸은 채점 결과와 상관없이 그대로다.
          const streaks =
            before.cells[before.open ?? -1]?.firstMark !== null ||
            answered === "pass"
              ? [before.streak]
              : answered === "wrong"
                ? [0]
                : [before.streak, before.streak + 1];
          if (!streaks.includes(state.streak))
            fail(`${answered} 뒤의 연속 정답이 ${state.streak} 이다`);
        }
        if (state.open !== null) {
          const cell = state.cells[state.open];
          if (
            JSON.stringify(state.question) !==
            JSON.stringify(
              boardQuestion(cell.card, cell.attempts - 1, state.seed),
            )
          )
            fail("열린 물음이 «연 횟수 − 1»번째 물음이 아니다");
        }

        // 눈금 · 틀린 것 · 줄 · 요약이 칸과 맞는다
        const marked = state.cells.flatMap((cell, index) =>
          cell.firstMark === null ? [] : [index],
        );
        if ([...state.order].sort((a, b) => a - b).join() !== marked.join())
          fail("눈금이 첫 답을 낸 칸과 다르다");
        const firstMarks = state.order.map(
          (index) => state.cells[index].firstMark,
        );
        const summary = boardSummary(state);
        if (summary.marks.join() !== firstMarks.join())
          fail("요약의 눈금이 칸의 첫 답과 다르다");
        if (
          summary.score !== firstMarks.filter((mark) => mark === "right").length
        )
          fail("점수가 첫 답으로 맞힌 칸 수와 다르다");
        if (
          summary.wrong.map((item) => item.id).join() !==
          state.order
            .filter((index) => state.cells[index].firstMark !== "right")
            .map((index) => state.cells[index].card.id)
            .join()
        )
          fail("틀린 것이 첫 답이 틀린 칸과 다르다");
        const flipped = state.cells.filter(
          (cell) => cell.state === "flipped",
        ).length;
        if (summary.extras[0]?.value !== `${flipped} / ${BOARD_SIZE}`)
          fail("«맞혀 뒤집은 칸»이 칸과 다르다");
        const rows = [0, 1, 2, 3].filter((row) =>
          [0, 1, 2].every(
            (col) => state.cells[row * BOARD_COLS + col].state === "flipped",
          ),
        );
        if (completedRows(state).join() !== rows.join())
          fail("줄 완성이 칸과 다르다");
        if (summary.extras[1]?.value !== `${rows.length}줄`)
          fail("요약의 줄 완성이 칸과 다르다");
        const retry = state.cells.filter(
          (cell) => cell.state === "retry",
        ).length;
        if (
          summary.extras.length !== (retry > 0 ? 3 : 2) ||
          (retry > 0 && summary.extras[2]?.value !== `${retry}칸`)
        )
          fail("«다시 볼 칸» 줄이 칸과 다르다(없으면 줄도 없다)");

        // 끝나는 때 — 다 뒤집었거나 그만했을 때만
        if (state.phase === "done" && !stopped && flipped !== BOARD_SIZE)
          fail("다 뒤집지 않았는데 끝났다");
        if (state.phase === "board" && flipped === BOARD_SIZE)
          fail("다 뒤집었는데 안 끝났다");
      }
      if (state.phase !== "done") problems.push(`씨앗 ${seed}: 끝나지 않았다`);
      else if (stopped) ended.stopped += 1;
      else ended.cleared += 1;
    }
    expect(problems.slice(0, 10)).toEqual([]);
    // 두 끝(다 뒤집음 · 그만하기)이 다 넉넉히 나와야 위의 셈이 두 길을 모두 지난 것이다(지금 189판 · 111판)
    expect(ended.cleared).toBeGreaterThan(100);
    expect(ended.stopped).toBeGreaterThan(50);
  });
});

describe("boardSummary — 한 판 끝", () => {
  const SEED = 77;
  const start = () => boardStart(fakeCards(12), SEED);
  const cellsWith = (state: BoardState, kind: BoardQuestion["kind"]) =>
    state.cells.flatMap((cell, index) =>
      boardQuestion(cell.card, 0, state.seed).kind === kind ? [index] : [],
    );

  it("아무것도 안 한 판 — 0 / 12, 눈금 없음", () => {
    expect(boardSummary(boardFinish(start()))).toEqual({
      game: "board",
      score: 0,
      total: 12,
      bestStreak: 0,
      elapsedMs: 0,
      marks: [],
      wrong: [],
      extras: [
        { label: "맞혀 뒤집은 칸", value: "0 / 12" },
        { label: "줄 완성", value: "0줄" },
      ],
      retryOnly: false,
    });
  });

  it("수가 판과 맞는다 — 점수는 첫 답으로 맞힌 칸, 눈금은 첫 답을 낸 차례", () => {
    let state = start();
    state = playCell(state, 0, "right", 1000);
    state = playCell(state, 1, "right", 1000);
    state = playCell(state, 2, "right", 1000);
    state = playCell(state, 4, "wrong", 1000);
    state = playCell(state, 5, "pass", 1000);
    state = playCell(state, 3, "right", 1000);
    state = playCell(state, 4, "right", 1000);
    state = boardFinish(state);

    const summary = boardSummary(state);
    expect(summary.game).toBe("board");
    expect(summary.total).toBe(12);
    expect(summary.marks).toEqual([
      "right",
      "right",
      "right",
      "wrong",
      "pass",
      "right",
    ]);
    expect(summary.score).toBe(4);
    expect(summary.score).toBe(
      summary.marks.filter((mark) => mark === "right").length,
    );
    expect(summary.score).toBe(
      state.cells.filter((cell) => cell.firstMark === "right").length,
    );
    expect(summary.marks).toEqual(
      state.order.map((index) => state.cells[index]?.firstMark),
    );
    expect(summary.wrong).toEqual(state.missed);
    expect(summary.wrong.map((item) => item.id)).toEqual(["card-5", "card-6"]);
    expect(summary.bestStreak).toBe(3);
    expect(summary.elapsedMs).toBe(7000);
    // 뒤집은 칸에는 다시 열어 맞힌 칸(4)도 든다 — 점수(첫 답)와 다른 수다
    expect(summary.extras).toEqual([
      { label: "맞혀 뒤집은 칸", value: "5 / 12" },
      { label: "줄 완성", value: "1줄" },
      { label: "다시 볼 칸", value: "1칸" },
    ]);
    expect(summary.retryOnly).toBe(false);
  });

  it("다시 연 세 칸을 연달아 맞혀도 결과의 최고 연속은 0이다", () => {
    let state = start();
    for (const index of [0, 1, 2]) state = playCell(state, index, "pass");
    for (const index of [0, 1, 2]) state = playCell(state, index, "right");

    expect(boardSummary(boardFinish(state))).toMatchObject({
      score: 0,
      bestStreak: 0,
      marks: ["pass", "pass", "pass"],
      extras: [
        { label: "맞혀 뒤집은 칸", value: "3 / 12" },
        { label: "줄 완성", value: "1줄" },
      ],
    });
  });

  it("다 뒤집은 판 — «다시 볼 칸» 줄은 뺀다", () => {
    let state = start();
    state = playCell(state, 0, "wrong");
    for (let cell = 0; cell < 12; cell++)
      state = playCell(state, cell, "right");
    expect(state.phase).toBe("done");
    const summary = boardSummary(state);
    expect(summary.score).toBe(11);
    expect(summary.marks).toHaveLength(12);
    expect(summary.extras).toEqual([
      { label: "맞혀 뒤집은 칸", value: "12 / 12" },
      { label: "줄 완성", value: "4줄" },
    ]);
  });

  it("칸이 적은 판은 그 칸 수로 센다", () => {
    const state = boardFinish(
      playCell(boardStart(fakeCards(9), SEED), 0, "right"),
    );
    const summary = boardSummary(state);
    expect(summary.total).toBe(9);
    expect(summary.extras[0]).toEqual({
      label: "맞혀 뒤집은 칸",
      value: "1 / 9",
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
