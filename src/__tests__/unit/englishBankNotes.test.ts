// @vitest-environment node
/**
 * 글 밑 낱말 뜻을 언제 내는가(원장님 2026-12-26 «이런 단어들은 지문에서 굳이 안 알려줘도 되지 않을까?»).
 * 모르면 그 문항을 못 푸는 목록 밖 낱말만 낸다 — 규칙은 `reading-bank/notes.ts` 하나이고 지면과 학생 화면이 같이 쓴다.
 */
import { describe, expect, it } from "vitest";

import { pickDevUnit } from "@/app/dev/english-reading/bankUnits";
import { bankPaper } from "@/lib/english/reading-bank/paper";
import {
  bankUnitView,
  type ReadingBankUnit,
} from "@/lib/english/reading-bank/unit";

const note = (word: string, ko: string) => ({ word, ko });
/** 한 문항(요지) 지문에 낱말 뜻 · 근거 · 학년 · 유형만 바꿔 단다 */
function unitWith({
  notes,
  grade = "고1",
  evidence,
  extra = "",
}: {
  notes: { word: string; ko: string }[];
  grade?: ReadingBankUnit["slot"]["grade"];
  evidence?: string[];
  /** 글 끝에 이어 붙일 문장 */
  extra?: string;
}): ReadingBankUnit {
  const { unit } = pickDevUnit("고1-5-07");
  const [text] = unit.draft.texts;
  return {
    ...unit,
    slot: { ...unit.slot, grade },
    draft: {
      ...unit.draft,
      notes,
      texts: [{ ...text!, marked: `${text!.marked} ${extra}`.trim() }],
      questions: unit.draft.questions.map((one) => ({
        ...one,
        evidence: evidence ?? one.evidence,
      })),
    },
  };
}
const onPaper = (unit: ReadingBankUnit, picked = [1]) => {
  const { head, questions } = bankPaper(unit, picked);
  return head ? head.fields.notes : questions[0]!.fields.notes;
};
const onScreen = (unit: ReadingBankUnit, picked = [1]) =>
  bankUnitView(unit, picked).passage;

describe("글 밑 낱말 뜻", () => {
  it("정답 근거 문장에 나온 목록 밖 낱말은 낸다", () => {
    const unit = unitWith({
      notes: [note("stethoscope", "청진기")],
      extra: "The stethoscope was cold.",
      evidence: ["The stethoscope was cold."],
    });
    expect(onPaper(unit)).toEqual(["*stethoscope 청진기"]);
    expect(onScreen(unit)).toMatch(/\n\n\* stethoscope: 청진기$/);
  });

  it("굴절한 꼴로 나와도 같은 낱말이다", () => {
    const unit = unitWith({
      notes: [note("aphid", "진딧물"), note("side vision", "가장자리 시야")],
      extra: "Aphids have good side vision.",
      evidence: ["Aphids have good side vision."],
    });
    expect(onPaper(unit)).toEqual([
      "*aphid 진딧물",
      "**side vision 가장자리 시야",
    ]);
  });

  it("답과 상관없는 자리에 한두 번 나온 낱말은 내지 않고 해설의 어휘로 옮긴다", () => {
    const unit = unitWith({
      notes: [note("stethoscope", "청진기")],
      extra: "The stethoscope was cold. She put the stethoscope away.",
      evidence: ["She put"],
    });
    expect(onPaper(unit)).toEqual([]);
    expect(onScreen(unit)).not.toContain("청진기");
    expect(
      bankPaper(unit, [1]).questions[0]!.solution.vocabulary,
    ).toContainEqual({ term: "stethoscope", meaning: "청진기" });
  });

  it("글이 거듭 말하는 낱말은 근거 밖에 있어도 낸다", () => {
    const unit = unitWith({
      notes: [note("yurt", "유르트")],
      extra: "A yurt is round. A yurt is warm. People carry yurts.",
      evidence: ["People carry"],
    });
    expect(onPaper(unit)).toEqual(["*yurt 유르트"]);
  });

  it.each([
    ["중1", "sculpture", "조각", ["*sculpture 조각"]],
    ["중3", "sculpture", "조각", ["*sculpture 조각"]],
    ["고2", "sculpture", "조각", []],
    ["중2", "decade", "10년", ["*decade 10년"]],
    ["고3", "decade", "10년", []],
  ] as const)(
    "%s — %s: 그 학년까지 배우는 기본 어휘면 내지 않는다",
    (grade, word, ko, expected) => {
      const sentence = `The ${word} was here.`;
      expect(
        onPaper(
          unitWith({
            grade,
            notes: [note(word, ko)],
            extra: sentence,
            evidence: [sentence],
          }),
        ),
      ).toEqual(expected);
    },
  );

  it.each([
    ["fine", "벌금, 연체료"],
    ["lead", "납(잠수할 때 몸에 차는 추)"],
    ["bill", "(새의) 부리"],
  ])("%s — 배운 낱말도 다른 뜻으로 쓰였으면 낸다", (word, ko) => {
    const sentence = `The ${word} was heavy.`;
    const unit = unitWith({
      grade: "고3",
      notes: [note(word, ko)],
      extra: sentence,
      evidence: [sentence],
    });
    expect(onPaper(unit)).toEqual([`*${word} ${ko}`]);
  });

  it("남은 것끼리 별표를 다시 매긴다", () => {
    const unit = unitWith({
      notes: [note("stethoscope", "청진기"), note("aphid", "진딧물")],
      extra: "The stethoscope was cold. An aphid came.",
      evidence: ["An aphid came."],
    });
    expect(onPaper(unit)).toEqual(["*aphid 진딧물"]);
    expect(onScreen(unit)).toMatch(/\n\n\* aphid: 진딧물$/);
  });

  it("🔴 학생이 보는 글에 없는 낱말은 내지 않는다 — 고치기 전의 말이면 그것이 답이다", () => {
    const unit = unitWith({
      notes: [note("stethoscope", "청진기")],
      evidence: ["The stethoscope was cold."],
    });
    expect(onPaper(unit)).toEqual([]);
    expect(onScreen(unit)).not.toContain("stethoscope");
  });
});

describe("고른 문항에 따라", () => {
  const { unit } = pickDevUnit("고1-5-38");
  const at = (type: string) =>
    unit.slot.questions.find((one) => one.type === type)!.q;

  it("꼴 · 차례 · 우리말을 보고 푸는 문항만 고르면 하나도 내지 않는다", () => {
    for (const type of ["insertion", "word_order"]) {
      expect(onPaper(unit, [at(type)])).toEqual([]);
      expect(onScreen(unit, [at(type)])).not.toContain("그럴듯하게");
    }
    const grammar = pickDevUnit("고1-5-07-grammar").unit;
    expect(onPaper(grammar)).toEqual([]);
  });

  it("함께 고르면 그 문항들에 있어야 하는 것을 모은다", () => {
    expect(onPaper(unit, [at("implication")])).toEqual([
      "*convincingly 그럴듯하게, 설득력 있게",
    ]);
    expect(onPaper(unit, [at("implication"), at("gist")])).toHaveLength(2);
  });

  it("지면과 학생 화면이 같은 낱말을 낸다", () => {
    for (const { q } of unit.slot.questions) {
      const paper = onPaper(unit, [q]).map((one) => one.replace(/^\*+/, ""));
      const screen = [
        ...onScreen(unit, [q]).matchAll(
          /(?<=^|\s{3})\*+ ([^:]+): (.*?)(?=\s{3}\*|$)/gm,
        ),
      ].map(([, word, ko]) => `${word} ${ko}`);
      expect(screen).toEqual(paper);
    }
  });
});
