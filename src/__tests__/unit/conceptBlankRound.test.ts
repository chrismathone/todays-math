/** 개념 백지 회차 — 2회는 1회에 나온 문항을 빼고 이어서 뽑는다(원장님 2026-12-23 · Wire 가 · Hi-fi H1). */
import { describe, expect, it } from "vitest";
import {
  CONCEPT_BLANK_ROUND_MAX,
  conceptBlankDocumentSchema,
  conceptBlankSelectionSchema,
  type ConceptBlankSelection,
  type ConceptBlankSheet,
} from "@/contracts/conceptBlank.contract";
import { getConceptBlankBankForSections } from "@/lib/concept-blank/bank/runtime";
import { composeSheets } from "@/lib/concept-blank/compose";
import { pickPool } from "@/lib/concept-blank/manualPick";
import { buildPrintPlan } from "@/lib/concept-blank/printPlan";
import { roundLimit } from "@/lib/concept-blank/round";
import { BLANK_SECTIONS } from "@/lib/concept-blank/sections";
import {
  decodeSelection,
  encodeSelection,
} from "@/lib/concept-blank/selectionCodec";
import {
  decodeSheetCode,
  encodeSheetCode,
} from "@/lib/concept-blank/sheetCode";

const sections = BLANK_SECTIONS.filter((s) =>
  s.key.startsWith("초6::2-6 "),
).map((s) => s.key);
const bank = getConceptBlankBankForSections(sections);
const n = (v: number) => ({ 하: v, 중: v, 상: v });
const forms: ConceptBlankSelection["forms"] = [
  { form: "term", counts: n(5), extras: n(4) },
  { form: "cloze", counts: n(5), extras: n(4) },
];
const at = (round?: number, f = forms): ConceptBlankSelection => ({
  sections,
  forms: f,
  ...(round ? { round } : {}),
});
/** 형식 · 줄마다 찍힌 문항 id. */
const ids = (sheet: ConceptBlankSheet): string[][] => {
  switch (sheet.form) {
    case "term":
      return [sheet.terms, sheet.ox].map((xs) => xs.map((x) => x.id));
    case "cloze":
      return [sheet.sentences, sheet.apply].map((xs) => xs.map((x) => x.id));
    case "map":
      return [sheet.maps.flatMap((m) => m.nodes.map((x) => x.id))];
    case "figure":
      return [sheet.figures.map((x) => x.id)];
    case "recall":
      return [sheet.key.map((x) => x.id)];
  }
};

describe("회차 합치기", () => {
  it("회차 없는 고르기는 1회와 같은 문항이다", () => {
    expect(composeSheets(at(1), bank).map(ids)).toEqual(
      composeSheets(at(), bank).map(ids),
    );
  });

  it("형식 · 줄마다 앞 회차와 한 문항도 겹치지 않고 수가 그대로다", () => {
    const rounds = [1, 2, 3].map((r) =>
      composeSheets(at(r), bank).flatMap(ids),
    );
    rounds[0]!.forEach((_, row) => {
      const all = rounds.flatMap((r) => r[row]!);
      expect(all.length).toBeGreaterThan(0);
      expect(new Set(all).size).toBe(all.length);
      expect(rounds.map((r) => r[row]!.length)).toEqual(
        Array(3).fill(rounds[0]![row]!.length),
      );
    });
  });

  it("같은 회차는 언제나 같은 지면이다", () => {
    expect(composeSheets(at(2), bank)).toEqual(composeSheets(at(2), bank));
  });

  it("지면 머리에 회차를 싣고, 회차와 상관없는 완전 백지에는 싣지 않는다", () => {
    const sheets = composeSheets(
      at(2, [{ form: "recall", counts: n(3), extras: n(0) }, ...forms]),
      bank,
    );
    expect(sheets.map((s) => s.header.round)).toEqual([undefined, 2, 2]);
    expect(composeSheets(at(), bank)[0]!.header.round).toBe(1);
    const recall = [{ form: "recall" as const, counts: n(3), extras: n(0) }];
    expect(composeSheets(at(2, recall), bank)).toEqual(
      composeSheets(at(1, recall), bank),
    );
  });
});

describe("몇 회까지 나오나", () => {
  it("가장 먼저 모자라는 자리가 정한다", () => {
    expect(roundLimit(at(), bank)).toEqual({
      max: 3,
      short: { form: "term", row: "main", level: "상" },
    });
  });

  it("끝 회차는 꽉 차고 그 다음 회차는 모자란다", () => {
    const { max } = roundLimit(at(), bank);
    const size = (r: number) => composeSheets(at(r), bank).flatMap(ids).flat();
    expect(size(max)).toHaveLength(size(1).length);
    expect(size(max + 1).length).toBeLessThan(size(1).length);
  });

  it("완전 백지만 고르면 1회뿐이고 모자라는 자리는 없다", () => {
    expect(
      roundLimit(at(1, [{ form: "recall", counts: n(3), extras: n(0) }]), bank),
    ).toEqual({ max: 1, short: null });
  });

  it("상한에서 멈춘다", () => {
    const one = { 하: 1, 중: 0, 상: 0 };
    expect(
      roundLimit(at(1, [{ form: "term", counts: one, extras: n(0) }]), bank),
    ).toEqual({ max: CONCEPT_BLANK_ROUND_MAX, short: null });
  });
});

describe("회차의 왕복", () => {
  it("주소 · 저장 자료가 회차를 지킨다", () => {
    expect(decodeSelection(encodeSelection(at(2)))).toEqual(at(2));
    expect(
      conceptBlankDocumentSchema.parse({ selection: at(3) }).selection.round,
    ).toBe(3);
  });

  it("지면 코드가 회차를 싣고, 1회는 지금까지의 코드와 글자까지 같다", () => {
    const codes = [1, 2, 3, CONCEPT_BLANK_ROUND_MAX].map((r) =>
      encodeSheetCode(at(r), bank),
    );
    expect(codes[0]).toBe(encodeSheetCode(at(), bank));
    expect(new Set(codes).size).toBe(4);
    expect(decodeSheetCode(codes[0]!, bank)!.selection.round).toBeUndefined();
    [2, 3, CONCEPT_BLANK_ROUND_MAX].forEach((r, i) =>
      expect(decodeSheetCode(codes[i + 1]!, bank)).toMatchObject({
        bankChanged: false,
        selection: { round: r },
      }),
    );
  });

  it("직접 고른 문항에는 회차를 붙일 수 없고, 범위 밖 회차는 거절한다", () => {
    const pick = pickPool(bank, sections, "term", "main").slice(0, 1);
    const direct = {
      sections: [pick[0]!.blankSectionKey],
      forms: [
        {
          form: "term",
          counts: { ...n(0), [pick[0]!.level]: 1 },
          extras: n(0),
        },
      ],
      pick,
    };
    expect(conceptBlankSelectionSchema.safeParse(direct).success).toBe(true);
    expect(
      conceptBlankSelectionSchema.safeParse({ ...direct, round: 2 }).success,
    ).toBe(false);
    for (const round of [0, 1.5, CONCEPT_BLANK_ROUND_MAX + 1])
      expect(
        conceptBlankSelectionSchema.safeParse({ ...at(), round }).success,
      ).toBe(false);
  });

  it("학생마다 다른 문제는 1회에서만 만든다 — 섞으면 앞 회차 문항이 돌아온다", () => {
    const options = { studentCount: 3, spareCount: 0 };
    expect(() =>
      buildPrintPlan(at(2), bank, { ...options, variants: true }),
    ).toThrow("같은 문제로");
    expect(
      buildPrintPlan(at(2), bank, { ...options, variants: false }).versions[0]!
        .sheets,
    ).toEqual(composeSheets(at(2), bank));
  });
});
