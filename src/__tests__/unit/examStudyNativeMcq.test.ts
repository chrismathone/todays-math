import { describe, expect, it } from "vitest";
import katex from "katex";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { NATIVE_MC_STUDY_FAMILIES } from "@/lib/examStudy/families/multipleChoice";
import { M2_PROBABILITY_CORE_MCQ } from "@/lib/examStudy/families/multipleChoice/m2ProbabilityCore";
import { studyCatalogFor } from "@/lib/examStudy/registryCore";
import { loadStudyFamilies } from "@/lib/examStudy/runtime";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { mathematicalFigure, stableStringify } from "@/lib/examStudy/identity";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";

describe("native lesson multiple-choice families", () => {
  it.each(NATIVE_MC_STUDY_FAMILIES)(
    "$id passes independent solving across variants",
    (family) => {
      const positions = new Set<string>();
      const questions = new Set<string>();
      for (let i = 0; i < 160; i++) {
        const item = family.generate(20261214 + i * 97, i % 29);
        const result = verifyDraft(family, item);
        expect(result.errors, item.content).toEqual([]);
        expect(result.checks).toContain("independent-solution");
        const { question, choices } = parseProblemContent(item.content);
        expect(new Set(choices).size).toBe(5);
        // Printed figure data can provide givens even when the words match.
        questions.add(
          stableStringify([question, mathematicalFigure(item.figureSpec)]),
        );
        positions.add(item.answer);

        const wrongAnswer = CHOICE_MARKS.find((mark) => mark !== item.answer)!;
        expect(
          verifyDraft(family, { ...item, answer: wrongAnswer }).valid,
        ).toBe(false);
      }
      expect(positions.size).toBe(5);
      expect(questions.size).toBeGreaterThan(10);
    },
  );

  it.each(NATIVE_MC_STUDY_FAMILIES)(
    "$id can be selected by lesson, exact tier and format",
    async (family) => {
      const all = await loadStudyFamilies();
      const matching = studyCatalogFor(all, family.course).families.filter(
        (row) =>
          row.unitSections.includes(family.unitSections[0]) &&
          row.formats.includes("객관식") &&
          row.difficulties.includes(family.difficulties[0]),
      );
      expect(matching.map((row) => row.id)).toContain(family.id);
      const request = {
        course: family.course,
        familyIds: [family.id],
        format: "객관식",
        difficulty: family.difficulties[0],
        seed: 79324,
        count: 5,
        maxPerFamily: 5,
      };
      const generated = await generateExamStudy(request, {
        prepare: async () => ({
          ok: true,
          figureSvg: '<svg xmlns="http://www.w3.org/2000/svg"/>',
        }),
      });
      expect(generated.questions).toHaveLength(request.count);
      for (const item of generated.questions) {
        expect(item.familyId).toBe(family.id);
        expect(item.questionType).toBe(request.format);
        expect(item.difficulty).toBe(request.difficulty);
        expect(item.unitSections).toEqual(family.unitSections);
        for (const [, math] of `${item.content}\n${item.solution}`.matchAll(
          /\$([^$\n]+)\$/g,
        )) {
          expect(() =>
            katex.renderToString(math, { throwOnError: true }),
          ).not.toThrow();
        }
      }
      const wrongTier = await generateExamStudy({
        ...request,
        difficulty: "연산",
      });
      expect(wrongTier.questions).toHaveLength(0);
    },
  );
});

it("해가 무수히 많은 연립방정식의 정수 답을 정확하게 검산한다", () => {
  const family = NATIVE_MC_STUDY_FAMILIES.find(
    (entry) =>
      entry.id === "mcq:중2:infinite-system-with-cross-scaled-coefficients",
  )!;
  // The intercept 68/56 caused a rounding error in the previous solver.
  const draft = family.generate(18, 1);
  expect(verifyDraft(family, draft).valid).toBe(true);
  const { choices } = parseProblemContent(draft.content);
  expect(choices[CHOICE_MARKS.findIndex((mark) => mark === draft.answer)]).toBe(
    "$42$",
  );
  for (const mark of CHOICE_MARKS.filter((value) => value !== draft.answer)) {
    expect(verifyDraft(family, { ...draft, answer: mark }).valid).toBe(false);
  }
});

it("중2 확률의 계산 기본을 서로 다른 두 문형으로 10문항 출제한다", async () => {
  const request = {
    course: "중2",
    familyIds: M2_PROBABILITY_CORE_MCQ.map((family) => family.id),
    format: "객관식",
    difficulty: "기본",
    count: 10,
    maxPerFamily: 5,
  };
  const first = await generateExamStudy({ ...request, seed: 1 });
  const second = await generateExamStudy({ ...request, seed: 20261215 });
  for (const result of [first, second]) {
    expect(result.status).toBe("complete");
    expect(result.questions).toHaveLength(10);
    expect(
      new Set(result.questions.map((item) => item.contentDigest)).size,
    ).toBe(10);
    for (const familyId of request.familyIds) {
      expect(
        result.questions.filter((item) => item.familyId === familyId),
      ).toHaveLength(5);
    }
  }
  expect(
    new Set(first.questions.map((item) => item.contentDigest)),
  ).not.toEqual(new Set(second.questions.map((item) => item.contentDigest)));
  expect((await generateExamStudy(first.recipe)).digest).toBe(first.digest);
});
