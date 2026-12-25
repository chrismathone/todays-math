// @vitest-environment node
/**
 * 은행 지문 → «문제 추출» ④ 의 지면 칸(원장님 2026-12-26 «수학처럼» · «이미 있는 지면»). 지면은 있는 것을 그대로 쓰고, 여기서는
 * 고른 문항이 그 칸에 바르게 들어가는지만 잰다 — 다른 문항의 답이 새지 않는가, 정답 번호와 오답 풀이의 번호가 지면과 같은가.
 */
import { describe, expect, it } from "vitest";

import {
  pickDevUnit,
  READING_DEV_UNITS,
} from "@/app/dev/english-reading/bankUnits";
import {
  englishExtractGroupFieldsSchema,
  englishExtractHeadSolutionSchema,
  englishExtractQuestionFieldsSchema,
  englishExtractSolutionSchema,
} from "@/contracts/englishExtract.contract";
import { englishExtractOptionTable } from "@/lib/english/extract/sheet";
import { englishOptionLayout } from "@/lib/english/options";
import { originalsOf } from "@/lib/english/passage-engine/item";
import { bankPaper } from "@/lib/english/reading-bank/paper";
import type { ReadingBankUnit } from "@/lib/english/reading-bank/unit";

const paperOf = (name: string, picked?: readonly number[]) => {
  const { unit, picked: all } = pickDevUnit(name, picked);
  return bankPaper(unit, all);
};
const CIRCLED = ["①", "②", "③", "④", "⑤"];
/** 고를 수 있는 모든 꼴 — 늘 같이 내는 지문은 전부, 나머지는 하나씩과 전부 */
const picksOf = ({ slot }: ReadingBankUnit): number[][] => {
  const all = slot.questions.map(({ q }) => q);
  return slot.grouping === "together" ? [all] : [...all.map((q) => [q]), all];
};
const EVERY = READING_DEV_UNITS.flatMap(({ unit }) =>
  picksOf(unit).map((picked) => ({
    name: `${unit.slot.id} ${picked.join(",")}`,
    unit,
    picked,
    paper: bankPaper(unit, picked),
  })),
);

describe("은행 지문의 지면 칸", () => {
  it.each(EVERY)("$name — 추출 지면의 계약에 맞는다", ({ paper, picked }) => {
    expect(paper.questions.map(({ q }) => q)).toEqual(picked);
    for (const { fields, solution } of paper.questions) {
      expect(() =>
        englishExtractQuestionFieldsSchema.parse(fields),
      ).not.toThrow();
      expect(() => englishExtractSolutionSchema.parse(solution)).not.toThrow();
      expect(fields.points).toBeNull();
      expect(solution.answer).not.toBe("");
      expect(solution.explanation).not.toBe("");
    }
    if (paper.head) {
      expect(() =>
        englishExtractGroupFieldsSchema.parse(paper.head!.fields),
      ).not.toThrow();
      expect(() =>
        englishExtractHeadSolutionSchema.parse(paper.head!.solution),
      ).not.toThrow();
    }
  });

  it.each(EVERY)(
    "🔴 $name — 엔진의 표시 글자가 지면에 남지 않는다",
    ({ paper }) => {
      const all = JSON.stringify(paper);
      expect(all).not.toMatch(/\[\[|\]\]|\{X\}|\{L\}|<조건> |<보기> /);
    },
  );

  it.each(EVERY)(
    "$name — 지문은 한 자리에만 놓인다(하나면 문항에, 여럿이면 머리에)",
    ({ paper, picked, unit }) => {
      expect(paper.head !== null).toBe(picked.length > 1);
      for (const { fields, solution } of paper.questions) {
        expect(fields.passage === "").toBe(picked.length > 1);
        expect(solution.translation === "").toBe(picked.length > 1);
        expect(solution.vocabulary.length === 0).toBe(picked.length > 1);
        expect(fields.notes.length).toBe(
          picked.length > 1 ? 0 : unit.draft.notes.length,
        );
      }
      if (paper.head) {
        expect(paper.head.fields.passage).not.toBe("");
        expect(paper.head.solution.translation).not.toBe("");
      }
    },
  );

  it.each(EVERY)("$name — «윗글»은 지문이 위에 있을 때만 쓴다", ({ paper }) => {
    for (const { fields } of paper.questions)
      if (!paper.head)
        expect(fields.prompt).not.toMatch(/윗글|주어진 글 \(A\)/);
  });
});

describe("정답과 오답 풀이의 번호", () => {
  it.each(EVERY)(
    "🔴 $name — 정답 번호의 보기가 원고의 정답이고 오답 풀이는 나머지 넷이다",
    ({ paper, unit }) => {
      for (const { q, fields, solution } of paper.questions) {
        const written = unit.draft.questions.find((one) => one.q === q)!;
        if (written.open) {
          expect(solution.distractors).toEqual([]);
          expect(solution.answer).toContain(written.open.answers[0]);
          continue;
        }
        const at = CIRCLED.indexOf(solution.answer);
        expect(at).toBeGreaterThanOrEqual(0);
        if (!written.distractors.length) continue;
        expect(solution.distractors.map(({ mark }) => mark)).toEqual(
          CIRCLED.filter((_, index) => index !== at),
        );
        for (const { mark, reason } of solution.distractors) {
          const source = written.distractors.find(({ why }) => why === reason)!;
          if (source.text !== null && !fields.optionHeader)
            expect(fields.options[CIRCLED.indexOf(mark)]).toBe(source.text);
        }
      }
    },
  );

  it("어휘 · 지칭은 여럿일 때 (a) ~ (e) 이고 보기 줄로 그 이름을 낸다", () => {
    const many = paperOf("고1-5-37");
    const vocabulary = many.questions[2]!;
    expect(many.head!.fields.passage).toMatch(/\(a\)<u>/);
    expect(vocabulary.fields.options).toEqual([
      "(a)",
      "(b)",
      "(c)",
      "(d)",
      "(e)",
    ]);
    expect(vocabulary.fields.prompt).toContain("(a) ~ (e)");
    expect(vocabulary.solution.answer).toMatch(/^[①-⑤]$/);
    const alone = paperOf("고1-5-37", [3]).questions[0]!;
    expect(alone.fields.passage).toMatch(/①<u>/);
    expect(alone.fields.options).toEqual([]);
    expect(alone.solution.answer).toBe(vocabulary.solution.answer);
  });
});

describe("유형마다의 자리", () => {
  it("글의 순서 — 주어진 글은 상자에, (A)(B)(C) 는 지문에", () => {
    const [order] = paperOf("고1-5-26-order").questions;
    expect(order!.fields.given).not.toBe("");
    expect(order!.fields.given).not.toMatch(/주어진 글/);
    expect(order!.fields.passage).toMatch(
      /^\(A\) [^]+\n\n\(B\) [^]+\n\n\(C\) /,
    );
    expect(order!.fields.options).toHaveLength(5);
  });

  it("장문의 순서 — 네 토막이 모두 머리에 있고 상자가 없다", () => {
    const paper = paperOf("고1-5-36");
    expect(paper.head!.fields.passage).toMatch(
      /^\(A\) [^]+\n\n\(B\) [^]+\n\n\(C\) [^]+\n\n\(D\) /,
    );
    expect(paper.questions.every(({ fields }) => fields.given === "")).toBe(
      true,
    );
    expect(paper.head!.fields.instruction).toBe(
      "[1~3] 다음 글을 읽고, 물음에 답하시오.",
    );
  });

  it("문장 삽입 — 넣을 문장은 상자에, 자리는 ( ① ) 로", () => {
    const [insertion] = paperOf("고1-5-26").questions;
    expect(insertion!.fields.given).not.toBe("");
    expect(insertion!.fields.passage).not.toContain(insertion!.fields.given);
    for (const mark of CIRCLED)
      expect(insertion!.fields.passage).toContain(`( ${mark} )`);
    expect(insertion!.fields.options).toEqual([]);
  });

  it("서술형 — 〈보기〉·〈조건〉 상자와 답 쓸 줄이 있고 답은 지면에 없다", () => {
    const [order] = paperOf("고1-5-37-word_order").questions;
    const { unit } = pickDevUnit("고1-5-37-word_order");
    expect(order!.fields.boxes!.map(({ label }) => label)).toEqual([
      "보기",
      "조건",
    ]);
    expect(order!.fields.boxes![0]!.text).toMatch(/ \/ /);
    expect(order!.fields.answerLines!.length).toBeGreaterThan(0);
    expect(JSON.stringify(order!.fields)).not.toContain(
      unit.draft.questions[0]!.open!.answers[0]!,
    );
    const [form] = paperOf("고1-5-37", [6]).questions;
    expect(form!.fields.prompt).toMatch(/^다음 글의 \(A\) · \(B\) · \(C\) /);
    expect(form!.fields.answerLines!.join(" ")).toMatch(
      /\(A\) _{5}.*\(B\) _{5}.*\(C\) _{5}/,
    );
    expect(form!.solution.answer).toMatch(/^\(A\) .+, \(B\) .+, \(C\) /);
  });

  it("요약문 완성 — 요약문은 상자에, 칸 이름은 글 속 이름과 겹치지 않는다", () => {
    const { unit } = pickDevUnit("고1-5-38");
    const alone = bankPaper(unit, [5]).questions[0]!;
    expect(alone.fields.given).toMatch(/\(A\)[^]+\(B\)/);
    expect(alone.fields.prompt).toMatch(/요약/);
    expect(alone.fields.prompt).toMatch(/^다음 두 글의/);
    const many = bankPaper(
      unit,
      unit.slot.questions.map(({ q }) => q),
    );
    expect(many.head!.fields.instruction).toBe(
      "[1~6] 다음 두 글을 읽고, 물음에 답하시오.",
    );
    expect(many.head!.fields.passage).toMatch(/^\[A\]\n[^]+\n\n\[B\]\n/);
    expect(many.head!.solution.translation).toMatch(/^\[A\] [^]+\n\[B\] /);
  });

  it("도표 — 그림이 따로 실리고 글 속 번호가 곧 보기다", () => {
    const paper = paperOf("고1-5-15");
    expect(paper.figure).toMatch(/^<svg|^<\?xml/);
    expect(paper.questions[0]!.fields.options).toEqual([]);
    expect(paper.questions[0]!.fields.passage).toContain("①");
    expect(paperOf("고1-5-07").figure).toBeNull();
  });

  it("보기가 번호뿐인 줄로 찍히지 않는다", () => {
    for (const { paper } of EVERY)
      for (const { fields } of paper.questions) {
        const { omitted, lines } = englishOptionLayout({
          prompt: `${fields.prompt}\n${fields.given}\n${fields.passage}`,
          options: fields.options,
        });
        expect(omitted || lines.every(({ text }) => text)).toBe(true);
      }
  });

  it("요약문의 짝 보기는 (A) (B) 표로 선다", () => {
    const { unit } = pickDevUnit("고1-5-07");
    const pair = (a: string, b: string) => `${a} …… ${b}`;
    const paper = bankPaper(
      {
        ...unit,
        slot: {
          ...unit.slot,
          questions: [{ q: 1, type: "summary", level: "mid", answer: 2 }],
        },
        draft: {
          ...unit.draft,
          questions: [
            {
              ...unit.draft.questions[0]!,
              summary: "People ___(A)___ what they ___(B)___.",
              correct: pair("keep", "make"),
              distractors: ["one", "two", "three", "four"].map((word) => ({
                n: null,
                text: pair(word, "rest"),
                kind: "partial" as const,
                why: `${word} 는 아니다.`,
              })),
            },
          ],
        },
      },
      [1],
    ).questions[0]!;
    expect(paper.fields.given).toBe("People ___(A)___ what they ___(B)___.");
    expect(englishExtractOptionTable(paper.fields)).toEqual({
      header: ["(A)", "(B)"],
      rows: [
        ["one", "rest"],
        ["keep", "make"],
        ["two", "rest"],
        ["three", "rest"],
        ["four", "rest"],
      ],
    });
    expect(paper.solution.answer).toBe("②");
  });
});

describe("해설", () => {
  it("하나만 낸 문항의 해석은 글 전체의 해석이다", () => {
    const { unit } = pickDevUnit("고1-5-07");
    const [gist] = bankPaper(unit, [1]).questions;
    for (const { ko } of unit.draft.translation)
      expect(gist!.solution.translation).toContain(ko);
  });

  it("어휘는 각주의 낱말을 빼고 하나면 열다섯, 묶음이면 스물까지다", () => {
    for (const { paper, unit } of EVERY) {
      const noted = unit.draft.notes.map(({ word }) => word.toLowerCase());
      const shown =
        paper.head?.solution.vocabulary ??
        paper.questions[0]!.solution.vocabulary;
      expect(shown.length).toBeLessThanOrEqual(paper.head ? 20 : 15);
      expect(shown.length).toBeGreaterThan(0);
      for (const { term } of shown)
        expect(noted).not.toContain(term.toLowerCase());
    }
  });

  it("다르게 써도 맞는 답은 해설 끝에 셋까지 적는다", () => {
    const { unit } = pickDevUnit("고1-5-37-word_order");
    const [first] = unit.draft.questions;
    const model = first!.open!.answers[0]!;
    const withAccepted = (accepted: string[]) =>
      bankPaper(
        {
          ...unit,
          draft: {
            ...unit.draft,
            questions: [
              { ...first!, open: { ...first!.open!, accepted: [accepted] } },
            ],
          },
        },
        [1],
      ).questions[0]!.solution;
    // 대소문자 · 부호만 다른 것은 같은 답이다
    expect(withAccepted([`${model}.`, model.toUpperCase()]).explanation).toBe(
      first!.explanation,
    );
    expect(withAccepted(["one way", "other way"]).explanation).toBe(
      `${first!.explanation} 다음도 맞는 답으로 본다: one way / other way`,
    );
    expect(withAccepted(["a b", "c d", "e f", "g h"]).explanation).toMatch(
      /: a b \/ c d \/ e f 등$/,
    );
    expect(withAccepted([]).answer).toBe(model);
  });

  it("도표가 아닌 문항의 지문을 원문으로 되돌리면 그 글이다", () => {
    const { unit } = pickDevUnit("고1-5-07");
    expect(
      bankPaper(unit, [1]).questions[0]!.fields.passage.replace(/\s+/g, " "),
    ).toBe(originalsOf(unit.draft)[0]!.replace(/\s+/g, " "));
  });
});

describe("여러 문항 지문에서 하나만 골라 담은 발문", () => {
  it("🔴 {X} 를 적지 않은 문항은 빈자리를 남기지 않는다 — «다음 의 내용과»", () => {
    const { unit } = pickDevUnit("고1-5-36");
    const loose = {
      ...unit,
      slot: { ...unit.slot, grouping: "pool" as const },
    };
    const detail = unit.slot.questions.find(({ type }) => type === "detail")!;
    expect(
      unit.draft.questions.find(({ q }) => q === detail.q)!.fill,
    ).toBeNull();
    expect(bankPaper(loose, [detail.q]).questions[0]!.fields.prompt).toBe(
      "다음 글에 관한 내용으로 적절하지 않은 것은?",
    );
  });
});
