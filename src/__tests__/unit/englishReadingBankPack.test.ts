// @vitest-environment node
/** 지문 문항 은행에 싣기 전 — 낱말 뜻에서 «틀린 낱말» 문항의 답을 뺀다 */
import { describe, expect, it } from "vitest";

import type { UnitDraft } from "@/lib/english/passage-engine/item";
import type { UnitSlot } from "@/lib/english/passage-engine/plan";
import {
  packReadingUnit,
  withoutAnswerWords,
} from "@/lib/english/reading-bank/pack";

const slot = (type: string) =>
  ({
    id: "중3-9-26",
    grade: "중3",
    grouping: "single",
    textCount: 1,
    questions: [{ q: 1, type, level: "mid", answer: 2 }],
  }) as unknown as UnitSlot;
const draft = (marked: string, glossary: string[], correct: string | null) =>
  ({
    texts: [{ label: null, marked }],
    chart: null,
    notes: [],
    translation: [],
    glossary: glossary.map((word) => ({ word, ko: "뜻" })),
    questions: [
      { q: 1, correct, given: null, box: null, distractors: [], open: null },
    ],
  }) as unknown as UnitDraft;
const words = (one: UnitDraft) => one.glossary.map(({ word }) => word);

describe("낱말 뜻에 섞인 답", () => {
  const ANGER =
    "Anger usually [[1.1|grows|fades]] with time, and a [[1.2|quiet|quiet]] walk gives up nothing.";
  it("고치기 전 글에만 있는 낱말은 뺀다 — 학생이 보는 글의 낱말과 숙어는 남긴다", () => {
    const whole = draft(ANGER, ["fade", "anger", "quiet", "give up"], null);
    expect(words(withoutAnswerWords(slot("vocabulary"), whole))).toEqual([
      "anger",
      "quiet",
      "give up",
    ]);
  });
  it("가려진 숙어도 뺀다", () => {
    const whole = draft(
      "They [[1.1|give up|take part in]] the race every year.",
      ["take part in", "race"],
      null,
    );
    expect(words(withoutAnswerWords(slot("vocabulary"), whole))).toEqual([
      "race",
    ]);
  });
  it("자리를 비워 둔 숙어는 토막마다 찾는다", () => {
    const whole = draft(
      "The bar is [[1.1|twice as high|three times as high]] as the first one.",
      ["three times as high ~ as ...", "three 배수 -ing", "the first ~ one"],
      null,
    );
    expect(words(withoutAnswerWords(slot("vocabulary"), whole))).toEqual([
      "the first ~ one",
    ]);
  });
  it("꼴로 찾는 숙어는 꼴이 가려졌으면 뺀다 — 토막은 글 곳곳에 남아 있다", () => {
    const whole = draft(
      "It was [[1.1|such|so]] cold that we stayed in. So we spent the day [[1.2|play|playing]] cards, saying that was fine.",
      ["so + 형용사 + that", "spend 시간 -ing", "stay in"],
      null,
    );
    expect(words(withoutAnswerWords(slot("grammar"), whole))).toEqual([
      "stay in",
    ]);
  });
  it("글에 없는 낱말은 건드리지 않는다 — 원형을 못 맞춘 것일 수 있다", () => {
    const whole = draft(ANGER, ["wisdom"], null);
    expect(words(withoutAnswerWords(slot("vocabulary"), whole))).toEqual([
      "wisdom",
    ]);
  });
});

describe("안내문의 꼴", () => {
  const pack = (textType: string, marked: string) =>
    packReadingUnit(
      {
        slot: {
          ...slot("detail"),
          textType,
          targetWords: [],
          targetPhrases: [],
        } as unknown as UnitSlot,
        draft: draft(marked, [], null),
      },
      { engine: "passage", title: "안내문", figure: null },
    );
  it("안내문인데 상자로 그릴 수 없으면 싣지 않는다", () => {
    expect(() => pack("notice", "Kite Day is on May 5 at the park.")).toThrow(
      /안내문인데/,
    );
  });
  it("안내문이 아닌데 상자가 서면 싣지 않는다", () => {
    expect(() =>
      pack("letter", "Kite Day\n• When: May 5\n• Place: Park\n• Fee: $3"),
    ).toThrow(/안내문이 아닌데/);
  });
});
