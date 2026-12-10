/**
 * 듣기평가 연습 — 회차 끝의 숫자는 서버 기록(`GET records?setId=` 의 회차 줄 · 문항 칸)으로 짓는다(학생 화면 검토 F8 ·
 * 연습 서버 feature.md §10.8 학생 3). 화면이 판 응답을 모아 다시 세지 않는다.
 *  - 혼자 연습: 큰 숫자 · 유형별 · 받아쓰기 평균 · 다시 들은 횟수는 회차 줄 그대로, 아랫줄(미달 · 다시 들은 문항 · 걸린 분)은 문항 칸으로.
 *  - 숙제: 세트의 일부(하루가 회차 여럿에 걸칠 수 있다)라 그 문항 칸만 모아 같은 셈.
 */
import { describe, expect, it } from "vitest";

import {
  roundSummaryFrom,
  roundSummaryOfItems,
} from "@/components/learn/english-listening/practice/PracticeResult";
import type {
  PracticeRoundItem,
  PracticeRoundRecord,
} from "@/components/learn/english-listening/practice/types";

const item = (
  n: number,
  type: string,
  edit: Partial<PracticeRoundItem> = {},
): PracticeRoundItem => ({
  itemId: `i${n}`,
  number: n,
  type,
  done: true,
  firstTryCorrect: true,
  dictationFirstScore: null,
  dictationFirstPassed: null,
  sentencePlays: 0,
  elapsedMs: 60_000,
  ...edit,
});

const ITEMS = [
  item(1, "purpose"),
  item(2, "purpose", {
    firstTryCorrect: false,
    sentencePlays: 4,
    dictationFirstScore: 60,
    dictationFirstPassed: false,
    elapsedMs: 150_000,
  }),
  item(3, "detail", { dictationFirstScore: 90, dictationFirstPassed: true }),
  item(4, "detail", { done: false, firstTryCorrect: null, elapsedMs: null }),
];

const RECORD: PracticeRoundRecord = {
  setId: "s",
  total: 4,
  done: 3,
  // 서버의 «한 번에»(첫 실행의 첫 답) — 문항 칸과 같은 원천이지만 화면은 줄의 수를 그대로 쓴다
  firstTryCorrect: 2,
  dictationAverage: 75,
  sentencePlays: 4,
  byType: {
    purpose: { total: 2, done: 2, firstTryCorrect: 1 },
    detail: { total: 2, done: 1, firstTryCorrect: 1 },
  },
  items: ITEMS,
};

describe("회차 끝 — 서버 기록으로(F8)", () => {
  it("혼자 연습 — 큰 숫자 · 유형별은 회차 줄, 아랫줄은 문항 칸", () => {
    expect(roundSummaryFrom(RECORD)).toEqual({
      firstTry: 2,
      total: 4,
      dictationAverage: 75,
      belowPass: 1,
      sentencePlays: 4,
      relistened: 1,
      // 60 + 150 + 60 초(끝나지 않은 문항은 0) → 4.5분 → 반올림 5
      minutes: 5,
      byType: [
        { type: "purpose", correct: 1, total: 2 },
        { type: "detail", correct: 1, total: 2 },
      ],
    });
  });

  it("숙제 — 그 문항 칸만 모아 같은 셈(문항 수가 분모)", () => {
    expect(roundSummaryOfItems([ITEMS[1]!, ITEMS[2]!])).toEqual({
      firstTry: 1,
      total: 2,
      dictationAverage: 75,
      belowPass: 1,
      sentencePlays: 4,
      relistened: 1,
      minutes: 4,
      byType: [
        { type: "purpose", correct: 0, total: 1 },
        { type: "detail", correct: 1, total: 1 },
      ],
    });
  });

  it("받아쓰기한 문항이 없으면 평균 null(«받아쓰기 없음»)", () => {
    expect(roundSummaryOfItems([ITEMS[0]!]).dictationAverage).toBeNull();
  });
});
